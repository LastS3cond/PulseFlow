"use client";

import React, { useMemo, useState } from "react";
import { formatReadableDate } from "@/lib/hebb/engine";
import type { HabitTrack, HebbDayRecord, HebbSnapshot } from "@/lib/hebb/types";
import { bandColor, computeLocalPatternSummary, monthShortFromIso } from "@/lib/hebb/ui";

import { FREE_INSIGHTS_DAYS } from "@/lib/hebb/data";

interface InsightsTabViewProps {
  habit: HabitTrack;
  records: HebbDayRecord[];
  snapshot: HebbSnapshot;
  isPlus?: boolean;
  onSelectDay: (iso: string) => void;
}

export function InsightsTabView({
  habit,
  records,
  snapshot,
  isPlus = false,
  onSelectDay,
}: InsightsTabViewProps) {
  const [sleepFilterShort, setSleepFilterShort] = useState(false);

  const scopedRecords = useMemo(
    () => (isPlus ? records : records.slice(-FREE_INSIGHTS_DAYS)),
    [isPlus, records]
  );

  const calendarWeeks = useMemo(() => {
    const slice = scopedRecords.slice(-84);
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
  }, [scopedRecords]);

  const analytics = useMemo(() => {
    const bins = new Array(24).fill(0);
    const triggerCounts = new Map<string, number>();

    for (const r of scopedRecords) {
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
  }, [scopedRecords, sleepFilterShort]);

  const substanceStats = useMemo(() => {
    if (habit.domain !== "substance") return null;
    const cleanDays = scopedRecords.filter((r) => r.band === "clean").length;
    const avgDaily = habit.id === "alcohol" ? 1.8 : 4.0;
    const unitsAvoided = Math.round(cleanDays * avgDaily);
    return {
      saved: Math.round(unitsAvoided * (habit.unitCost || 0)),
      kcal: Math.round(unitsAvoided * (habit.unitCalories || 0)),
      unitsAvoided,
    };
  }, [habit, scopedRecords]);

  const localSummary = useMemo(
    () => computeLocalPatternSummary(habit, scopedRecords),
    [habit, scopedRecords]
  );

  return (
    <div className="px-5 pt-4 pb-6 space-y-5">
      <div className="flex items-baseline justify-between gap-2 text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
        <span>
          {habit.name} · {scopedRecords.length} {scopedRecords.length === 1 ? "day" : "days"} shown
        </span>
        {!isPlus && (
          <span style={{ color: "var(--hebb-ink-tertiary)" }}>
            Free · Last 90d
          </span>
        )}
      </div>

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
        {habit.domain === "behavioral" ? (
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
                {habit.id === "alcohol"
                  ? substanceStats?.kcal ?? 0
                  : substanceStats?.unitsAvoided ?? 0}
              </div>
              <div className="text-xs mt-0.5" style={{ color: "var(--hebb-ink-secondary)" }}>
                {habit.id === "alcohol" ? "kcal saved" : "Units kept"}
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
                      habit.customBandLabels[d.band]
                    }${d.band === "clean" && d.urgesSurfed > 0 ? " (urge passed)" : ""}`;
                    return (
                      <button
                        key={d.logicalDate}
                        type="button"
                        onClick={() => onSelectDay(d.logicalDate)}
                        aria-label={cellDesc}
                        title={cellDesc}
                        className="h-[13px] w-full rounded-[3px] transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/70"
                        style={{
                          backgroundColor: bandColor(d.band),
                          opacity: d.band === "clean" ? (d.urgesSurfed > 0 ? 0.92 : 0.25) : 0.92,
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
      <section className="pt-4 border-t space-y-2.5" style={{ borderColor: "var(--hebb-border)" }}>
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
                  label: habit.customBandLabels.amber,
                  days: snapshot.continuity.driftDays,
                  color: "var(--hebb-amber)",
                },
                {
                  label: habit.customBandLabels.red,
                  days: snapshot.continuity.slipDays,
                  color: "var(--hebb-red)",
                },
                ...(habit.bandCount === 4
                  ? [
                      {
                        label: habit.customBandLabels.red_plus,
                        days: snapshot.continuity.escalatedDays,
                        color: "var(--hebb-red-plus)",
                      },
                    ]
                  : []),
              ]
          ).map((row) => {
            const maxDays = Math.max(1, records.length);
            const pct = Math.min(100, Math.round((row.days / maxDays) * 100));
            return (
              <div key={row.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">{row.label}</span>
                  <span className="tabular-nums" style={{ color: "var(--hebb-ink-secondary)" }}>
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

      {/* 24-Hour Vulnerable Hours */}
      <section className="pt-4 border-t space-y-2.5" style={{ borderColor: "var(--hebb-border)" }}>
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
              color: sleepFilterShort ? "var(--hebb-amber)" : "var(--hebb-ink-secondary)",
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
          {analytics.bins.map((cnt, h) => {
            const pct = Math.max(cnt > 0 ? 22 : 6, (cnt / analytics.maxBin) * 100);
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
      <section className="pt-4 border-t space-y-2.5" style={{ borderColor: "var(--hebb-border)" }}>
        <h2
          className="text-base font-semibold tracking-tight"
          style={{ fontFamily: "var(--hebb-serif)" }}
        >
          Top triggers
        </h2>
        {analytics.topTriggers.length > 0 ? (
          <div className="space-y-2">
            {analytics.topTriggers.map(([name, count]) => {
              const pct = Math.round((count / analytics.maxTrigger) * 100);
              return (
                <div key={name} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{name}</span>
                    <span className="tabular-nums" style={{ color: "var(--hebb-ink-secondary)" }}>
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

      {/* Deterministic On-Device Pattern Summary (Zero AI/therapy legal risk) */}
      <section className="pt-4 border-t space-y-2" style={{ borderColor: "var(--hebb-border)" }}>
        <div className="flex items-center justify-between gap-2">
          <h3
            className="text-base font-semibold tracking-tight"
            style={{ fontFamily: "var(--hebb-serif)" }}
          >
            Pattern summary
          </h3>
          <span
            className="px-1.5 py-0.5 rounded border text-[10px] font-medium"
            style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink-tertiary)" }}
          >
            On-device stats
          </span>
        </div>
        <div
          className="rounded-lg border p-3.5 space-y-1.5 text-xs"
          style={{
            borderColor: "var(--hebb-border)",
            backgroundColor: "var(--hebb-surface-elevated)",
          }}
        >
          <div className="font-semibold text-sm" style={{ color: "var(--hebb-ink)" }}>
            {localSummary.headline}
          </div>
          {localSummary.details.map((line, i) => (
            <p key={i} className="leading-relaxed" style={{ color: "var(--hebb-ink-secondary)" }}>
              {line}
            </p>
          ))}
        </div>
      </section>
    </div>
  );
}
