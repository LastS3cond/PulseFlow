import { isoDateOffset, generateScenarioRecords } from "./engine";
import type { ArtworkStyle, BrainRegion, HabitTrack, ResearchStudy } from "./types";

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

export const ARTWORK_STYLES: Array<{
  id: ArtworkStyle;
  name: string;
  mood: "Calming" | "Futuristic";
  tier: "Default" | "Plus";
  desc: string;
}> = [
  {
    id: "valley_path",
    name: "Valley Path",
    mood: "Calming",
    tier: "Default",
    desc: "Painterly misty valley where grass reclaims the old road as the sunlit trail matures.",
  },
  {
    id: "coastal_rail",
    name: "Coastal Rail",
    mood: "Calming",
    tier: "Plus",
    desc: "Quiet mountain viaduct turnout with a retired siding and warm distant station light.",
  },
  {
    id: "neural_horizon",
    name: "Neural Horizon",
    mood: "Futuristic",
    tier: "Plus",
    desc: "Translucent optical cortex with flowing light pulses tracing active pathways.",
  },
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
        diaryNote:
          "Game notification popped up during group chat. Muted alerts and stepped away.",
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
      band: isHeavy
        ? ("red" as const)
        : isLight
        ? ("amber" as const)
        : ("clean" as const),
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
      thenAction: "60s breath + leave phone in kitchen",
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
    finding:
      "Binary self-blame resets trigger the Abstinence Violation Effect (AVE) and binge cascades.",
    mapping: "Multi-band severity and preserved history instead of harsh Day-0 wipes.",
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
    finding:
      "Broken streak logs reduce task persistence (OR = 1.43) even with identical behavior.",
    mapping: "Amber drift preservation, defended credit, and 48h weekly review grace.",
  },
  {
    id: "balban2023",
    authors: "Balban et al.",
    year: 2023,
    title: "Brief structured respiration practices enhance mood and reduce arousal",
    journal: "Cell Reports Medicine",
    identifier: "PMID: 36630953",
    url: "https://pubmed.ncbi.nlm.nih.gov/36630953/",
    topic: "Urges",
    finding:
      "Cyclic physiological sighing outperforms mindfulness meditation for acute autonomic downshift.",
    mapping: "Eyes-closed 10s physiological sigh pacing inside SOS.",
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
    finding:
      "MBRP (N=286) achieved 31% fewer substance-use days at 12 months via urge surfing.",
    mapping: "Zero-penalty Urge Passed logging rewards riding out craving waves.",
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
    finding:
      "ACT app iCanQuit (N=2,415) achieved OR = 1.49 higher 12-month cessation odds.",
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
    finding:
      "Pre-committed If-Then plans produce a medium-to-large behavioral effect size (d = 0.65).",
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
    finding:
      "Pre-launch breathing pauses cut impulsive target app openings by 57% in the field.",
    mapping: "OS-level Shield overlay friction handing directly into the breathing sheet.",
    habitIds: ["pornography", "gambling"],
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
    finding:
      "Four nights of ~5.9h sleep causally impair behavioral inhibition (p = .039).",
    mapping: "Sleep-synced 6:00 AM rollover and <6h vulnerability filter inside Insights.",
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
    finding:
      "Autobiographical imagery scripts reactivate corticostriatal craving circuitry.",
    mapping: "Personal diary reflections stay blurred behind a 2-tap warning gate.",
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
    finding:
      "Ventral striatum fires strongly to predictive cues before consumption occurs.",
    mapping: "Automatic adult content filtering and Screen Time interception before sites load.",
    habitIds: ["pornography"],
  },
  {
    id: "kaplan1995",
    authors: "Kaplan",
    year: 1995,
    title: "The restorative benefits of nature: Toward an integrative framework",
    journal: "J Environmental Psychology",
    identifier: "DOI: 10.1016/0272-4944(95)90001-2",
    url: "https://doi.org/10.1016/0272-4944(95)90001-2",
    topic: "Ethics",
    finding:
      "Attention Restoration Theory shows calm horizons replenish fatigued prefrontal control.",
    mapping: "Valley Path & Coastal Rail default scenes calm arousal during cravings.",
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
    finding:
      "0 out of 170 commercial pornography recovery apps cited peer-reviewed clinical science.",
    mapping: "Every mechanism links openly to PubMed/DOI citations inside Research.",
    habitIds: ["pornography"],
  },
];

export const BRAIN_REGIONS: BrainRegion[] = [
  {
    id: "dlpfc",
    name: "dlPFC & Anterior Cingulate",
    shortLabel: "dlPFC / ACC",
    summary:
      "Top-down executive braking that weighs long-term goals over immediate impulses. Sleep below 6 hours noticeably degrades its Go/No-Go stopping power.",
    studyId: "demos2016",
    studyCite: "Demos et al., 2016 · PMID: 27267950",
    pathD: "M 66 96 C 74 56, 122 36, 182 40 C 188 54, 178 68, 152 74 C 122 78, 98 88, 86 104 Z",
  },
  {
    id: "ofc",
    name: "Orbitofrontal Cortex (OFC)",
    shortLabel: "OFC",
    summary:
      "Recalibrates reward value over time without harsh self-blame. Non-punitive tracking helps the OFC learn from slips rather than spiraling into all-or-nothing binges.",
    studyId: "marlatt2004",
    studyCite: "Witkiewitz & Marlatt, 2004 · PMID: 15149263",
    pathD: "M 62 114 C 72 108, 88 112, 110 118 C 116 132, 106 146, 86 148 C 70 146, 60 132, 62 114 Z",
  },
  {
    id: "dorsal_striatum",
    name: "Dorsal Striatum",
    shortLabel: "Dorsal Striatum",
    summary:
      "Automates repeated habit loops into thick low-effort pathways. Consistent clean days and cue friction weaken this groove gradually toward a quiet memory.",
    studyId: "silverman2023",
    studyCite: "Silverman & Barasch, 2023 · JCR",
    pathD: "M 124 94 C 148 80, 188 82, 204 102 C 194 118, 166 122, 134 112 Z",
  },
  {
    id: "ventral_striatum",
    name: "Ventral Striatum",
    shortLabel: "Ventral Striatum",
    summary:
      "Fires aggressively in anticipation of predictive cues long before consumption starts. Blocking adult and gambling domains interrupts this loop before anticipation peaks.",
    studyId: "gola2017",
    studyCite: "Gola et al., 2017 · PMID: 28409565",
    pathD: "M 114 116 C 128 110, 148 116, 148 134 C 138 144, 118 142, 112 128 Z",
  },
  {
    id: "amygdala",
    name: "Extended Amygdala",
    shortLabel: "Amygdala",
    summary:
      "Drives acute withdrawal distress, restlessness, and panic urges during stress spikes. Cyclic physiological sighing calms autonomic arousal directly.",
    studyId: "balban2023",
    studyCite: "Balban et al., 2023 · PMID: 36630953",
    pathD: "M 156 128 C 172 122, 194 128, 194 146 C 180 158, 160 156, 152 142 Z",
  },
];
