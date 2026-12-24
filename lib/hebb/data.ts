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
  tier: "Default" | "Plus";
  desc: string;
}> = [
  {
    id: "valley_path",
    name: "Valley Path",
    tier: "Default",
    desc: "Sunlit trail over a misty valley.",
  },
  {
    id: "coastal_rail",
    name: "Coastal Rail",
    tier: "Plus",
    desc: "Mainline viaduct over a quiet bay.",
  },
  {
    id: "neural_horizon",
    name: "Neural Horizon",
    tier: "Plus",
    desc: "Competing brain pathways shifting over time.",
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

export const FREE_HABIT_IDS = new Set(["pornography", "gambling"]);
export const FREE_ARTWORK_IDS = new Set<ArtworkStyle>(["valley_path"]);
export const FREE_MAX_CUSTOM_DOMAINS = 15;
export const FREE_MAX_LOCK_HOURS = 24;
export const FREE_INSIGHTS_DAYS = 90;

export function createProductionHabits(): HabitTrack[] {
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
      records: [],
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
      records: [],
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
      records: [],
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
      thenAction: "30s cold face rinse + brisk walk",
      wakeRolloverHour: 6,
      unitLabel: "pouches",
      unitCost: 1.5,
      unitCalories: 0,
      records: [],
    },
  ];
}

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
    dailyTakeaway:
      "Resetting to zero after a slip fuels self-blame spirals; tracking nuance protects long-term momentum.",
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
    dailyTakeaway:
      "Seeing a streak visually wiped out drops persistence—even when your real-world behavior is identical.",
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
    dailyTakeaway:
      "Two quick inhales through the nose followed by a long exhale rapidly lowers acute stress arousal.",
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
    dailyTakeaway:
      "Observing a craving wave without fighting or obeying it cuts relapse days over the following year.",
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
    dailyTakeaway:
      "Making room for uncomfortable feelings—instead of trying to force them away—improves lasting change.",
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
      "Pre-committed When–I'll plans produce a medium-to-large behavioral effect size (d = 0.65).",
    mapping: "Surfaces your exact When–I'll plan on Safari Shields, SOS, and Weekly Reviews.",
    dailyTakeaway:
      "Deciding 'When X happens, I'll do Y' ahead of time automates action before willpower wears thin.",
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
    dailyTakeaway:
      "Adding a brief breathing pause before opening a trigger app cuts impulsive opens by more than half.",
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
    dailyTakeaway:
      "Even a few nights under 6 hours of sleep measurably weaken the brain's impulse-braking response.",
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
    dailyTakeaway:
      "Re-reading detailed past urge notes can reactivate craving circuits, so private notes stay blurred.",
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
    dailyTakeaway:
      "Reward circuits spike in anticipation of cues before any viewing begins—early friction works best.",
    habitIds: ["pornography"],
  },
  {
    id: "negash2016",
    authors: "Negash, Sheppard, Lambert & Fincham",
    year: 2016,
    title: "Trading later rewards for current pleasure: Pornography consumption and delay discounting",
    journal: "J Sex Research",
    identifier: "PMID: 26305628",
    url: "https://pubmed.ncbi.nlm.nih.gov/26305628/",
    topic: "Habits",
    finding:
      "Longitudinal and 3-week RCT data show porn use raises delay discounting, while abstaining lowers it vs. controls.",
    mapping: "Encourages multi-week consistency windows rather than expecting overnight perfection.",
    dailyTakeaway:
      "In a 3-week controlled trial, stepping back from pornography measurably improved patience for long-term rewards.",
    habitIds: ["pornography"],
  },
  {
    id: "kuhn2014",
    authors: "Kühn & Gallinat",
    year: 2014,
    title: "Brain structure and functional connectivity associated with pornography consumption",
    journal: "JAMA Psychiatry",
    identifier: "PMID: 24871202",
    url: "https://pubmed.ncbi.nlm.nih.gov/24871202/",
    topic: "Habits",
    finding:
      "Weekly viewing hours correlated negatively with right caudate volume (p < .001) and caudate–left dlPFC connectivity.",
    mapping: "Visualizes gradual shifting between automatic loop and deliberate pathway.",
    dailyTakeaway:
      "Heavy weekly viewing correlates with weaker connectivity between reward striatal hubs and prefrontal braking regions.",
    habitIds: ["pornography"],
  },
  {
    id: "voon2014",
    authors: "Voon et al.",
    year: 2014,
    title: "Neural correlates of sexual cue reactivity in individuals with and without CSB",
    journal: "PLoS ONE",
    identifier: "PMID: 25013940",
    url: "https://pubmed.ncbi.nlm.nih.gov/25013940/",
    topic: "Urges",
    finding:
      "Heightened dACC–ventral striatum–amygdala cue reactivity tracked greater wanting without greater liking.",
    mapping: "Separates craving intensity from actual satisfaction during urge checks.",
    dailyTakeaway:
      "Compulsive viewing amplifies neural 'wanting' circuits even when actual enjoyment stops increasing.",
    habitIds: ["pornography"],
  },
  {
    id: "sinke2020",
    authors: "Sinke et al.",
    year: 2020,
    title: "Sexual cues alter working memory performance and brain processing in CSB",
    journal: "NeuroImage: Clinical",
    identifier: "PMID: 32599553",
    url: "https://pubmed.ncbi.nlm.nih.gov/32599553/",
    topic: "Urges",
    finding:
      "fMRI showed explicit visual cues measurably disrupt working memory performance and prefrontal processing.",
    mapping: "Avoids explicit imagery or graphic text inside logging and daily study prompts.",
    dailyTakeaway:
      "Compulsive visual cues compete directly with working memory, draining focus even outside active sessions.",
    habitIds: ["pornography"],
  },
  {
    id: "jacobs2021",
    authors: "Jacobs et al.",
    year: 2021,
    title: "Associations between online pornography consumption and sexual dysfunction in young men",
    journal: "JMIR Public Health & Surveillance",
    identifier: "PMID: 34534092",
    url: "https://pubmed.ncbi.nlm.nih.gov/34534092/",
    topic: "Habits",
    finding:
      "In N=3,419 men (18–35), higher problematic porn scores (CYPAT) predicted higher ED probability (21.5% prevalence); frequency alone did not.",
    mapping: "Focuses tracking on loss of control and escalation rather than rigid counting alone.",
    dailyTakeaway:
      "In 3,419 young men, compulsive porn patterns—not frequency alone—predicted significantly higher sexual dysfunction.",
    habitIds: ["pornography"],
  },
  {
    id: "park2016",
    authors: "Park et al.",
    year: 2016,
    title: "Is internet pornography causing sexual dysfunctions? A review with clinical reports",
    journal: "Behavioral Sciences",
    identifier: "PMID: 27527226",
    url: "https://pubmed.ncbi.nlm.nih.gov/27527226/",
    topic: "Habits",
    finding:
      "Connects limitless novelty and escalation to conditioned arousal mismatches with real partners, with reports of recovery after cessation.",
    mapping: "Frames recovery around recalibrating natural responsiveness over time.",
    dailyTakeaway:
      "Endless novelty can condition arousal away from real-world intimacy, and stepping back helps recalibrate sensitivity.",
    habitIds: ["pornography"],
  },
  {
    id: "ince2024",
    authors: "Ince et al.",
    year: 2024,
    title: "Problematic pornography use and novel patterns of escalating use",
    journal: "Addictive Behaviors",
    identifier: "PMID: 38761685",
    url: "https://pubmed.ncbi.nlm.nih.gov/38761685/",
    topic: "Habits",
    finding:
      "Two-sample network analysis (N=2,300) showed quantitative tolerance bridges binges, tab-jumping, edging, and escalation to loss of control.",
    mapping: "Supports a dedicated Escalated tier alongside Drift and Slip.",
    dailyTakeaway:
      "Tolerance acts as the central bridge connecting tab-jumping, binges, and escalating content to loss of control.",
    habitIds: ["pornography"],
  },
  {
    id: "mennig2022",
    authors: "Mennig, Tennie & Barke",
    year: 2022,
    title: "Self-perceived problematic use of online pornography is linked to psychological distress",
    journal: "Arch Sex Behav",
    identifier: "PMID: 34791580",
    url: "https://pubmed.ncbi.nlm.nih.gov/34791580/",
    topic: "Habits",
    finding:
      "In N=1,539 adults, problematic users reached clinically elevated distress across all BSI subscales (Hedges' g = 0.75–1.21).",
    mapping: "Includes free 988 and crisis support links directly inside Pause & Reset.",
    dailyTakeaway:
      "Problematic viewing patterns closely co-occur with elevated stress, anxiety, and mood strain across clinical scales.",
    habitIds: ["pornography"],
  },
  {
    id: "wright2017",
    authors: "Wright et al.",
    year: 2017,
    title: "Pornography consumption and satisfaction: A meta-analysis",
    journal: "Human Communication Research",
    identifier: "DOI: 10.1111/hcre.12107",
    url: "https://doi.org/10.1111/hcre.12107",
    topic: "Habits",
    finding:
      "Meta-analysis across 50 studies linked porn consumption to lower sexual and relational satisfaction among men.",
    mapping: "Grounds long-term milestones in meaningful real-world goals beyond streak counts.",
    dailyTakeaway:
      "Across 50 studies, heavier porn consumption reliably tracks with lower relationship and partner satisfaction.",
    habitIds: ["pornography"],
  },
  {
    id: "lopezpinar2025",
    authors: "López-Pinar, Esparza-Reig & Bőthe",
    year: 2025,
    title: "Psychotherapy for problematic pornography use: A comprehensive meta-analysis",
    journal: "J Behav Addict",
    identifier: "PMID: 40126561",
    url: "https://pubmed.ncbi.nlm.nih.gov/40126561/",
    topic: "Urges",
    finding:
      "Meta-analysis of 20 studies (N=2,021) found CBT and ACT interventions yield large, stable reductions in PPU and distress.",
    mapping: "Focuses on practical self-directed CBT/ACT skills without diagnostic AI claims.",
    dailyTakeaway:
      "Structured cognitive and acceptance skills produce large, lasting reductions in compulsive viewing.",
    habitIds: ["pornography"],
  },
  {
    id: "grubbs2019",
    authors: "Grubbs et al.",
    year: 2019,
    title: "Pornography problems due to moral incongruence",
    journal: "Arch Sex Behav",
    identifier: "PMID: 30076491",
    url: "https://pubmed.ncbi.nlm.nih.gov/30076491/",
    topic: "Ethics",
    finding:
      "Moral shame amplifies psychological distress independently of viewing frequency.",
    mapping: "Zero-shame copy, calm weather feedback, and honest scientific framing.",
    dailyTakeaway:
      "Self-directed shame fuels distress and relapse loops; calm curiosity builds far stronger lasting change.",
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
    dailyTakeaway:
      "Calm, low-clutter visual environments help restore fatigued attention and impulse control.",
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
    dailyTakeaway:
      "Most recovery apps offer zero clinical citations—Hebb links every design decision directly to published science.",
    habitIds: ["pornography"],
  },
];

export const BRAIN_REGIONS: BrainRegion[] = [
  {
    id: "dlpfc",
    name: "dlPFC & Anterior Cingulate",
    shortLabel: "dlPFC / ACC",
    summary:
      "Top-down executive braking over impulses; sleeping under 6 hours noticeably lowers control.",
    studyId: "demos2016",
    studyCite: "Demos et al., 2016 · PMID: 27267950",
    pathD: "M 66 96 C 74 56, 122 36, 182 40 C 188 54, 178 68, 152 74 C 122 78, 98 88, 86 104 Z",
  },
  {
    id: "ofc",
    name: "Orbitofrontal Cortex (OFC)",
    shortLabel: "OFC",
    summary:
      "Recalibrates reward value gently over time without triggering shame-driven binge spirals.",
    studyId: "marlatt2004",
    studyCite: "Witkiewitz & Marlatt, 2004 · PMID: 15149263",
    pathD: "M 62 114 C 72 108, 88 112, 110 118 C 116 132, 106 146, 86 148 C 70 146, 60 132, 62 114 Z",
  },
  {
    id: "dorsal_striatum",
    name: "Dorsal Striatum",
    shortLabel: "Dorsal Striatum",
    summary:
      "Stores automatic habit loops that gradually quiet down across consistent clear days.",
    studyId: "silverman2023",
    studyCite: "Silverman & Barasch, 2023 · JCR",
    pathD: "M 124 94 C 148 80, 188 82, 204 102 C 194 118, 166 122, 134 112 Z",
  },
  {
    id: "ventral_striatum",
    name: "Ventral Striatum",
    shortLabel: "Ventral Striatum",
    summary:
      "Fires in anticipation of predictive cues before an urge turns into action.",
    studyId: "gola2017",
    studyCite: "Gola et al., 2017 · PMID: 28409565",
    pathD: "M 114 116 C 128 110, 148 116, 148 134 C 138 144, 118 142, 112 128 Z",
  },
  {
    id: "amygdala",
    name: "Extended Amygdala",
    shortLabel: "Amygdala",
    summary:
      "Drives stress restlessness and urgency; slow exhales calm its arousal response quickly.",
    studyId: "balban2023",
    studyCite: "Balban et al., 2023 · PMID: 36630953",
    pathD: "M 156 128 C 172 122, 194 128, 194 146 C 180 158, 160 156, 152 142 Z",
  },
];
