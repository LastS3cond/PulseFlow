"use client";

import React, { useEffect, useMemo, useState } from "react";
import { HebbDemoShell } from "@/components/hebb/HebbDemoShell";
import { generateScenarioRecords } from "@/lib/hebb/engine";
import { TIER_CONFIG, type TierLevel } from "@/lib/types";
import { Layers, Plus, RefreshCw, ShieldAlert } from "lucide-react";

/**
 * Standalone zero-env comparison route (/demo) allowing instant switching
 * between the Classic Trajectory baseline UI and the new Hebb Matte Editorial UI.
 */
export default function StandaloneDemoPage() {
  const [mode, setMode] = useState<"hebb" | "classic">("hebb");
  const [mounted, setMounted] = useState(false);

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
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("ui", next);
      window.history.replaceState({}, "", url.toString());
    } catch {
      // ignore
    }
  };

  // Sample dataset mapped into Classic Trajectory terminology for side-by-side comparison
  const classicSample = useMemo(() => {
    if (!mounted) return [];
    const recs = generateScenarioRecords("realistic_90d");
    return recs
      .filter((r) => r.band !== "clean")
      .slice()
      .reverse()
      .map((r, i) => {
        const tier: TierLevel =
          r.band === "amber" ? 1 : r.band === "red" ? (r.defended ? 2 : 3) : 4;
        const base = TIER_CONFIG[tier].basePoints;
        const pts = r.defended ? Math.max(0, base - (tier === 1 ? 1 : 2)) : base;
        return {
          id: `sample-${i}`,
          date: r.logicalDate,
          hour: r.hourLogged ?? 23,
          tier,
          defended: r.defended,
          points: pts,
        };
      });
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
      <div className="max-w-[760px] mx-auto px-3.5 sm:px-4 py-4 sm:py-6 flex flex-col gap-3.5">
        {/* Classic Trajectory Header Replica w/ New UI Switch */}
        <header className="flex items-center justify-between gap-2 pb-3 border-b border-border/70">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-surface border border-border p-1 flex items-center justify-center shrink-0">
              <div className="w-2.5 h-2.5 rounded-full bg-accent" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-main leading-none">
                Trajectory
              </h1>
              <span className="text-[10px] font-mono text-muted">
                Classic Baseline · Sample 90d
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="flex items-center p-0.5 rounded-lg bg-surface-subtle border border-border text-xs">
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

            <button
              type="button"
              onClick={() => switchMode("hebb")}
              title="Open Quick Log in New UI"
              className="hidden sm:flex px-2.5 py-1.5 rounded-lg bg-accent text-zinc-950 font-bold text-xs items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
              <span>Log</span>
            </button>

            <button
              type="button"
              onClick={() => window.location.reload()}
              title="Refresh"
              className="hidden sm:flex p-1.5 rounded-lg bg-surface border border-border text-muted"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* Notice banner */}
        <div className="p-3 rounded-xl bg-surface border border-border flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-muted">
            <ShieldAlert className="w-4 h-4 text-accent shrink-0" />
            <span>
              Viewing read-only replica of Classic Trajectory on the same 90-day dataset.
            </span>
          </div>
          <button
            type="button"
            onClick={() => switchMode("hebb")}
            className="px-2.5 py-1 rounded-lg bg-accent text-zinc-950 font-bold text-xs shrink-0"
          >
            Compare New UI →
          </button>
        </div>

        {/* Classic Period Stats summary */}
        <section className="bg-surface rounded-xl border border-border p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-mono uppercase tracking-wider text-muted font-bold">
              90-Day Protocol Summary
            </h2>
            <span className="text-xs font-mono text-muted">07:00 AM Rollover</span>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-2.5 rounded-lg bg-surface-subtle border border-border">
              <div className="text-xl font-bold font-mono text-main">
                {classicSample.length}
              </div>
              <div className="text-[11px] text-muted">Incidents</div>
            </div>
            <div className="p-2.5 rounded-lg bg-surface-subtle border border-border">
              <div className="text-xl font-bold font-mono text-red-400">
                {classicSample.reduce((acc, x) => acc + x.points, 0)}
              </div>
              <div className="text-[11px] text-muted">Penalty Pts</div>
            </div>
            <div className="p-2.5 rounded-lg bg-surface-subtle border border-border">
              <div className="text-xl font-bold font-mono text-accent">
                11d 0h
              </div>
              <div className="text-[11px] text-muted">L1 Streak</div>
            </div>
          </div>
        </section>

        {/* Classic L0–L5 Streak Counters */}
        <section className="bg-surface rounded-xl border border-border p-4 space-y-2.5">
          <h2 className="text-xs font-mono uppercase tracking-wider text-muted font-bold">
            Tier Streaks (Trickle-Down Reset)
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {[
              { label: "L1 Drift", val: "11d 0h", cls: "badge-tier-1" },
              { label: "L2 Detour", val: "27d 0h", cls: "badge-tier-2" },
              { label: "L3 Direct", val: "78d 0h", cls: "badge-tier-3" },
              { label: "L4 Spiral", val: "44d 0h", cls: "badge-tier-4" },
              { label: "L5 Reset", val: "90d+", cls: "badge-tier-5" },
            ].map((s) => (
              <div key={s.label} className="p-2.5 rounded-lg bg-surface-subtle border border-border flex flex-col gap-1">
                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded w-fit ${s.cls}`}>
                  {s.label}
                </span>
                <span className="text-sm font-mono font-bold text-main">{s.val}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Classic Incident Ledger */}
        <section className="bg-surface rounded-xl border border-border p-4 space-y-2.5">
          <h2 className="text-xs font-mono uppercase tracking-wider text-muted font-bold">
            Recent Incident Ledger (Points &amp; Badges)
          </h2>
          <div className="divide-y divide-border/70">
            {classicSample.map((item) => {
              const info = TIER_CONFIG[item.tier];
              return (
                <div key={item.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className={`px-2 py-0.5 rounded font-mono text-[11px] ${info.colorClass}`}>
                      L{item.tier} {info.title}
                    </span>
                    <span className="font-mono text-muted">{item.date}</span>
                    {item.defended && (
                      <span className="text-[10px] font-mono text-accent border border-accent/30 px-1.5 py-0.5 rounded">
                        Defended
                      </span>
                    )}
                  </div>
                  <span className="font-mono font-semibold text-main">
                    +{item.points} pts
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
