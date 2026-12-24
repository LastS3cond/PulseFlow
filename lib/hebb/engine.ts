import type { DashboardIncident } from "@/app/actions/incidents";
import type {
  Band,
  HebbDayRecord,
  HebbSnapshot,
  JunctionState,
  PortedIncident,
  ScenarioPreset,
  TierContinuity,
} from "./types";

export const BAND_SEVERITY: Record<Band, number> = {
  clean: 0,
  amber: 1,
  red: 2,
  red_plus: 3,
};

export function depthFromChosen(chosen: number): 0 | 1 | 2 | 3 | 4 | 5 {
  if (chosen < 2200) return 0;
  if (chosen < 3500) return 1;
  if (chosen < 5200) return 2;
  if (chosen < 7000) return 3;
  if (chosen < 8600) return 4;
  return 5;
}

/**
 * Computes calm, plain-language days since each severity level (preserving
 * Classic Trajectory's L1-L5 continuity visibility inside Insights).
 */
export function computeTierContinuity(days: HebbDayRecord[]): TierContinuity {
  const countSince = (predicate: (d: HebbDayRecord) => boolean): number => {
    let n = 0;
    for (let i = days.length - 1; i >= 0; i--) {
      if (predicate(days[i])) break;
      n += 1;
    }
    return n;
  };

  const hasPorted = days.some(
    (d) => d.portedIncidents && d.portedIncidents.length > 0
  );

  const tierNames: Record<number, string> = {
    1: "L1 Drift",
    2: "L2 Detour",
    3: "L3 Direct",
    4: "L4 Spiral",
    5: "L5 Reset",
  };

  const portedLevels = hasPorted
    ? [1, 2, 3, 4, 5].map((level) => ({
        level,
        label: tierNames[level],
        daysClear: countSince(
          (d) =>
            d.portedIncidents?.some((inc) => inc.tierLevel >= level) ?? false
        ),
      }))
    : undefined;

  return {
    driftDays: countSince((d) => BAND_SEVERITY[d.band] >= 1),
    slipDays: countSince((d) => BAND_SEVERITY[d.band] >= 2),
    escalatedDays: countSince((d) => BAND_SEVERITY[d.band] >= 3),
    portedLevels,
  };
}

/**
 * Fixed Leaky-Integrator Chronological Recurrence (0..10,000 integer bp).
 * Worst band on a given logical_day overrides same-day clean/surfed gains so
 * perpetual daily or 7-day failures NEVER falsely climb into upper stages.
 */
export function computeHebbianSnapshot(
  _trackerId: string,
  records: HebbDayRecord[]
): HebbSnapshot {
  const sorted = [...records].sort((a, b) =>
    a.logicalDate.localeCompare(b.logicalDate)
  );

  const dailyMap = new Map<string, HebbDayRecord>();
  for (const r of sorted) {
    const prev = dailyMap.get(r.logicalDate);
    if (!prev) {
      dailyMap.set(r.logicalDate, { ...r });
    } else {
      const nextSev = BAND_SEVERITY[r.band];
      const prevSev = BAND_SEVERITY[prev.band];
      const band = nextSev >= prevSev ? r.band : prev.band;
      const defended =
        nextSev > prevSev
          ? r.defended
          : nextSev === prevSev
          ? prev.defended || r.defended
          : prev.defended;
      dailyMap.set(r.logicalDate, {
        ...prev,
        band,
        defended,
        urgesSurfed: prev.urgesSurfed + r.urgesSurfed,
        triggers: Array.from(new Set([...prev.triggers, ...r.triggers])),
        portedIncidents: [
          ...(prev.portedIncidents || []),
          ...(r.portedIncidents || []),
        ],
      });
    }
  }

  const days = Array.from(dailyMap.values()).sort((a, b) =>
    a.logicalDate.localeCompare(b.logicalDate)
  );

  let chosen = 1500;
  let habit = 10000;
  let defendedCount = 0;
  let surfedCount = 0;
  let cleanDaysTotal = 0;
  const history: Array<{
    date: string;
    chosen: number;
    habit: number;
    band: Band;
  }> = [];

  for (const day of days) {
    surfedCount += day.urgesSurfed;
    if (day.defended && day.band !== "clean") defendedCount += 1;

    if (day.band === "clean") {
      cleanDaysTotal += 1;
      chosen += Math.floor(((10000 - chosen) * 240) / 10000);
      habit -= Math.floor(((habit - 1200) * 220) / 10000);
    } else if (day.band === "amber") {
      // Drift pauses consolidation and nudges habit groove slightly; 0 chosen penalty
      habit += Math.floor(((10000 - habit) * 400) / 10000);
    } else if (day.band === "red" && day.defended) {
      chosen -= Math.floor(((chosen - 1500) * 1800) / 10000);
      habit += Math.floor(((10000 - habit) * 2000) / 10000);
    } else if (day.band === "red") {
      chosen -= Math.floor(((chosen - 1500) * 3600) / 10000);
      habit += Math.floor(((10000 - habit) * 4200) / 10000);
    } else if (day.band === "red_plus") {
      chosen -= Math.floor(((chosen - 1500) * 5500) / 10000);
      habit += Math.floor(((10000 - habit) * 6500) / 10000);
    }

    chosen = Math.max(1500, Math.min(10000, chosen));
    habit = Math.max(1200, Math.min(10000, habit));
    history.push({ date: day.logicalDate, chosen, habit, band: day.band });
  }

  let cleanStreakDays = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].band === "clean" || days[i].band === "amber") {
      cleanStreakDays += 1;
    } else {
      break;
    }
  }

  const lastBand: Band = days.length > 0 ? days[days.length - 1].band : "clean";
  const junctionState: JunctionState =
    lastBand === "red_plus"
      ? "red_plus_overcast"
      : lastBand === "red"
      ? "red_notch"
      : lastBand === "amber"
      ? "amber_pulse"
      : "calm";

  const depth = depthFromChosen(chosen);
  const percentDaysClean =
    days.length === 0 ? 100 : Math.round((cleanDaysTotal / days.length) * 100);
  const shieldDeflects =
    surfedCount * 2 + defendedCount * 3 + Math.round(cleanDaysTotal * 0.6);

  return {
    chosenPathWeight: chosen,
    habitGrooveWeight: habit,
    branchDepth: depth,
    junctionState,
    cleanStreakDays,
    percentDaysClean,
    defendedCount,
    surfedCount,
    shieldDeflects,
    lastBand,
    continuity: computeTierContinuity(days),
    history,
  };
}

export function isoDateOffset(daysAgo: number, anchor = new Date()): string {
  const d = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate());
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function logicalDateOffset(
  daysAgo: number,
  wakeRolloverHour = 6,
  now = new Date()
): string {
  const anchor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (now.getHours() < wakeRolloverHour) {
    anchor.setDate(anchor.getDate() - 1);
  }
  return isoDateOffset(daysAgo, anchor);
}

export function formatReadableDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  return `${days[dt.getDay()]}, ${months[dt.getMonth()]} ${d}`;
}

export function weekdayLetter(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return ["S", "M", "T", "W", "T", "F", "S"][dt.getDay()];
}

/**
 * Maps real Trajectory Supabase incidents onto Hebb bands while preserving every
 * original L1-L5 timestamp, points value, and defense flag for DayDetailSheet.
 */
export function mapTrajectoryIncidentsToHebb(
  incidents: DashboardIncident[],
  todayStr?: string
): HebbDayRecord[] {
  const today = todayStr || isoDateOffset(0);
  if (incidents.length === 0) {
    return [];
  }

  const byDate = new Map<string, DashboardIncident[]>();
  let earliest = today;

  for (const inc of incidents) {
    if (inc.logical_date < earliest) earliest = inc.logical_date;
    const arr = byDate.get(inc.logical_date) || [];
    arr.push(inc);
    byDate.set(inc.logical_date, arr);
  }

  const [ey, em, ed] = earliest.split("-").map(Number);
  const [ty, tm, td] = today.split("-").map(Number);
  const startMs = new Date(ey, em - 1, ed).getTime();
  const endMs = new Date(ty, tm - 1, td).getTime();
  const totalDays = Math.min(
    730,
    Math.max(1, Math.round((endMs - startMs) / 86400000) + 1)
  );

  const out: HebbDayRecord[] = [];
  for (let offset = totalDays - 1; offset >= 0; offset--) {
    const date = isoDateOffset(offset, new Date(ty, tm - 1, td));
    const dayIncs = byDate.get(date) || [];
    if (dayIncs.length === 0) {
      out.push({
        logicalDate: date,
        band: "clean",
        defended: false,
        urgesSurfed: 0,
        triggers: [],
        diaryBlurred: true,
      });
      continue;
    }

    let worstTier = 0;
    let anyDefended = false;
    let hourLogged = 23;
    const portedIncidents: PortedIncident[] = dayIncs.map((inc) => ({
      id: inc.id,
      tierLevel: inc.tier_level,
      startTime: inc.start_time,
      endTime: inc.end_time,
      points: inc.points,
      defended: inc.defense_occurred,
    }));

    for (const inc of dayIncs) {
      if (inc.tier_level > worstTier) {
        worstTier = inc.tier_level;
        hourLogged = new Date(inc.start_time).getHours();
      }
      if (inc.defense_occurred) anyDefended = true;
    }

    const band: Band =
      worstTier >= 4
        ? "red_plus"
        : worstTier >= 2
        ? "red"
        : worstTier === 1
        ? "amber"
        : "clean";

    out.push({
      logicalDate: date,
      band,
      defended: anyDefended,
      urgesSurfed: anyDefended ? 1 : 0,
      triggers: hourLogged >= 22 || hourLogged < 6 ? ["Late night"] : ["Screen"],
      diaryBlurred: true,
      hourLogged,
      portedIncidents,
    });
  }
  return out;
}

/**
 * Merges mapped Trajectory incidents with persisted hebb_day_logs into a contiguous
 * daily series ending at todayIso. Persisted logs override the same logicalDate while
 * preserving any portedIncidents from the archived Vault history.
 */
export function mergeHabitRecords(
  baseFromIncidents: HebbDayRecord[],
  persistedLogs: HebbDayRecord[],
  todayIso: string
): HebbDayRecord[] {
  if (baseFromIncidents.length === 0 && persistedLogs.length === 0) {
    return [];
  }

  const baseMap = new Map<string, HebbDayRecord>();
  const logMap = new Map<string, HebbDayRecord>();
  let earliest = todayIso;

  for (const r of baseFromIncidents) {
    baseMap.set(r.logicalDate, r);
    if (r.logicalDate < earliest) earliest = r.logicalDate;
  }
  for (const r of persistedLogs) {
    logMap.set(r.logicalDate, r);
    if (r.logicalDate < earliest) earliest = r.logicalDate;
  }

  const [ey, em, ed] = earliest.split("-").map(Number);
  const [ty, tm, td] = todayIso.split("-").map(Number);
  const startMs = new Date(ey, em - 1, ed).getTime();
  const endMs = new Date(ty, tm - 1, td).getTime();
  const totalDays = Math.min(
    730,
    Math.max(1, Math.round((endMs - startMs) / 86400000) + 1)
  );

  const out: HebbDayRecord[] = [];
  for (let offset = totalDays - 1; offset >= 0; offset--) {
    const date = isoDateOffset(offset, new Date(ty, tm - 1, td));
    const base = baseMap.get(date);
    const saved = logMap.get(date);
    if (saved) {
      out.push({
        ...saved,
        portedIncidents: base?.portedIncidents ?? saved.portedIncidents,
      });
    } else if (base) {
      out.push(base);
    } else {
      out.push({
        logicalDate: date,
        band: "clean",
        defended: false,
        urgesSurfed: 0,
        triggers: [],
        diaryBlurred: true,
      });
    }
  }
  return out;
}

export function generateScenarioRecords(preset: ScenarioPreset): HebbDayRecord[] {
  const out: HebbDayRecord[] = [];
  const today = new Date();

  if (preset === "day0_fresh") return [];

  if (preset === "day30_clean") {
    for (let i = 29; i >= 0; i--) {
      out.push({
        logicalDate: isoDateOffset(i, today),
        band: "clean",
        defended: false,
        urgesSurfed: i % 5 === 0 ? 1 : 0,
        triggers: [],
        sleepHours: i % 6 === 0 ? 5.8 : 7.4,
        diaryBlurred: true,
      });
    }
    return out;
  }

  if (preset === "day90_archival") {
    for (let i = 89; i >= 0; i--) {
      out.push({
        logicalDate: isoDateOffset(i, today),
        band: "clean",
        defended: false,
        urgesSurfed: i % 4 === 0 ? 1 : 0,
        triggers: [],
        sleepHours: i % 9 === 0 ? 5.9 : 7.6,
        diaryBlurred: true,
      });
    }
    return out;
  }

  if (preset === "slip_after_60d") {
    for (let i = 72; i >= 0; i--) {
      const isSlip = i === 12;
      out.push({
        logicalDate: isoDateOffset(i, today),
        band: isSlip ? "red" : "clean",
        defended: false,
        urgesSurfed: !isSlip && i % 6 === 0 ? 1 : 0,
        triggers: isSlip ? ["Tired", "Late night", "Stress"] : [],
        sleepHours: isSlip ? 5.1 : 7.3,
        hourLogged: isSlip ? 23 : undefined,
        diaryNote: isSlip
          ? "Back-to-back late meetings; skipped evening walk and left phone near bed."
          : undefined,
        diaryBlurred: true,
      });
    }
    return out;
  }

  if (preset === "fail_every_7d") {
    for (let idx = 1; idx <= 182; idx++) {
      const isSlip = idx % 7 === 0;
      out.push({
        logicalDate: isoDateOffset(182 - idx, today),
        band: isSlip ? "red" : "clean",
        defended: false,
        urgesSurfed: 0,
        triggers: isSlip ? ["Bored", "Late night"] : [],
        sleepHours: isSlip ? 5.6 : 7.1,
        hourLogged: isSlip ? 23 : undefined,
        diaryBlurred: true,
      });
    }
    return out;
  }

  if (preset === "fail_every_day") {
    for (let i = 89; i >= 0; i--) {
      out.push({
        logicalDate: isoDateOffset(i, today),
        band: "red",
        defended: false,
        urgesSurfed: 0,
        triggers: ["Stress", "Screen"],
        sleepHours: 5.5,
        hourLogged: 23,
        diaryBlurred: true,
      });
    }
    return out;
  }

  // Default: realistic_90d
  const specialDays: Record<number, Partial<HebbDayRecord>> = {
    78: {
      band: "red",
      defended: false,
      triggers: ["Stress", "Late night"],
      sleepHours: 5.2,
      hourLogged: 23,
      diaryNote: "Deadline sprint ran past midnight. Phone was charging next to the pillow.",
    },
    71: {
      band: "amber",
      defended: true,
      triggers: ["Bored", "Screen"],
      sleepHours: 6.4,
      hourLogged: 22,
      diaryNote: "Aimless scrolling after dinner. Closed browser before escalating.",
    },
    63: {
      band: "red",
      defended: true,
      triggers: ["Lonely", "Tired"],
      sleepHours: 5.5,
      hourLogged: 0,
      diaryNote: "Quiet Friday night after long week. Used breath pause halfway through.",
    },
    54: {
      band: "amber",
      defended: false,
      triggers: ["Tired", "Screen"],
      sleepHours: 5.8,
      hourLogged: 23,
    },
    44: {
      band: "red_plus",
      defended: false,
      triggers: ["Stress", "Late night", "Lonely"],
      sleepHours: 4.9,
      hourLogged: 1,
      diaryNote: "Major argument late evening. Reopened blocked apps on laptop instead of sleeping.",
    },
    36: {
      band: "amber",
      defended: true,
      triggers: ["Bored"],
      sleepHours: 6.9,
      hourLogged: 21,
    },
    27: {
      band: "red",
      defended: true,
      triggers: ["Tired", "Screen"],
      sleepHours: 5.4,
      hourLogged: 23,
      diaryNote: "Short sleep caught up fast. Caught myself and walked to the kitchen for water.",
    },
    19: {
      band: "amber",
      defended: false,
      triggers: ["Social", "Screen"],
      sleepHours: 6.6,
      hourLogged: 22,
    },
    11: {
      band: "amber",
      defended: true,
      triggers: ["Stress"],
      sleepHours: 5.9,
      hourLogged: 22,
      diaryNote: "High-pressure afternoon call; switched to offline mode for 20 minutes.",
    },
    5: { band: "clean", urgesSurfed: 2, triggers: ["Tired"], sleepHours: 5.8 },
    2: { band: "clean", urgesSurfed: 1, triggers: ["Bored"], sleepHours: 7.4 },
  };

  for (let i = 89; i >= 0; i--) {
    const spec = specialDays[i];
    out.push({
      logicalDate: isoDateOffset(i, today),
      band: spec?.band ?? "clean",
      defended: spec?.defended ?? false,
      urgesSurfed: spec?.urgesSurfed ?? (i % 6 === 0 ? 1 : 0),
      triggers: spec?.triggers ?? [],
      sleepHours: spec?.sleepHours ?? (i % 7 === 0 ? 5.7 : 7.2 + (i % 3) * 0.2),
      hourLogged: spec?.hourLogged,
      diaryNote: spec?.diaryNote,
      diaryBlurred: true,
    });
  }

  return out;
}
