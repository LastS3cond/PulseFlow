"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import type { DashboardIncident } from "@/app/actions/incidents";
import { createInitialHabits, RESEARCH_STUDIES } from "@/lib/hebb/data";
import {
  computeHebbianSnapshot,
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
import { csvEscape } from "@/lib/hebb/ui";
import {
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  ChevronDown,
  Home,
  Plus,
  Settings,
  Undo2,
} from "lucide-react";
import { AppearanceSheet } from "./AppearanceSheet";
import {
  OnboardingSheet,
  SafariShieldPreview,
  WeeklyReviewSheet,
} from "./AuxiliarySheets";
import { DayDetailSheet } from "./DayDetailSheet";
import {
  HabitProtectionSheet,
  type HabitProtectionConfig,
} from "./HabitProtectionSheet";
import { HomeTabView } from "./HomeTabView";
import { InsightsTabView } from "./InsightsTabView";
import { QuickLogSheet } from "./QuickLogSheet";
import { ResearchTabView } from "./ResearchTabView";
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

  // Smooth 3.0s amber artwork pulse when a non-clear entry is saved
  const [reversionPulseAt, setReversionPulseAt] = useState<number | null>(null);

  const [scenario, setScenario] = useState<ScenarioPreset>("realistic_90d");
  const [useLiveData, setUseLiveData] = useState(
    Boolean(sourceIncidents && sourceIncidents.length > 0)
  );

  // Sheets & modals
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);
  const [protectionOpen, setProtectionOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [shieldPreviewOpen, setShieldPreviewOpen] = useState(false);
  const [reviewsCompleted, setReviewsCompleted] = useState(3);
  const [selectedDayIso, setSelectedDayIso] = useState<string | null>(null);

  // Research state
  const [highlightedStudyId, setHighlightedStudyId] = useState<string | null>(null);
  const [researchTopic, setResearchTopic] = useState<
    "All" | "Urges" | "Sleep" | "Habits" | "Ethics"
  >("All");

  const [undoState, setUndoState] = useState<UndoState | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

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
  }, [tab]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (showHabitMenu) setShowHabitMenu(false);
      else if (appearanceOpen) setAppearanceOpen(false);
      else if (shieldPreviewOpen) setShieldPreviewOpen(false);
      else if (onboardingOpen) setOnboardingOpen(false);
      else if (reviewOpen) setReviewOpen(false);
      else if (protectionOpen) setProtectionOpen(false);
      else if (sosOpen) setSosOpen(false);
      else if (logOpen) setLogOpen(false);
      else if (selectedDayIso) setSelectedDayIso(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    showHabitMenu,
    appearanceOpen,
    shieldPreviewOpen,
    onboardingOpen,
    reviewOpen,
    protectionOpen,
    sosOpen,
    logOpen,
    selectedDayIso,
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
  const activeProtection = protections[activeHabit.id] || createInitialProtections().pornography;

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

  const habitScopedStudies = useMemo(
    () => RESEARCH_STUDIES.filter((s) => !s.habitIds || s.habitIds.includes(activeHabit.id)),
    [activeHabit.id]
  );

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
          diaryNote: safeNote ?? (idx >= 0 ? h.records[idx].diaryNote : undefined),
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
      showToast(toastMsg, () => setProtections((map) => ({ ...map, [activeHabit.id]: prev })));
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
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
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
      list.map((h) => ({ ...h, records: h.records.map((r) => ({ ...r, diaryNote: undefined })) }))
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

  const handleReadStudy = (studyId: string) => {
    setResearchTopic("All");
    setHighlightedStudyId(studyId);
    setTab("research");
  };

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
      <div className="hebb-light h-[100dvh] w-full" style={{ backgroundColor: "#E7E1D4" }} />
    );
  }

  return (
    <div
      className={`${themeClass} h-[100dvh] w-full flex items-center justify-center sm:p-5 overflow-hidden transition-colors duration-200 relative`}
      style={{ backgroundColor: "var(--hebb-outer-bg)", color: "var(--hebb-ink)" }}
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
        {/* Constant Persistent Header */}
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

        {/* Scrollable Main View */}
        <main
          ref={scrollRef}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain relative"
          onClick={() => {
            if (showHabitMenu) setShowHabitMenu(false);
          }}
        >
          {tab === "home" && (
            <HomeTabView
              habit={activeHabit}
              records={effectiveRecords}
              snapshot={snapshot}
              scenario={scenario}
              artwork={artwork}
              theme={resolvedTheme}
              reversionPulseAt={reversionPulseAt}
              todayRecord={todayRecord}
              reviewsCompleted={reviewsCompleted}
              protectionTitle={protectionSummary.title}
              protectionDetail={protectionSummary.detail}
              studies={habitScopedStudies}
              onOpenAppearance={() => setAppearanceOpen(true)}
              onOpenSos={() => setSosOpen(true)}
              onUrgePassed={handleUrgePassed}
              onSelectDay={setSelectedDayIso}
              onSavePlan={(nextCue, nextAct) => {
                setHabits((prev) =>
                  prev.map((h) =>
                    h.id === activeHabit.id ? { ...h, ifCue: nextCue, thenAction: nextAct } : h
                  )
                );
                showToast("Plan updated");
              }}
              onOpenReview={() => setReviewOpen(true)}
              onOpenProtection={() => setProtectionOpen(true)}
              onReadStudy={handleReadStudy}
            />
          )}

          {tab === "insights" && (
            <InsightsTabView
              habit={activeHabit}
              records={effectiveRecords}
              snapshot={snapshot}
              onSelectDay={setSelectedDayIso}
            />
          )}

          {tab === "research" && (
            <ResearchTabView
              habit={activeHabit}
              studies={habitScopedStudies}
              topic={researchTopic}
              highlightedStudyId={highlightedStudyId}
              onChangeTopic={(tp) => {
                setResearchTopic(tp);
                setHighlightedStudyId(null);
              }}
              onSelectStudyFromBrain={(id) => {
                setResearchTopic("All");
                setHighlightedStudyId(id);
              }}
            />
          )}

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

        {/* Uniform 4-Tab Bottom Navigation Bar */}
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
        <AppearanceSheet
          open={appearanceOpen}
          themePref={themePref}
          artwork={artwork}
          onChangeTheme={setThemePref}
          onChangeArtwork={setArtwork}
          onClose={() => setAppearanceOpen(false)}
        />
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
