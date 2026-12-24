import type { DashboardIncident } from "@/app/actions/incidents";
import type {
  Band,
  HebbDayRecord,
  HebbSnapshot,
  JunctionState,
  ScenarioPreset,
} from "./types";

const MASK64 = 0xffffffffffffffffn;
const FNV_OFFSET = 0xcbf29ce484222325n;
const FNV_PRIME = 0x100000001b3n;
const GOLDEN_GAMMA = 0x9e3779b97f4a7c15n;
const MIX1 = 0xbf58476d1ce4e5b9n;
const MIX2 = 0x94d049bb133111ebn;

/**
 * Deterministic 64-bit SplitMix64 PRNG matching the Swift 6.4 & Kotlin 2.5
 * cross-platform golden-vector specification (zero floating-point drift).
 */
export class SplitMix64 {
  private state: bigint;

  constructor(trackerId: string, dayIndex: number, epochIndex = 0) {
    let hash = FNV_OFFSET;
    for (let i = 0; i < trackerId.length; i++) {
      hash ^= BigInt(trackerId.charCodeAt(i) & 0xff);
      hash = (hash * FNV_PRIME) & MASK64;
    }
    const dayMix = (BigInt(dayIndex) * GOLDEN_GAMMA) & MASK64;
    const epochMix = (BigInt(epochIndex) * MIX1) & MASK64;
    this.state = (hash ^ dayMix ^ epochMix) & MASK64;
  }

  nextUInt64(): bigint {
    this.state = (this.state + GOLDEN_GAMMA) & MASK64;
    let z = this.state;
    z = ((z ^ (z >> 30n)) * MIX1) & MASK64;
    z = ((z ^ (z >> 27n)) * MIX2) & MASK64;
    return (z ^ (z >> 31n)) & MASK64;
  }

  nextUnitFloat(): number {
    // 24-bit deterministic uniform in [0, 1) strictly for SVG drawing
    return Number((this.nextUInt64() >> 40n) & 0xffffffn) / 0x1000000;
  }

  nextRange(min: number, max: number): number {
    return min + this.nextUnitFloat() * (max - min);
  }
}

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
 * Fixed Leaky-Integrator Chronological Recurrence (0..10,000 integer bp).
 * Worst band on a given logical_day overrides same-day clean/surfed gains so
 * perpetual daily or 7-day failures NEVER falsely climb into upper stages.
 */
export function computeHebbianSnapshot(
  trackerId: string,
  records: HebbDayRecord[],
  epochIndex = 0
): HebbSnapshot {
  const sorted = [...records].sort((a, b) =>
    a.logicalDate.localeCompare(b.logicalDate)
  );

  // Deduplicate by logicalDate keeping worst band (defended counts if red)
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
  const history: Array<{ date: string; chosen: number; habit: number; band: Band }> = [];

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

  // Consecutive days without Red/Red+ (amber drift & defended red? Only clean/amber preserve clean run; slip resets streak display)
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
  const rng = new SplitMix64(trackerId, depth, epochIndex);
  const seedHex = rng.nextUInt64().toString(16).padStart(16, "0");
  const percentDaysClean =
    days.length === 0 ? 100 : Math.round((cleanDaysTotal / days.length) * 100);
  const shieldDeflects = surfedCount * 2 + defendedCount * 3 + Math.round(cleanDaysTotal * 0.6);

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
    seedHex,
    lastBand,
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

/**
 * Maps real Trajectory Supabase incidents onto Hebb bands so authenticated
 * users can inspect their actual logged history inside the new Editorial UI.
 */
export function mapTrajectoryIncidentsToHebb(
  incidents: DashboardIncident[],
  todayStr?: string
): HebbDayRecord[] {
  const today = todayStr || isoDateOffset(0);
  if (incidents.length === 0) {
    return generateScenarioRecords("day0_fresh");
  }

  const byDate = new Map<string, DashboardIncident[]>();
  let earliest = today;

  for (const inc of incidents) {
    if (inc.logical_date < earliest) earliest = inc.logical_date;
    const arr = byDate.get(inc.logical_date) || [];
    arr.push(inc);
    byDate.set(inc.logical_date, arr);
  }

  // Build chronological span capped to 180 days for crisp rendering
  const [ey, em, ed] = earliest.split("-").map(Number);
  const [ty, tm, td] = today.split("-").map(Number);
  const startMs = new Date(ey, em - 1, ed).getTime();
  const endMs = new Date(ty, tm - 1, td).getTime();
  const totalDays = Math.min(180, Math.max(1, Math.round((endMs - startMs) / 86400000) + 1));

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
    for (const inc of dayIncs) {
      if (inc.tier_level > worstTier) {
        worstTier = inc.tier_level;
        hourLogged = new Date(inc.start_time).getHours();
      }
      if (inc.defense_occurred) anyDefended = true;
    }
    const band: Band =
      worstTier >= 4 ? "red_plus" : worstTier >= 2 ? "red" : worstTier === 1 ? "amber" : "clean";

    out.push({
      logicalDate: date,
      band,
      defended: anyDefended,
      urgesSurfed: anyDefended ? 1 : 0,
      triggers: hourLogged >= 22 || hourLogged < 6 ? ["Late night"] : ["Screen"],
      diaryBlurred: true,
      hourLogged,
    });
  }
  return out;
}

export function generateScenarioRecords(preset: ScenarioPreset): HebbDayRecord[] {
  const out: HebbDayRecord[] = [];
  const today = new Date();

  if (preset === "day0_fresh") {
    return [];
  }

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
    // 60 clean days (indices 72..13), 1 undefended Red slip (12), 12 recovery days (11..0)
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
    // 182 days (26 weeks): 6 clean + 1 undefended Red forever -> plateaus at 3,147-4,073 (Stage 1-2)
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
    // 90 consecutive undefended Red slips (+1 surfed urge/day) -> stays dead flat at 1,500 (Stage 0)
    for (let i = 89; i >= 0; i--) {
      out.push({
        logicalDate: isoDateOffset(i, today),
        band: "red",
        defended: false,
        urgesSurfed: 1,
        triggers: ["Stress", "Screen"],
        sleepHours: 5.5,
        hourLogged: 23,
        diaryBlurred: true,
      });
    }
    return out;
  }

  // Default: realistic_90d (80% clean, occasional amber drift, 2 defended slips, 2 full slips, 1 late-night cluster)
  const specialDays: Record<number, Partial<HebbDayRecord>> = {
    78: { band: "red", defended: false, triggers: ["Stress", "Late night"], sleepHours: 5.2, hourLogged: 23, diaryNote: "Deadline sprint ran past midnight. Phone was charging next to the pillow." },
    71: { band: "amber", defended: true, triggers: ["Bored", "Screen"], sleepHours: 6.4, hourLogged: 22, diaryNote: "Aimless scrolling after dinner. Closed browser before escalating." },
    63: { band: "red", defended: true, triggers: ["Lonely", "Tired"], sleepHours: 5.5, hourLogged: 0, diaryNote: "Quiet Friday night after long week. Used breath pause halfway through." },
    54: { band: "amber", defended: false, triggers: ["Tired", "Screen"], sleepHours: 5.8, hourLogged: 23 },
    44: { band: "red_plus", defended: false, triggers: ["Stress", "Late night", "Lonely"], sleepHours: 4.9, hourLogged: 1, diaryNote: "Major argument late evening. Reopened blocked apps on laptop instead of sleeping." },
    36: { band: "amber", defended: true, triggers: ["Bored"], sleepHours: 6.9, hourLogged: 21 },
    27: { band: "red", defended: true, triggers: ["Tired", "Screen"], sleepHours: 5.4, hourLogged: 23, diaryNote: "Short sleep caught up fast. Caught myself and walked to the kitchen for water." },
    19: { band: "amber", defended: false, triggers: ["Social", "Screen"], sleepHours: 6.6, hourLogged: 22 },
    11: { band: "amber", defended: true, triggers: ["Stress"], sleepHours: 5.9, hourLogged: 22, diaryNote: "High-pressure afternoon call; switched to offline mode for 20 minutes." },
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
