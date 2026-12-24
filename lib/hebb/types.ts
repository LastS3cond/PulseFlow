export type HabitDomain = "behavioral" | "substance";

export type Band = "clean" | "amber" | "red" | "red_plus";

export type ArtworkStyle = "valley_path" | "coastal_rail" | "neural_horizon";

export type ThemeMode = "light" | "dark";

export type ThemePreference = "system" | "light" | "dark";

export type JunctionState =
  | "calm"
  | "amber_pulse"
  | "red_notch"
  | "red_plus_overcast";

export type ScenarioPreset =
  | "realistic_90d"
  | "day0_fresh"
  | "day30_clean"
  | "day90_archival"
  | "slip_after_60d"
  | "fail_every_7d"
  | "fail_every_day";

export interface PortedIncident {
  id: string;
  tierLevel: number; // 1..5 from classic Trajectory
  startTime: string;
  endTime: string;
  points: number;
  defended: boolean;
}

export interface HebbDayRecord {
  logicalDate: string; // YYYY-MM-DD
  band: Band;
  defended: boolean;
  urgesSurfed: number;
  triggers: string[];
  units?: number;
  sleepHours?: number;
  diaryNote?: string;
  diaryBlurred: boolean;
  hourLogged?: number;
  portedIncidents?: PortedIncident[];
}

export interface HabitTrack {
  id: string;
  name: string;
  domain: HabitDomain;
  bandCount: 3 | 4;
  customBandLabels: Record<Band, string>;
  ifCue: string;
  thenAction: string;
  wakeRolloverHour: number;
  unitLabel?: string;
  unitCost?: number;
  unitCalories?: number;
  records: HebbDayRecord[];
}

export interface TierContinuity {
  driftDays: number;
  slipDays: number;
  escalatedDays: number;
  portedLevels?: Array<{ level: number; label: string; daysClear: number }>;
}

export interface HebbSnapshot {
  chosenPathWeight: number; // 1500..10000 bp (internal model)
  habitGrooveWeight: number; // 1200..10000 bp (internal model)
  branchDepth: 0 | 1 | 2 | 3 | 4 | 5;
  junctionState: JunctionState;
  cleanStreakDays: number;
  percentDaysClean: number;
  defendedCount: number;
  surfedCount: number;
  shieldDeflects: number;
  lastBand: Band;
  continuity: TierContinuity;
  history: Array<{ date: string; chosen: number; habit: number; band: Band }>;
}

export interface ResearchStudy {
  id: string;
  authors: string;
  year: number;
  title: string;
  journal: string;
  identifier: string;
  url: string;
  topic: "Urges" | "Sleep" | "Habits" | "Ethics";
  finding: string;
  mapping: string;
  dailyTakeaway?: string;
  habitIds?: string[];
}

export interface BrainRegion {
  id: string;
  name: string;
  shortLabel: string;
  summary: string;
  studyId: string;
  studyCite: string;
  pathD: string;
}
