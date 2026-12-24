"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import type { DashboardIncident } from "@/app/actions/incidents";
import {
  createInitialHabits,
  RESEARCH_STUDIES,
} from "@/lib/hebb/data";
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
  SettingsSheet,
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
import { SomaticSosModal } from "./SomaticSosModal";

type ActiveTab = "home" | "insights" | "research";

interface HebbDemoShellProps {
  onSwitchToClassic: () => void;
  sourceIncidents?: DashboardIncident[];
  classicLabel?: string;
}

interface UndoState {
  message: string;
  restore: () => void;
}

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

function formatHourShort(h: number): string {
  const norm = ((h % 24) + 24) % 24;
  if (norm === 0) return "12 AM";
  if (norm < 12) return `${norm} AM`;
  if (norm === 12) return "12 PM";
  return `${norm - 12} PM`;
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

export function HebbDemoShell({
  onSwitchToClassic,
  sourceIncidents,
  classicLabel = "Classic Trajectory",
}: HebbDemoShellProps) {
  const [mounted, setMounted] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [artwork, setArtwork] = useState<ArtworkStyle>("valley_path");
  const [tab, setTab] = useState<ActiveTab>("home");

  const [habits, setHabits] = useState<HabitTrack[]>(() => createInitialHabits());
  const [activeHabitId, setActiveHabitId] = useState("pornography");
  const [showHabitMenu, setShowHabitMenu] = useState(false);

  const [protections, setProtections] = useState<Record<string, HabitProtectionConfig>>(() =>
    createInitialProtections()
  );
  const [isPlusSubscribed, setIsPlusSubscribed] = useState(false);

  const [scenario, setScenario] = useState<ScenarioPreset>("realistic_90d");
  const [useLiveData, setUseLiveData] = useState(
    Boolean(sourceIncidents && sourceIncidents.length > 0)
  );

  // Sheets & modals
  const [logOpen, setLogOpen] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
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

  // Undo toast (UX Principle 5: User Control)
  const [undoState, setUndoState] = useState<UndoState | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scrollRef = useRef<HTMLElement | null>(null);

  // Restore persisted theme/artwork/habit/plus across Classic <-> New UI switches
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("hebb_theme");
      if (savedTheme === "dark" || savedTheme === "light") setTheme(savedTheme);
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
      localStorage.setItem("hebb_theme", theme);
      localStorage.setItem("hebb_artwork", artwork);
      localStorage.setItem("hebb_active_habit", activeHabitId);
      localStorage.setItem("hebb_plus_active", String(isPlusSubscribed));
    } catch {
      // ignore storage errors
    }
  }, [mounted, theme, artwork, activeHabitId, isPlusSubscribed]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0 });
    }
    setShowHabitMenu(false);
  }, [tab]);

  // Smooth-scroll to highlighted study inside Research after Brain Atlas click
  useEffect(() => {
    if (tab !== "research" || !highlightedStudyId) return;
    const id = setTimeout(() => {
      document
        .getElementById(`study-${highlightedStudyId}`)
        ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 60);
    return () => clearTimeout(id);
  }, [tab, highlightedStudyId, researchTopic]);

  // Close any open sheet, modal, or dropdown with Escape (keyboard accessibility)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (showHabitMenu) setShowHabitMenu(false);
      else if (shieldPreviewOpen) setShieldPreviewOpen(false);
      else if (onboardingOpen) setOnboardingOpen(false);
      else if (reviewOpen) setReviewOpen(false);
      else if (protectionOpen) setProtectionOpen(false);
      else if (settingsOpen) setSettingsOpen(false);
      else if (sosOpen) setSosOpen(false);
      else if (logOpen) setLogOpen(false);
      else if (selectedDayIso) setSelectedDayIso(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    showHabitMenu,
    shieldPreviewOpen,
    onboardingOpen,
    reviewOpen,
    protectionOpen,
    settingsOpen,
    sosOpen,
    logOpen,
    selectedDayIso,
  ]);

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
      prev.map((h) =>
        h.id === activeHabit.id ? { ...h, records: nextRecords } : h
      )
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
  }) => {
    const prevHabits = habits;
    const prevLive = useLiveData;
    const today = isoDateOffset(0);
    setUseLiveData(false);
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== activeHabit.id) return h;
        const idx = h.records.findIndex((r) => r.logicalDate === today);
        const updatedRecord: HebbDayRecord = {
          logicalDate: today,
          band: entry.band,
          defended: entry.defended,
          urgesSurfed: idx >= 0 ? h.records[idx].urgesSurfed : 0,
          triggers: entry.triggers,
          units: entry.units,
          sleepHours: idx >= 0 ? h.records[idx].sleepHours : 6.4,
          hourLogged: new Date().getHours(),
          diaryNote:
            entry.diaryNote ?? (idx >= 0 ? h.records[idx].diaryNote : undefined),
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

  const handleUpdateProtection = (
    next: HabitProtectionConfig,
    toastMsg?: string
  ) => {
    const prev = protections[activeHabit.id];
    setProtections((map) => ({ ...map, [activeHabit.id]: next }));
    if (toastMsg) {
      showToast(toastMsg, () =>
        setProtections((map) => ({ ...map, [activeHabit.id]: prev }))
      );
    }
  };

  const handleExportData = () => {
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

  const handleDeleteAccount = () => {
    setHabits((prev) => prev.map((h) => ({ ...h, records: [] })));
    setProtections(createInitialProtections());
    setIsPlusSubscribed(false);
    setReviewsCompleted(0);
    setUseLiveData(false);
    setSelectedDayIso(null);
    try {
      localStorage.removeItem("hebb_theme");
      localStorage.removeItem("hebb_artwork");
      localStorage.removeItem("hebb_active_habit");
      localStorage.removeItem("hebb_plus_active");
    } catch {
      // ignore storage errors
    }
    showToast("All sandbox data deleted");
  };

  // Plain-English, honest hero headline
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
      ? `Resets ${activeHabit.wakeRolloverHour}:00 AM · zero data logged yet`
      : `${snapshot.percentDaysClean}% clear · ${snapshot.defendedCount} caught early · ${snapshot.surfedCount} urges passed`;

  const last7 = effectiveRecords.slice(-7);
  const showPauseAccessory =
    snapshot.lastBand === "amber" || snapshot.lastBand === "red_plus";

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

  // Diurnal 24h bins + dynamic top triggers + dynamic weekly summary (strictly per-addiction!)
  const insightsAnalytics = useMemo(() => {
    const bins = new Array(24).fill(0);
    const triggerCounts = new Map<string, number>();
    let slipsTotal = 0;
    let shortSleepSlips = 0;
    let lateNightSlips = 0;
    let earlyCatches = 0;

    for (const r of effectiveRecords) {
      if (r.band === "clean") continue;
      slipsTotal += 1;
      if (r.defended) earlyCatches += 1;
      const isShortSleep = (r.sleepHours ?? 7.5) < 6.0;
      if (isShortSleep) shortSleepSlips += 1;
      const hr = r.hourLogged ?? 23;
      if (hr >= 22 || hr < 3) lateNightSlips += 1;
      if (!sleepFilterShort || isShortSleep) {
        bins[hr] += 1;
      }
      for (const t of r.triggers) {
        triggerCounts.set(t, (triggerCounts.get(t) || 0) + 1);
      }
    }

    const maxBin = Math.max(1, ...bins);
    let peakHour = 23;
    let peakCount = 0;
    for (let h = 0; h < 24; h++) {
      if (bins[h] > peakCount) {
        peakCount = bins[h];
        peakHour = h;
      }
    }

    const topTriggers = Array.from(triggerCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    const maxTrigger = topTriggers[0]?.[1] || 1;

    const shortSleepPct =
      slipsTotal > 0 ? Math.round((shortSleepSlips / slipsTotal) * 100) : 0;
    const latePct =
      slipsTotal > 0 ? Math.round((lateNightSlips / slipsTotal) * 100) : 0;

    let summaryText: string;
    if (effectiveRecords.length === 0) {
      summaryText = `No entries logged yet for ${activeHabit.name}. Your timing summary appears after a few check-ins.`;
    } else if (slipsTotal === 0) {
      summaryText = `Every tracked day for ${activeHabit.name} stayed clear (${snapshot.surfedCount} urges passed). Keep your If-Then cue handy during tired evenings.`;
    } else {
      const windowNote =
        latePct >= 50
          ? `${latePct}% of entries clustered late night around ${formatHourShort(peakHour)}`
          : `peak activity fell around ${formatHourShort(peakHour)}`;
      summaryText = `For ${activeHabit.name}, ${windowNote}, with ${shortSleepPct}% following under 6 hours of sleep. ${earlyCatches} ${
        earlyCatches === 1 ? "entry was" : "entries were"
      } caught early.`;
    }

    return {
      bins,
      maxBin,
      topTriggers,
      maxTrigger,
      summaryText,
    };
  }, [effectiveRecords, sleepFilterShort, activeHabit.name, snapshot.surfedCount]);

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

  // Scoped protection summary label for Home tab
  const protectionSummary = useMemo(() => {
    if (activeHabit.id === "pornography") {
      return {
        title: "Pornography shield",
        detail: activeProtection.strictLockHours
          ? `Locked ${activeProtection.strictLockHours}h · adult filter on`
          : activeProtection.adultFilterOn
          ? `Adult filter on · ${activeProtection.customDomains.length} custom sites`
          : "Adult filter paused",
      };
    }
    if (activeHabit.id === "gambling") {
      return {
        title: "Gambling shield",
        detail: activeProtection.strictLockHours
          ? `Locked ${activeProtection.strictLockHours}h · Top 35 active`
          : activeProtection.gamblingPackOn
          ? `Top 35 sites on · ${activeProtection.customDomains.length} custom`
          : "Gambling pack paused",
      };
    }
    if (activeHabit.id === "alcohol") {
      return {
        title: "Alcohol safeguards",
        detail: activeProtection.strictLockHours
          ? `24h alcohol-free lock active`
          : `≤${activeProtection.dailyUnitCap} drinks/day${
              activeProtection.delayOrReminderOn ? " · 6 PM reminder" : ""
            }`,
      };
    }
    return {
      title: "Nicotine safeguards",
      detail: activeProtection.strictLockHours
        ? `24h nicotine-free lock active`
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

  const pageTitle = tab === "home" ? "Home" : tab === "insights" ? "Insights" : "Research";
  const themeClass = theme === "light" ? "hebb-light" : "hebb-dark";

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
          className="px-3 py-1.5 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 transition-opacity hover:opacity-85"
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
        className="relative w-full h-full sm:w-[412px] sm:h-[min(844px,calc(100dvh-40px))] sm:rounded-[36px] sm:border flex flex-col overflow-hidden"
        style={{
          backgroundColor: "var(--hebb-canvas)",
          borderColor: "var(--hebb-border)",
          boxShadow:
            theme === "light"
              ? "0 20px 60px rgba(26, 31, 28, 0.14)"
              : "0 24px 64px rgba(0, 0, 0, 0.52)",
        }}
      >
        {/* ==================== CONSTANT PERSISTENT HEADER (ALL TABS!) ==================== */}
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
                className="min-h-[32px] max-w-[126px] inline-flex items-center gap-1 px-2.5 rounded-full text-xs font-medium border truncate focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/60"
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
                  className="absolute left-0 mt-1.5 w-52 rounded-2xl border p-1.5 z-40 shadow-xl space-y-1"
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
                            className="w-full min-h-[38px] px-2.5 rounded-xl flex items-center justify-between text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/60"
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
              className="sm:hidden w-[34px] h-[34px] rounded-full border flex items-center justify-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/60"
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
              onClick={() => setSettingsOpen(true)}
              className="w-[34px] h-[34px] rounded-full border flex items-center justify-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/60"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-canvas)",
                color: "var(--hebb-ink)",
              }}
              aria-label="Settings"
              title="Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSosOpen(true)}
              className="min-h-[34px] px-3 rounded-full border text-xs font-semibold shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600/60"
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
          {/* ==================== TAB 1: HOME ==================== */}
          {tab === "home" && (
            <div className="flex flex-col pb-6">
              {/* Unobstructed full-bleed painterly artwork directly beneath constant header */}
              <PathwaysArtwork
                snapshot={snapshot}
                artwork={artwork}
                theme={theme}
                habitName={activeHabit.name}
              />

              {/* Seamless Editorial Content */}
              <div className="px-5 space-y-5 -mt-2 relative z-10">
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
                    className="w-full min-h-[46px] px-4 rounded-2xl border flex items-center justify-between text-xs font-medium"
                    style={{
                      borderColor: "var(--hebb-amber)",
                      backgroundColor: "var(--hebb-surface-recessed)",
                      color: "var(--hebb-amber)",
                    }}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Wind className="w-4 h-4" />
                      Take a quiet 60-second breath
                    </span>
                    <span>Start →</span>
                  </button>
                )}

                {/* Past 7 Days Strip + Color-Matched Legend */}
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
                        const filled =
                          isSlip || (isClean && d.urgesSurfed > 0);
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
                            className="min-h-[54px] flex flex-col items-center justify-center gap-1.5 rounded-xl transition-colors hover:bg-black/5"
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
                        Log your first day or tap SOS anytime an urge comes up.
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

                {/* Your If-Then Plan (Weekly review tucked neatly onto header row) */}
                <div
                  className="pt-4 border-t space-y-1.5"
                  style={{ borderColor: "var(--hebb-border)" }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className="text-xs font-medium"
                      style={{ color: "var(--hebb-ink-secondary)" }}
                    >
                      Your plan
                    </div>
                    <button
                      type="button"
                      onClick={() => setReviewOpen(true)}
                      className="text-xs font-medium underline underline-offset-4"
                      style={{ color: "var(--hebb-green)" }}
                    >
                      Weekly review ({reviewsCompleted}/4)
                    </button>
                  </div>
                  <p className="text-sm leading-snug" style={{ color: "var(--hebb-ink)" }}>
                    If {activeHabit.ifCue.toLowerCase()}, then{" "}
                    {activeHabit.thenAction.toLowerCase()}.
                  </p>
                </div>

                {/* Scoped Per-Addiction Protection / Safeguards Row */}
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
                    className="min-h-[34px] px-3.5 rounded-full border text-xs font-medium shrink-0"
                    style={{
                      borderColor: "var(--hebb-border)",
                      color: "var(--hebb-ink)",
                    }}
                  >
                    Manage
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 2: INSIGHTS (COMPACT & PER-ADDICTION) ==================== */}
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

              {/* Compact 7×12 Horizontal Calendar Rhythm (~109px tall, NOT 35% of screen!) */}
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
                  {/* Weekday labels on left */}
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

                  {/* Month header + compact 12-column × 7-row tile matrix */}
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

              {/* Continuity by Level with Proportional Bars */}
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

              {/* 24-Hour Vulnerable Hours + Sleep Filter */}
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
                  <button
                    type="button"
                    onClick={() => setSleepFilterShort((v) => !v)}
                    className="min-h-[30px] px-3 rounded-full text-xs font-medium border"
                    style={{
                      borderColor: sleepFilterShort ? "var(--hebb-amber)" : "var(--hebb-border)",
                      color: sleepFilterShort ? "var(--hebb-amber)" : "var(--hebb-ink-secondary)",
                    }}
                  >
                    {sleepFilterShort ? "Under 6h sleep" : "Filter <6h sleep"}
                  </button>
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

              {/* Top Triggers Breakdown */}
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
                    No triggers tagged for {activeHabit.name} yet.
                  </p>
                )}
              </section>

              {/* Dynamic Per-Addiction Weekly Summary */}
              <section
                className="pt-4 border-t space-y-1.5"
                style={{ borderColor: "var(--hebb-border)" }}
              >
                <div className="flex items-center justify-between">
                  <h3
                    className="text-base font-semibold tracking-tight"
                    style={{ fontFamily: "var(--hebb-serif)" }}
                  >
                    Weekly summary
                  </h3>
                  <span className="text-xs" style={{ color: "var(--hebb-ink-tertiary)" }}>
                    {isPlusSubscribed ? "Active" : "Plus"}
                  </span>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: "var(--hebb-ink-secondary)" }}>
                  {insightsAnalytics.summaryText}
                </p>
                <p className="text-[11px]" style={{ color: "var(--hebb-ink-tertiary)" }}>
                  Automated timing note · non-clinical
                </p>
              </section>
            </div>
          )}

          {/* ==================== TAB 3: RESEARCH (WITH BRAIN ANATOMY ATLAS) ==================== */}
          {tab === "research" && (
            <div className="px-5 pt-4 pb-6 space-y-5">
              <p className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                {activeHabit.name} · {habitScopedStudies.length} peer-reviewed studies
              </p>

              {/* Mid-Sagittal Brain Anatomy & Circuits Atlas */}
              <BrainAtlasSvg
                habit={activeHabit}
                onOpenStudy={(id) => {
                  setResearchTopic("All");
                  setHighlightedStudyId(id);
                }}
              />

              {/* Topic Filters */}
              <div className="flex flex-wrap gap-1.5">
                {(["All", "Urges", "Sleep", "Habits", "Ethics"] as const).map((tp) => {
                  const active = researchTopic === tp;
                  return (
                    <button
                      key={tp}
                      type="button"
                      onClick={() => {
                        setResearchTopic(tp);
                        setHighlightedStudyId(null);
                      }}
                      className="min-h-[34px] px-3.5 rounded-full border text-xs font-medium"
                      style={{
                        borderColor: active ? "var(--hebb-ink)" : "var(--hebb-border)",
                        backgroundColor: active ? "var(--hebb-ink)" : "transparent",
                        color: active ? "var(--hebb-surface-elevated)" : "var(--hebb-ink-secondary)",
                      }}
                    >
                      {tp}
                    </button>
                  );
                })}
              </div>

              {/* Study Cards */}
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
                        borderRadius: hl ? "12px" : 0,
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
        </main>

        {/* Floating Undo Toast */}
        {undoState && (
          <div className="px-4 pb-2 pt-1 shrink-0 z-30">
            <div
              className="w-full min-h-[42px] px-4 rounded-full flex items-center justify-between gap-3 text-xs shadow-lg"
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

        {/* Pinned 3-Tab Bottom Navigation Bar + Clear + Log Action */}
        <footer
          className="shrink-0 border-t px-3 py-2 flex items-center gap-2 z-20"
          style={{
            borderColor: "var(--hebb-border)",
            backgroundColor: "var(--hebb-surface-elevated)",
          }}
        >
          <nav
            className="flex-1 grid grid-cols-3 gap-0.5"
            aria-label="Primary navigation"
          >
            {(
              [
                ["home", "Home", Home],
                ["insights", "Insights", BarChart3],
                ["research", "Research", BookOpen],
              ] as const
            ).map(([id, label, Icon]) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className="min-h-[46px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/60"
                  style={{
                    color: active ? "var(--hebb-green)" : "var(--hebb-ink-secondary)",
                    fontWeight: active ? 600 : 400,
                  }}
                >
                  <Icon className="w-[18px] h-[18px]" />
                  <span className="text-[11px] leading-none">{label}</span>
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setLogOpen(true)}
            className="min-h-[44px] px-4 rounded-full shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold transition-transform active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/60"
            style={{
              backgroundColor: "var(--hebb-green)",
              color: "var(--hebb-surface-elevated)",
            }}
            aria-label="Log entry"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Log</span>
          </button>
        </footer>

        {/* Sheets & Overlays */}
        <QuickLogSheet
          open={logOpen}
          habit={activeHabit}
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
                h.id === activeHabit.id
                  ? { ...h, ifCue: cue, thenAction: action }
                  : h
              )
            );
            setReviewsCompleted((c) => Math.min(4, c + 1));
            showToast("Weekly review saved", () => {
              setHabits(prev);
              setReviewsCompleted(prevRev);
            });
          }}
        />
        <SettingsSheet
          open={settingsOpen}
          artwork={artwork}
          theme={theme}
          habit={activeHabit}
          scenario={scenario}
          hasLiveData={Boolean(sourceIncidents && sourceIncidents.length > 0)}
          useLiveData={useLiveData}
          isPlusSubscribed={isPlusSubscribed}
          reviewsCompleted={reviewsCompleted}
          onSelectArtwork={setArtwork}
          onToggleTheme={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
          onUpdateRolloverHour={(hour) =>
            setHabits((prev) =>
              prev.map((h) =>
                h.id === activeHabit.id ? { ...h, wakeRolloverHour: hour } : h
              )
            )
          }
          onUpdateLabels={(customBandLabels) =>
            setHabits((prev) =>
              prev.map((h) =>
                h.id === activeHabit.id ? { ...h, customBandLabels } : h
              )
            )
          }
          onTogglePlus={() => {
            const prev = isPlusSubscribed;
            setIsPlusSubscribed(!prev);
            showToast(
              !prev ? "Hebb Plus trial started (demo)" : "Hebb Plus canceled (demo)",
              () => setIsPlusSubscribed(prev)
            );
          }}
          onRestorePurchases={() => showToast("No prior purchases found (demo)")}
          onExportData={handleExportData}
          onDeleteAccount={handleDeleteAccount}
          onSelectScenario={applyScenario}
          onToggleLiveData={() => setUseLiveData((v) => !v)}
          onOpenOnboarding={() => setOnboardingOpen(true)}
          onSwitchToClassic={onSwitchToClassic}
          onClose={() => setSettingsOpen(false)}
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
