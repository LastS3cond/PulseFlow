"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import type { DashboardIncident } from "@/app/actions/incidents";
import {
  createInitialHabits,
  RESEARCH_STUDIES,
  TOP_35_GAMBLING_DOMAINS,
} from "@/lib/hebb/data";
import {
  computeHebbianSnapshot,
  generateScenarioRecords,
  isoDateOffset,
  mapTrajectoryIncidentsToHebb,
  weekdayLetter,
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
  BookOpen,
  ChevronDown,
  ExternalLink,
  Home,
  LineChart,
  Plus,
  Shield,
  SlidersHorizontal,
  Undo2,
  Wind,
} from "lucide-react";
import {
  OnboardingSheet,
  SafariShieldPreview,
  StyleSheet,
  WeeklyReviewSheet,
} from "./AuxiliarySheets";
import { BrainAtlasSvg } from "./BrainAtlasSvg";
import { DayDetailSheet } from "./DayDetailSheet";
import { PathwaysArtwork } from "./PathwaysArtwork";
import { QuickLogSheet } from "./QuickLogSheet";
import { SomaticSosModal } from "./SomaticSosModal";

type ActiveTab = "home" | "insights" | "blocker" | "research";

interface HebbDemoShellProps {
  onSwitchToClassic: () => void;
  sourceIncidents?: DashboardIncident[];
  classicLabel?: string;
}

interface UndoState {
  message: string;
  restore: () => void;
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

  const [scenario, setScenario] = useState<ScenarioPreset>("realistic_90d");
  const [useLiveData, setUseLiveData] = useState(
    Boolean(sourceIncidents && sourceIncidents.length > 0)
  );

  // Sheets & modals
  const [logOpen, setLogOpen] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);
  const [styleOpen, setStyleOpen] = useState(false);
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

  // Blocker controls
  const [adultAuto, setAdultAuto] = useState(true);
  const [gamblingOn, setGamblingOn] = useState(true);
  const [showGamblingList, setShowGamblingList] = useState(false);
  const [customDomains, setCustomDomains] = useState<string[]>([
    "example-drift.com",
    "late-loop.net",
  ]);
  const [newDomain, setNewDomain] = useState("");
  const [strictLockHours, setStrictLockHours] = useState<number | null>(null);

  // Undo toast (UX Principle 5: User Control)
  const [undoState, setUndoState] = useState<UndoState | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scrollRef = useRef<HTMLElement | null>(null);

  // Restore persisted theme/artwork/habit across Classic <-> New UI switches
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
    } catch {
      // ignore storage errors
    }
  }, [mounted, theme, artwork, activeHabitId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0 });
    }
  }, [tab]);

  const showToast = (message: string, restore?: () => void) => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoState({
      message,
      restore:
        restore ||
        (() => {
          setUndoState(null);
        }),
    });
    undoTimerRef.current = setTimeout(() => {
      setUndoState(null);
    }, 5000);
  };

  const activeHabit = habits.find((h) => h.id === activeHabitId) || habits[0];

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

  const addCustomDomain = () => {
    const clean = newDomain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .split("/")[0];
    if (!clean || !clean.includes(".")) return;
    if (customDomains.length >= 10) {
      showToast("Free plan includes 10 custom sites");
      return;
    }
    if (!customDomains.includes(clean)) {
      const prevDomains = customDomains;
      setCustomDomains((prev) => [...prev, clean]);
      showToast(`Added ${clean}`, () => setCustomDomains(prevDomains));
    }
    setNewDomain("");
  };

  const removeCustomDomain = (d: string) => {
    const prevDomains = customDomains;
    setCustomDomains((prev) => prev.filter((x) => x !== d));
    showToast(`Removed ${d}`, () => setCustomDomains(prevDomains));
  };

  // Plain-English, honest hero headline (no fake % rewired, no developer jargon!)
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
      ? `Protected by ${adultAuto ? "content filtering" : "your plan"} · new day resets at 6:00 AM`
      : `${snapshot.percentDaysClean}% clear · ${snapshot.defendedCount} caught early · ${snapshot.surfedCount} urges passed`;

  const last7 = effectiveRecords.slice(-7);
  const heatmapDays = effectiveRecords.slice(-84);
  const showPauseAccessory =
    snapshot.lastBand === "amber" || snapshot.lastBand === "red_plus";

  const hourlyBins = useMemo(() => {
    const bins = new Array(24).fill(0);
    for (const r of effectiveRecords) {
      if (r.band === "clean") continue;
      if (sleepFilterShort && (r.sleepHours ?? 7.5) >= 6.0) continue;
      bins[r.hourLogged ?? 23] += 1;
    }
    return { bins, max: Math.max(1, ...bins) };
  }, [effectiveRecords, sleepFilterShort]);

  const substanceStats = useMemo(() => {
    if (activeHabit.domain !== "substance") return null;
    const cleanDays = effectiveRecords.filter((r) => r.band === "clean").length;
    const avgDaily = activeHabit.id === "alcohol" ? 1.8 : 4.0;
    const unitsAvoided = Math.round(cleanDays * avgDaily);
    return {
      saved: Math.round(unitsAvoided * (activeHabit.unitCost || 0)),
      kcal: Math.round(unitsAvoided * (activeHabit.unitCalories || 0)),
    };
  }, [activeHabit, effectiveRecords]);

  const filteredStudies = useMemo(() => {
    return researchTopic === "All"
      ? RESEARCH_STUDIES
      : RESEARCH_STUDIES.filter((s) => s.topic === researchTopic);
  }, [researchTopic]);

  const dayColor = (b: Band) =>
    b === "clean"
      ? "var(--hebb-green)"
      : b === "amber"
      ? "var(--hebb-amber)"
      : b === "red"
      ? "var(--hebb-red)"
      : "var(--hebb-red-plus)";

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
      {/* Desktop-only quiet external Classic Trajectory pill (never crowds the phone!) */}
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

      {/* Viewport-Locked App Frame: bottom nav NEVER clips or scrolls offscreen! */}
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
        {/* Scrollable Content Region */}
        <main
          ref={scrollRef}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain relative"
        >
          {/* ==================== TAB 1: HOME ==================== */}
          {tab === "home" && (
            <div className="flex flex-col pb-6">
              {/* Full-Bleed Painterly Artwork Header */}
              <div className="relative">
                <PathwaysArtwork
                  snapshot={snapshot}
                  artwork={artwork}
                  theme={theme}
                  habitName={activeHabit.name}
                />

                {/* Minimal Floating Overlay Header directly over sky */}
                <div className="absolute inset-x-0 top-0 flex items-center justify-between px-4 pt-3.5 z-20">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowHabitMenu((v) => !v)}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-full text-xs font-semibold backdrop-blur-md border"
                      style={{
                        backgroundColor:
                          theme === "light"
                            ? "rgba(251, 248, 242, 0.78)"
                            : "rgba(18, 22, 26, 0.72)",
                        borderColor:
                          theme === "light"
                            ? "rgba(26, 31, 28, 0.12)"
                            : "rgba(239, 236, 230, 0.16)",
                        color: "var(--hebb-ink)",
                      }}
                    >
                      <span>{activeHabit.name}</span>
                      <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                    </button>

                    {showHabitMenu && (
                      <div
                        className="absolute left-0 mt-1.5 w-48 rounded-2xl border p-1.5 z-30 shadow-xl"
                        style={{
                          borderColor: "var(--hebb-border)",
                          backgroundColor: "var(--hebb-surface-elevated)",
                        }}
                      >
                        {habits.map((h) => (
                          <button
                            key={h.id}
                            type="button"
                            onClick={() => {
                              setActiveHabitId(h.id);
                              setShowHabitMenu(false);
                              setSelectedDayIso(null);
                            }}
                            className="w-full min-h-[40px] px-3 rounded-xl flex items-center justify-between text-xs"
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
                              {h.domain === "behavioral" ? "4 bands" : "3 bands"}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onSwitchToClassic}
                      className="sm:hidden w-9 h-9 rounded-full backdrop-blur-md border flex items-center justify-center"
                      style={{
                        backgroundColor:
                          theme === "light"
                            ? "rgba(251, 248, 242, 0.78)"
                            : "rgba(18, 22, 26, 0.72)",
                        borderColor:
                          theme === "light"
                            ? "rgba(26, 31, 28, 0.12)"
                            : "rgba(239, 236, 230, 0.16)",
                        color: "var(--hebb-ink)",
                      }}
                      aria-label="Switch to Classic Trajectory"
                      title="Classic Trajectory"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setStyleOpen(true)}
                      className="w-9 h-9 rounded-full backdrop-blur-md border flex items-center justify-center"
                      style={{
                        backgroundColor:
                          theme === "light"
                            ? "rgba(251, 248, 242, 0.78)"
                            : "rgba(18, 22, 26, 0.72)",
                        borderColor:
                          theme === "light"
                            ? "rgba(26, 31, 28, 0.12)"
                            : "rgba(239, 236, 230, 0.16)",
                        color: "var(--hebb-ink)",
                      }}
                      aria-label="Appearance and preview controls"
                      title="Appearance & scenes"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSosOpen(true)}
                      className="min-h-[38px] px-3.5 rounded-full backdrop-blur-md border text-xs font-semibold"
                      style={{
                        backgroundColor:
                          theme === "light"
                            ? "rgba(251, 248, 242, 0.86)"
                            : "rgba(18, 22, 26, 0.80)",
                        borderColor: "var(--hebb-red)",
                        color: "var(--hebb-red)",
                      }}
                    >
                      SOS
                    </button>
                  </div>
                </div>
              </div>

              {/* Seamless Editorial Content Directly Beneath Feathered Horizon */}
              <div className="px-5 space-y-5 -mt-2 relative z-10">
                {/* 1. Primary Hero Readout */}
                <div className="space-y-1">
                  <h1
                    className="text-[30px] leading-[1.1] font-semibold tracking-tight tabular-nums"
                    style={{ fontFamily: "var(--hebb-serif)" }}
                  >
                    {heroTitle}
                  </h1>
                  <p
                    className="text-xs leading-relaxed tabular-nums"
                    style={{ color: "var(--hebb-ink-secondary)" }}
                  >
                    {heroSubtitle}
                  </p>
                </div>

                {/* Contextual calm breathing nudge (only on Amber/Red+) */}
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

                {/* 2. Hairline-Separated 7-Day Rhythm Strip (Zero card box!) */}
                <div
                  className="pt-4 border-t space-y-2.5"
                  style={{ borderColor: "var(--hebb-border)" }}
                >
                  <div className="flex items-center justify-between text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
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
                        const filled =
                          d.band === "red" ||
                          d.band === "red_plus" ||
                          (isClean && d.urgesSurfed > 0);
                        return (
                          <button
                            key={d.logicalDate}
                            type="button"
                            onClick={() => setSelectedDayIso(d.logicalDate)}
                            className="min-h-[54px] flex flex-col items-center justify-center gap-1.5 rounded-xl transition-colors hover:bg-black/5"
                            aria-label={`Open ${d.logicalDate}`}
                          >
                            <span
                              className="text-xs"
                              style={{ color: "var(--hebb-ink-tertiary)" }}
                            >
                              {weekdayLetter(d.logicalDate)}
                            </span>
                            <span
                              className="w-3.5 h-3.5 rounded-full border-2"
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
                              title={shortSleep ? "Short sleep (<6h)" : undefined}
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
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: "var(--hebb-amber)" }}
                      />
                      &lt;6h sleep
                    </span>
                  </div>
                </div>

                {/* 3. If-Then Anchor & Weekly Review Link */}
                <div
                  className="pt-4 border-t space-y-3"
                  style={{ borderColor: "var(--hebb-border)" }}
                >
                  <div className="space-y-1">
                    <div
                      className="text-xs font-medium"
                      style={{ color: "var(--hebb-ink-secondary)" }}
                    >
                      Your plan
                    </div>
                    <p className="text-sm leading-snug" style={{ color: "var(--hebb-ink)" }}>
                      If {activeHabit.ifCue.toLowerCase()}, then{" "}
                      {activeHabit.thenAction.toLowerCase()}.
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setReviewOpen(true)}
                      className="font-medium underline underline-offset-4"
                      style={{ color: "var(--hebb-green)" }}
                    >
                      Weekly review ({reviewsCompleted}/4)
                    </button>
                    <button
                      type="button"
                      onClick={() => setStyleOpen(true)}
                      className="underline underline-offset-4"
                      style={{ color: "var(--hebb-ink-secondary)" }}
                    >
                      Change scene
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 2: INSIGHTS ==================== */}
          {tab === "insights" && (
            <div className="px-5 pt-5 pb-6 space-y-6">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h1
                    className="text-2xl font-semibold tracking-tight"
                    style={{ fontFamily: "var(--hebb-serif)" }}
                  >
                    Insights
                  </h1>
                  <p className="text-xs mt-0.5" style={{ color: "var(--hebb-ink-secondary)" }}>
                    {activeHabit.name} · {effectiveRecords.length} days tracked
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSosOpen(true)}
                  className="min-h-[38px] px-3.5 rounded-full border text-xs font-semibold"
                  style={{ borderColor: "var(--hebb-red)", color: "var(--hebb-red)" }}
                >
                  SOS
                </button>
              </div>

              {/* Clean Key Metrics Row (no boxes!) */}
              <div
                className="grid grid-cols-3 gap-3 py-4 border-y tabular-nums"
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
                          : Math.round(effectiveRecords.filter((r) => r.band === "clean").length * 4)}
                      </div>
                      <div className="text-xs mt-0.5" style={{ color: "var(--hebb-ink-secondary)" }}>
                        {activeHabit.id === "alcohol" ? "kcal saved" : "Units kept"}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Ported Continuity Ladder (Classic Trajectory multi-tier parity!) */}
              <section className="space-y-2.5">
                <h2
                  className="text-base font-semibold tracking-tight"
                  style={{ fontFamily: "var(--hebb-serif)" }}
                >
                  Continuity by level
                </h2>
                <div className="divide-y" style={{ borderColor: "var(--hebb-border)" }}>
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
                  ).map((row) => (
                    <div
                      key={row.label}
                      className="py-2.5 flex items-center justify-between text-xs"
                      style={{ borderColor: "var(--hebb-border)" }}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: row.color }}
                        />
                        <span className="font-medium">{row.label}</span>
                      </span>
                      <span className="tabular-nums" style={{ color: "var(--hebb-ink-secondary)" }}>
                        {row.days} {row.days === 1 ? "day" : "days"} clear
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              {/* 12-Week Rhythm Heatmap (opens DayDetailSheet!) */}
              <section
                className="pt-5 border-t space-y-3"
                style={{ borderColor: "var(--hebb-border)" }}
              >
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
                <div className="grid grid-cols-12 gap-1">
                  {heatmapDays.map((d) => (
                    <button
                      key={d.logicalDate}
                      type="button"
                      onClick={() => setSelectedDayIso(d.logicalDate)}
                      aria-label={`Inspect ${d.logicalDate}`}
                      className="aspect-square rounded-[4px] transition-transform hover:scale-110"
                      style={{
                        backgroundColor: dayColor(d.band),
                        opacity:
                          d.band === "clean" ? (d.urgesSurfed > 0 ? 0.92 : 0.28) : 0.92,
                      }}
                    />
                  ))}
                </div>
                <div
                  className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] leading-none pt-0.5"
                  style={{ color: "var(--hebb-ink-tertiary)" }}
                >
                  <span className="inline-flex items-center gap-1">
                    <span
                      className="w-2 h-2 rounded-[2px]"
                      style={{ backgroundColor: "var(--hebb-green)", opacity: 0.28 }}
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

              {/* 24-Hour Peak Pattern + Sleep Filter */}
              <section
                className="pt-5 border-t space-y-3"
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
                    className="min-h-[32px] px-3 rounded-full text-xs font-medium border"
                    style={{
                      borderColor: sleepFilterShort ? "var(--hebb-amber)" : "var(--hebb-border)",
                      color: sleepFilterShort ? "var(--hebb-amber)" : "var(--hebb-ink-secondary)",
                    }}
                  >
                    {sleepFilterShort ? "Under 6h sleep" : "Filter <6h sleep"}
                  </button>
                </div>
                <div className="flex items-end gap-[2px] h-16">
                  {hourlyBins.bins.map((cnt, h) => {
                    const pct = Math.max(cnt > 0 ? 20 : 6, (cnt / hourlyBins.max) * 100);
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
                  className="flex justify-between text-xs tabular-nums"
                  style={{ color: "var(--hebb-ink-tertiary)" }}
                >
                  <span>12 AM</span>
                  <span>6 AM</span>
                  <span>12 PM</span>
                  <span>6 PM</span>
                  <span>11 PM</span>
                </div>
              </section>

              {/* 2D Copperplate Brain Atlas */}
              <BrainAtlasSvg
                onOpenStudy={(id) => {
                  setResearchTopic("All");
                  setHighlightedStudyId(id);
                  setTab("research");
                }}
              />

              {/* Non-Clinical Automated Pattern Summary */}
              <section
                className="pt-5 border-t space-y-1.5"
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
                    Plus
                  </span>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: "var(--hebb-ink-secondary)" }}>
                  Over the past 4 weeks, entries clustered between 10 PM and 1 AM on nights following under 6 hours of sleep. Two early pauses reduced severity compared to earlier cycles.
                </p>
                <p className="text-xs" style={{ color: "var(--hebb-ink-tertiary)" }}>
                  Automated timing note · non-clinical
                </p>
              </section>
            </div>
          )}

          {/* ==================== TAB 3: BLOCKER ==================== */}
          {tab === "blocker" && (
            <div className="px-5 pt-5 pb-6 space-y-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h1
                    className="text-2xl font-semibold tracking-tight"
                    style={{ fontFamily: "var(--hebb-serif)" }}
                  >
                    Blocker
                  </h1>
                  <p className="text-xs mt-0.5" style={{ color: "var(--hebb-green)" }}>
                    Active{strictLockHours ? ` · locked ${strictLockHours}h` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShieldPreviewOpen(true)}
                    className="min-h-[38px] px-3 rounded-full border text-xs font-medium whitespace-nowrap"
                    style={{ borderColor: "var(--hebb-slate)", color: "var(--hebb-slate)" }}
                  >
                    Preview shield
                  </button>
                  <button
                    type="button"
                    onClick={() => setSosOpen(true)}
                    className="min-h-[38px] px-3.5 rounded-full border text-xs font-semibold shrink-0"
                    style={{ borderColor: "var(--hebb-red)", color: "var(--hebb-red)" }}
                  >
                    SOS
                  </button>
                </div>
              </div>

              {/* Clean Hairline Rows (Zero Card Soup) */}
              <div className="divide-y border-y" style={{ borderColor: "var(--hebb-border)" }}>
                <div className="py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium">Adult content filter</div>
                    <div className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                      Free · Apple Screen Time automatic filter
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={Boolean(strictLockHours)}
                    onClick={() => setAdultAuto((v) => !v)}
                    className="min-h-[36px] px-3.5 rounded-full text-xs font-medium border disabled:opacity-50"
                    style={{
                      borderColor: adultAuto ? "var(--hebb-green)" : "var(--hebb-border)",
                      color: adultAuto ? "var(--hebb-green)" : "var(--hebb-ink-secondary)",
                    }}
                  >
                    {adultAuto ? "On" : "Off"}
                  </button>
                </div>

                <div className="py-3.5 space-y-2.5" style={{ borderColor: "var(--hebb-border)" }}>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium">Gambling sites (Top 35)</div>
                      <button
                        type="button"
                        onClick={() => setShowGamblingList((v) => !v)}
                        className="text-xs underline underline-offset-2"
                        style={{ color: "var(--hebb-slate)" }}
                      >
                        {showGamblingList ? "Hide list" : "View all 35 domains"}
                      </button>
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(strictLockHours)}
                      onClick={() => setGamblingOn((v) => !v)}
                      className="min-h-[36px] px-3.5 rounded-full text-xs font-medium border disabled:opacity-50"
                      style={{
                        borderColor: gamblingOn ? "var(--hebb-green)" : "var(--hebb-border)",
                        color: gamblingOn ? "var(--hebb-green)" : "var(--hebb-ink-secondary)",
                      }}
                    >
                      {gamblingOn ? "On" : "Off"}
                    </button>
                  </div>
                  {showGamblingList && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {TOP_35_GAMBLING_DOMAINS.map((d) => (
                        <span
                          key={d}
                          className="px-2.5 py-1 rounded-full text-xs"
                          style={{
                            backgroundColor: "var(--hebb-surface-recessed)",
                            color: "var(--hebb-ink-secondary)",
                          }}
                        >
                          {d}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="py-3.5 flex items-center justify-between gap-3" style={{ borderColor: "var(--hebb-border)" }}>
                  <div>
                    <div className="text-sm font-medium">Bedtime lockout</div>
                    <div className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                      11:00 PM – 6:00 AM nightly
                    </div>
                  </div>
                  <span className="text-xs font-medium" style={{ color: "var(--hebb-green)" }}>
                    Armed
                  </span>
                </div>

                <div className="py-3.5 flex items-center justify-between gap-3" style={{ borderColor: "var(--hebb-border)" }}>
                  <div>
                    <div className="text-sm font-medium">Strict lock-in</div>
                    <div className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                      Prevents turning filters off early
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const prev = strictLockHours;
                      const next = prev ? null : 24;
                      setStrictLockHours(next);
                      showToast(
                        next ? "24h lock active (demo)" : "Lock turned off",
                        () => setStrictLockHours(prev)
                      );
                    }}
                    className="min-h-[36px] px-3.5 rounded-full text-xs font-medium border"
                    style={{
                      borderColor: strictLockHours ? "var(--hebb-amber)" : "var(--hebb-border)",
                      color: strictLockHours ? "var(--hebb-amber)" : "var(--hebb-ink)",
                    }}
                  >
                    {strictLockHours ? "Locked 24h" : "Lock 24h"}
                  </button>
                </div>
              </div>

              {/* Custom Domains */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                  <span>Custom blocked sites</span>
                  <span className="tabular-nums">{customDomains.length} / 10 free</span>
                </div>
                <div className="flex gap-2">
                  <input
                    value={newDomain}
                    onChange={(e) => setNewDomain(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") addCustomDomain();
                    }}
                    placeholder="add-site.com"
                    className="flex-1 min-h-[42px] px-3.5 rounded-full border text-xs focus:outline-none"
                    style={{
                      borderColor: "var(--hebb-border)",
                      backgroundColor: "var(--hebb-surface-elevated)",
                      color: "var(--hebb-ink)",
                    }}
                  />
                  <button
                    type="button"
                    onClick={addCustomDomain}
                    className="min-h-[42px] px-4 rounded-full text-xs font-semibold"
                    style={{ backgroundColor: "var(--hebb-ink)", color: "var(--hebb-surface-elevated)" }}
                  >
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {customDomains.map((d) => (
                    <span
                      key={d}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs"
                      style={{ backgroundColor: "var(--hebb-surface-recessed)" }}
                    >
                      {d}
                      {!strictLockHours && (
                        <button
                          type="button"
                          onClick={() => removeCustomDomain(d)}
                          className="opacity-70 hover:opacity-100"
                          aria-label={`Remove ${d}`}
                        >
                          ×
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              </div>

              {/* Optional Plus Network Controls */}
              <div className="pt-3 border-t divide-y" style={{ borderColor: "var(--hebb-border)" }}>
                <div className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <div className="text-sm font-medium">Encrypted DNS</div>
                    <div style={{ color: "var(--hebb-ink-secondary)" }}>
                      Blocks across private browsers &amp; desktop
                    </div>
                  </div>
                  <span style={{ color: "var(--hebb-ink-tertiary)" }}>Plus</span>
                </div>
                <div className="py-3 flex items-center justify-between text-xs" style={{ borderColor: "var(--hebb-border)" }}>
                  <div>
                    <div className="text-sm font-medium">Partner unlock</div>
                    <div style={{ color: "var(--hebb-ink-secondary)" }}>
                      Trusted email confirm · 48h safety release
                    </div>
                  </div>
                  <span style={{ color: "var(--hebb-ink-tertiary)" }}>Plus</span>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 4: RESEARCH ==================== */}
          {tab === "research" && (
            <div className="px-5 pt-5 pb-6 space-y-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h1
                    className="text-2xl font-semibold tracking-tight"
                    style={{ fontFamily: "var(--hebb-serif)" }}
                  >
                    Research
                  </h1>
                  <p className="text-xs mt-0.5" style={{ color: "var(--hebb-ink-secondary)" }}>
                    Peer-reviewed studies behind every feature
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSosOpen(true)}
                  className="min-h-[38px] px-3.5 rounded-full border text-xs font-semibold shrink-0"
                  style={{ borderColor: "var(--hebb-red)", color: "var(--hebb-red)" }}
                >
                  SOS
                </button>
              </div>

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
                      className="min-h-[36px] px-3.5 rounded-full border text-xs font-medium"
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

              <div className="divide-y border-t" style={{ borderColor: "var(--hebb-border)" }}>
                {filteredStudies.map((s) => {
                  const hl = highlightedStudyId === s.id;
                  return (
                    <article
                      key={s.id}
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
                      <div className="flex items-center justify-between gap-2 text-xs" style={{ color: "var(--hebb-ink-tertiary)" }}>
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

        {/* Floating Undo Toast (UX Principle 5: User Control) */}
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

        {/* Pinned Bottom Navigation Bar + Clear + Log Action (NEVER clips!) */}
        <footer
          className="shrink-0 border-t px-3 py-2 flex items-center gap-2 z-20"
          style={{
            borderColor: "var(--hebb-border)",
            backgroundColor: "var(--hebb-surface-elevated)",
          }}
        >
          <nav
            className="flex-1 grid grid-cols-4 gap-0.5"
            aria-label="Primary navigation"
          >
            {(
              [
                ["home", "Home", Home],
                ["insights", "Insights", LineChart],
                ["blocker", "Blocker", Shield],
                ["research", "Research", BookOpen],
              ] as const
            ).map(([id, label, Icon]) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className="min-h-[46px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors"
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
            className="min-h-[44px] px-4 rounded-full shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold transition-transform active:scale-95"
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
        <StyleSheet
          open={styleOpen}
          artwork={artwork}
          theme={theme}
          habit={activeHabit}
          scenario={scenario}
          hasLiveData={Boolean(sourceIncidents && sourceIncidents.length > 0)}
          useLiveData={useLiveData}
          onSelectArtwork={setArtwork}
          onToggleTheme={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
          onUpdateLabels={(customBandLabels) =>
            setHabits((prev) =>
              prev.map((h) =>
                h.id === activeHabit.id ? { ...h, customBandLabels } : h
              )
            )
          }
          onSelectScenario={applyScenario}
          onToggleLiveData={() => setUseLiveData((v) => !v)}
          onOpenOnboarding={() => setOnboardingOpen(true)}
          onSwitchToClassic={onSwitchToClassic}
          onClose={() => setStyleOpen(false)}
        />
        <OnboardingSheet
          open={onboardingOpen}
          onClose={() => setOnboardingOpen(false)}
          onSelectHabit={(id) => {
            setActiveHabitId(id);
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
