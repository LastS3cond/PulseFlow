"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import type { DashboardIncident } from "@/app/actions/incidents";
import { ARTWORK_STYLES, createInitialHabits, RESEARCH_STUDIES } from "@/lib/hebb/data";
import {
  computeHebbianSnapshot,
  formatReadableDate,
  generateScenarioRecords,
  isoDateOffset,
  mapTrajectoryIncidentsToHebb,
} from "@/lib/hebb/engine";
import type {
  ArtworkStyle,
  Band,
  HabitTrack,
  HebbDayRecord,
  ScenarioPreset,
  ThemeMode,
  ThemePreference,
} from "@/lib/hebb/types";
import {
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  ChevronDown,
  ExternalLink,
  Home,
  Plus,
  Settings,
  ShieldCheck,
  Undo2,
  Wind,
} from "lucide-react";
import {
  OnboardingSheet,
  SafariShieldPreview,
  WeeklyReviewSheet,
} from "./AuxiliarySheets";
import { BrainAtlasSvg } from "./BrainAtlasSvg";
import { DayDetailSheet } from "./DayDetailSheet";
import {
  HabitProtectionSheet,
  type HabitProtectionConfig,
} from "./HabitProtectionSheet";
import { PathwaysArtwork } from "./PathwaysArtwork";
import { QuickLogSheet } from "./QuickLogSheet";
import { SettingsTabView } from "./SettingsTabView";
import { SomaticSosModal } from "./SomaticSosModal";

type ActiveTab = "home" | "insights" | "research" | "settings";

interface HebbDemoShellProps {
  onSwitchToClassic: () => void;
  sourceIncidents?: DashboardIncident[];
  classicLabel?: string;
}

interface UndoState {
  message: string;
  restore: () => void;
}

const MILESTONES = [3, 7, 14, 30, 60, 90, 180, 365];

function createInitialProtections(): Record<string, HabitProtectionConfig> {
  return {
    pornography: {
      adultFilterOn: true,
      gamblingPackOn: false,
      bedtimeLockOn: true,
      strictLockHours: null,
      customDomains: ["example-drift.com", "late-loop.net"],
      dailyUnitCap: 0,
      delayOrReminderOn: true,
      replacementCue: "",
    },
    gambling: {
      adultFilterOn: false,
      gamblingPackOn: true,
      bedtimeLockOn: true,
      strictLockHours: null,
      customDomains: ["parlay-check.example"],
      dailyUnitCap: 0,
      delayOrReminderOn: true,
      replacementCue: "",
    },
    alcohol: {
      adultFilterOn: false,
      gamblingPackOn: false,
      bedtimeLockOn: false,
      strictLockHours: null,
      customDomains: [],
      dailyUnitCap: 2,
      delayOrReminderOn: true,
      replacementCue: "Sparkling water + lime",
    },
    nicotine: {
      adultFilterOn: false,
      gamblingPackOn: false,
      bedtimeLockOn: false,
      strictLockHours: null,
      customDomains: [],
      dailyUnitCap: 4,
      delayOrReminderOn: true,
      replacementCue: "30s cold face rinse",
    },
  };
}

function monthShortFromIso(iso: string): string {
  const [, m] = iso.split("-").map(Number);
  return ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][
    (m || 1) - 1
  ];
}

function weekdayLetter(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return ["S", "M", "T", "W", "T", "F", "S"][new Date(y, (m || 1) - 1, d || 1).getDay()];
}

function csvEscape(v: string | number | boolean | undefined): string {
  const s = v === undefined ? "" : String(v);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function HebbDemoShell({
  onSwitchToClassic,
  sourceIncidents,
  classicLabel = "Classic Trajectory",
}: HebbDemoShellProps) {
  const [mounted, setMounted] = useState(false);
  const [themePref, setThemePref] = useState<ThemePreference>("system");
  const [systemDark, setSystemDark] = useState(false);
  const [artwork, setArtwork] = useState<ArtworkStyle>("valley_path");
  const [tab, setTab] = useState<ActiveTab>("home");

  const [habits, setHabits] = useState<HabitTrack[]>(() => createInitialHabits());
  const [activeHabitId, setActiveHabitId] = useState("pornography");
  const [showHabitMenu, setShowHabitMenu] = useState(false);

  const [protections, setProtections] = useState<Record<string, HabitProtectionConfig>>(() =>
    createInitialProtections()
  );
  const [isPlusSubscribed, setIsPlusSubscribed] = useState(false);

  // Privacy & opt-in reminders
  const [storeDiaryNotes, setStoreDiaryNotes] = useState(true);
  const [crashDiagnostics, setCrashDiagnostics] = useState(false);
  const [remindWeeklyReview, setRemindWeeklyReview] = useState(false);
  const [stealthNotifications, setStealthNotifications] = useState(true);
  const [remindEveningCheckIn, setRemindEveningCheckIn] = useState(false);

  // Inline plan editor on Home
  const [editingPlan, setEditingPlan] = useState(false);
  const [cueDraft, setCueDraft] = useState("");
  const [actionDraft, setActionDraft] = useState("");

  // Calm 2.4s artwork pulse when a non-clear entry is saved
  const [reversionPulseAt, setReversionPulseAt] = useState<number | null>(null);

  const [scenario, setScenario] = useState<ScenarioPreset>("realistic_90d");
  const [useLiveData, setUseLiveData] = useState(
    Boolean(sourceIncidents && sourceIncidents.length > 0)
  );

  // Sheets & modals
  const [logOpen, setLogOpen] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);
  const [protectionOpen, setProtectionOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [shieldPreviewOpen, setShieldPreviewOpen] = useState(false);
  const [reviewsCompleted, setReviewsCompleted] = useState(3);
  const [selectedDayIso, setSelectedDayIso] = useState<string | null>(null);

  // Insights & Research filters
  const [sleepFilterShort, setSleepFilterShort] = useState(false);
  const [highlightedStudyId, setHighlightedStudyId] = useState<string | null>(null);
  const [researchTopic, setResearchTopic] = useState<
    "All" | "Urges" | "Sleep" | "Habits" | "Ethics"
  >("All");

  const [undoState, setUndoState] = useState<UndoState | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollRef = useRef<HTMLElement | null>(null);

  // Track OS color scheme for "System" theme preference
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  // Restore saved preferences
  useEffect(() => {
    try {
      const savedPref = localStorage.getItem("hebb_theme_pref");
      if (savedPref === "system" || savedPref === "light" || savedPref === "dark") {
        setThemePref(savedPref);
      } else {
        const legacy = localStorage.getItem("hebb_theme");
        if (legacy === "light" || legacy === "dark") setThemePref(legacy);
      }
      const savedArt = localStorage.getItem("hebb_artwork");
      if (
        savedArt === "valley_path" ||
        savedArt === "coastal_rail" ||
        savedArt === "neural_horizon"
      ) {
        setArtwork(savedArt);
      }
      const savedHabit = localStorage.getItem("hebb_active_habit");
      if (savedHabit) setActiveHabitId(savedHabit);
      const savedPlus = localStorage.getItem("hebb_plus_active");
      if (savedPlus === "true") setIsPlusSubscribed(true);
    } catch {
      // ignore storage errors
    }
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    try {
      localStorage.setItem("hebb_theme_pref", themePref);
      localStorage.setItem("hebb_artwork", artwork);
      localStorage.setItem("hebb_active_habit", activeHabitId);
      localStorage.setItem("hebb_plus_active", String(isPlusSubscribed));
    } catch {
      // ignore storage errors
    }
  }, [mounted, themePref, artwork, activeHabitId, isPlusSubscribed]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0 });
    }
    setShowHabitMenu(false);
    setEditingPlan(false);
  }, [tab]);

  useEffect(() => {
    if (tab !== "research" || !highlightedStudyId) return;
    const id = setTimeout(() => {
      document
        .getElementById(`study-${highlightedStudyId}`)
        ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 60);
    return () => clearTimeout(id);
  }, [tab, highlightedStudyId, researchTopic]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (showHabitMenu) setShowHabitMenu(false);
      else if (shieldPreviewOpen) setShieldPreviewOpen(false);
      else if (onboardingOpen) setOnboardingOpen(false);
      else if (reviewOpen) setReviewOpen(false);
      else if (protectionOpen) setProtectionOpen(false);
      else if (sosOpen) setSosOpen(false);
      else if (logOpen) setLogOpen(false);
      else if (selectedDayIso) setSelectedDayIso(null);
      else if (editingPlan) setEditingPlan(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    showHabitMenu,
    shieldPreviewOpen,
    onboardingOpen,
    reviewOpen,
    protectionOpen,
    sosOpen,
    logOpen,
    selectedDayIso,
    editingPlan,
  ]);

  const resolvedTheme: ThemeMode =
    themePref === "system" ? (systemDark ? "dark" : "light") : themePref;

  const showToast = (message: string, restore?: () => void) => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoState({
      message,
      restore: restore || (() => setUndoState(null)),
    });
    undoTimerRef.current = setTimeout(() => {
      setUndoState(null);
    }, 5000);
  };

  const activeHabit = habits.find((h) => h.id === activeHabitId) || habits[0];
  const activeProtection =
    protections[activeHabit.id] || createInitialProtections().pornography;

  useEffect(() => {
    setEditingPlan(false);
  }, [activeHabit.id]);

  const effectiveRecords = useMemo<HebbDayRecord[]>(() => {
    if (
      useLiveData &&
      sourceIncidents &&
      sourceIncidents.length > 0 &&
      activeHabit.id === "pornography"
    ) {
      return mapTrajectoryIncidentsToHebb(sourceIncidents);
    }
    return activeHabit.records;
  }, [useLiveData, sourceIncidents, activeHabit]);

  const snapshot = useMemo(
    () => computeHebbianSnapshot(activeHabit.id, effectiveRecords),
    [activeHabit.id, effectiveRecords]
  );

  const todayIso = isoDateOffset(0);
  const yesterdayIso = isoDateOffset(1);
  const todayRecord = effectiveRecords.find((r) => r.logicalDate === todayIso) || null;
  const yesterdayRecord = effectiveRecords.find((r) => r.logicalDate === yesterdayIso) || null;

  const selectedRecord = selectedDayIso
    ? effectiveRecords.find((r) => r.logicalDate === selectedDayIso) || null
    : null;

  const applyScenario = (preset: ScenarioPreset) => {
    const prevHabits = habits;
    const prevScenario = scenario;
    const prevLive = useLiveData;
    setScenario(preset);
    setUseLiveData(false);
    const nextRecords = generateScenarioRecords(preset);
    setHabits((prev) =>
      prev.map((h) => (h.id === activeHabit.id ? { ...h, records: nextRecords } : h))
    );
    setSelectedDayIso(null);
    showToast("Scenario updated", () => {
      setHabits(prevHabits);
      setScenario(prevScenario);
      setUseLiveData(prevLive);
    });
  };

  const handleSaveEntry = (entry: {
    band: Band;
    defended: boolean;
    triggers: string[];
    units?: number;
    diaryNote?: string;
    dateOffset: 0 | 1;
  }) => {
    const prevHabits = habits;
    const prevLive = useLiveData;
    const targetIso = isoDateOffset(entry.dateOffset);
    setUseLiveData(false);

    if (entry.band !== "clean") {
      setReversionPulseAt(Date.now());
    }

    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== activeHabit.id) return h;
        const idx = h.records.findIndex((r) => r.logicalDate === targetIso);
        const safeNote = storeDiaryNotes ? entry.diaryNote : undefined;
        const updatedRecord: HebbDayRecord = {
          logicalDate: targetIso,
          band: entry.band,
          defended: entry.defended,
          urgesSurfed: idx >= 0 ? h.records[idx].urgesSurfed : 0,
          triggers: entry.triggers,
          units: entry.units,
          sleepHours: idx >= 0 ? h.records[idx].sleepHours : 6.4,
          hourLogged: new Date().getHours(),
          diaryNote:
            safeNote ?? (idx >= 0 ? h.records[idx].diaryNote : undefined),
          diaryBlurred: true,
        };
        const nextRecs =
          idx >= 0
            ? h.records.map((r, i) => (i === idx ? updatedRecord : r))
            : [...h.records, updatedRecord];
        return { ...h, records: nextRecs };
      })
    );
    showToast(
      entry.band === "clean"
        ? "Logged clear day"
        : entry.defended
        ? "Saved · caught early"
        : "Saved · tomorrow begins fresh",
      () => {
        setHabits(prevHabits);
        setUseLiveData(prevLive);
      }
    );
  };

  const handleUrgePassed = () => {
    const prevHabits = habits;
    const prevLive = useLiveData;
    const today = isoDateOffset(0);
    setUseLiveData(false);
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== activeHabit.id) return h;
        const idx = h.records.findIndex((r) => r.logicalDate === today);
        if (idx >= 0) {
          return {
            ...h,
            records: h.records.map((r, i) =>
              i === idx ? { ...r, urgesSurfed: r.urgesSurfed + 1 } : r
            ),
          };
        }
        return {
          ...h,
          records: [
            ...h.records,
            {
              logicalDate: today,
              band: "clean",
              defended: false,
              urgesSurfed: 1,
              triggers: [],
              diaryBlurred: true,
            },
          ],
        };
      })
    );
    showToast("Urge passed logged", () => {
      setHabits(prevHabits);
      setUseLiveData(prevLive);
    });
  };

  const handleUpdateDay = (updated: HebbDayRecord) => {
    const prevHabits = habits;
    setUseLiveData(false);
    if (updated.band !== "clean") {
      setReversionPulseAt(Date.now());
    }
    setHabits((prev) =>
      prev.map((h) =>
        h.id !== activeHabit.id
          ? h
          : {
              ...h,
              records: h.records.map((r) =>
                r.logicalDate === updated.logicalDate ? updated : r
              ),
            }
      )
    );
    showToast("Day updated", () => setHabits(prevHabits));
  };

  const handleClearDay = (logicalDate: string) => {
    const prevHabits = habits;
    setUseLiveData(false);
    setHabits((prev) =>
      prev.map((h) =>
        h.id !== activeHabit.id
          ? h
          : {
              ...h,
              records: h.records.map((r) =>
                r.logicalDate === logicalDate
                  ? { ...r, band: "clean", defended: false, triggers: [] }
                  : r
              ),
            }
      )
    );
    showToast("Reset to clear", () => setHabits(prevHabits));
  };

  const handleUpdateProtection = (next: HabitProtectionConfig, toastMsg?: string) => {
    const prev = protections[activeHabit.id];
    setProtections((map) => ({ ...map, [activeHabit.id]: next }));
    if (toastMsg) {
      showToast(toastMsg, () =>
        setProtections((map) => ({ ...map, [activeHabit.id]: prev }))
      );
    }
  };

  const handleExportJson = () => {
    try {
      const payload = {
        exportedAt: new Date().toISOString(),
        app: "Hebb (sandbox demo export)",
        plan: isPlusSubscribed ? "plus" : "free",
        habits,
        protections,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `hebb-export-${isoDateOffset(0)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("Data exported as JSON");
    } catch {
      showToast("Could not export in this browser");
    }
  };

  const handleExportCsv = () => {
    try {
      const header = "habit,date,band,defended,urges_passed,sleep_hours,triggers,diary_note";
      const rows: string[] = [header];
      for (const h of habits) {
        for (const r of h.records) {
          rows.push(
            [
              csvEscape(h.name),
              csvEscape(r.logicalDate),
              csvEscape(r.band),
              csvEscape(r.defended),
              csvEscape(r.urgesSurfed),
              csvEscape(r.sleepHours),
              csvEscape(r.triggers.join("; ")),
              csvEscape(r.diaryNote),
            ].join(",")
          );
        }
      }
      const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `hebb-logs-${isoDateOffset(0)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("Daily logs exported as CSV");
    } catch {
      showToast("Could not export CSV");
    }
  };

  const handleClearDiaryNotesOnly = () => {
    const prev = habits;
    setHabits((list) =>
      list.map((h) => ({
        ...h,
        records: h.records.map((r) => ({ ...r, diaryNote: undefined })),
      }))
    );
    showToast("All diary notes erased", () => setHabits(prev));
  };

  const handleDeleteAccount = () => {
    setHabits((prev) => prev.map((h) => ({ ...h, records: [] })));
    setProtections(createInitialProtections());
    setIsPlusSubscribed(false);
    setReviewsCompleted(0);
    setUseLiveData(false);
    setSelectedDayIso(null);
    setThemePref("system");
    try {
      localStorage.removeItem("hebb_theme_pref");
      localStorage.removeItem("hebb_theme");
      localStorage.removeItem("hebb_artwork");
      localStorage.removeItem("hebb_active_habit");
      localStorage.removeItem("hebb_plus_active");
    } catch {
      // ignore storage errors
    }
    showToast("All sandbox data deleted");
  };

  // Hero text
  const heroTitle =
    effectiveRecords.length === 0
      ? "A fresh start"
      : scenario === "fail_every_day"
      ? "Start again gently"
      : scenario === "fail_every_7d"
      ? "Holding steady"
      : snapshot.cleanStreakDays === 1
      ? "1 day clear"
      : snapshot.cleanStreakDays === 0
      ? "New day tomorrow"
      : `${snapshot.cleanStreakDays} days clear`;

  const heroSubtitle =
    effectiveRecords.length === 0
      ? `Resets ${activeHabit.wakeRolloverHour}:00 AM · zero data yet`
      : `${snapshot.percentDaysClean}% clear · ${snapshot.defendedCount} caught early · ${snapshot.surfedCount} urges passed`;

  const last7 = effectiveRecords.slice(-7);
  const showPauseAccessory =
    snapshot.lastBand === "amber" || snapshot.lastBand === "red_plus";

  // Next milestone progress for Home
  const nextMilestone =
    MILESTONES.find((m) => m > snapshot.cleanStreakDays) || 365;
  const prevMilestone =
    [...MILESTONES].reverse().find((m) => m <= snapshot.cleanStreakDays) || 0;
  const milestonePct = Math.min(
    100,
    Math.max(
      4,
      Math.round(
        ((snapshot.cleanStreakDays - prevMilestone) /
          Math.max(1, nextMilestone - prevMilestone)) *
          100
      )
    )
  );
  const daysToMilestone = Math.max(0, nextMilestone - snapshot.cleanStreakDays);

  // Compact horizontal 7-row × 12-week calendar matrix
  const calendarWeeks = useMemo(() => {
    const slice = effectiveRecords.slice(-84);
    const totalCols = 12;
    const padCount = Math.max(0, totalCols * 7 - slice.length);
    const padded: Array<HebbDayRecord | null> = [
      ...Array.from({ length: padCount }, () => null),
      ...slice,
    ];
    const weeks: Array<Array<HebbDayRecord | null>> = [];
    for (let c = 0; c < totalCols; c++) {
      weeks.push(padded.slice(c * 7, c * 7 + 7));
    }
    const labels: string[] = [];
    let lastMonth = "";
    for (let c = 0; c < totalCols; c++) {
      const firstReal = weeks[c].find(Boolean);
      const m = firstReal ? monthShortFromIso(firstReal.logicalDate) : "";
      if (m && m !== lastMonth) {
        labels.push(m);
        lastMonth = m;
      } else {
        labels.push("");
      }
    }
    return { weeks, labels };
  }, [effectiveRecords]);

  // Diurnal 24h bins + dynamic top triggers (strictly per-addiction)
  const insightsAnalytics = useMemo(() => {
    const bins = new Array(24).fill(0);
    const triggerCounts = new Map<string, number>();

    for (const r of effectiveRecords) {
      if (r.band === "clean") continue;
      const isShortSleep = (r.sleepHours ?? 7.5) < 6.0;
      const hr = r.hourLogged ?? 23;
      if (!sleepFilterShort || isShortSleep) {
        bins[hr] += 1;
      }
      for (const t of r.triggers) {
        triggerCounts.set(t, (triggerCounts.get(t) || 0) + 1);
      }
    }

    const maxBin = Math.max(1, ...bins);
    const topTriggers = Array.from(triggerCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    const maxTrigger = topTriggers[0]?.[1] || 1;

    return { bins, maxBin, topTriggers, maxTrigger };
  }, [effectiveRecords, sleepFilterShort]);

  const substanceStats = useMemo(() => {
    if (activeHabit.domain !== "substance") return null;
    const cleanDays = effectiveRecords.filter((r) => r.band === "clean").length;
    const avgDaily = activeHabit.id === "alcohol" ? 1.8 : 4.0;
    const unitsAvoided = Math.round(cleanDays * avgDaily);
    return {
      saved: Math.round(unitsAvoided * (activeHabit.unitCost || 0)),
      kcal: Math.round(unitsAvoided * (activeHabit.unitCalories || 0)),
      unitsAvoided,
    };
  }, [activeHabit, effectiveRecords]);

  const protectionSummary = useMemo(() => {
    if (activeHabit.id === "pornography") {
      return {
        title: "Pornography shield",
        detail: activeProtection.strictLockHours
          ? `Locked ${activeProtection.strictLockHours}h`
          : activeProtection.adultFilterOn
          ? `Adult filter on · ${activeProtection.customDomains.length} custom`
          : "Adult filter off",
      };
    }
    if (activeHabit.id === "gambling") {
      return {
        title: "Gambling shield",
        detail: activeProtection.strictLockHours
          ? `Locked ${activeProtection.strictLockHours}h`
          : activeProtection.gamblingPackOn
          ? `Top 35 sites · ${activeProtection.customDomains.length} custom`
          : "Gambling pack off",
      };
    }
    if (activeHabit.id === "alcohol") {
      return {
        title: "Alcohol safeguards",
        detail: activeProtection.strictLockHours
          ? `Zero-target lock (${activeProtection.strictLockHours}h)`
          : `≤${activeProtection.dailyUnitCap} drinks/day${
              activeProtection.delayOrReminderOn ? " · 6 PM pause" : ""
            }`,
      };
    }
    return {
      title: "Nicotine safeguards",
      detail: activeProtection.strictLockHours
        ? `Zero-target lock (${activeProtection.strictLockHours}h)`
        : `≤${activeProtection.dailyUnitCap} pouches/day${
            activeProtection.delayOrReminderOn ? " · +60m delay" : ""
          }`,
    };
  }, [activeHabit.id, activeProtection]);

  const habitScopedStudies = useMemo(() => {
    return RESEARCH_STUDIES.filter(
      (s) => !s.habitIds || s.habitIds.includes(activeHabit.id)
    );
  }, [activeHabit.id]);

  const filteredStudies = useMemo(() => {
    return researchTopic === "All"
      ? habitScopedStudies
      : habitScopedStudies.filter((s) => s.topic === researchTopic);
  }, [habitScopedStudies, researchTopic]);

  const dayColor = (b: Band) =>
    b === "clean"
      ? "var(--hebb-green)"
      : b === "amber"
      ? "var(--hebb-amber)"
      : b === "red"
      ? "var(--hebb-red)"
      : "var(--hebb-red-plus)";

  const pageTitle =
    tab === "home"
      ? "Home"
      : tab === "insights"
      ? "Insights"
      : tab === "research"
      ? "Research"
      : "Settings";
  const themeClass = resolvedTheme === "light" ? "hebb-light" : "hebb-dark";

  if (!mounted) {
    return (
      <div
        className="hebb-light h-[100dvh] w-full"
        style={{ backgroundColor: "#E7E1D4" }}
      />
    );
  }

  return (
    <div
      className={`${themeClass} h-[100dvh] w-full flex items-center justify-center sm:p-5 overflow-hidden transition-colors duration-200 relative`}
      style={{
        backgroundColor: "var(--hebb-outer-bg)",
        color: "var(--hebb-ink)",
      }}
    >
      {/* Desktop-only quiet external Classic Trajectory switch */}
      <div className="hidden sm:flex fixed top-4 right-5 z-20 items-center gap-2">
        <button
          type="button"
          onClick={onSwitchToClassic}
          className="px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-opacity hover:opacity-85"
          style={{
            borderColor: "var(--hebb-border)",
            backgroundColor: "var(--hebb-surface-elevated)",
            color: "var(--hebb-ink)",
          }}
        >
          <ArrowLeftRight className="w-3.5 h-3.5" />
          <span>{classicLabel}</span>
        </button>
      </div>

      {/* Viewport-Locked App Frame */}
      <div
        className="relative w-full h-full sm:w-[412px] sm:h-[min(844px,calc(100dvh-40px))] sm:rounded-[32px] sm:border flex flex-col overflow-hidden"
        style={{
          backgroundColor: "var(--hebb-canvas)",
          borderColor: "var(--hebb-border)",
          boxShadow:
            resolvedTheme === "light"
              ? "0 20px 60px rgba(26, 31, 28, 0.14)"
              : "0 24px 64px rgba(0, 0, 0, 0.56)",
        }}
      >
        {/* ==================== CONSTANT PERSISTENT HEADER (ALL 4 TABS) ==================== */}
        <header
          className="h-[54px] shrink-0 px-3.5 border-b flex items-center justify-between gap-2 z-30 relative"
          style={{
            backgroundColor: "var(--hebb-surface-elevated)",
            borderColor: "var(--hebb-border)",
          }}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="relative min-w-0">
              <button
                type="button"
                onClick={() => setShowHabitMenu((v) => !v)}
                className="h-[32px] max-w-[126px] inline-flex items-center gap-1 px-2.5 rounded-lg text-xs font-medium border truncate focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/60"
                style={{
                  backgroundColor: "var(--hebb-surface-recessed)",
                  borderColor: "var(--hebb-border)",
                  color: "var(--hebb-ink)",
                }}
                aria-haspopup="listbox"
                aria-expanded={showHabitMenu}
              >
                <span className="truncate">{activeHabit.name}</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-70 shrink-0" />
              </button>

              {showHabitMenu && (
                <div
                  className="absolute left-0 mt-1.5 w-52 rounded-lg border p-1.5 z-40 shadow-xl space-y-1"
                  style={{
                    borderColor: "var(--hebb-border)",
                    backgroundColor: "var(--hebb-surface-elevated)",
                  }}
                  role="listbox"
                  aria-label="Choose habit to track"
                >
                  {(["behavioral", "substance"] as const).map((domain) => (
                    <div key={domain}>
                      <div
                        className="px-2.5 pt-1 pb-0.5 text-[10px] font-semibold uppercase tracking-wider"
                        style={{ color: "var(--hebb-ink-tertiary)" }}
                      >
                        {domain === "behavioral" ? "Behavioral" : "Substance"}
                      </div>
                      {habits
                        .filter((h) => h.domain === domain)
                        .map((h) => (
                          <button
                            key={h.id}
                            type="button"
                            role="option"
                            aria-selected={h.id === activeHabit.id}
                            onClick={() => {
                              setActiveHabitId(h.id);
                              setShowHabitMenu(false);
                              setSelectedDayIso(null);
                              setHighlightedStudyId(null);
                            }}
                            className="w-full min-h-[36px] px-2.5 rounded-md flex items-center justify-between text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/60"
                            style={{
                              backgroundColor:
                                h.id === activeHabit.id
                                  ? "var(--hebb-surface-recessed)"
                                  : "transparent",
                              color: "var(--hebb-ink)",
                            }}
                          >
                            <span className="font-medium">{h.name}</span>
                            <span style={{ color: "var(--hebb-ink-tertiary)" }}>
                              {h.domain === "behavioral" ? "Shield" : "Limits"}
                            </span>
                          </button>
                        ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <span
              className="text-sm shrink-0 select-none"
              style={{ color: "var(--hebb-ink-tertiary)" }}
              aria-hidden="true"
            >
              /
            </span>
            <h1
              className="text-[16px] font-semibold tracking-tight leading-none shrink-0"
              style={{ fontFamily: "var(--hebb-serif)" }}
            >
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onSwitchToClassic}
              className="sm:hidden w-[32px] h-[32px] rounded-lg border flex items-center justify-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/60"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-canvas)",
                color: "var(--hebb-ink)",
              }}
              aria-label="Switch to Classic Trajectory"
              title="Classic Trajectory"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setLogOpen(true)}
              className="h-[32px] px-2.5 rounded-lg inline-flex items-center gap-1 text-xs font-semibold shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/60"
              style={{
                backgroundColor: "var(--hebb-green)",
                color: "var(--hebb-surface-elevated)",
              }}
              aria-label="Log entry"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Log</span>
            </button>
            <button
              type="button"
              onClick={() => setSosOpen(true)}
              className="h-[32px] px-2.5 rounded-lg border text-xs font-semibold shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600/60"
              style={{
                borderColor: "var(--hebb-red)",
                color: "var(--hebb-red)",
                backgroundColor: "transparent",
              }}
            >
              SOS
            </button>
          </div>
        </header>

        {/* Scrollable Content Region */}
        <main
          ref={scrollRef}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain relative"
          onClick={() => {
            if (showHabitMenu) setShowHabitMenu(false);
          }}
        >
          {/* ==================== TAB 1: HOME (LONGER, PURPOSEFUL, APPEARANCE HERE) ==================== */}
          {tab === "home" && (
            <div className="flex flex-col pb-8">
              <PathwaysArtwork
                snapshot={snapshot}
                artwork={artwork}
                theme={resolvedTheme}
                habitName={activeHabit.name}
                reversionPulseAt={reversionPulseAt}
              />

              <div className="px-5 space-y-5 -mt-2 relative z-10">
                {/* 1. Hero Metric */}
                <div className="space-y-1">
                  <h2
                    className="text-[30px] leading-[1.1] font-semibold tracking-tight tabular-nums"
                    style={{ fontFamily: "var(--hebb-serif)" }}
                  >
                    {heroTitle}
                  </h2>
                  <p
                    className="text-xs leading-relaxed tabular-nums"
                    style={{ color: "var(--hebb-ink-secondary)" }}
                  >
                    {heroSubtitle}
                  </p>
                </div>

                {showPauseAccessory && (
                  <button
                    type="button"
                    onClick={() => setSosOpen(true)}
                    className="w-full min-h-[44px] px-3.5 rounded-lg border flex items-center justify-between text-xs font-medium"
                    style={{
                      borderColor: "var(--hebb-amber)",
                      backgroundColor: "var(--hebb-surface-recessed)",
                      color: "var(--hebb-amber)",
                    }}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Wind className="w-4 h-4" />
                      Take a 60-second breath
                    </span>
                    <span>Start →</span>
                  </button>
                )}

                {/* 2. Today's Status & Instant Urge Passed Action */}
                <div
                  className="pt-4 border-t flex items-center justify-between gap-3"
                  style={{ borderColor: "var(--hebb-border)" }}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium" style={{ color: "var(--hebb-ink-secondary)" }}>
                      Today
                    </div>
                    <div className="text-sm font-medium mt-0.5 flex items-center gap-2">
                      <span
                        className="inline-block w-2 h-2 rounded-full shrink-0"
                        style={{
                          backgroundColor: dayColor(todayRecord?.band || "clean"),
                        }}
                      />
                      <span className="truncate">
                        {activeHabit.customBandLabels[todayRecord?.band || "clean"]}
                      </span>
                      {(todayRecord?.urgesSurfed ?? 0) > 0 && (
                        <span
                          className="text-xs tabular-nums"
                          style={{ color: "var(--hebb-ink-tertiary)" }}
                        >
                          · {todayRecord?.urgesSurfed} passed
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleUrgePassed}
                    className="min-h-[34px] px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1 shrink-0"
                    style={{
                      borderColor: "var(--hebb-green)",
                      color: "var(--hebb-green)",
                      backgroundColor: "transparent",
                    }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Urge passed
                  </button>
                </div>

                {/* 3. Past 7 Days Strip + Colorblind-Safe Legend */}
                <div
                  className="pt-4 border-t space-y-2.5"
                  style={{ borderColor: "var(--hebb-border)" }}
                >
                  <div
                    className="flex items-center justify-between text-xs"
                    style={{ color: "var(--hebb-ink-secondary)" }}
                  >
                    <span>Past 7 days</span>
                    <span style={{ color: "var(--hebb-ink-tertiary)" }}>
                      Resets {activeHabit.wakeRolloverHour}:00 AM
                    </span>
                  </div>
                  <div className="grid grid-cols-7 gap-1">
                    {last7.length > 0 ? (
                      last7.map((d) => {
                        const shortSleep = (d.sleepHours ?? 7) < 6.0;
                        const isClean = d.band === "clean";
                        const isAmber = d.band === "amber";
                        const isSlip = d.band === "red" || d.band === "red_plus";
                        const filled = isSlip || (isClean && d.urgesSurfed > 0);
                        const dayDesc = `${formatReadableDate(d.logicalDate)} — ${
                          activeHabit.customBandLabels[d.band]
                        }${isClean && d.urgesSurfed > 0 ? " (urge passed)" : ""}${
                          shortSleep ? ", under 6h sleep" : ""
                        }`;
                        return (
                          <button
                            key={d.logicalDate}
                            type="button"
                            onClick={() => setSelectedDayIso(d.logicalDate)}
                            className="min-h-[52px] flex flex-col items-center justify-center gap-1.5 rounded-lg transition-colors hover:bg-black/5"
                            aria-label={dayDesc}
                            title={dayDesc}
                          >
                            <span
                              className="text-xs"
                              style={{ color: "var(--hebb-ink-tertiary)" }}
                            >
                              {weekdayLetter(d.logicalDate)}
                            </span>
                            <span
                              className={
                                isSlip
                                  ? "w-3 h-3 rotate-45 rounded-[2px] border-2"
                                  : isAmber
                                  ? "w-3.5 h-3.5 rounded-full border-2 border-dashed"
                                  : "w-3.5 h-3.5 rounded-full border-2"
                              }
                              style={{
                                borderColor: dayColor(d.band),
                                backgroundColor: filled ? dayColor(d.band) : "transparent",
                              }}
                            />
                            <span
                              className="h-1 w-1 rounded-full"
                              style={{
                                backgroundColor: shortSleep
                                  ? "var(--hebb-amber)"
                                  : "transparent",
                              }}
                            />
                          </button>
                        );
                      })
                    ) : (
                      <div
                        className="col-span-7 py-3 text-xs"
                        style={{ color: "var(--hebb-ink-tertiary)" }}
                      >
                        Tap Log or SOS anytime to begin.
                      </div>
                    )}
                  </div>
                  <div
                    className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] leading-none pt-0.5"
                    style={{ color: "var(--hebb-ink-tertiary)" }}
                  >
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="w-2 h-2 rounded-full border-[1.5px]"
                        style={{ borderColor: "var(--hebb-green)" }}
                      />
                      Clear
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: "var(--hebb-green)" }}
                      />
                      Passed urge
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="w-2 h-2 rounded-full border-[1.5px] border-dashed"
                        style={{ borderColor: "var(--hebb-amber)" }}
                      />
                      Drift
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="w-1.5 h-1.5 rotate-45 rounded-[1px]"
                        style={{ backgroundColor: "var(--hebb-red)" }}
                      />
                      Slip
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: "var(--hebb-amber)" }}
                      />
                      &lt;6h sleep
                    </span>
                  </div>
                </div>

                {/* 4. Structured Editable If-Then Plan */}
                <section
                  className="pt-4 border-t space-y-2.5"
                  style={{ borderColor: "var(--hebb-border)" }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className="text-xs font-medium"
                      style={{ color: "var(--hebb-ink-secondary)" }}
                    >
                      Your plan
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      {!editingPlan && (
                        <button
                          type="button"
                          onClick={() => {
                            setCueDraft(activeHabit.ifCue);
                            setActionDraft(activeHabit.thenAction);
                            setEditingPlan(true);
                          }}
                          className="underline underline-offset-4"
                          style={{ color: "var(--hebb-ink-secondary)" }}
                        >
                          Edit
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setReviewOpen(true)}
                        className="font-medium underline underline-offset-4"
                        style={{ color: "var(--hebb-green)" }}
                      >
                        Weekly review ({reviewsCompleted}/4)
                      </button>
                    </div>
                  </div>

                  {editingPlan ? (
                    <div
                      className="rounded-lg border p-3 space-y-2.5 text-xs"
                      style={{
                        borderColor: "var(--hebb-border)",
                        backgroundColor: "var(--hebb-surface-elevated)",
                      }}
                    >
                      <label className="block space-y-1">
                        <span
                          className="text-[11px] font-semibold uppercase tracking-wide"
                          style={{ color: "var(--hebb-ink-tertiary)" }}
                        >
                          If
                        </span>
                        <input
                          value={cueDraft}
                          onChange={(e) => setCueDraft(e.target.value)}
                          className="w-full min-h-[36px] px-2.5 rounded-lg border text-sm focus:outline-none"
                          style={{
                            borderColor: "var(--hebb-border)",
                            backgroundColor: "var(--hebb-surface-recessed)",
                            color: "var(--hebb-ink)",
                          }}
                        />
                      </label>
                      <label className="block space-y-1">
                        <span
                          className="text-[11px] font-semibold uppercase tracking-wide"
                          style={{ color: "var(--hebb-green)" }}
                        >
                          Then
                        </span>
                        <input
                          value={actionDraft}
                          onChange={(e) => setActionDraft(e.target.value)}
                          className="w-full min-h-[36px] px-2.5 rounded-lg border text-sm focus:outline-none"
                          style={{
                            borderColor: "var(--hebb-border)",
                            backgroundColor: "var(--hebb-surface-recessed)",
                            color: "var(--hebb-ink)",
                          }}
                        />
                      </label>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingPlan(false)}
                          className="min-h-[34px] px-3 rounded-lg border font-medium"
                          style={{ borderColor: "var(--hebb-border)" }}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const nextCue = cueDraft.trim();
                            const nextAct = actionDraft.trim();
                            if (nextCue && nextAct) {
                              setHabits((prev) =>
                                prev.map((h) =>
                                  h.id === activeHabit.id
                                    ? { ...h, ifCue: nextCue, thenAction: nextAct }
                                    : h
                                )
                              );
                              showToast("Plan updated");
                            }
                            setEditingPlan(false);
                          }}
                          className="min-h-[34px] px-3 rounded-lg font-semibold"
                          style={{
                            backgroundColor: "var(--hebb-green)",
                            color: "var(--hebb-surface-elevated)",
                          }}
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      className="rounded-lg border divide-y text-sm"
                      style={{
                        borderColor: "var(--hebb-border)",
                        backgroundColor: "var(--hebb-surface-elevated)",
                      }}
                    >
                      <div className="px-3.5 py-2.5 flex items-baseline gap-2.5">
                        <span
                          className="text-[11px] font-semibold uppercase tracking-wide w-9 shrink-0"
                          style={{ color: "var(--hebb-ink-tertiary)" }}
                        >
                          If
                        </span>
                        <span className="leading-snug">{activeHabit.ifCue}</span>
                      </div>
                      <div
                        className="px-3.5 py-2.5 flex items-baseline gap-2.5"
                        style={{ borderColor: "var(--hebb-border)" }}
                      >
                        <span
                          className="text-[11px] font-semibold uppercase tracking-wide w-9 shrink-0"
                          style={{ color: "var(--hebb-green)" }}
                        >
                          Then
                        </span>
                        <span className="leading-snug">{activeHabit.thenAction}</span>
                      </div>
                    </div>
                  )}
                </section>

                {/* 5. Scoped Protection / Safeguards */}
                <div
                  className="pt-4 border-t flex items-center justify-between gap-3"
                  style={{ borderColor: "var(--hebb-border)" }}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-sm font-medium">
                      <ShieldCheck
                        className="w-4 h-4 shrink-0"
                        style={{ color: "var(--hebb-green)" }}
                      />
                      <span className="truncate">{protectionSummary.title}</span>
                    </div>
                    <p
                      className="text-xs mt-0.5 truncate"
                      style={{ color: "var(--hebb-ink-secondary)" }}
                    >
                      {protectionSummary.detail}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setProtectionOpen(true)}
                    className="min-h-[34px] px-3 rounded-lg border text-xs font-medium shrink-0"
                    style={{
                      borderColor: "var(--hebb-border)",
                      color: "var(--hebb-ink)",
                    }}
                  >
                    Manage
                  </button>
                </div>

                {/* 6. Scene & Appearance (Moved directly onto Home! Concise 5-7 word labels) */}
                <section
                  className="pt-4 border-t space-y-3"
                  style={{ borderColor: "var(--hebb-border)" }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3
                      className="text-xs font-medium"
                      style={{ color: "var(--hebb-ink-secondary)" }}
                    >
                      Scene &amp; appearance
                    </h3>
                  </div>

                  {/* 3-way System | Light | Dark */}
                  <div
                    className="grid grid-cols-3 p-0.5 rounded-lg border text-xs"
                    style={{
                      borderColor: "var(--hebb-border)",
                      backgroundColor: "var(--hebb-surface-recessed)",
                    }}
                    role="group"
                    aria-label="Theme preference"
                  >
                    {(
                      [
                        ["system", "System"],
                        ["light", "Light"],
                        ["dark", "Dark"],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={themePref === id}
                        onClick={() => setThemePref(id)}
                        className="min-h-[32px] rounded-md font-medium transition-colors"
                        style={{
                          backgroundColor:
                            themePref === id ? "var(--hebb-surface-elevated)" : "transparent",
                          color:
                            themePref === id ? "var(--hebb-ink)" : "var(--hebb-ink-secondary)",
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Concise 3-row radio list (NO "Calming" / "Futuristic" labels) */}
                  <fieldset>
                    <div
                      className="divide-y rounded-lg border overflow-hidden"
                      style={{
                        borderColor: "var(--hebb-border)",
                        backgroundColor: "var(--hebb-surface-elevated)",
                      }}
                    >
                      {ARTWORK_STYLES.map((item) => {
                        const active = item.id === artwork;
                        return (
                          <label
                            key={item.id}
                            className="flex items-center gap-3 px-3 py-2.5 cursor-pointer select-none"
                            style={{
                              borderColor: "var(--hebb-border)",
                              backgroundColor: active
                                ? "var(--hebb-surface-recessed)"
                                : "transparent",
                            }}
                          >
                            <input
                              type="radio"
                              name="home-scene"
                              value={item.id}
                              checked={active}
                              onChange={() => setArtwork(item.id)}
                              className="w-4 h-4 shrink-0 accent-emerald-700"
                            />
                            <span className="flex-1 min-w-0">
                              <span className="block text-sm font-medium leading-tight">
                                {item.name}
                              </span>
                              <span
                                className="block text-xs leading-snug mt-0.5"
                                style={{ color: "var(--hebb-ink-secondary)" }}
                              >
                                {item.desc}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                </section>

                {/* 7. Next Milestone + Honest AI Coming Soon Row */}
                <section
                  className="pt-4 border-t space-y-3"
                  style={{ borderColor: "var(--hebb-border)" }}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span style={{ color: "var(--hebb-ink-secondary)" }}>
                        Next milestone: {nextMilestone} days clear
                      </span>
                      <span style={{ color: "var(--hebb-ink-tertiary)" }}>
                        {daysToMilestone === 0 ? "Reached" : `${daysToMilestone}d away`}
                      </span>
                    </div>
                    <div
                      className="h-1.5 w-full rounded-full overflow-hidden"
                      style={{ backgroundColor: "var(--hebb-surface-recessed)" }}
                    >
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${milestonePct}%`,
                          backgroundColor: "var(--hebb-green)",
                        }}
                      />
                    </div>
                  </div>

                  <div
                    className="rounded-lg border px-3.5 py-2.5 flex items-center justify-between text-xs"
                    style={{
                      borderColor: "var(--hebb-border)",
                      backgroundColor: "var(--hebb-surface-elevated)",
                    }}
                  >
                    <span style={{ color: "var(--hebb-ink-secondary)" }}>AI coaching</span>
                    <span
                      className="px-1.5 py-0.5 rounded border text-[10px] font-medium"
                      style={{
                        borderColor: "var(--hebb-border)",
                        color: "var(--hebb-ink-tertiary)",
                      }}
                    >
                      Coming soon
                    </span>
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* ==================== TAB 2: INSIGHTS ==================== */}
          {tab === "insights" && (
            <div className="px-5 pt-4 pb-6 space-y-5">
              <p className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                {activeHabit.name} · {effectiveRecords.length} days tracked
              </p>

              {/* Key Metrics Row */}
              <div
                className="grid grid-cols-3 gap-3 py-3.5 border-y tabular-nums"
                style={{ borderColor: "var(--hebb-border)" }}
              >
                <div>
                  <div className="text-xl font-semibold" style={{ color: "var(--hebb-green)" }}>
                    {snapshot.percentDaysClean}%
                  </div>
                  <div className="text-xs mt-0.5" style={{ color: "var(--hebb-ink-secondary)" }}>
                    Clear days
                  </div>
                </div>
                {activeHabit.domain === "behavioral" ? (
                  <>
                    <div>
                      <div className="text-xl font-semibold">{snapshot.shieldDeflects}</div>
                      <div className="text-xs mt-0.5" style={{ color: "var(--hebb-ink-secondary)" }}>
                        Deflections
                      </div>
                    </div>
                    <div>
                      <div className="text-xl font-semibold">
                        {snapshot.defendedCount + snapshot.surfedCount}
                      </div>
                      <div className="text-xs mt-0.5" style={{ color: "var(--hebb-ink-secondary)" }}>
                        Resisted
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <div className="text-xl font-semibold" style={{ color: "var(--hebb-green)" }}>
                        ${substanceStats?.saved ?? 0}
                      </div>
                      <div className="text-xs mt-0.5" style={{ color: "var(--hebb-ink-secondary)" }}>
                        Saved
                      </div>
                    </div>
                    <div>
                      <div className="text-xl font-semibold">
                        {activeHabit.id === "alcohol"
                          ? substanceStats?.kcal ?? 0
                          : substanceStats?.unitsAvoided ?? 0}
                      </div>
                      <div className="text-xs mt-0.5" style={{ color: "var(--hebb-ink-secondary)" }}>
                        {activeHabit.id === "alcohol" ? "kcal saved" : "Units kept"}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Compact 7×12 Horizontal Calendar Rhythm */}
              <section className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <h2
                    className="text-base font-semibold tracking-tight"
                    style={{ fontFamily: "var(--hebb-serif)" }}
                  >
                    12-week rhythm
                  </h2>
                  <span className="text-xs" style={{ color: "var(--hebb-ink-tertiary)" }}>
                    Tap any day
                  </span>
                </div>

                <div className="flex gap-1.5 items-start">
                  <div
                    className="grid grid-rows-7 gap-[3px] pt-[16px] text-[10px] leading-none shrink-0 w-3.5 text-center"
                    style={{ color: "var(--hebb-ink-tertiary)" }}
                    aria-hidden="true"
                  >
                    <span className="h-[13px] flex items-center justify-center" />
                    <span className="h-[13px] flex items-center justify-center">M</span>
                    <span className="h-[13px] flex items-center justify-center" />
                    <span className="h-[13px] flex items-center justify-center">W</span>
                    <span className="h-[13px] flex items-center justify-center" />
                    <span className="h-[13px] flex items-center justify-center">F</span>
                    <span className="h-[13px] flex items-center justify-center" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div
                      className="grid grid-cols-12 gap-[3px] mb-1 text-[10px] leading-none"
                      style={{ color: "var(--hebb-ink-tertiary)" }}
                    >
                      {calendarWeeks.labels.map((lbl, idx) => (
                        <span key={idx} className="truncate">
                          {lbl}
                        </span>
                      ))}
                    </div>
                    <div className="grid grid-cols-12 gap-[3px]">
                      {calendarWeeks.weeks.map((week, wi) => (
                        <div key={wi} className="grid grid-rows-7 gap-[3px]">
                          {week.map((d, di) => {
                            if (!d) {
                              return (
                                <span
                                  key={`pad-${wi}-${di}`}
                                  className="h-[13px] w-full rounded-[3px]"
                                  style={{
                                    backgroundColor: "var(--hebb-surface-recessed)",
                                    opacity: 0.45,
                                  }}
                                  aria-hidden="true"
                                />
                              );
                            }
                            const cellDesc = `${formatReadableDate(d.logicalDate)} — ${
                              activeHabit.customBandLabels[d.band]
                            }${d.band === "clean" && d.urgesSurfed > 0 ? " (urge passed)" : ""}`;
                            return (
                              <button
                                key={d.logicalDate}
                                type="button"
                                onClick={() => setSelectedDayIso(d.logicalDate)}
                                aria-label={cellDesc}
                                title={cellDesc}
                                className="h-[13px] w-full rounded-[3px] transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/70"
                                style={{
                                  backgroundColor: dayColor(d.band),
                                  opacity:
                                    d.band === "clean"
                                      ? d.urgesSurfed > 0
                                        ? 0.92
                                        : 0.25
                                      : 0.92,
                                }}
                              />
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div
                  className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] leading-none pt-0.5"
                  style={{ color: "var(--hebb-ink-tertiary)" }}
                >
                  <span className="inline-flex items-center gap-1">
                    <span
                      className="w-2 h-2 rounded-[2px]"
                      style={{ backgroundColor: "var(--hebb-green)", opacity: 0.25 }}
                    />
                    Clear
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span
                      className="w-2 h-2 rounded-[2px]"
                      style={{ backgroundColor: "var(--hebb-green)", opacity: 0.92 }}
                    />
                    Urge passed
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span
                      className="w-2 h-2 rounded-[2px]"
                      style={{ backgroundColor: "var(--hebb-amber)", opacity: 0.92 }}
                    />
                    Drift
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span
                      className="w-2 h-2 rounded-[2px]"
                      style={{ backgroundColor: "var(--hebb-red)", opacity: 0.92 }}
                    />
                    Slip
                  </span>
                </div>
              </section>

              {/* Continuity by Level */}
              <section
                className="pt-4 border-t space-y-2.5"
                style={{ borderColor: "var(--hebb-border)" }}
              >
                <h2
                  className="text-base font-semibold tracking-tight"
                  style={{ fontFamily: "var(--hebb-serif)" }}
                >
                  Continuity by level
                </h2>
                <div className="space-y-2.5">
                  {(snapshot.continuity.portedLevels
                    ? snapshot.continuity.portedLevels.map((lvl) => ({
                        label: lvl.label,
                        days: lvl.daysClear,
                        color:
                          lvl.level === 1
                            ? "var(--hebb-amber)"
                            : lvl.level >= 4
                            ? "var(--hebb-red-plus)"
                            : "var(--hebb-red)",
                      }))
                    : [
                        {
                          label: activeHabit.customBandLabels.amber,
                          days: snapshot.continuity.driftDays,
                          color: "var(--hebb-amber)",
                        },
                        {
                          label: activeHabit.customBandLabels.red,
                          days: snapshot.continuity.slipDays,
                          color: "var(--hebb-red)",
                        },
                        ...(activeHabit.bandCount === 4
                          ? [
                              {
                                label: activeHabit.customBandLabels.red_plus,
                                days: snapshot.continuity.escalatedDays,
                                color: "var(--hebb-red-plus)",
                              },
                            ]
                          : []),
                      ]
                  ).map((row) => {
                    const maxDays = Math.max(1, effectiveRecords.length);
                    const pct = Math.min(100, Math.round((row.days / maxDays) * 100));
                    return (
                      <div key={row.label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium">{row.label}</span>
                          <span
                            className="tabular-nums"
                            style={{ color: "var(--hebb-ink-secondary)" }}
                          >
                            {row.days} {row.days === 1 ? "day" : "days"} clear
                          </span>
                        </div>
                        <div
                          className="h-1.5 w-full rounded-full overflow-hidden"
                          style={{ backgroundColor: "var(--hebb-surface-recessed)" }}
                        >
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${pct}%`, backgroundColor: row.color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 24-Hour Vulnerable Hours + Real Checkbox Filter */}
              <section
                className="pt-4 border-t space-y-2.5"
                style={{ borderColor: "var(--hebb-border)" }}
              >
                <div className="flex items-center justify-between gap-2">
                  <h2
                    className="text-base font-semibold tracking-tight"
                    style={{ fontFamily: "var(--hebb-serif)" }}
                  >
                    Vulnerable hours
                  </h2>
                  <label
                    className="inline-flex items-center gap-1.5 text-xs cursor-pointer select-none"
                    style={{
                      color: sleepFilterShort
                        ? "var(--hebb-amber)"
                        : "var(--hebb-ink-secondary)",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={sleepFilterShort}
                      onChange={(e) => setSleepFilterShort(e.target.checked)}
                      className="w-3.5 h-3.5 accent-amber-600"
                    />
                    <span>Only &lt;6h sleep</span>
                  </label>
                </div>
                <div className="flex items-end gap-[2px] h-14">
                  {insightsAnalytics.bins.map((cnt, h) => {
                    const pct = Math.max(
                      cnt > 0 ? 22 : 6,
                      (cnt / insightsAnalytics.maxBin) * 100
                    );
                    return (
                      <div key={h} className="flex-1 h-full flex items-end">
                        <div
                          className="w-full rounded-t-[2px]"
                          style={{
                            height: `${pct}%`,
                            backgroundColor:
                              cnt === 0
                                ? "var(--hebb-surface-recessed)"
                                : h >= 22 || h < 3
                                ? "var(--hebb-amber)"
                                : "var(--hebb-slate)",
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
                <div
                  className="flex justify-between text-[11px] tabular-nums"
                  style={{ color: "var(--hebb-ink-tertiary)" }}
                >
                  <span>12 AM</span>
                  <span>6 AM</span>
                  <span>12 PM</span>
                  <span>6 PM</span>
                  <span>11 PM</span>
                </div>
              </section>

              {/* Top Triggers */}
              <section
                className="pt-4 border-t space-y-2.5"
                style={{ borderColor: "var(--hebb-border)" }}
              >
                <h2
                  className="text-base font-semibold tracking-tight"
                  style={{ fontFamily: "var(--hebb-serif)" }}
                >
                  Top triggers
                </h2>
                {insightsAnalytics.topTriggers.length > 0 ? (
                  <div className="space-y-2">
                    {insightsAnalytics.topTriggers.map(([name, count]) => {
                      const pct = Math.round((count / insightsAnalytics.maxTrigger) * 100);
                      return (
                        <div key={name} className="space-y-1 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-medium">{name}</span>
                            <span
                              className="tabular-nums"
                              style={{ color: "var(--hebb-ink-secondary)" }}
                            >
                              {count}
                            </span>
                          </div>
                          <div
                            className="h-1.5 w-full rounded-full overflow-hidden"
                            style={{ backgroundColor: "var(--hebb-surface-recessed)" }}
                          >
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${pct}%`, backgroundColor: "var(--hebb-slate)" }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs" style={{ color: "var(--hebb-ink-tertiary)" }}>
                    No triggers tagged yet.
                  </p>
                )}
              </section>

              {/* Honest AI Pattern Summary — Coming Soon */}
              <section
                className="pt-4 border-t space-y-1.5"
                style={{ borderColor: "var(--hebb-border)" }}
              >
                <div className="flex items-center justify-between">
                  <h3
                    className="text-base font-semibold tracking-tight"
                    style={{ fontFamily: "var(--hebb-serif)" }}
                  >
                    AI pattern summary
                  </h3>
                  <span
                    className="px-1.5 py-0.5 rounded border text-[10px] font-medium"
                    style={{
                      borderColor: "var(--hebb-border)",
                      color: "var(--hebb-ink-tertiary)",
                    }}
                  >
                    Coming soon
                  </span>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: "var(--hebb-ink-secondary)" }}>
                  Weekly trigger notes arrive once AI launches.
                </p>
              </section>
            </div>
          )}

          {/* ==================== TAB 3: RESEARCH ==================== */}
          {tab === "research" && (
            <div className="px-5 pt-4 pb-6 space-y-5">
              <p className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                {activeHabit.name} · {habitScopedStudies.length} peer-reviewed studies
              </p>

              <BrainAtlasSvg
                habit={activeHabit}
                onOpenStudy={(id) => {
                  setResearchTopic("All");
                  setHighlightedStudyId(id);
                }}
              />

              {/* Crisp rectangular segmented topic filter */}
              <div
                className="grid grid-cols-5 p-0.5 rounded-lg border text-xs"
                style={{
                  borderColor: "var(--hebb-border)",
                  backgroundColor: "var(--hebb-surface-recessed)",
                }}
                role="group"
                aria-label="Filter studies by topic"
              >
                {(["All", "Urges", "Sleep", "Habits", "Ethics"] as const).map((tp) => {
                  const active = researchTopic === tp;
                  return (
                    <button
                      key={tp}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setResearchTopic(tp);
                        setHighlightedStudyId(null);
                      }}
                      className="min-h-[32px] rounded-md font-medium truncate transition-colors"
                      style={{
                        backgroundColor: active ? "var(--hebb-surface-elevated)" : "transparent",
                        color: active ? "var(--hebb-ink)" : "var(--hebb-ink-secondary)",
                      }}
                    >
                      {tp}
                    </button>
                  );
                })}
              </div>

              <div className="divide-y border-t" style={{ borderColor: "var(--hebb-border)" }}>
                {filteredStudies.map((s) => {
                  const hl = highlightedStudyId === s.id;
                  return (
                    <article
                      key={s.id}
                      id={`study-${s.id}`}
                      className="py-4 space-y-1.5 transition-colors"
                      style={{
                        borderColor: "var(--hebb-border)",
                        backgroundColor: hl ? "var(--hebb-surface-recessed)" : "transparent",
                        marginLeft: hl ? "-12px" : 0,
                        marginRight: hl ? "-12px" : 0,
                        paddingLeft: hl ? "12px" : 0,
                        paddingRight: hl ? "12px" : 0,
                        borderRadius: hl ? "8px" : 0,
                      }}
                    >
                      <div
                        className="flex items-center justify-between gap-2 text-xs"
                        style={{ color: "var(--hebb-ink-tertiary)" }}
                      >
                        <span>{s.topic}</span>
                        <span className="tabular-nums">{s.identifier}</span>
                      </div>
                      <h3 className="text-sm font-semibold leading-snug">
                        {s.authors} ({s.year})
                      </h3>
                      <p className="text-xs leading-relaxed" style={{ color: "var(--hebb-ink-secondary)" }}>
                        {s.finding}
                      </p>
                      <p className="text-xs" style={{ color: "var(--hebb-green)" }}>
                        {s.mapping}
                      </p>
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium underline underline-offset-2 pt-0.5"
                        style={{ color: "var(--hebb-slate)" }}
                      >
                        Read source <ExternalLink className="w-3 h-3" />
                      </a>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== TAB 4: DEDICATED SETTINGS TAB ==================== */}
          {tab === "settings" && (
            <SettingsTabView
              habit={activeHabit}
              scenario={scenario}
              hasLiveData={Boolean(sourceIncidents && sourceIncidents.length > 0)}
              useLiveData={useLiveData}
              isPlusSubscribed={isPlusSubscribed}
              reviewsCompleted={reviewsCompleted}
              storeDiaryNotes={storeDiaryNotes}
              crashDiagnostics={crashDiagnostics}
              remindWeeklyReview={remindWeeklyReview}
              stealthNotifications={stealthNotifications}
              remindEveningCheckIn={remindEveningCheckIn}
              onUpdateRolloverHour={(hour) =>
                setHabits((prev) =>
                  prev.map((h) =>
                    h.id === activeHabit.id ? { ...h, wakeRolloverHour: hour } : h
                  )
                )
              }
              onUpdateBandCount={(bandCount) => {
                setHabits((prev) =>
                  prev.map((h) => (h.id === activeHabit.id ? { ...h, bandCount } : h))
                );
                showToast(`Set to ${bandCount} tiers`);
              }}
              onUpdateLabels={(customBandLabels) =>
                setHabits((prev) =>
                  prev.map((h) =>
                    h.id === activeHabit.id ? { ...h, customBandLabels } : h
                  )
                )
              }
              onToggleStoreDiary={(v) => {
                setStoreDiaryNotes(v);
                showToast(v ? "Diary storage enabled" : "Diary storage paused");
              }}
              onToggleCrashDiagnostics={(v) => {
                setCrashDiagnostics(v);
                showToast(v ? "Diagnostics enabled" : "Diagnostics off");
              }}
              onToggleReminder={(key, v) => {
                if (key === "weekly") setRemindWeeklyReview(v);
                if (key === "stealth") setStealthNotifications(v);
                if (key === "evening") setRemindEveningCheckIn(v);
                showToast("Reminder preference saved");
              }}
              onTogglePlus={() => {
                const prev = isPlusSubscribed;
                setIsPlusSubscribed(!prev);
                showToast(
                  !prev ? "Hebb Plus trial started (demo)" : "Hebb Plus canceled (demo)",
                  () => setIsPlusSubscribed(prev)
                );
              }}
              onRestorePurchases={() => showToast("No prior purchases found (demo)")}
              onExportJson={handleExportJson}
              onExportCsv={handleExportCsv}
              onClearDiaryNotesOnly={handleClearDiaryNotesOnly}
              onDeleteAccount={handleDeleteAccount}
              onPasswordUpdated={(msg) => showToast(msg)}
              onSignOutAllDevices={() => showToast("All demo sessions signed out")}
              onSelectScenario={applyScenario}
              onToggleLiveData={() => setUseLiveData((v) => !v)}
              onOpenOnboarding={() => setOnboardingOpen(true)}
              onSwitchToClassic={onSwitchToClassic}
            />
          )}
        </main>

        {/* Floating Undo Toast */}
        {undoState && (
          <div className="px-4 pb-2 pt-1 shrink-0 z-30">
            <div
              className="w-full min-h-[40px] px-3.5 rounded-lg flex items-center justify-between gap-3 text-xs shadow-lg"
              style={{
                backgroundColor: "var(--hebb-ink)",
                color: "var(--hebb-surface-elevated)",
              }}
              role="status"
            >
              <span className="truncate">{undoState.message}</span>
              <button
                type="button"
                onClick={() => {
                  const fn = undoState.restore;
                  setUndoState(null);
                  if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
                  fn();
                }}
                className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 shrink-0"
              >
                <Undo2 className="w-3.5 h-3.5" />
                Undo
              </button>
            </div>
          </div>
        )}

        {/* Uniform 4-Tab Bottom Navigation Bar (Home | Insights | Research | Settings) */}
        <footer
          className="shrink-0 border-t px-2 py-1.5 z-20"
          style={{
            borderColor: "var(--hebb-border)",
            backgroundColor: "var(--hebb-surface-elevated)",
          }}
        >
          <nav className="grid grid-cols-4 gap-0.5" aria-label="Primary navigation">
            {(
              [
                ["home", "Home", Home],
                ["insights", "Insights", BarChart3],
                ["research", "Research", BookOpen],
                ["settings", "Settings", Settings],
              ] as const
            ).map(([id, label, Icon]) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  aria-current={active ? "page" : undefined}
                  className="min-h-[46px] flex flex-col items-center justify-center gap-0.5 rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/60"
                  style={{
                    color: active ? "var(--hebb-green)" : "var(--hebb-ink-secondary)",
                    backgroundColor: active ? "var(--hebb-surface-recessed)" : "transparent",
                    fontWeight: active ? 600 : 400,
                  }}
                >
                  <Icon className="w-[18px] h-[18px]" />
                  <span className="text-[11px] leading-none">{label}</span>
                </button>
              );
            })}
          </nav>
        </footer>

        {/* Sheets & Overlays */}
        <QuickLogSheet
          open={logOpen}
          habit={activeHabit}
          todayCurrentBand={todayRecord?.band || "clean"}
          yesterdayCurrentBand={yesterdayRecord?.band || "clean"}
          onClose={() => setLogOpen(false)}
          onSave={handleSaveEntry}
        />
        <DayDetailSheet
          record={selectedRecord}
          habit={activeHabit}
          onClose={() => setSelectedDayIso(null)}
          onUpdateDay={handleUpdateDay}
          onClearDay={handleClearDay}
        />
        <SomaticSosModal
          open={sosOpen}
          habit={activeHabit}
          onClose={() => setSosOpen(false)}
          onUrgePassed={handleUrgePassed}
          onOpenLog={() => setLogOpen(true)}
        />
        <HabitProtectionSheet
          open={protectionOpen}
          habit={activeHabit}
          config={activeProtection}
          isPlus={isPlusSubscribed}
          onUpdateConfig={handleUpdateProtection}
          onPreviewShield={() => setShieldPreviewOpen(true)}
          onClose={() => setProtectionOpen(false)}
        />
        <WeeklyReviewSheet
          open={reviewOpen}
          habit={activeHabit}
          reviewsCompleted={reviewsCompleted}
          onClose={() => setReviewOpen(false)}
          onComplete={(cue, action) => {
            const prev = habits;
            const prevRev = reviewsCompleted;
            setHabits((list) =>
              list.map((h) =>
                h.id === activeHabit.id ? { ...h, ifCue: cue, thenAction: action } : h
              )
            );
            setReviewsCompleted((c) => Math.min(4, c + 1));
            showToast("Weekly review saved", () => {
              setHabits(prev);
              setReviewsCompleted(prevRev);
            });
          }}
        />
        <OnboardingSheet
          open={onboardingOpen}
          onClose={() => setOnboardingOpen(false)}
          onComplete={({ habitId, rolloverHour, startPlus }) => {
            setActiveHabitId(habitId);
            setHabits((prev) =>
              prev.map((h) =>
                h.id === habitId ? { ...h, wakeRolloverHour: rolloverHour } : h
              )
            );
            if (startPlus) {
              setIsPlusSubscribed(true);
              showToast("Setup complete · Plus trial active (demo)");
            } else {
              showToast("Setup complete");
            }
            setTab("home");
          }}
        />
        <SafariShieldPreview
          open={shieldPreviewOpen}
          habit={activeHabit}
          onClose={() => setShieldPreviewOpen(false)}
          onPauseAndBreathe={() => setSosOpen(true)}
        />
      </div>
    </div>
  );
}
