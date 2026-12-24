"use client";

import React, { useEffect, useMemo, useState } from "react";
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
} from "@/lib/hebb/engine";
import type {
  Band,
  HabitTrack,
  HebbDayRecord,
  PaperFinish,
  ScenarioPreset,
  ThemeMode,
  VisualPlate,
} from "@/lib/hebb/types";
import {
  ArrowLeftRight,
  BookOpen,
  ChevronDown,
  Eye,
  ExternalLink,
  Home,
  LineChart,
  Lock,
  Moon,
  Palette,
  Plus,
  Shield,
  Sun,
  Wind,
} from "lucide-react";
import {
  OnboardingSheet,
  SafariShieldPreview,
  StudioSheet,
  WeeklyReviewSheet,
} from "./AuxiliarySheets";
import { BrainAtlasSvg } from "./BrainAtlasSvg";
import { NeuralPlateCanvas } from "./NeuralPlateCanvas";
import { QuickLogSheet } from "./QuickLogSheet";
import { SomaticSosModal } from "./SomaticSosModal";

type ActiveTab = "home" | "insights" | "blocker" | "research";

interface HebbDemoShellProps {
  onSwitchToClassic: () => void;
  sourceIncidents?: DashboardIncident[];
  classicLabel?: string;
}

const SCENARIO_OPTIONS: Array<{ id: ScenarioPreset; label: string }> = [
  { id: "realistic_90d", label: "Realistic 90d" },
  { id: "day0_fresh", label: "Day 0 Fresh" },
  { id: "day30_clean", label: "Day 30 Clean" },
  { id: "day90_archival", label: "Day 90 (<3k Groove)" },
  { id: "slip_after_60d", label: "60d Clean → 1 Slip" },
  { id: "fail_every_7d", label: "Fail Every 7d (182d)" },
  { id: "fail_every_day", label: "Fail Every Day (90d)" },
];

export function HebbDemoShell({
  onSwitchToClassic,
  sourceIncidents,
  classicLabel = "Classic Trajectory",
}: HebbDemoShellProps) {
  const [mounted, setMounted] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [plate, setPlate] = useState<VisualPlate>("cajal_ink");
  const [paperFinish, setPaperFinish] = useState<PaperFinish>("limestone");
  const [tab, setTab] = useState<ActiveTab>("home");

  const [habits, setHabits] = useState<HabitTrack[]>(() => createInitialHabits());
  const [activeHabitId, setActiveHabitId] = useState("pornography");
  const [showHabitMenu, setShowHabitMenu] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const [scenario, setScenario] = useState<ScenarioPreset>("realistic_90d");
  const [useLiveData, setUseLiveData] = useState(
    Boolean(sourceIncidents && sourceIncidents.length > 0)
  );

  // Modals & sheets
  const [logOpen, setLogOpen] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [shieldPreviewOpen, setShieldPreviewOpen] = useState(false);
  const [reviewsCompleted, setReviewsCompleted] = useState(3);

  // Insights interactive states
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [diaryRevealStep, setDiaryRevealStep] = useState<0 | 1 | 2>(0);
  const [sleepFilterShort, setSleepFilterShort] = useState(false);
  const [highlightedStudyId, setHighlightedStudyId] = useState<string | null>(null);
  const [researchTopic, setResearchTopic] = useState<"All" | "Urges" | "Sleep" | "Habits" | "Ethics">("All");

  // Blocker interactive states
  const [adultAuto, setAdultAuto] = useState(true);
  const [gamblingOn, setGamblingOn] = useState(true);
  const [showGamblingList, setShowGamblingList] = useState(false);
  const [customDomains, setCustomDomains] = useState<string[]>([
    "example-drift.com",
    "late-loop.net",
  ]);
  const [newDomain, setNewDomain] = useState("");
  const [strictLockHours, setStrictLockHours] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const activeHabit =
    habits.find((h) => h.id === activeHabitId) || habits[0];

  const effectiveRecords = useMemo<HebbDayRecord[]>(() => {
    if (useLiveData && sourceIncidents && sourceIncidents.length > 0 && activeHabit.id === "pornography") {
      return mapTrajectoryIncidentsToHebb(sourceIncidents);
    }
    return activeHabit.records;
  }, [useLiveData, sourceIncidents, activeHabit]);

  const snapshot = useMemo(
    () => computeHebbianSnapshot(activeHabit.id, effectiveRecords),
    [activeHabit.id, effectiveRecords]
  );

  const flashToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2400);
  };

  const applyScenario = (preset: ScenarioPreset) => {
    setScenario(preset);
    setUseLiveData(false);
    const nextRecords = generateScenarioRecords(preset);
    setHabits((prev) =>
      prev.map((h) =>
        h.id === activeHabit.id ? { ...h, records: nextRecords } : h
      )
    );
    setSelectedDate(null);
    setDiaryRevealStep(0);
    flashToast(`Loaded ${SCENARIO_OPTIONS.find((s) => s.id === preset)?.label}`);
  };

  const handleSaveEntry = (entry: {
    band: Band;
    defended: boolean;
    triggers: string[];
    units?: number;
    diaryNote?: string;
  }) => {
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
          diaryNote: entry.diaryNote ?? (idx >= 0 ? h.records[idx].diaryNote : undefined),
          diaryBlurred: true,
        };
        const nextRecs =
          idx >= 0
            ? h.records.map((r, i) => (i === idx ? updatedRecord : r))
            : [...h.records, updatedRecord];
        return { ...h, records: nextRecs };
      })
    );
    flashToast(
      entry.band === "clean"
        ? "Clean day logged"
        : entry.defended
        ? "Defended entry saved · upper continuity preserved"
        : "Logged · new waking day starts fresh"
    );
  };

  const handleUrgePassed = () => {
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
    flashToast("Urge Passed · +0 penalty");
  };

  const addCustomDomain = () => {
    const clean = newDomain.trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0];
    if (!clean || !clean.includes(".")) return;
    if (customDomains.length >= 10) {
      flashToast("Free cap: 10 custom domains");
      return;
    }
    if (!customDomains.includes(clean)) {
      setCustomDomains((prev) => [...prev, clean]);
    }
    setNewDomain("");
    flashToast(`Added ${clean}`);
  };

  const last7 = effectiveRecords.slice(-7);
  const showPauseAccessory =
    snapshot.lastBand === "amber" || snapshot.lastBand === "red_plus";

  // Heatmap (last 84 days = 12 weeks x 7 days)
  const heatmapDays = effectiveRecords.slice(-84);
  const inspectedRecord = selectedDate
    ? effectiveRecords.find((r) => r.logicalDate === selectedDate) || null
    : null;

  // Hourly distribution chart
  const hourlyBins = useMemo(() => {
    const bins = new Array(24).fill(0);
    for (const r of effectiveRecords) {
      if (r.band === "clean") continue;
      if (sleepFilterShort && (r.sleepHours ?? 7.5) >= 6.0) continue;
      const h = r.hourLogged ?? 23;
      bins[h] += 1;
    }
    const max = Math.max(1, ...bins);
    return { bins, max };
  }, [effectiveRecords, sleepFilterShort]);

  // Substance metrics
  const substanceStats = useMemo(() => {
    if (activeHabit.domain !== "substance") return null;
    const cleanDays = effectiveRecords.filter((r) => r.band === "clean").length;
    const avgDailyUnits = activeHabit.id === "alcohol" ? 1.8 : 4.0;
    const unitsAvoided = Math.round(cleanDays * avgDailyUnits);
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

  const jumpToStudy = (studyId: string) => {
    setResearchTopic("All");
    setHighlightedStudyId(studyId);
    setTab("research");
  };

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
        className="hebb-light min-h-screen w-full"
        style={{ backgroundColor: "#EBE6DC" }}
      />
    );
  }

  return (
    <div
      className={`${themeClass} min-h-screen w-full transition-colors duration-200`}
      style={{
        backgroundColor: "var(--hebb-outer-bg)",
        color: "var(--hebb-ink)",
      }}
    >
      {/* Quiet Demo Switcher Top Bar */}
      <div
        className="w-full border-b px-3 py-2 sticky top-0 z-30 backdrop-blur-sm"
        style={{
          borderColor: "var(--hebb-border)",
          backgroundColor: "var(--hebb-canvas)",
        }}
      >
        <div className="max-w-[920px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onSwitchToClassic}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-medium transition-colors"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-surface-elevated)",
                color: "var(--hebb-ink)",
              }}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>{classicLabel}</span>
            </button>
            <span
              className="hidden sm:inline font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded border"
              style={{
                borderColor: "var(--hebb-green)",
                color: "var(--hebb-green)",
              }}
            >
              New UI Demo · Sandbox
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {sourceIncidents && sourceIncidents.length > 0 && (
              <button
                type="button"
                onClick={() => setUseLiveData((v) => !v)}
                className="px-2 py-1 rounded-lg border text-[11px] font-mono"
                style={{
                  borderColor: useLiveData ? "var(--hebb-green)" : "var(--hebb-border)",
                  color: useLiveData ? "var(--hebb-green)" : "var(--hebb-ink-secondary)",
                }}
              >
                {useLiveData ? "Live Logs" : "Sample 90d"}
              </button>
            )}

            <select
              value={scenario}
              onChange={(e) => applyScenario(e.target.value as ScenarioPreset)}
              aria-label="Test Hebbian scenario"
              className="px-2 py-1 rounded-lg border text-[11px] font-mono focus:outline-none"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-surface-elevated)",
                color: "var(--hebb-ink)",
              }}
            >
              {SCENARIO_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setOnboardingOpen(true)}
              className="px-2 py-1 rounded-lg border text-[11px] font-mono"
              style={{
                borderColor: "var(--hebb-border)",
                color: "var(--hebb-ink-secondary)",
              }}
            >
              Onboarding
            </button>

            <button
              type="button"
              onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
              className="p-1.5 rounded-lg border"
              style={{
                borderColor: "var(--hebb-border)",
                color: "var(--hebb-ink-secondary)",
              }}
              aria-label="Toggle Light or Dark mode"
              title="Toggle Light / Dark"
            >
              {theme === "light" ? (
                <Moon className="w-3.5 h-3.5" />
              ) : (
                <Sun className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Centered mobile frame on desktop; edge-to-edge on mobile */}
      <div className="sm:py-6 flex justify-center">
        <div
          className="relative w-full max-w-[420px] min-h-[calc(100vh-52px)] sm:min-h-[780px] sm:rounded-[32px] sm:border flex flex-col overflow-hidden"
          style={{
            backgroundColor: "var(--hebb-canvas)",
            borderColor: "var(--hebb-border)",
            boxShadow:
              theme === "light"
                ? "0 18px 50px rgba(28, 33, 30, 0.08)"
                : "0 18px 50px rgba(0, 0, 0, 0.45)",
          }}
        >
          {/* Persistent Top App Chrome: Habit Switcher Pill + SOS Pill */}
          <div className="flex items-center justify-between px-4 pt-4 pb-2 relative z-20">
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowHabitMenu((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold"
                style={{
                  borderColor: "var(--hebb-border)",
                  backgroundColor: "var(--hebb-surface-elevated)",
                  color: "var(--hebb-ink)",
                }}
              >
                <span>{activeHabit.name}</span>
                <ChevronDown className="w-3.5 h-3.5" style={{ color: "var(--hebb-ink-tertiary)" }} />
              </button>

              {showHabitMenu && (
                <div
                  className="absolute left-0 mt-1.5 w-48 rounded-2xl border p-1.5 z-30 shadow-lg"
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
                        setSelectedDate(null);
                      }}
                      className="w-full px-3 py-2 rounded-xl flex items-center justify-between text-xs"
                      style={{
                        backgroundColor:
                          h.id === activeHabit.id
                            ? "var(--hebb-surface-recessed)"
                            : "transparent",
                        color: "var(--hebb-ink)",
                      }}
                    >
                      <span className="font-medium">{h.name}</span>
                      <span
                        className="text-[10px] font-mono"
                        style={{ color: "var(--hebb-ink-tertiary)" }}
                      >
                        {h.domain === "behavioral" ? "4-band" : "3-band"}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setStudioOpen(true)}
                className="p-2 rounded-full border"
                style={{
                  borderColor: "var(--hebb-border)",
                  backgroundColor: "var(--hebb-surface-elevated)",
                  color: "var(--hebb-ink-secondary)",
                }}
                aria-label="Open Studio"
                title="Visual Plates & Paper Studio"
              >
                <Palette className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setSosOpen(true)}
                className="px-3.5 py-1.5 rounded-full border text-xs font-mono font-semibold tracking-wide transition-opacity hover:opacity-85"
                style={{
                  borderColor: "var(--hebb-red)",
                  backgroundColor: "var(--hebb-surface-elevated)",
                  color: "var(--hebb-red)",
                }}
              >
                SOS
              </button>
            </div>
          </div>

          {/* Scrollable Main View Area */}
          <main className="flex-1 overflow-y-auto px-4 pb-28 pt-1 space-y-3.5">
            {/* ==================== TAB 1: HOME (S4) ==================== */}
            {tab === "home" && (
              <>
                <NeuralPlateCanvas
                  trackerId={activeHabit.id}
                  snapshot={snapshot}
                  plate={plate}
                  paperFinish={paperFinish}
                  habitName={activeHabit.name}
                />

                {/* Quiet Tabular Telemetry Strip */}
                <div
                  className="rounded-2xl border grid grid-cols-3 divide-x"
                  style={{
                    borderColor: "var(--hebb-border)",
                    backgroundColor: "var(--hebb-surface-elevated)",
                  }}
                >
                  <div className="p-3 text-center">
                    <div
                      className="text-lg font-mono tabular-nums font-semibold leading-tight"
                      style={{ color: "var(--hebb-ink)" }}
                    >
                      {snapshot.cleanStreakDays}d
                    </div>
                    <div
                      className="text-[10px] font-mono uppercase tracking-wider mt-0.5"
                      style={{ color: "var(--hebb-ink-tertiary)" }}
                    >
                      Clear
                    </div>
                  </div>
                  <div className="p-3 text-center" style={{ borderColor: "var(--hebb-border)" }}>
                    <div
                      className="text-lg font-mono tabular-nums font-semibold leading-tight"
                      style={{ color: "var(--hebb-green)" }}
                    >
                      {snapshot.percentDaysClean}%
                    </div>
                    <div
                      className="text-[10px] font-mono uppercase tracking-wider mt-0.5"
                      style={{ color: "var(--hebb-ink-tertiary)" }}
                    >
                      Clean
                    </div>
                  </div>
                  <div className="p-3 text-center" style={{ borderColor: "var(--hebb-border)" }}>
                    <div
                      className="text-lg font-mono tabular-nums font-semibold leading-tight"
                      style={{ color: "var(--hebb-ink)" }}
                    >
                      {snapshot.defendedCount}·{snapshot.surfedCount}
                    </div>
                    <div
                      className="text-[10px] font-mono uppercase tracking-wider mt-0.5"
                      style={{ color: "var(--hebb-ink-tertiary)" }}
                    >
                      Def·Surf
                    </div>
                  </div>
                </div>

                {/* 7-Day Sleep-Synced Rollover Dot Strip */}
                <div
                  className="rounded-2xl border p-3 space-y-2"
                  style={{
                    borderColor: "var(--hebb-border)",
                    backgroundColor: "var(--hebb-surface-elevated)",
                  }}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider" style={{ color: "var(--hebb-ink-tertiary)" }}>
                    <span>Last 7 waking days</span>
                    <span>Resets 0{activeHabit.wakeRolloverHour}:00</span>
                  </div>
                  <div className="grid grid-cols-7 gap-1 pt-0.5">
                    {last7.length > 0 ? (
                      last7.map((d) => {
                        const shortSleep = (d.sleepHours ?? 7) < 6.0;
                        const label = d.logicalDate.slice(8);
                        return (
                          <button
                            key={d.logicalDate}
                            type="button"
                            onClick={() => {
                              setSelectedDate(d.logicalDate);
                              setDiaryRevealStep(0);
                              setTab("insights");
                            }}
                            className="flex flex-col items-center gap-1 py-1 rounded-lg hover:opacity-80"
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-full border-2"
                              style={{
                                borderColor: dayColor(d.band),
                                backgroundColor:
                                  d.band === "clean" && d.urgesSurfed > 0
                                    ? "var(--hebb-green)"
                                    : d.band === "red" || d.band === "red_plus"
                                    ? dayColor(d.band)
                                    : "transparent",
                              }}
                            />
                            <span
                              className="text-[10px] font-mono tabular-nums"
                              style={{ color: "var(--hebb-ink-secondary)" }}
                            >
                              {label}
                            </span>
                            <span
                              className="text-[9px] font-mono"
                              style={{ color: shortSleep ? "var(--hebb-amber)" : "transparent" }}
                              title={shortSleep ? "Short sleep (<6h)" : ""}
                            >
                              ☾
                            </span>
                          </button>
                        );
                      })
                    ) : (
                      <div
                        className="col-span-7 text-center py-2 text-xs"
                        style={{ color: "var(--hebb-ink-tertiary)" }}
                      >
                        Day 0 · Ready
                      </div>
                    )}
                  </div>
                </div>

                {/* Active If-Then Card */}
                <div
                  className="rounded-2xl border border-l-[3px] p-3.5 space-y-1"
                  style={{
                    borderColor: "var(--hebb-border)",
                    borderLeftColor: "var(--hebb-slate)",
                    backgroundColor: "var(--hebb-surface-elevated)",
                  }}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider" style={{ color: "var(--hebb-ink-tertiary)" }}>
                    <span>If-Then Plan</span>
                    <button
                      type="button"
                      onClick={() => setReviewOpen(true)}
                      className="underline underline-offset-2"
                      style={{ color: "var(--hebb-slate)" }}
                    >
                      Weekly Review ({reviewsCompleted}/4)
                    </button>
                  </div>
                  <p className="text-xs leading-snug" style={{ color: "var(--hebb-ink)" }}>
                    <span style={{ color: "var(--hebb-ink-tertiary)" }}>IF</span> {activeHabit.ifCue}{" "}
                    <span style={{ color: "var(--hebb-green)" }}>→ THEN</span> {activeHabit.thenAction}
                  </p>
                </div>

                {/* Quick secondary row */}
                <div className="flex items-center justify-between text-[11px] font-mono px-1" style={{ color: "var(--hebb-ink-tertiary)" }}>
                  <span>
                    {scenario === "fail_every_7d"
                      ? "Leaky-Integrator check: capped D1-2"
                      : scenario === "fail_every_day"
                      ? "Leaky-Integrator check: pinned at 1,500"
                      : "Non-punitive · zero fake % rewired"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setStudioOpen(true)}
                    className="underline underline-offset-2"
                    style={{ color: "var(--hebb-ink-secondary)" }}
                  >
                    Plates
                  </button>
                </div>
              </>
            )}

            {/* ==================== TAB 2: INSIGHTS (S7) ==================== */}
            {tab === "insights" && (
              <>
                <div className="flex items-baseline justify-between px-0.5">
                  <div>
                    <h2
                      className="text-xl font-semibold tracking-tight"
                      style={{ fontFamily: "var(--hebb-serif)" }}
                    >
                      Insights
                    </h2>
                    <p className="text-[11px] font-mono" style={{ color: "var(--hebb-ink-tertiary)" }}>
                      {activeHabit.name} · {effectiveRecords.length} waking days
                    </p>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <span className="text-xl font-semibold" style={{ color: "var(--hebb-green)" }}>
                      {snapshot.percentDaysClean}%
                    </span>
                    <span className="block text-[10px]" style={{ color: "var(--hebb-ink-tertiary)" }}>
                      Days Clean
                    </span>
                  </div>
                </div>

                {/* Domain-specific telemetry row */}
                {activeHabit.domain === "behavioral" ? (
                  <div
                    className="grid grid-cols-2 gap-2 text-xs font-mono"
                  >
                    <div
                      className="rounded-xl border p-3"
                      style={{ borderColor: "var(--hebb-border)", backgroundColor: "var(--hebb-surface-elevated)" }}
                    >
                      <span className="block text-[10px]" style={{ color: "var(--hebb-ink-tertiary)" }}>
                        SHIELD DEFLECTS
                      </span>
                      <span className="text-base font-semibold tabular-nums">{snapshot.shieldDeflects}</span>
                    </div>
                    <div
                      className="rounded-xl border p-3"
                      style={{ borderColor: "var(--hebb-border)", backgroundColor: "var(--hebb-surface-elevated)" }}
                    >
                      <span className="block text-[10px]" style={{ color: "var(--hebb-ink-tertiary)" }}>
                        DEFENDED &amp; SURFED
                      </span>
                      <span className="text-base font-semibold tabular-nums">
                        {snapshot.defendedCount + snapshot.surfedCount}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div
                    className="grid grid-cols-2 gap-2 text-xs font-mono"
                  >
                    <div
                      className="rounded-xl border p-3"
                      style={{ borderColor: "var(--hebb-border)", backgroundColor: "var(--hebb-surface-elevated)" }}
                    >
                      <span className="block text-[10px]" style={{ color: "var(--hebb-ink-tertiary)" }}>
                        MONEY SAVED
                      </span>
                      <span className="text-base font-semibold tabular-nums" style={{ color: "var(--hebb-green)" }}>
                        ${substanceStats?.saved ?? 0}
                      </span>
                    </div>
                    <div
                      className="rounded-xl border p-3"
                      style={{ borderColor: "var(--hebb-border)", backgroundColor: "var(--hebb-surface-elevated)" }}
                    >
                      <span className="block text-[10px]" style={{ color: "var(--hebb-ink-tertiary)" }}>
                        {activeHabit.id === "alcohol" ? "EST. KCAL AVOIDED" : "EST. UNITS AVOIDED"}
                      </span>
                      <span className="text-base font-semibold tabular-nums">
                        {activeHabit.id === "alcohol"
                          ? `${substanceStats?.kcal ?? 0}`
                          : Math.round(effectiveRecords.filter((r) => r.band === "clean").length * 4)}
                      </span>
                    </div>
                  </div>
                )}

                {/* Interactive 84-day cadence heatmap */}
                <div
                  className="rounded-2xl border p-3.5 space-y-2.5"
                  style={{ borderColor: "var(--hebb-border)", backgroundColor: "var(--hebb-surface-elevated)" }}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono" style={{ color: "var(--hebb-ink-tertiary)" }}>
                    <span>12-WEEK CADENCE</span>
                    <span>Tap square</span>
                  </div>
                  <div className="grid grid-cols-12 gap-1">
                    {heatmapDays.map((d) => {
                      const isSel = selectedDate === d.logicalDate;
                      return (
                        <button
                          key={d.logicalDate}
                          type="button"
                          onClick={() => {
                            setSelectedDate(d.logicalDate);
                            setDiaryRevealStep(0);
                          }}
                          title={`${d.logicalDate}: ${d.band}`}
                          className="aspect-square rounded-[3px] border transition-transform"
                          style={{
                            backgroundColor:
                              d.band === "clean"
                                ? "var(--hebb-green)"
                                : dayColor(d.band),
                            opacity: d.band === "clean" ? (d.urgesSurfed > 0 ? 0.92 : 0.32) : 0.92,
                            borderColor: isSel ? "var(--hebb-ink)" : "transparent",
                            borderWidth: isSel ? "1.5px" : "1px",
                          }}
                        />
                      );
                    })}
                  </div>

                  {/* Selected Day Inspection + 2-Tap Blurred Personal Diary Gate */}
                  {inspectedRecord && (
                    <div
                      className="rounded-xl p-3 border text-xs space-y-2 mt-2"
                      style={{
                        borderColor: "var(--hebb-border)",
                        backgroundColor: "var(--hebb-surface-recessed)",
                      }}
                    >
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="font-semibold">{inspectedRecord.logicalDate}</span>
                        <span style={{ color: dayColor(inspectedRecord.band) }}>
                          {activeHabit.customBandLabels[inspectedRecord.band]}
                          {inspectedRecord.defended ? " · Defended" : ""}
                        </span>
                      </div>
                      <div className="text-[11px]" style={{ color: "var(--hebb-ink-secondary)" }}>
                        Sleep: {inspectedRecord.sleepHours?.toFixed(1) ?? "7.2"}h · Triggers:{" "}
                        {inspectedRecord.triggers.length > 0
                          ? inspectedRecord.triggers.join(", ")
                          : "None"}
                      </div>

                      {inspectedRecord.diaryNote && (
                        <div className="pt-1.5 border-t space-y-1.5" style={{ borderColor: "var(--hebb-border)" }}>
                          <div className="flex items-center justify-between text-[10px] font-mono" style={{ color: "var(--hebb-ink-tertiary)" }}>
                            <span className="inline-flex items-center gap-1">
                              <Lock className="w-3 h-3" /> PERSONAL DIARY
                            </span>
                            {diaryRevealStep < 2 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setDiaryRevealStep((s) => (s === 0 ? 1 : 2))
                                }
                                className="inline-flex items-center gap-1 underline"
                                style={{ color: "var(--hebb-slate)" }}
                              >
                                <Eye className="w-3 h-3" />
                                {diaryRevealStep === 0 ? "Reveal" : "Confirm reveal?"}
                              </button>
                            )}
                          </div>
                          {diaryRevealStep === 1 && (
                            <p className="text-[11px]" style={{ color: "var(--hebb-amber)" }}>
                              Viewing past failure notes can cue urges. Tap Confirm to unblur.
                            </p>
                          )}
                          <p
                            className="text-xs leading-snug transition-all"
                            style={{
                              filter: diaryRevealStep === 2 ? "none" : "blur(4px)",
                              userSelect: diaryRevealStep === 2 ? "auto" : "none",
                            }}
                          >
                            {inspectedRecord.diaryNote}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* 24h Peak Vulnerability Bar Chart */}
                <div
                  className="rounded-2xl border p-3.5 space-y-2.5"
                  style={{ borderColor: "var(--hebb-border)", backgroundColor: "var(--hebb-surface-elevated)" }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono uppercase tracking-wider" style={{ color: "var(--hebb-ink-tertiary)" }}>
                      24h Vulnerability Window
                    </span>
                    <button
                      type="button"
                      onClick={() => setSleepFilterShort((v) => !v)}
                      className="px-2 py-0.5 rounded-full text-[10px] font-mono border"
                      style={{
                        borderColor: sleepFilterShort ? "var(--hebb-amber)" : "var(--hebb-border)",
                        color: sleepFilterShort ? "var(--hebb-amber)" : "var(--hebb-ink-secondary)",
                      }}
                    >
                      {sleepFilterShort ? "<6h sleep ON" : "<6h sleep filter"}
                    </button>
                  </div>
                  <div className="flex items-end gap-[2px] h-16 pt-2">
                    {hourlyBins.bins.map((cnt, h) => {
                      const pct = Math.max(cnt > 0 ? 18 : 6, (cnt / hourlyBins.max) * 100);
                      const isNight = h >= 22 || h < 3;
                      return (
                        <div key={h} className="flex-1 flex flex-col items-center justify-end h-full">
                          <div
                            className="w-full rounded-t-[2px]"
                            title={`${h}:00 — ${cnt} events`}
                            style={{
                              height: `${pct}%`,
                              backgroundColor:
                                cnt === 0
                                  ? "var(--hebb-surface-recessed)"
                                  : isNight
                                  ? "var(--hebb-amber)"
                                  : "var(--hebb-slate)",
                            }}
                          />
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-between text-[9px] font-mono" style={{ color: "var(--hebb-ink-tertiary)" }}>
                    <span>00:00</span>
                    <span>06:00</span>
                    <span>12:00</span>
                    <span>18:00</span>
                    <span>23:00</span>
                  </div>
                </div>

                {/* 2D Copperplate Brain Atlas */}
                <BrainAtlasSvg onOpenStudy={jumpToStudy} />

                {/* WOPR-Safe Non-Clinical Weekly Pattern Summary */}
                <div
                  className="rounded-2xl border p-3.5 space-y-1.5"
                  style={{ borderColor: "var(--hebb-border)", backgroundColor: "var(--hebb-surface-elevated)" }}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider" style={{ color: "var(--hebb-ink-tertiary)" }}>
                    <span>Weekly Pattern Digest</span>
                    <span>Plus · ZDR</span>
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: "var(--hebb-ink)" }}>
                    Over the past 4 weeks, entries clustered between 22:00 and 01:00 on nights following under 6.0 hours of recorded sleep. Two mid-course pauses reduced severity relative to prior cycles.
                  </p>
                  <p className="text-[10px] font-mono" style={{ color: "var(--hebb-ink-tertiary)" }}>
                    Automated timing summary · Non-clinical · Opt-out in Settings
                  </p>
                </div>
              </>
            )}

            {/* ==================== TAB 3: BLOCKER (S8) ==================== */}
            {tab === "blocker" && (
              <>
                <div className="flex items-center justify-between">
                  <div>
                    <h2
                      className="text-xl font-semibold tracking-tight"
                      style={{ fontFamily: "var(--hebb-serif)" }}
                    >
                      Blocker
                    </h2>
                    <p className="text-[11px] font-mono" style={{ color: "var(--hebb-green)" }}>
                      Protection: Active
                      {strictLockHours ? ` · Locked ${strictLockHours}h` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShieldPreviewOpen(true)}
                    className="px-2.5 py-1.5 rounded-full border text-[11px] font-mono"
                    style={{
                      borderColor: "var(--hebb-slate)",
                      color: "var(--hebb-slate)",
                    }}
                  >
                    Preview Shield
                  </button>
                </div>

                {/* Core Free Protections */}
                <div
                  className="rounded-2xl border divide-y"
                  style={{ borderColor: "var(--hebb-border)", backgroundColor: "var(--hebb-surface-elevated)" }}
                >
                  <div className="p-3.5 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-semibold">Adult Content (.auto)</div>
                      <div className="text-[11px]" style={{ color: "var(--hebb-ink-tertiary)" }}>
                        Free · System WebContentFilter
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(strictLockHours)}
                      onClick={() => setAdultAuto((v) => !v)}
                      className="px-3 py-1 rounded-full text-[11px] font-mono border disabled:opacity-50"
                      style={{
                        borderColor: adultAuto ? "var(--hebb-green)" : "var(--hebb-border)",
                        color: adultAuto ? "var(--hebb-green)" : "var(--hebb-ink-tertiary)",
                      }}
                    >
                      {adultAuto ? "ON" : "OFF"}
                    </button>
                  </div>

                  <div className="p-3.5 space-y-2.5" style={{ borderColor: "var(--hebb-border)" }}>
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs font-semibold">Gambling Pack (Top 35)</div>
                        <button
                          type="button"
                          onClick={() => setShowGamblingList((v) => !v)}
                          className="text-[11px] underline underline-offset-2"
                          style={{ color: "var(--hebb-slate)" }}
                        >
                          {showGamblingList ? "Hide domains" : "Inspect 35 active domains"}
                        </button>
                      </div>
                      <button
                        type="button"
                        disabled={Boolean(strictLockHours)}
                        onClick={() => setGamblingOn((v) => !v)}
                        className="px-3 py-1 rounded-full text-[11px] font-mono border disabled:opacity-50"
                        style={{
                          borderColor: gamblingOn ? "var(--hebb-green)" : "var(--hebb-border)",
                          color: gamblingOn ? "var(--hebb-green)" : "var(--hebb-ink-tertiary)",
                        }}
                      >
                        {gamblingOn ? "ON" : "OFF"}
                      </button>
                    </div>
                    {showGamblingList && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {TOP_35_GAMBLING_DOMAINS.map((d) => (
                          <span
                            key={d}
                            className="px-2 py-0.5 rounded border text-[10px] font-mono"
                            style={{
                              borderColor: "var(--hebb-border)",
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
                </div>

                {/* Custom Domains */}
                <div
                  className="rounded-2xl border p-3.5 space-y-2.5"
                  style={{ borderColor: "var(--hebb-border)", backgroundColor: "var(--hebb-surface-elevated)" }}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono" style={{ color: "var(--hebb-ink-tertiary)" }}>
                    <span>CUSTOM DOMAINS</span>
                    <span>{customDomains.length} / 10 free</span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={newDomain}
                      onChange={(e) => setNewDomain(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") addCustomDomain();
                      }}
                      placeholder="add-domain.com"
                      className="flex-1 px-3 py-2 rounded-xl border text-xs font-mono focus:outline-none"
                      style={{
                        borderColor: "var(--hebb-border)",
                        backgroundColor: "var(--hebb-surface-recessed)",
                        color: "var(--hebb-ink)",
                      }}
                    />
                    <button
                      type="button"
                      onClick={addCustomDomain}
                      className="px-3.5 rounded-xl text-xs font-semibold"
                      style={{ backgroundColor: "var(--hebb-ink)", color: "var(--hebb-surface-elevated)" }}
                    >
                      Add
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {customDomains.map((d) => (
                      <span
                        key={d}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-mono"
                        style={{
                          borderColor: "var(--hebb-border)",
                          backgroundColor: "var(--hebb-surface-recessed)",
                        }}
                      >
                        {d}
                        {!strictLockHours && (
                          <button
                            type="button"
                            onClick={() => setCustomDomains((prev) => prev.filter((x) => x !== d))}
                            aria-label={`Remove ${d}`}
                          >
                            ×
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Schedules & 24h Strict Lock-In */}
                <div
                  className="rounded-2xl border divide-y"
                  style={{ borderColor: "var(--hebb-border)", backgroundColor: "var(--hebb-surface-elevated)" }}
                >
                  <div className="p-3.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold">Bedtime Lockout</div>
                      <div className="text-[11px] font-mono" style={{ color: "var(--hebb-ink-tertiary)" }}>
                        23:00 – 06:00 · AlarmKit
                      </div>
                    </div>
                    <span className="font-mono text-[11px]" style={{ color: "var(--hebb-green)" }}>
                      Armed
                    </span>
                  </div>
                  <div className="p-3.5 flex items-center justify-between text-xs" style={{ borderColor: "var(--hebb-border)" }}>
                    <div>
                      <div className="font-semibold">Strict Lock-In</div>
                      <div className="text-[11px]" style={{ color: "var(--hebb-ink-tertiary)" }}>
                        Blocks disabling rules early
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setStrictLockHours((h) => (h ? null : 24));
                        flashToast(strictLockHours ? "Demo lock released" : "24h Strict Lock armed (demo)");
                      }}
                      className="px-3 py-1 rounded-full text-[11px] font-mono border"
                      style={{
                        borderColor: strictLockHours ? "var(--hebb-amber)" : "var(--hebb-border)",
                        color: strictLockHours ? "var(--hebb-amber)" : "var(--hebb-ink)",
                      }}
                    >
                      {strictLockHours ? "24h Active" : "Lock 24h"}
                    </button>
                  </div>
                </div>

                {/* Plus Network Controls */}
                <div
                  className="rounded-2xl border divide-y"
                  style={{ borderColor: "var(--hebb-border)", backgroundColor: "var(--hebb-surface-elevated)" }}
                >
                  <div className="p-3.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold">Encrypted DoH DNS</div>
                      <div className="text-[11px]" style={{ color: "var(--hebb-ink-tertiary)" }}>
                        Fly.io Blocky · ~850k rules · Zero logs
                      </div>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded border" style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink-tertiary)" }}>
                      Plus
                    </span>
                  </div>
                  <div className="p-3.5 flex items-center justify-between text-xs" style={{ borderColor: "var(--hebb-border)" }}>
                    <div>
                      <div className="font-semibold">Partner Unlock</div>
                      <div className="text-[11px]" style={{ color: "var(--hebb-ink-tertiary)" }}>
                        Email confirm link · 48h offline failsafe
                      </div>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded border" style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink-tertiary)" }}>
                      Plus
                    </span>
                  </div>
                </div>
              </>
            )}

            {/* ==================== TAB 4: RESEARCH (S9) ==================== */}
            {tab === "research" && (
              <>
                <div>
                  <h2
                    className="text-xl font-semibold tracking-tight"
                    style={{ fontFamily: "var(--hebb-serif)" }}
                  >
                    Research
                  </h2>
                  <p className="text-[11px] font-mono" style={{ color: "var(--hebb-ink-tertiary)" }}>
                    {RESEARCH_STUDIES.length} core citations shown (35 in full spec)
                  </p>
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
                        className="px-3 py-1 rounded-full border text-xs font-medium"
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

                <div className="space-y-2.5">
                  {filteredStudies.map((s) => {
                    const hl = highlightedStudyId === s.id;
                    return (
                      <article
                        key={s.id}
                        className="rounded-2xl border p-3.5 space-y-1.5"
                        style={{
                          borderColor: hl ? "var(--hebb-green)" : "var(--hebb-border)",
                          backgroundColor: "var(--hebb-surface-elevated)",
                        }}
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px] font-mono" style={{ color: "var(--hebb-ink-tertiary)" }}>
                          <span>{s.topic.toUpperCase()}</span>
                          <span>{s.identifier}</span>
                        </div>
                        <h3 className="text-xs font-semibold leading-snug">
                          {s.authors} ({s.year}) — {s.journal}
                        </h3>
                        <p className="text-xs leading-relaxed" style={{ color: "var(--hebb-ink-secondary)" }}>
                          {s.finding}
                        </p>
                        <p className="text-[11px] font-medium" style={{ color: "var(--hebb-green)" }}>
                          In Hebb: {s.mapping}
                        </p>
                        <a
                          href={s.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-mono underline underline-offset-2 pt-0.5"
                          style={{ color: "var(--hebb-slate)" }}
                        >
                          Open Source <ExternalLink className="w-3 h-3" />
                        </a>
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </main>

          {/* Conditional Toast Notification */}
          {toast && (
            <div
              className="absolute bottom-24 left-1/2 -translate-x-1/2 z-40 px-3.5 py-2 rounded-full border text-[11px] font-mono whitespace-nowrap shadow-md"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-ink)",
                color: "var(--hebb-surface-elevated)",
              }}
            >
              {toast}
            </div>
          )}

          {/* Bottom Navigation Bar + Contextual Pause Accessory + Detached + FAB */}
          <div className="absolute bottom-0 inset-x-0 px-3 pb-3 pt-1 pointer-events-none z-20 space-y-2">
            {showPauseAccessory && (
              <div className="pointer-events-auto flex justify-center">
                <button
                  type="button"
                  onClick={() => setSosOpen(true)}
                  className="px-4 py-1.5 rounded-full border text-xs font-mono font-medium inline-flex items-center gap-2 shadow-sm"
                  style={{
                    borderColor: "var(--hebb-amber)",
                    backgroundColor: "var(--hebb-surface-elevated)",
                    color: "var(--hebb-amber)",
                  }}
                >
                  <Wind className="w-3.5 h-3.5" />
                  <span>Pause · 60s</span>
                </button>
              </div>
            )}

            <div className="flex items-center gap-2.5 pointer-events-auto">
              <nav
                className="flex-1 h-[58px] rounded-full border grid grid-cols-4 px-1.5 backdrop-blur-md"
                style={{
                  borderColor: "var(--hebb-border)",
                  backgroundColor:
                    theme === "light"
                      ? "rgba(250, 248, 244, 0.90)"
                      : "rgba(28, 32, 35, 0.90)",
                }}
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
                      className="flex flex-col items-center justify-center gap-0.5 rounded-full transition-colors"
                      style={{
                        color: active ? "var(--hebb-green)" : "var(--hebb-ink-secondary)",
                        fontWeight: active ? 600 : 400,
                      }}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="text-[10px] leading-none">{label}</span>
                    </button>
                  );
                })}
              </nav>

              {/* Detached Circular + Quick-Log FAB */}
              <button
                type="button"
                onClick={() => setLogOpen(true)}
                className="w-[54px] h-[54px] rounded-full shrink-0 flex items-center justify-center shadow-lg transition-transform active:scale-95"
                style={{
                  backgroundColor: "var(--hebb-green)",
                  color: "var(--hebb-surface-elevated)",
                }}
                aria-label="Quick log entry"
                title="Quick Log (4s)"
              >
                <Plus className="w-5 h-5 stroke-[2.5]" />
              </button>
            </div>
          </div>

          {/* Overlays & Sheets */}
          <QuickLogSheet
            open={logOpen}
            habit={activeHabit}
            onClose={() => setLogOpen(false)}
            onSave={handleSaveEntry}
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
              setHabits((prev) =>
                prev.map((h) =>
                  h.id === activeHabit.id
                    ? { ...h, ifCue: cue, thenAction: action }
                    : h
                )
              );
              setReviewsCompleted((c) => Math.min(4, c + 1));
              flashToast("Weekly Review saved");
            }}
          />
          <StudioSheet
            open={studioOpen}
            plate={plate}
            paperFinish={paperFinish}
            theme={theme}
            habit={activeHabit}
            onSelectPlate={setPlate}
            onSelectFinish={(f) => {
              setPaperFinish(f);
              setTheme(f === "slate" ? "dark" : "light");
            }}
            onToggleTheme={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
            onUpdateLabels={(customBandLabels) =>
              setHabits((prev) =>
                prev.map((h) =>
                  h.id === activeHabit.id ? { ...h, customBandLabels } : h
                )
              )
            }
            onClose={() => setStudioOpen(false)}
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
    </div>
  );
}
