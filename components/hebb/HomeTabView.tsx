"use client";

import React, { useEffect, useState } from "react";
import { formatReadableDate, weekdayLetter } from "@/lib/hebb/engine";
import type {
  ArtworkStyle,
  HabitTrack,
  HebbDayRecord,
  HebbSnapshot,
  ResearchStudy,
  ScenarioPreset,
  ThemeMode,
} from "@/lib/hebb/types";
import { bandColor, MILESTONES } from "@/lib/hebb/ui";
import { ArrowRight, Plus, ShieldCheck, Wind } from "lucide-react";
import { PathwaysArtwork } from "./PathwaysArtwork";

interface HomeTabViewProps {
  habit: HabitTrack;
  records: HebbDayRecord[];
  snapshot: HebbSnapshot;
  scenario: ScenarioPreset;
  artwork: ArtworkStyle;
  theme: ThemeMode;
  reversionPulseAt: number | null;
  todayRecord: HebbDayRecord | null;
  reviewsCompleted: number;
  protectionTitle: string;
  protectionDetail: string;
  studies: ResearchStudy[];
  onOpenAppearance: () => void;
  onOpenSos: () => void;
  onUrgePassed: () => void;
  onSelectDay: (iso: string) => void;
  onSavePlan: (cue: string, action: string) => void;
  onOpenReview: () => void;
  onOpenProtection: () => void;
  onReadStudy: (studyId: string) => void;
}

function dayOfYearIndex(len: number): number {
  if (len <= 0) return 0;
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const day = Math.floor((now.getTime() - start.getTime()) / 86400000);
  return day % len;
}

export function HomeTabView({
  habit,
  records,
  snapshot,
  scenario,
  artwork,
  theme,
  reversionPulseAt,
  todayRecord,
  reviewsCompleted,
  protectionTitle,
  protectionDetail,
  studies,
  onOpenAppearance,
  onOpenSos,
  onUrgePassed,
  onSelectDay,
  onSavePlan,
  onOpenReview,
  onOpenProtection,
  onReadStudy,
}: HomeTabViewProps) {
  const [editingPlan, setEditingPlan] = useState(false);
  const [cueDraft, setCueDraft] = useState(habit.ifCue);
  const [actionDraft, setActionDraft] = useState(habit.thenAction);
  const [studyOffset, setStudyOffset] = useState(0);

  useEffect(() => {
    setEditingPlan(false);
    setStudyOffset(0);
  }, [habit.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && editingPlan) setEditingPlan(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editingPlan]);

  const heroTitle =
    records.length === 0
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
    records.length === 0
      ? `Resets ${habit.wakeRolloverHour}:00 AM · zero data yet`
      : `${snapshot.percentDaysClean}% clear · ${snapshot.defendedCount} caught early · ${snapshot.surfedCount} urges passed`;

  const last7 = records.slice(-7);
  const showPauseAccessory =
    snapshot.lastBand === "amber" || snapshot.lastBand === "red_plus";

  const nextMilestone = MILESTONES.find((m) => m > snapshot.cleanStreakDays) || 365;
  const prevMilestone = [...MILESTONES].reverse().find((m) => m <= snapshot.cleanStreakDays) || 0;
  const milestonePct = Math.min(
    100,
    Math.max(
      4,
      Math.round(
        ((snapshot.cleanStreakDays - prevMilestone) / Math.max(1, nextMilestone - prevMilestone)) *
          100
      )
    )
  );
  const daysToMilestone = Math.max(0, nextMilestone - snapshot.cleanStreakDays);

  const studyIdx =
    studies.length > 0 ? (dayOfYearIndex(studies.length) + studyOffset) % studies.length : 0;
  const dailyStudy = studies[studyIdx] || null;

  return (
    <div className="flex flex-col pb-8">
      <PathwaysArtwork
        snapshot={snapshot}
        artwork={artwork}
        theme={theme}
        habitName={habit.name}
        reversionPulseAt={reversionPulseAt}
        onOpenAppearance={onOpenAppearance}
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
          <p className="text-xs leading-relaxed tabular-nums" style={{ color: "var(--hebb-ink-secondary)" }}>
            {heroSubtitle}
          </p>
        </div>

        {showPauseAccessory && (
          <button
            type="button"
            onClick={onOpenSos}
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

        {/* 2. Today's Status & Instant Urge Passed */}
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
                style={{ backgroundColor: bandColor(todayRecord?.band || "clean") }}
              />
              <span className="truncate">
                {habit.customBandLabels[todayRecord?.band || "clean"]}
              </span>
              {(todayRecord?.urgesSurfed ?? 0) > 0 && (
                <span className="text-xs tabular-nums" style={{ color: "var(--hebb-ink-tertiary)" }}>
                  · {todayRecord?.urgesSurfed} passed
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onUrgePassed}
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

        {/* 3. Past 7 Days Strip */}
        <div className="pt-4 border-t space-y-2.5" style={{ borderColor: "var(--hebb-border)" }}>
          <div
            className="flex items-center justify-between text-xs"
            style={{ color: "var(--hebb-ink-secondary)" }}
          >
            <span>Past 7 days</span>
            <span style={{ color: "var(--hebb-ink-tertiary)" }}>
              Resets {habit.wakeRolloverHour}:00 AM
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
                  habit.customBandLabels[d.band]
                }${isClean && d.urgesSurfed > 0 ? " (urge passed)" : ""}${
                  shortSleep ? ", under 6h sleep" : ""
                }`;
                return (
                  <button
                    key={d.logicalDate}
                    type="button"
                    onClick={() => onSelectDay(d.logicalDate)}
                    className="min-h-[52px] flex flex-col items-center justify-center gap-1.5 rounded-lg transition-colors hover:bg-black/5"
                    aria-label={dayDesc}
                    title={dayDesc}
                  >
                    <span className="text-xs" style={{ color: "var(--hebb-ink-tertiary)" }}>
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
                        borderColor: bandColor(d.band),
                        backgroundColor: filled ? bandColor(d.band) : "transparent",
                      }}
                    />
                    <span
                      className="h-1 w-1 rounded-full"
                      style={{
                        backgroundColor: shortSleep ? "var(--hebb-amber)" : "transparent",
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
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--hebb-green)" }} />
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
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: "var(--hebb-amber)" }} />
              &lt;6h sleep
            </span>
          </div>
        </div>

        {/* 4. Plain-English When / I'll Plan */}
        <section className="pt-4 border-t space-y-2.5" style={{ borderColor: "var(--hebb-border)" }}>
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-medium" style={{ color: "var(--hebb-ink-secondary)" }}>
              Your plan
            </div>
            <div className="flex items-center gap-3 text-xs">
              {!editingPlan && (
                <button
                  type="button"
                  onClick={() => {
                    setCueDraft(habit.ifCue);
                    setActionDraft(habit.thenAction);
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
                onClick={onOpenReview}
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
                  When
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
                  I&apos;ll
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
                    if (nextCue && nextAct) onSavePlan(nextCue, nextAct);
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
                  className="text-[11px] font-semibold uppercase tracking-wide w-11 shrink-0"
                  style={{ color: "var(--hebb-ink-tertiary)" }}
                >
                  When
                </span>
                <span className="leading-snug">{habit.ifCue}</span>
              </div>
              <div
                className="px-3.5 py-2.5 flex items-baseline gap-2.5"
                style={{ borderColor: "var(--hebb-border)" }}
              >
                <span
                  className="text-[11px] font-semibold uppercase tracking-wide w-11 shrink-0"
                  style={{ color: "var(--hebb-green)" }}
                >
                  I&apos;ll
                </span>
                <span className="leading-snug">{habit.thenAction}</span>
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
              <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: "var(--hebb-green)" }} />
              <span className="truncate">{protectionTitle}</span>
            </div>
            <p className="text-xs mt-0.5 truncate" style={{ color: "var(--hebb-ink-secondary)" }}>
              {protectionDetail}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenProtection}
            className="min-h-[34px] px-3 rounded-lg border text-xs font-medium shrink-0"
            style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink)" }}
          >
            Manage
          </button>
        </div>

        {/* 6. Next Milestone Progress */}
        <section className="pt-4 border-t space-y-1.5" style={{ borderColor: "var(--hebb-border)" }}>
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
              style={{ width: `${milestonePct}%`, backgroundColor: "var(--hebb-green)" }}
            />
          </div>
        </section>

        {/* 7. Today's Study (Rotating verified peer-reviewed science, calm non-shaming framing) */}
        {dailyStudy && (
          <section
            className="pt-4 border-t space-y-2"
            style={{ borderColor: "var(--hebb-border)" }}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium" style={{ color: "var(--hebb-ink-secondary)" }}>
                Today&apos;s study
              </span>
              {studies.length > 1 && (
                <button
                  type="button"
                  onClick={() => setStudyOffset((o) => o + 1)}
                  className="underline underline-offset-4"
                  style={{ color: "var(--hebb-ink-tertiary)" }}
                >
                  Next
                </button>
              )}
            </div>
            <div
              className="rounded-lg border p-3.5 space-y-2"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-surface-elevated)",
              }}
            >
              <p className="text-sm leading-relaxed" style={{ color: "var(--hebb-ink)" }}>
                {dailyStudy.dailyTakeaway || dailyStudy.finding}
              </p>
              <div className="flex items-center justify-between gap-2 pt-0.5 text-xs">
                <span className="truncate tabular-nums" style={{ color: "var(--hebb-ink-tertiary)" }}>
                  {dailyStudy.authors} ({dailyStudy.year}) · {dailyStudy.identifier}
                </span>
                <button
                  type="button"
                  onClick={() => onReadStudy(dailyStudy.id)}
                  className="inline-flex items-center gap-1 font-medium shrink-0 underline underline-offset-4"
                  style={{ color: "var(--hebb-green)" }}
                >
                  Read study
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
