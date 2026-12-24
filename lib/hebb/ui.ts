import type { Band, HabitTrack, HebbDayRecord } from "./types";

export const MILESTONES = [3, 7, 14, 30, 60, 90, 180, 365] as const;

export const BAND_CUES: Record<Band, string> = {
  clean: "No urges acted on",
  amber: "Paused early",
  red: "Acted on urge",
  red_plus: "Extended relapse",
};

export function bandColor(b: Band): string {
  if (b === "clean") return "var(--hebb-green)";
  if (b === "amber") return "var(--hebb-amber)";
  if (b === "red") return "var(--hebb-red)";
  return "var(--hebb-red-plus)";
}

export function monthShortFromIso(iso: string): string {
  const [, m] = iso.split("-").map(Number);
  return [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ][(m || 1) - 1];
}

export function csvEscape(v: string | number | boolean | undefined): string {
  const s = v === undefined ? "" : String(v);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function formatHourShort(hr: number): string {
  const h = ((hr % 24) + 24) % 24;
  if (h === 0) return "12 AM";
  if (h === 12) return "12 PM";
  return h < 12 ? `${h} AM` : `${h - 12} PM`;
}

export interface LocalPatternSummary {
  headline: string;
  details: string[];
}

/**
 * 100% deterministic, on-device statistical summary of logged timing,
 * sleep duration, and context tags. Zero LLM calls, zero therapy claims.
 */
export function computeLocalPatternSummary(
  habit: HabitTrack,
  records: HebbDayRecord[]
): LocalPatternSummary {
  const nonClean = records.filter((r) => r.band !== "clean");
  if (nonClean.length < 3) {
    return {
      headline: "Building your baseline",
      details: [
        `Log a few more ${habit.name.toLowerCase()} entries to surface timing, sleep, and context patterns locally.`,
      ],
    };
  }

  // 1. Peak 3-hour sliding window across logged non-clean entries
  const bins = new Array<number>(24).fill(0);
  let withHourCount = 0;
  for (const r of nonClean) {
    if (typeof r.hourLogged === "number") {
      bins[((r.hourLogged % 24) + 24) % 24] += 1;
      withHourCount += 1;
    }
  }

  const details: string[] = [];
  let headline = `${nonClean.length} logged slip or drift days analyzed`;

  if (withHourCount >= 2) {
    let bestStart = 0;
    let bestSum = -1;
    for (let s = 0; s < 24; s++) {
      const sum = bins[s] + bins[(s + 1) % 24] + bins[(s + 2) % 24];
      if (sum > bestSum) {
        bestSum = sum;
        bestStart = s;
      }
    }
    const sharePct = Math.round((bestSum / withHourCount) * 100);
    const windowLabel = `${formatHourShort(bestStart)} – ${formatHourShort(bestStart + 3)}`;
    headline = `Peak window: ${windowLabel} (${sharePct}% of timed entries)`;
    details.push(
      `${bestSum} of ${withHourCount} timed drift/slip entries occurred between ${windowLabel}.`
    );
  }

  // 2. <6h sleep comparison vs >=6h sleep nights
  const withSleep = records.filter((r) => typeof r.sleepHours === "number");
  const shortNights = withSleep.filter((r) => (r.sleepHours as number) < 6.0);
  const normalNights = withSleep.filter((r) => (r.sleepHours as number) >= 6.0);
  if (shortNights.length >= 2 && normalNights.length >= 2) {
    const shortRate =
      shortNights.filter((r) => r.band !== "clean").length / shortNights.length;
    const normalRate =
      normalNights.filter((r) => r.band !== "clean").length / normalNights.length;
    if (shortRate > normalRate + 0.05) {
      if (normalRate > 0) {
        const ratio = (shortRate / normalRate).toFixed(1);
        details.push(
          `Under 6h sleep: ${Math.round(shortRate * 100)}% slip/drift rate (${ratio}× higher than 6h+ nights).`
        );
      } else {
        details.push(
          `Under 6h sleep: ${Math.round(shortRate * 100)}% slip/drift rate vs 0% on 6h+ nights.`
        );
      }
    } else {
      details.push(
        `Sleep split: ${Math.round(shortRate * 100)}% slip/drift after <6h vs ${Math.round(normalRate * 100)}% after 6h+.`
      );
    }
  }

  // 3. Top co-occurring context tags
  const tagCounts = new Map<string, number>();
  for (const r of nonClean) {
    for (const tag of r.triggers) {
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
    }
  }
  const topTags = Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2);
  if (topTags.length > 0) {
    details.push(
      `Most frequent context: ${topTags.map(([k, v]) => `${k} (${v})`).join(", ")}.`
    );
  }

  return { headline, details };
}
