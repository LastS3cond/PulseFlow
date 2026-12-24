"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { DashboardIncident } from "@/app/actions/incidents";
import { DayInspectionDrawer } from "@/components/dashboard/DayInspectionDrawer";
import { IncidentLedger } from "@/components/dashboard/IncidentLedger";
import { PeriodStats } from "@/components/dashboard/PeriodStats";
import { StreakCounters } from "@/components/dashboard/StreakCounters";
import { HebbDemoShell } from "@/components/hebb/HebbDemoShell";
import { generateScenarioRecords } from "@/lib/hebb/engine";
import { calculateIncidentPoints, calculateStreaks } from "@/lib/telemetry/scoring";
import { getBiologicalTodayDateString } from "@/lib/telemetry/time";
import { Layers } from "lucide-react";

/**
 * Standalone zero-env comparison route (/demo) rendering the authentic
 * Classic Trajectory components (PeriodStats, StreakCounters, IncidentLedger,
 * DayInspectionDrawer in read-only mode) alongside the new Hebb Editorial UI.
 */
export default function StandaloneDemoPage() {
  const [mode, setMode] = useState<"hebb" | "classic">("hebb");
  const [mounted, setMounted] = useState(false);
  const [inspectingDate, setInspectingDate] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    try {
      const q = new URLSearchParams(window.location.search).get("ui");
      if (q === "classic" || q === "hebb") setMode(q);
    } catch {
      // ignore
    }
  }, []);

  const switchMode = (next: "hebb" | "classic") => {
    setMode(next);
    setInspectingDate(null);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("ui", next);
      window.history.replaceState({}, "", url.toString());
    } catch {
      // ignore
    }
  };

  // Build authentic DashboardIncident records with real ISO timestamps & trickle-down consistency
  const { sampleIncidents, inceptionDate, streaks } = useMemo(() => {
    if (!mounted) {
      return {
        sampleIncidents: [] as DashboardIncident[],
        inceptionDate: new Date().toISOString(),
        streaks: calculateStreaks([]),
      };
    }

    const recs = generateScenarioRecords("realistic_90d");
    const earliest = recs[0]?.logicalDate || getBiologicalTodayDateString();
    const inceptionIso = new Date(`${earliest}T07:00:00`).toISOString();

    const incidents: DashboardIncident[] = recs
      .filter((r) => r.band !== "clean")
      .map((r, idx) => {
        const tier_level: 1 | 2 | 3 | 4 | 5 =
          r.band === "amber" ? 1 : r.band === "red" ? (r.defended ? 2 : 3) : 4;
        const [y, m, d] = r.logicalDate.split("-").map(Number);
        const hr = r.hourLogged ?? 23;
        const startDt = new Date(y, (m || 1) - 1, d || 1, hr, 15, 0);
        // If logged between midnight and 6:59 AM, it belongs to the previous calendar day's awake cycle
        if (hr < 7) startDt.setDate(startDt.getDate() + 1);
        const endDt = new Date(startDt.getTime() + (tier_level >= 3 ? 28 : 12) * 60000);
        const defense_occurred = r.defended;
        const points = calculateIncidentPoints(tier_level, defense_occurred);

        return {
          id: `sample-${idx}-${r.logicalDate}`,
          created_at: endDt.toISOString(),
          logical_date: r.logicalDate,
          start_time: startDt.toISOString(),
          end_time: endDt.toISOString(),
          tier_level,
          defense_occurred,
          surge_occurred: !defense_occurred,
          points,
        };
      });

    const todayStr = getBiologicalTodayDateString();
    const computedStreaks = calculateStreaks(incidents, todayStr, inceptionIso, Date.now());

    return {
      sampleIncidents: incidents,
      inceptionDate: inceptionIso,
      streaks: computedStreaks,
    };
  }, [mounted]);

  if (mode === "hebb") {
    return (
      <HebbDemoShell
        classicLabel="Classic Trajectory"
        onSwitchToClassic={() => switchMode("classic")}
      />
    );
  }

  return (
    <div className="min-h-screen bg-bg text-main">
      <div className="max-w-[640px] md:max-w-[760px] mx-auto px-3.5 sm:px-4 py-3.5 sm:py-6 flex flex-col gap-3.5">
        {/* Authentic Classic Trajectory Header */}
        <header className="flex items-center justify-between gap-2 pb-3 border-b border-border/70">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-surface border border-border p-0.5 flex items-center justify-center shrink-0">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 100 100"
                fill="none"
                className="w-full h-full"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="demoEmeraldArrow" x1="0%" y1="100%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#059669" />
                    <stop offset="50%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#34d399" />
                  </linearGradient>
                </defs>
                <path d="M 50 14 L 84 76 L 50 62 L 16 76 Z" fill="url(#demoEmeraldArrow)" />
              </svg>
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-main leading-none">
                Trajectory
              </h1>
              <span className="text-[10px] font-mono text-muted">
                Read-only sample · 90 days
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="hidden sm:flex items-center p-0.5 rounded-lg bg-surface-subtle border border-border text-xs">
              <span className="px-2 py-0.5 rounded-md font-bold bg-accent text-zinc-950">
                Telemetry
              </span>
              <span className="px-2 py-0.5 rounded-md font-semibold text-muted">
                Analytics
              </span>
            </div>

            <button
              type="button"
              onClick={() => switchMode("hebb")}
              className="px-2.5 py-1.5 rounded-lg bg-surface border border-accent/60 text-accent font-semibold text-xs inline-flex items-center gap-1.5 hover:bg-accent/10 transition-colors"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>New UI</span>
            </button>
          </div>
        </header>

        {/* 1. Authentic Classic Period Stats (Week / Month Calendar + Per-Tier Averages) */}
        <section>
          <PeriodStats
            incidents={sampleIncidents}
            inceptionDate={inceptionDate}
            onSelectDate={(dateStr) => setInspectingDate(dateStr)}
          />
        </section>

        {/* 2. Authentic Classic Trickle-Down L0–L5 Streak Counters */}
        <section>
          <StreakCounters streaks={streaks} />
        </section>

        {/* 3. Authentic Classic Filterable Incident Ledger */}
        <section>
          <IncidentLedger
            incidents={sampleIncidents}
            onSelectDate={(dateStr) => setInspectingDate(dateStr)}
          />
        </section>

        {/* Read-only Day Inspection Drawer */}
        <DayInspectionDrawer
          dateStr={inspectingDate}
          incidents={
            inspectingDate
              ? sampleIncidents.filter((i) => i.logical_date === inspectingDate)
              : []
          }
          onClose={() => setInspectingDate(null)}
          readOnly
        />
      </div>
    </div>
  );
}
