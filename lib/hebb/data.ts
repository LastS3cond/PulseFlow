import { isoDateOffset, generateScenarioRecords } from "./engine";
import type { BrainRegion, HabitTrack, ResearchStudy } from "./types";

export const HALT_TRIGGERS = [
  "Hungry",
  "Angry",
  "Lonely",
  "Tired",
  "Stress",
  "Bored",
  "Screen",
  "Social",
  "Late night",
] as const;

export const VISUAL_PLATE_META = [
  {
    id: "cajal_ink" as const,
    name: "Cajal Ink",
    tier: "Free",
    desc: "Archival India-ink dendrites & sage myelin halo",
  },
  {
    id: "reclaimed_highway" as const,
    name: "Reclaimed Highway",
    tier: "Plus",
    desc: "Topographic contours, overgrown spur & cairns",
  },
  {
    id: "rail_switchyard" as const,
    name: "Rail Switchyard",
    tier: "Plus",
    desc: "Swiss interlocking switch & welded mainline",
  },
  {
    id: "mycelial_grove" as const,
    name: "Mycelial Grove",
    tier: "Plus",
    desc: "Subterranean root filament routing network",
  },
  {
    id: "swiss_precision" as const,
    name: "Swiss Precision",
    tier: "Plus",
    desc: "Orthogonal instrument trace & scale ticks",
  },
];

export const PAPER_FINISH_META = [
  { id: "limestone" as const, label: "Limestone", hex: "#F4F1EA" },
  { id: "vellum" as const, label: "Vellum", hex: "#F7F3EA" },
  { id: "sandstone" as const, label: "Sandstone", hex: "#EFE8DB" },
  { id: "slate" as const, label: "Mineral Slate", hex: "#141618" },
];

export const TOP_35_GAMBLING_DOMAINS: string[] = [
  "draftkings.com",
  "fanduel.com",
  "betmgm.com",
  "caesars.com",
  "thescore.bet",
  "betfanatics.com",
  "sportsbook.fanatics.com",
  "bet365.com",
  "hardrock.bet",
  "betrivers.com",
  "ballybet.com",
  "betparx.com",
  "playsugarhouse.com",
  "circasports.com",
  "betway.com",
  "bovada.lv",
  "mybookie.ag",
  "betonline.ag",
  "betus.com.pa",
  "stake.com",
  "stake.us",
  "rollbit.com",
  "roobet.com",
  "bc.game",
  "luckylandcasino.com",
  "chumbacasino.com",
  "pulsz.com",
  "wowvegas.com",
  "mcluck.com",
  "jackpota.com",
  "crowncoinscasino.com",
  "prizepicks.com",
  "underdogfantasy.com",
  "kalshi.com",
  "polymarket.com",
];

export function createInitialHabits(): HabitTrack[] {
  const gamblingRecords = generateScenarioRecords("day30_clean").map((r, idx, arr) => {
    const revIdx = arr.length - 1 - idx;
    if (revIdx === 9) {
      return {
        ...r,
        band: "amber" as const,
        defended: true,
        triggers: ["Social", "Screen"],
        hourLogged: 20,
        diaryNote: "Game notification popped up during group chat. Muted alerts and stepped away.",
      };
    }
    return r;
  });

  const alcoholRecords = Array.from({ length: 45 }, (_, k) => {
    const daysAgo = 44 - k;
    const isLight = daysAgo === 18 || daysAgo === 6;
    const isHeavy = daysAgo === 31;
    return {
      logicalDate: isoDateOffset(daysAgo),
      band: isHeavy ? ("red" as const) : isLight ? ("amber" as const) : ("clean" as const),
      defended: isLight,
      urgesSurfed: daysAgo % 5 === 0 ? 1 : 0,
      triggers: isHeavy ? ["Social", "Late night"] : isLight ? ["Stress"] : [],
      units: isHeavy ? 5 : isLight ? 2 : 0,
      sleepHours: isHeavy ? 5.0 : 7.3,
      hourLogged: isHeavy ? 22 : isLight ? 19 : undefined,
      diaryNote: isHeavy
        ? "Work dinner ran late. Ordered sparkling water next two rounds once aware."
        : undefined,
      diaryBlurred: true,
    };
  });

  const nicotineRecords = Array.from({ length: 60 }, (_, k) => {
    const daysAgo = 59 - k;
    const isSlip = daysAgo === 24;
    return {
      logicalDate: isoDateOffset(daysAgo),
      band: isSlip ? ("red" as const) : ("clean" as const),
      defended: isSlip,
      urgesSurfed: daysAgo % 4 === 0 ? 1 : 0,
      triggers: isSlip ? ["Stress", "Social"] : [],
      units: isSlip ? 2 : 0,
      sleepHours: 7.4,
      hourLogged: isSlip ? 15 : undefined,
      diaryBlurred: true,
    };
  });

  return [
    {
      id: "pornography",
      name: "Pornography",
      domain: "behavioral",
      bandCount: 4,
      customBandLabels: {
        clean: "Clear",
        amber: "Drift",
        red: "Slip",
        red_plus: "Escalated",
      },
      ifCue: "Late night & phone in bed",
      thenAction: "60s sigh + leave phone in kitchen",
      wakeRolloverHour: 6,
      records: generateScenarioRecords("realistic_90d"),
    },
    {
      id: "gambling",
      name: "Gambling",
      domain: "behavioral",
      bandCount: 4,
      customBandLabels: {
        clean: "Clear",
        amber: "Checked odds",
        red: "Placed bet",
        red_plus: "Chased loss",
      },
      ifCue: "Weekend game thread spikes urge",
      thenAction: "Enable 24h lock + step outside 5 min",
      wakeRolloverHour: 6,
      records: gamblingRecords,
    },
    {
      id: "alcohol",
      name: "Alcohol",
      domain: "substance",
      bandCount: 3,
      customBandLabels: {
        clean: "Clear",
        amber: "Within limit",
        red: "Over limit",
        red_plus: "Heavy binge",
      },
      ifCue: "Post-work tension at 6:00 PM",
      thenAction: "Cold water + sparkling lime first",
      wakeRolloverHour: 6,
      unitLabel: "drinks",
      unitCost: 11,
      unitCalories: 150,
      records: alcoholRecords,
    },
    {
      id: "nicotine",
      name: "Nicotine",
      domain: "substance",
      bandCount: 3,
      customBandLabels: {
        clean: "Clear",
        amber: "Craving peak",
        red: "Used",
        red_plus: "Chain use",
      },
      ifCue: "Mid-afternoon stress dip",
      thenAction: "30s cold face rinse + brisk stairs",
      wakeRolloverHour: 6,
      unitLabel: "pouches",
      unitCost: 0.75,
      unitCalories: 0,
      records: nicotineRecords,
    },
  ];
}

export const RESEARCH_STUDIES: ResearchStudy[] = [
  {
    id: "marlatt2004",
    authors: "Witkiewitz & Marlatt",
    year: 2004,
    title: "Relapse prevention for alcohol and drug problems",
    journal: "American Psychologist",
    identifier: "PMID: 15149263",
    url: "https://pubmed.ncbi.nlm.nih.gov/15149263/",
    topic: "Habits",
    finding: "Binary self-blame resets trigger the Abstinence Violation Effect (AVE) and binge cascades.",
    mapping: "Multi-band severity + non-punitive continuity instead of humiliating Day-0 wipes.",
  },
  {
    id: "silverman2023",
    authors: "Silverman & Barasch",
    year: 2023,
    title: "On or off track: How (broken) streaks affect consumer decisions",
    journal: "J Consumer Research",
    identifier: "DOI: 10.1093/jcr/ucac029",
    url: "https://doi.org/10.1093/jcr/ucac029",
    topic: "Habits",
    finding: "Broken streak logs reduce task persistence (OR = 1.43) even with identical behavior.",
    mapping: "Amber drift preservation, defended credit, and 48h weekly review grace.",
  },
  {
    id: "balban2023",
    authors: "Balban et al.",
    year: 2023,
    title: "Brief structured respiration practices enhance mood and reduce physiological arousal",
    journal: "Cell Reports Medicine",
    identifier: "PMID: 36630953",
    url: "https://pubmed.ncbi.nlm.nih.gov/36630953/",
    topic: "Urges",
    finding: "Cyclic physiological sighing outperforms mindfulness meditation for acute autonomic downshift.",
    mapping: "Eyes-closed 10.0s physiological sigh pacing inside SOS (2.5s + 1s inhale, 6s exhale).",
  },
  {
    id: "bowen2014",
    authors: "Bowen et al.",
    year: 2014,
    title: "Relative efficacy of mindfulness-based relapse prevention",
    journal: "JAMA Psychiatry",
    identifier: "PMID: 24647726",
    url: "https://pubmed.ncbi.nlm.nih.gov/24647726/",
    topic: "Urges",
    finding: "MBRP (N=286) achieved 31% fewer substance-use days at 12 months via urge surfing.",
    mapping: "Zero-penalty Urge Passed logging rewards riding out somatic craving waves.",
  },
  {
    id: "bricker2020",
    authors: "Bricker et al.",
    year: 2020,
    title: "Efficacy of smartphone apps based on Acceptance and Commitment Therapy",
    journal: "JAMA Internal Medicine",
    identifier: "PMID: 32955554",
    url: "https://pubmed.ncbi.nlm.nih.gov/32955554/",
    topic: "Habits",
    finding: "ACT app iCanQuit (N=2,415) achieved OR = 1.49 higher 12-month cessation odds.",
    mapping: "Acceptance-oriented Weekly Reviews without shame or suppression scripts.",
  },
  {
    id: "gollwitzer2006",
    authors: "Gollwitzer & Sheeran",
    year: 2006,
    title: "Implementation intentions and goal achievement: A meta-analysis",
    journal: "Adv Exp Soc Psychol",
    identifier: "DOI: 10.1016/S0065-2601(06)38002-1",
    url: "https://doi.org/10.1016/S0065-2601(06)38002-1",
    topic: "Urges",
    finding: "Pre-committed If-Then plans produce a medium-to-large behavioral effect size (d = 0.65).",
    mapping: "Surfaces your exact If-Then plan on Safari Shields, SOS, and Weekly Reviews.",
  },
  {
    id: "gruning2023",
    authors: "Grüning et al.",
    year: 2023,
    title: "Directing smartphone use through the self-nudge app one sec",
    journal: "PNAS",
    identifier: "PMID: 36795756",
    url: "https://pubmed.ncbi.nlm.nih.gov/36795756/",
    topic: "Urges",
    finding: "Pre-launch breathing pauses cut impulsive target app openings by 57% in the field.",
    mapping: "OS-level Shield overlay friction handing directly into the breathing sheet.",
  },
  {
    id: "demos2016",
    authors: "Demos et al.",
    year: 2016,
    title: "Partial sleep deprivation impacts inhibitory control on Go/No-Go tasks",
    journal: "Behavioural Brain Research",
    identifier: "PMID: 27267950",
    url: "https://pubmed.ncbi.nlm.nih.gov/27267950/",
    topic: "Sleep",
    finding: "Four nights of ~5.9h sleep causally impair behavioral inhibition (p = .039).",
    mapping: "Sleep-synced 06:00 rollover and <6h vulnerability overlay inside Insights.",
  },
  {
    id: "potenza2012",
    authors: "Potenza et al.",
    year: 2012,
    title: "Neural correlates of stress-induced and cue-induced craving",
    journal: "Am J Psychiatry",
    identifier: "PMID: 22294257",
    url: "https://pubmed.ncbi.nlm.nih.gov/22294257/",
    topic: "Habits",
    finding: "Autobiographical imagery scripts reactivate corticostriatal craving circuitry.",
    mapping: "Personal diary reflections stay blurred by default behind a 2-tap warning gate.",
  },
  {
    id: "gola2017",
    authors: "Gola et al.",
    year: 2017,
    title: "Can pornography be addictive? Reward anticipation in ventral striatum",
    journal: "Neuropsychopharmacology",
    identifier: "PMID: 28409565",
    url: "https://pubmed.ncbi.nlm.nih.gov/28409565/",
    topic: "Urges",
    finding: "Ventral striatum fires strongly to predictive cues before consumption occurs.",
    mapping: "Pre-emptive .auto() DNS and Screen Time interception before target domains load.",
  },
  {
    id: "ince2024",
    authors: "Ince et al.",
    year: 2024,
    title: "Network analysis of problematic pornography use escalation nodes",
    journal: "Addictive Behaviors",
    identifier: "PMID: 38761685",
    url: "https://pubmed.ncbi.nlm.nih.gov/38761685/",
    topic: "Habits",
    finding: "Compulsive novelty escalation forms a distinct severity node separate from minor slips.",
    mapping: "4th Escalated (Red+) behavioral band separating binge spirals from isolated lapses.",
  },
  {
    id: "henry2022",
    authors: "Henry et al.",
    year: 2022,
    title: "Evaluating pornography recovery apps for clinical evidence citations",
    journal: "Addict Behav / JMIR",
    identifier: "PMID: 36227634",
    url: "https://pubmed.ncbi.nlm.nih.gov/36227634/",
    topic: "Ethics",
    finding: "0 out of 170 commercial pornography recovery apps cited peer-reviewed clinical science.",
    mapping: "Every Hebb mechanism links openly to PubMed/DOI citations inside Research.",
  },
];

export const BRAIN_REGIONS: BrainRegion[] = [
  {
    id: "dlpfc",
    name: "dlPFC & Anterior Cingulate",
    shortLabel: "dlPFC / ACC",
    summary:
      "Top-down executive braking that weighs long-term goals over immediate impulses. Sleep restriction below 6 hours noticeably degrades its Go/No-Go stopping power.",
    studyId: "demos2016",
    studyCite: "Demos et al., 2016 · PMID: 27267950",
    pathD: "M 54 112 C 62 66, 118 40, 178 44 C 188 60, 178 82, 154 90 C 122 92, 92 104, 72 126 Z",
    labelX: 118,
    labelY: 74,
  },
  {
    id: "ofc",
    name: "Orbitofrontal Cortex (OFC)",
    shortLabel: "OFC",
    summary:
      "Recalibrates reward value over time without harsh self-blame. Non-punitive tracking helps the OFC learn from slips rather than spiraling into all-or-nothing binges.",
    studyId: "marlatt2004",
    studyCite: "Witkiewitz & Marlatt, 2004 · PMID: 15149263",
    pathD: "M 48 134 C 52 118, 70 118, 102 122 C 110 136, 98 156, 72 158 C 56 156, 46 146, 48 134 Z",
    labelX: 76,
    labelY: 141,
  },
  {
    id: "dorsal_striatum",
    name: "Dorsal Striatum",
    shortLabel: "Dorsal Striatum",
    summary:
      "Automates repeated habit loops into thick low-effort pathways. Consistent clean days and cue friction weaken this groove gradually toward an archival trace.",
    studyId: "silverman2023",
    studyCite: "Silverman & Barasch, 2023 · JCR",
    pathD: "M 134 96 C 158 84, 194 90, 206 112 C 194 128, 166 130, 138 118 Z",
    labelX: 170,
    labelY: 109,
  },
  {
    id: "ventral_striatum",
    name: "Ventral Striatum",
    shortLabel: "Ventral Striatum",
    summary:
      "Fires aggressively in anticipation of predictive cues long before consumption starts. Blocking adult and gambling domains interrupts this loop before anticipation peaks.",
    studyId: "gola2017",
    studyCite: "Gola et al., 2017 · PMID: 28409565",
    pathD: "M 116 124 C 134 120, 152 128, 150 148 C 136 156, 118 152, 110 138 Z",
    labelX: 132,
    labelY: 139,
  },
  {
    id: "amygdala",
    name: "Extended Amygdala",
    shortLabel: "Amygdala",
    summary:
      "Drives acute withdrawal distress, restlessness, and panic urges during stress spikes. Cyclic physiological sighing (2.5s + 1s inhale, 6s exhale) calms autonomic arousal directly.",
    studyId: "balban2023",
    studyCite: "Balban et al., 2023 · PMID: 36630953",
    pathD: "M 156 138 C 174 130, 198 136, 196 158 C 180 170, 160 166, 152 152 Z",
    labelX: 175,
    labelY: 152,
  },
];
