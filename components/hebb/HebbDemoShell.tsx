"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  clearAllHebbDiaryNotes,
  clearHebbDayLog,
  incrementHebbUrgePassed,
  loadHebbWorkspace,
  resetHebbWorkspaceData,
  saveHebbWorkspacePatch,
  upsertHebbDayLog,
  type HabitMetaPatch,
  type HebbBootstrapData,
  type HebbDayLogRow,
} from "@/app/actions/hebb";
import { insertIncident } from "@/app/actions/incidents";
import { encryptNarrativeWithPublicKey, importPublicKeyFromSpki } from "@/lib/crypto/asymmetric";
import {
  createProductionHabits,
  FREE_ARTWORK_IDS,
  FREE_HABIT_IDS,
  RESEARCH_STUDIES,
} from "@/lib/hebb/data";
import {
  computeHebbianSnapshot,
  logicalDateOffset,
  mapTrajectoryIncidentsToHebb,
  mergeHabitRecords,
} from "@/lib/hebb/engine";
import type {
  ArtworkStyle,
  Band,
  HabitTrack,
  HebbDayRecord,
  ThemeMode,
  ThemePreference,
} from "@/lib/hebb/types";
import { csvEscape } from "@/lib/hebb/ui";
import { calculateIncidentPoints } from "@/lib/telemetry/scoring";
import {
  BarChart3,
  BookOpen,
  ChevronDown,
  Home,
  Plus,
  Settings,
  Undo2,
} from "lucide-react";
import { ExportModal } from "../modals/ExportModal";
import { ImportModal } from "../modals/ImportModal";
import { VaultSetupModal } from "../modals/VaultSetupModal";
import { AppearanceSheet } from "./AppearanceSheet";
import { WeeklyReviewSheet } from "./AuxiliarySheets";
import { DayDetailSheet } from "./DayDetailSheet";
import {
  HabitProtectionSheet,
  type HabitProtectionConfig,
} from "./HabitProtectionSheet";
import { HomeTabView } from "./HomeTabView";
import { InsightsTabView } from "./InsightsTabView";
import { QuickLogSheet } from "./QuickLogSheet";
import { ResearchTabView } from "./ResearchTabView";
import { SettingsTabView } from "./SettingsTabView";
import { SomaticSosModal } from "./SomaticSosModal";

type ActiveTab = "home" | "insights" | "research" | "settings";

interface HebbDemoShellProps {
  initialData: HebbBootstrapData;
}

interface UndoState {
  message: string;
  restore?: () => void;
}

function createInitialProtections(): Record<string, HabitProtectionConfig> {
  return {
    pornography: {
      adultFilterOn: true,
      gamblingPackOn: false,
      bedtimeLockOn: true,
      strictLockHours: null,
      customDomains: [],
      dailyUnitCap: 0,
      delayOrReminderOn: true,
      replacementCue: "",
    },
    gambling: {
      adultFilterOn: false,
      gamblingPackOn: true,
      bedtimeLockOn: true,
      strictLockHours: null,
      customDomains: [],
      dailyUnitCap: 0,
      delayOrReminderOn: true,
      replacementCue: "",
    },
    alcohol: {
      adultFilterOn: false,
      gamblingPackOn: false,
      bedtimeLockOn: false,
      strictLockHours: null,
      customDomains: [],
      dailyUnitCap: 2,
      delayOrReminderOn: true,
      replacementCue: "Sparkling water + lime",
    },
    nicotine: {
      adultFilterOn: false,
      gamblingPackOn: false,
      bedtimeLockOn: false,
      strictLockHours: null,
      customDomains: [],
      dailyUnitCap: 4,
      delayOrReminderOn: true,
      replacementCue: "30s cold face rinse",
    },
  };
}

function hydrateHabits(
  habitsMeta: Record<string, HabitMetaPatch>,
  dayLogs: HebbDayLogRow[]
): HabitTrack[] {
  const logsByHabit = new Map<string, HebbDayRecord[]>();
  for (const row of dayLogs) {
    const arr = logsByHabit.get(row.habit_id) || [];
    arr.push({
      logicalDate: row.logical_date,
      band: row.band,
      defended: row.defended,
      urgesSurfed: row.urges_surfed,
      triggers: row.triggers || [],
      units: row.units ?? undefined,
      sleepHours: row.sleep_hours ?? undefined,
      hourLogged: row.hour_logged ?? undefined,
      diaryNote: row.diary_note ?? undefined,
      diaryBlurred: true,
    });
    logsByHabit.set(row.habit_id, arr);
  }

  return createProductionHabits().map((h) => {
    const meta = habitsMeta[h.id];
    return {
      ...h,
      ifCue: meta?.ifCue ?? h.ifCue,
      thenAction: meta?.thenAction ?? h.thenAction,
      wakeRolloverHour: meta?.wakeRolloverHour ?? h.wakeRolloverHour,
      bandCount: meta?.bandCount ?? h.bandCount,
      customBandLabels: meta?.customBandLabels ?? h.customBandLabels,
      records: logsByHabit.get(h.id) || [],
    };
  });
}

function buildHabitsMetaMap(habits: HabitTrack[]): Record<string, HabitMetaPatch> {
  const out: Record<string, HabitMetaPatch> = {};
  for (const h of habits) {
    out[h.id] = {
      ifCue: h.ifCue,
      thenAction: h.thenAction,
      wakeRolloverHour: h.wakeRolloverHour,
      bandCount: h.bandCount,
      customBandLabels: h.customBandLabels,
    };
  }
  return out;
}

export function HebbDemoShell({ initialData }: HebbDemoShellProps) {
  const ws = initialData.workspace;
  const initialPlanTier: "free" | "plus" = ws.plan_tier === "plus" ? "plus" : "free";
  const [planTier, setPlanTier] = useState<"free" | "plus">(initialPlanTier);
  const isPlus = planTier === "plus";

  const initialArtwork: ArtworkStyle =
    initialPlanTier === "plus" || FREE_ARTWORK_IDS.has(ws.artwork)
      ? ws.artwork
      : "valley_path";
  const initialHabitId =
    initialPlanTier === "plus" || FREE_HABIT_IDS.has(ws.active_habit_id)
      ? ws.active_habit_id
      : "pornography";

  const [mounted, setMounted] = useState(false);
  const [dbConnected, setDbConnected] = useState(initialData.dbConnected);
  const [sourceIncidents, setSourceIncidents] = useState(initialData.sourceIncidents);
  const [vaultStatus, setVaultStatus] = useState(initialData.vaultStatus);

  const [themePref, setThemePref] = useState<ThemePreference>(ws.theme_pref || "system");
  const [systemDark, setSystemDark] = useState(false);
  const [artwork, setArtwork] = useState<ArtworkStyle>(initialArtwork);
  const [tab, setTab] = useState<ActiveTab>("home");

  const [habits, setHabits] = useState<HabitTrack[]>(() =>
    hydrateHabits(ws.habits_meta || {}, initialData.dayLogs || [])
  );
  const [activeHabitId, setActiveHabitId] = useState(initialHabitId);
  const [showHabitMenu, setShowHabitMenu] = useState(false);

  const [protections, setProtections] = useState<Record<string, HabitProtectionConfig>>(() => {
    const defaults = createInitialProtections();
    const saved = ws.protections || {};
    return {
      ...defaults,
      ...saved,
    };
  });

  // Privacy & opt-in reminders
  const [storeDiaryNotes, setStoreDiaryNotes] = useState(ws.store_diary_notes);
  const [crashDiagnostics, setCrashDiagnostics] = useState(ws.crash_diagnostics);
  const [remindWeeklyReview, setRemindWeeklyReview] = useState(ws.remind_weekly_review);
  const [stealthNotifications, setStealthNotifications] = useState(ws.stealth_notifications);
  const [remindEveningCheckIn, setRemindEveningCheckIn] = useState(ws.remind_evening_check_in);
  const [reviewsCompleted, setReviewsCompleted] = useState(ws.reviews_completed || 0);

  // Smooth 3.0s amber artwork pulse when a non-clear entry is saved
  const [reversionPulseAt, setReversionPulseAt] = useState<number | null>(null);

  // Sheets & modals
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);
  const [protectionOpen, setProtectionOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [selectedDayIso, setSelectedDayIso] = useState<string | null>(null);

  // Vault modals (preserved under Settings → Encrypted Vault)
  const [vaultExportOpen, setVaultExportOpen] = useState(false);
  const [vaultImportOpen, setVaultImportOpen] = useState(false);
  const [vaultSetupOpen, setVaultSetupOpen] = useState(false);

  // Research state
  const [highlightedStudyId, setHighlightedStudyId] = useState<string | null>(null);
  const [researchTopic, setResearchTopic] = useState<
    "All" | "Urges" | "Sleep" | "Habits" | "Ethics"
  >("All");

  const [undoState, setUndoState] = useState<UndoState | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    if (!dbConnected) {
      try {
        const savedPref = localStorage.getItem("hebb_theme_pref");
        if (savedPref === "system" || savedPref === "light" || savedPref === "dark") {
          setThemePref(savedPref);
        }
        const savedPlan = localStorage.getItem("hebb_plan_tier");
        const resolvedPlan: "free" | "plus" = savedPlan === "plus" ? "plus" : "free";
        if (savedPlan === "free" || savedPlan === "plus") {
          setPlanTier(resolvedPlan);
        }
        const savedHabit = localStorage.getItem("hebb_active_habit");
        if (savedHabit && (resolvedPlan === "plus" || FREE_HABIT_IDS.has(savedHabit))) {
          setActiveHabitId(savedHabit);
        }
        const savedArtwork = localStorage.getItem("hebb_artwork") as ArtworkStyle | null;
        if (
          savedArtwork &&
          (savedArtwork === "valley_path" ||
            savedArtwork === "coastal_rail" ||
            savedArtwork === "neural_horizon") &&
          (resolvedPlan === "plus" || FREE_ARTWORK_IDS.has(savedArtwork))
        ) {
          setArtwork(savedArtwork);
        }
      } catch {
        // ignore storage errors
      }
    }
    setMounted(true);
  }, [dbConnected]);

  useEffect(() => {
    if (!mounted) return;
    try {
      localStorage.setItem("hebb_theme_pref", themePref);
      localStorage.setItem("hebb_active_habit", activeHabitId);
      localStorage.setItem("hebb_plan_tier", planTier);
      localStorage.setItem("hebb_artwork", artwork);
    } catch {
      // ignore storage errors
    }
  }, [mounted, themePref, activeHabitId, planTier, artwork]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0 });
    }
    setShowHabitMenu(false);
  }, [tab]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (showHabitMenu) setShowHabitMenu(false);
      else if (appearanceOpen) setAppearanceOpen(false);
      else if (vaultExportOpen) setVaultExportOpen(false);
      else if (vaultImportOpen) setVaultImportOpen(false);
      else if (vaultSetupOpen) setVaultSetupOpen(false);
      else if (reviewOpen) setReviewOpen(false);
      else if (protectionOpen) setProtectionOpen(false);
      else if (sosOpen) setSosOpen(false);
      else if (logOpen) setLogOpen(false);
      else if (selectedDayIso) setSelectedDayIso(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    showHabitMenu,
    appearanceOpen,
    vaultExportOpen,
    vaultImportOpen,
    vaultSetupOpen,
    reviewOpen,
    protectionOpen,
    sosOpen,
    logOpen,
    selectedDayIso,
  ]);

  const resolvedTheme: ThemeMode =
    themePref === "system" ? (systemDark ? "dark" : "light") : themePref;

  const showToast = (message: string, restore?: () => void) => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoState({
      message,
      restore,
    });
    undoTimerRef.current = setTimeout(() => {
      setUndoState(null);
    }, 5000);
  };

  const refreshFromServer = async () => {
    const fresh = await loadHebbWorkspace();
    setDbConnected(fresh.dbConnected);
    setSourceIncidents(fresh.sourceIncidents);
    setVaultStatus(fresh.vaultStatus);
    if (fresh.dbConnected) {
      setHabits(hydrateHabits(fresh.workspace.habits_meta || {}, fresh.dayLogs || []));
    }
  };

  const activeHabit = habits.find((h) => h.id === activeHabitId) || habits[0];
  const activeProtection = protections[activeHabit.id] || createInitialProtections().pornography;

  const todayIso = logicalDateOffset(0, activeHabit.wakeRolloverHour);
  const yesterdayIso = logicalDateOffset(1, activeHabit.wakeRolloverHour);

  const effectiveRecords = useMemo<HebbDayRecord[]>(() => {
    if (activeHabit.id === "pornography" && sourceIncidents.length > 0) {
      const baseFromIncidents = mapTrajectoryIncidentsToHebb(sourceIncidents, todayIso);
      return mergeHabitRecords(baseFromIncidents, activeHabit.records, todayIso);
    }
    return activeHabit.records;
  }, [activeHabit, sourceIncidents, todayIso]);

  const snapshot = useMemo(
    () => computeHebbianSnapshot(activeHabit.id, effectiveRecords),
    [activeHabit.id, effectiveRecords]
  );

  const todayRecord = effectiveRecords.find((r) => r.logicalDate === todayIso) || null;
  const yesterdayRecord = effectiveRecords.find((r) => r.logicalDate === yesterdayIso) || null;
  const selectedRecord = selectedDayIso
    ? effectiveRecords.find((r) => r.logicalDate === selectedDayIso) || null
    : null;

  const habitScopedStudies = useMemo(
    () => RESEARCH_STUDIES.filter((s) => !s.habitIds || s.habitIds.includes(activeHabit.id)),
    [activeHabit.id]
  );

  const protectionSummary = useMemo(() => {
    if (activeHabit.id === "pornography") {
      return {
        title: "Pornography shield",
        detail: activeProtection.strictLockHours
          ? `Locked ${activeProtection.strictLockHours}h`
          : activeProtection.adultFilterOn
          ? `Adult filter on · ${activeProtection.customDomains.length} custom`
          : "Adult filter off",
      };
    }
    if (activeHabit.id === "gambling") {
      return {
        title: "Gambling shield",
        detail: activeProtection.strictLockHours
          ? `Locked ${activeProtection.strictLockHours}h`
          : activeProtection.gamblingPackOn
          ? `Top 35 sites · ${activeProtection.customDomains.length} custom`
          : "Gambling pack off",
      };
    }
    if (activeHabit.id === "alcohol") {
      return {
        title: "Alcohol safeguards",
        detail: activeProtection.strictLockHours
          ? `Zero-target lock (${activeProtection.strictLockHours}h)`
          : `≤${activeProtection.dailyUnitCap} drinks/day${
              activeProtection.delayOrReminderOn ? " · 6 PM pause" : ""
            }`,
      };
    }
    return {
      title: "Nicotine safeguards",
      detail: activeProtection.strictLockHours
        ? `Zero-target lock (${activeProtection.strictLockHours}h)`
        : `≤${activeProtection.dailyUnitCap} pouches/day${
            activeProtection.delayOrReminderOn ? " · +60m delay" : ""
          }`,
    };
  }, [activeHabit.id, activeProtection]);

  const persistWorkspace = async (
    patch: Parameters<typeof saveHebbWorkspacePatch>[0]
  ) => {
    if (!dbConnected) return;
    const res = await saveHebbWorkspacePatch(patch);
    if (!res.success) {
      showToast(`Sync failed: ${res.error || "Check connection"}`);
    }
  };

  const handleChangePlanTier = (nextTier: "free" | "plus") => {
    if (nextTier === planTier) return;
    setPlanTier(nextTier);
    const patch: Parameters<typeof saveHebbWorkspacePatch>[0] = { plan_tier: nextTier };
    if (nextTier === "free") {
      if (!FREE_ARTWORK_IDS.has(artwork)) {
        setArtwork("valley_path");
        patch.artwork = "valley_path";
      }
      if (!FREE_HABIT_IDS.has(activeHabitId)) {
        setActiveHabitId("pornography");
        patch.active_habit_id = "pornography";
      }
    }
    void persistWorkspace(patch);
    showToast(nextTier === "plus" ? "Switched to Reroute Plus (Review)" : "Switched to Free (v1)");
  };

  const handleSetReviewsCompleted = (count: number) => {
    const clamped = Math.max(0, Math.min(4, Math.round(count)));
    setReviewsCompleted(clamped);
    void persistWorkspace({ reviews_completed: clamped });
  };

  const handleSaveEntry = (entry: {
    band: Band;
    defended: boolean;
    triggers: string[];
    units?: number;
    diaryNote?: string;
    dateOffset: 0 | 1;
  }) => {
    const prevHabits = habits;
    const targetIso = logicalDateOffset(entry.dateOffset, activeHabit.wakeRolloverHour);
    const existing = activeHabit.records.find((r) => r.logicalDate === targetIso);
    const safeNote = storeDiaryNotes ? entry.diaryNote : undefined;

    const updatedRecord: HebbDayRecord = {
      logicalDate: targetIso,
      band: entry.band,
      defended: entry.defended,
      urgesSurfed: existing ? existing.urgesSurfed : 0,
      triggers: entry.triggers,
      units: entry.units,
      sleepHours: existing?.sleepHours,
      hourLogged: new Date().getHours(),
      diaryNote: safeNote ?? existing?.diaryNote,
      diaryBlurred: true,
    };

    if (entry.band !== "clean") {
      setReversionPulseAt(Date.now());
    }

    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== activeHabit.id) return h;
        const idx = h.records.findIndex((r) => r.logicalDate === targetIso);
        const nextRecs =
          idx >= 0
            ? h.records.map((r, i) => (i === idx ? updatedRecord : r))
            : [...h.records, updatedRecord];
        return { ...h, records: nextRecs };
      })
    );

    const toastText =
      entry.band === "clean"
        ? "Logged clear day"
        : entry.defended
        ? "Saved · caught early"
        : "Saved · tomorrow begins fresh";

    showToast(toastText, () => {
      setHabits(prevHabits);
      if (dbConnected) {
        if (existing) {
          void upsertHebbDayLog({
            habit_id: activeHabit.id,
            logical_date: existing.logicalDate,
            band: existing.band,
            defended: existing.defended,
            urges_surfed: existing.urgesSurfed,
            triggers: existing.triggers,
            units: existing.units ?? null,
            sleep_hours: existing.sleepHours ?? null,
            hour_logged: existing.hourLogged ?? null,
            diary_note: existing.diaryNote ?? null,
          });
        } else {
          void clearHebbDayLog(activeHabit.id, targetIso);
        }
      }
    });

    if (dbConnected) {
      void (async () => {
        const res = await upsertHebbDayLog({
          habit_id: activeHabit.id,
          logical_date: updatedRecord.logicalDate,
          band: updatedRecord.band,
          defended: updatedRecord.defended,
          urges_surfed: updatedRecord.urgesSurfed,
          triggers: updatedRecord.triggers,
          units: updatedRecord.units ?? null,
          sleep_hours: updatedRecord.sleepHours ?? null,
          hour_logged: updatedRecord.hourLogged ?? null,
          diary_note: updatedRecord.diaryNote ?? null,
        });
        if (!res.success) {
          setHabits(prevHabits);
          showToast(`Could not save log: ${res.error || "Network error"}`);
          return;
        }

        // Mirror non-clear Pornography logs into the password-locked Encrypted Vault.
        if (
          activeHabit.id === "pornography" &&
          entry.band !== "clean" &&
          vaultStatus.initialized &&
          vaultStatus.public_key_spki
        ) {
          try {
            const tierLevel: 1 | 3 | 4 =
              entry.band === "amber" ? 1 : entry.band === "red" ? 3 : 4;
            const points = calculateIncidentPoints(tierLevel, entry.defended);
            const now = new Date();
            const publicKey = await importPublicKeyFromSpki(vaultStatus.public_key_spki);
            const encryptedNarrative = await encryptNarrativeWithPublicKey(
              JSON.stringify({
                pathway: entry.triggers.join(", "),
                context: safeNote || "",
                impact: entry.band,
              }),
              publicKey
            );
            const incRes = await insertIncident({
              logical_date: targetIso,
              start_time: now.toISOString(),
              end_time: now.toISOString(),
              tier_level: tierLevel,
              defense_occurred: entry.defended,
              surge_occurred: !entry.defended,
              points,
              encrypted_narrative: encryptedNarrative,
            });
            if (incRes.success && incRes.incident) {
              const { encrypted_narrative: _omit, ...dashInc } = incRes.incident;
              void _omit;
              setSourceIncidents((prev) => [dashInc, ...prev]);
            }
          } catch (vaultErr) {
            console.warn("Vault mirror skipped:", vaultErr);
          }
        }
      })();
    }
  };

  const handleUrgePassed = () => {
    const prevHabits = habits;
    const today = logicalDateOffset(0, activeHabit.wakeRolloverHour);
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== activeHabit.id) return h;
        const idx = h.records.findIndex((r) => r.logicalDate === today);
        if (idx >= 0) {
          return {
            ...h,
            records: h.records.map((r, i) =>
              i === idx ? { ...r, urgesSurfed: r.urgesSurfed + 1 } : r
            ),
          };
        }
        return {
          ...h,
          records: [
            ...h.records,
            {
              logicalDate: today,
              band: "clean",
              defended: false,
              urgesSurfed: 1,
              triggers: [],
              diaryBlurred: true,
            },
          ],
        };
      })
    );
    showToast("Urge passed logged", () => {
      setHabits(prevHabits);
      const prevRow = prevHabits
        .find((h) => h.id === activeHabit.id)
        ?.records.find((r) => r.logicalDate === today);
      if (dbConnected && prevRow) {
        void upsertHebbDayLog({
          habit_id: activeHabit.id,
          logical_date: today,
          band: prevRow.band,
          defended: prevRow.defended,
          urges_surfed: prevRow.urgesSurfed,
          triggers: prevRow.triggers,
          units: prevRow.units ?? null,
          sleep_hours: prevRow.sleepHours ?? null,
          hour_logged: prevRow.hourLogged ?? null,
          diary_note: prevRow.diaryNote ?? null,
        });
      }
    });

    if (dbConnected) {
      void incrementHebbUrgePassed(activeHabit.id, today).then((res) => {
        if (!res.success) {
          setHabits(prevHabits);
          showToast(`Could not save urge: ${res.error || "Network error"}`);
        }
      });
    }
  };

  const handleUpdateDay = (updated: HebbDayRecord) => {
    const prevHabits = habits;
    if (updated.band !== "clean") {
      setReversionPulseAt(Date.now());
    }
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== activeHabit.id) return h;
        const exists = h.records.some((r) => r.logicalDate === updated.logicalDate);
        return {
          ...h,
          records: exists
            ? h.records.map((r) => (r.logicalDate === updated.logicalDate ? updated : r))
            : [...h.records, updated],
        };
      })
    );
    showToast("Day updated", () => {
      setHabits(prevHabits);
    });

    if (dbConnected) {
      void upsertHebbDayLog({
        habit_id: activeHabit.id,
        logical_date: updated.logicalDate,
        band: updated.band,
        defended: updated.defended,
        urges_surfed: updated.urgesSurfed,
        triggers: updated.triggers,
        units: updated.units ?? null,
        sleep_hours: updated.sleepHours ?? null,
        hour_logged: updated.hourLogged ?? null,
        diary_note: updated.diaryNote ?? null,
      }).then((res) => {
        if (!res.success) {
          setHabits(prevHabits);
          showToast(`Could not update day: ${res.error || "Network error"}`);
        }
      });
    }
  };

  const handleClearDay = (logicalDate: string) => {
    const prevHabits = habits;
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== activeHabit.id) return h;
        const exists = h.records.some((r) => r.logicalDate === logicalDate);
        return {
          ...h,
          records: exists
            ? h.records.map((r) =>
                r.logicalDate === logicalDate
                  ? { ...r, band: "clean", defended: false, triggers: [] }
                  : r
              )
            : [
                ...h.records,
                {
                  logicalDate,
                  band: "clean",
                  defended: false,
                  urgesSurfed: 0,
                  triggers: [],
                  diaryBlurred: true,
                },
              ],
        };
      })
    );
    showToast("Reset to clear", () => setHabits(prevHabits));

    if (dbConnected) {
      void clearHebbDayLog(activeHabit.id, logicalDate).then((res) => {
        if (!res.success) {
          setHabits(prevHabits);
          showToast(`Could not clear day: ${res.error || "Network error"}`);
        }
      });
    }
  };

  const handleUpdateProtection = (next: HabitProtectionConfig, toastMsg?: string) => {
    const prev = protections;
    const updatedMap = { ...protections, [activeHabit.id]: next };
    setProtections(updatedMap);
    void persistWorkspace({ protections: updatedMap });
    if (toastMsg) {
      showToast(toastMsg, () => {
        setProtections(prev);
        void persistWorkspace({ protections: prev });
      });
    }
  };

  const handleExportJson = () => {
    try {
      const payload = {
        exportedAt: new Date().toISOString(),
        app: "Hebb (Free plan v1)",
        plan: "free",
        habits,
        protections,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `hebb-export-${todayIso}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("Data exported as JSON");
    } catch {
      showToast("Could not export in this browser");
    }
  };

  const handleExportCsv = () => {
    try {
      const header = "habit,date,band,defended,urges_passed,sleep_hours,triggers,diary_note";
      const rows: string[] = [header];
      for (const h of habits) {
        const recs = h.id === "pornography" ? effectiveRecords : h.records;
        for (const r of recs) {
          rows.push(
            [
              csvEscape(h.name),
              csvEscape(r.logicalDate),
              csvEscape(r.band),
              csvEscape(r.defended),
              csvEscape(r.urgesSurfed),
              csvEscape(r.sleepHours),
              csvEscape(r.triggers.join("; ")),
              csvEscape(r.diaryNote),
            ].join(",")
          );
        }
      }
      const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `hebb-logs-${todayIso}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("Daily logs exported as CSV");
    } catch {
      showToast("Could not export CSV");
    }
  };

  const handleClearDiaryNotesOnly = () => {
    const prev = habits;
    setHabits((list) =>
      list.map((h) => ({ ...h, records: h.records.map((r) => ({ ...r, diaryNote: undefined })) }))
    );
    showToast("All diary notes erased", () => setHabits(prev));
    if (dbConnected) {
      void clearAllHebbDiaryNotes().then((res) => {
        if (!res.success) {
          setHabits(prev);
          showToast(`Failed to clear notes: ${res.error || "Network error"}`);
        }
      });
    }
  };

  const handleDeleteWorkspaceData = () => {
    setHabits(createProductionHabits());
    setProtections(createInitialProtections());
    setReviewsCompleted(0);
    setSelectedDayIso(null);
    setThemePref("system");
    setPlanTier("free");
    setArtwork("valley_path");
    setActiveHabitId("pornography");
    try {
      localStorage.removeItem("hebb_theme_pref");
      localStorage.removeItem("hebb_theme");
      localStorage.removeItem("hebb_plan_tier");
      localStorage.removeItem("hebb_artwork");
      localStorage.removeItem("hebb_active_habit");
    } catch {
      // ignore storage errors
    }
    if (dbConnected) {
      void resetHebbWorkspaceData().then((res) => {
        if (!res.success) {
          showToast(`Reset error: ${res.error || "Network error"}`);
          return;
        }
        showToast("Hebb logs reset · Encrypted Vault untouched");
      });
    } else {
      showToast("Local Hebb logs reset");
    }
  };

  const handleReadStudy = (studyId: string) => {
    setResearchTopic("All");
    setHighlightedStudyId(studyId);
    setTab("research");
  };

  const pageTitle =
    tab === "home"
      ? "Home"
      : tab === "insights"
      ? "Insights"
      : tab === "research"
      ? "Research"
      : "Settings";
  const themeClass = resolvedTheme === "light" ? "hebb-light" : "hebb-dark";

  if (!mounted) {
    return (
      <div className="hebb-light h-[100dvh] w-full" style={{ backgroundColor: "#E7E1D4" }} />
    );
  }

  return (
    <div
      className={`${themeClass} h-[100dvh] w-full flex items-center justify-center sm:p-5 overflow-hidden transition-colors duration-200 relative`}
      style={{ backgroundColor: "var(--hebb-outer-bg)", color: "var(--hebb-ink)" }}
    >
      {/* Viewport-Locked App Frame */}
      <div
        className="relative w-full h-full sm:w-[412px] sm:h-[min(844px,calc(100dvh-40px))] sm:rounded-[32px] sm:border flex flex-col overflow-hidden"
        style={{
          backgroundColor: "var(--hebb-canvas)",
          borderColor: "var(--hebb-border)",
          boxShadow:
            resolvedTheme === "light"
              ? "0 20px 60px rgba(26, 31, 28, 0.14)"
              : "0 24px 64px rgba(0, 0, 0, 0.56)",
        }}
      >
        {/* Constant Persistent Header */}
        <header
          className="h-[54px] shrink-0 px-3.5 border-b flex items-center justify-between gap-2 z-30 relative"
          style={{
            backgroundColor: "var(--hebb-surface-elevated)",
            borderColor: "var(--hebb-border)",
          }}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="relative min-w-0">
              <button
                type="button"
                onClick={() => setShowHabitMenu((v) => !v)}
                className="h-[32px] max-w-[136px] inline-flex items-center gap-1 px-2.5 rounded-lg text-xs font-medium border truncate focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/60"
                style={{
                  backgroundColor: "var(--hebb-surface-recessed)",
                  borderColor: "var(--hebb-border)",
                  color: "var(--hebb-ink)",
                }}
                aria-haspopup="listbox"
                aria-expanded={showHabitMenu}
              >
                <span className="truncate">{activeHabit.name}</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-70 shrink-0" />
              </button>

              {showHabitMenu && (
                <div
                  className="absolute left-0 mt-1.5 w-56 rounded-lg border p-1.5 z-40 shadow-xl space-y-1"
                  style={{
                    borderColor: "var(--hebb-border)",
                    backgroundColor: "var(--hebb-surface-elevated)",
                  }}
                  role="listbox"
                  aria-label="Choose habit to track"
                >
                  {(["behavioral", "substance"] as const).map((domain) => (
                    <div key={domain}>
                      <div
                        className="px-2.5 pt-1 pb-0.5 text-[10px] font-semibold uppercase tracking-wider"
                        style={{ color: "var(--hebb-ink-tertiary)" }}
                      >
                        {domain === "behavioral" ? "Behavioral" : "Substance"}
                      </div>
                      {habits
                        .filter((h) => h.domain === domain)
                        .map((h) => {
                          const locked = !isPlus && !FREE_HABIT_IDS.has(h.id);
                          return (
                            <button
                              key={h.id}
                              type="button"
                              role="option"
                              aria-selected={h.id === activeHabit.id}
                              onClick={() => {
                                if (locked) {
                                  setShowHabitMenu(false);
                                  showToast(
                                    "Free plan includes 2 active habits. Track unlimited habits with Hebb Plus."
                                  );
                                  return;
                                }
                                setActiveHabitId(h.id);
                                setShowHabitMenu(false);
                                setSelectedDayIso(null);
                                setHighlightedStudyId(null);
                                void persistWorkspace({ active_habit_id: h.id });
                              }}
                              className={`w-full min-h-[36px] px-2.5 rounded-md flex items-center justify-between text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/60 ${
                                locked ? "opacity-65" : ""
                              }`}
                              style={{
                                backgroundColor:
                                  h.id === activeHabit.id
                                    ? "var(--hebb-surface-recessed)"
                                    : "transparent",
                                color: "var(--hebb-ink)",
                              }}
                            >
                              <span className="font-medium">{h.name}</span>
                              {locked ? (
                                <span
                                  className="px-1.5 py-0.5 rounded border text-[10px] font-medium"
                                  style={{
                                    borderColor: "var(--hebb-border)",
                                    color: "var(--hebb-ink-tertiary)",
                                  }}
                                >
                                  Plus
                                </span>
                              ) : (
                                <span style={{ color: "var(--hebb-ink-tertiary)" }}>
                                  {h.domain === "behavioral" ? "Shield" : "Limits"}
                                </span>
                              )}
                            </button>
                          );
                        })}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <span
              className="text-sm shrink-0 select-none"
              style={{ color: "var(--hebb-ink-tertiary)" }}
              aria-hidden="true"
            >
              /
            </span>
            <h1
              className="text-[16px] font-semibold tracking-tight leading-none shrink-0"
              style={{ fontFamily: "var(--hebb-serif)" }}
            >
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setLogOpen(true)}
              className="h-[32px] px-2.5 rounded-lg inline-flex items-center gap-1 text-xs font-semibold shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/60"
              style={{
                backgroundColor: "var(--hebb-green)",
                color: "var(--hebb-surface-elevated)",
              }}
              aria-label="Log entry"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Log</span>
            </button>
            <button
              type="button"
              onClick={() => setSosOpen(true)}
              className="h-[32px] px-2.5 rounded-lg border text-xs font-semibold shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600/60"
              style={{
                borderColor: "var(--hebb-red)",
                color: "var(--hebb-red)",
                backgroundColor: "transparent",
              }}
            >
              SOS
            </button>
          </div>
        </header>

        {/* Scrollable Main View */}
        <main
          ref={scrollRef}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain relative"
          onClick={() => {
            if (showHabitMenu) setShowHabitMenu(false);
          }}
        >
          {tab === "home" && (
            <HomeTabView
              habit={activeHabit}
              records={effectiveRecords}
              snapshot={snapshot}
              artwork={artwork}
              theme={resolvedTheme}
              reversionPulseAt={reversionPulseAt}
              todayRecord={todayRecord}
              reviewsCompleted={reviewsCompleted}
              protectionTitle={protectionSummary.title}
              protectionDetail={protectionSummary.detail}
              studies={habitScopedStudies}
              onOpenAppearance={() => setAppearanceOpen(true)}
              onOpenSos={() => setSosOpen(true)}
              onUrgePassed={handleUrgePassed}
              onSelectDay={setSelectedDayIso}
              onSavePlan={(nextCue, nextAct) => {
                const updated = habits.map((h) =>
                  h.id === activeHabit.id ? { ...h, ifCue: nextCue, thenAction: nextAct } : h
                );
                setHabits(updated);
                void persistWorkspace({ habits_meta: buildHabitsMetaMap(updated) });
                showToast("Plan updated");
              }}
              onOpenReview={() => setReviewOpen(true)}
              onOpenProtection={() => setProtectionOpen(true)}
              onReadStudy={handleReadStudy}
            />
          )}

          {tab === "insights" && (
            <InsightsTabView
              habit={activeHabit}
              records={effectiveRecords}
              snapshot={snapshot}
              isPlus={isPlus}
              onSelectDay={setSelectedDayIso}
            />
          )}

          {tab === "research" && (
            <ResearchTabView
              habit={activeHabit}
              studies={habitScopedStudies}
              topic={researchTopic}
              highlightedStudyId={highlightedStudyId}
              onChangeTopic={(tp) => {
                setResearchTopic(tp);
                setHighlightedStudyId(null);
              }}
              onSelectStudyFromBrain={(id) => {
                setResearchTopic("All");
                setHighlightedStudyId(id);
              }}
            />
          )}

          {tab === "settings" && (
            <SettingsTabView
              habit={activeHabit}
              isPlus={isPlus}
              dbConnected={dbConnected}
              vaultStatus={vaultStatus}
              reviewsCompleted={reviewsCompleted}
              storeDiaryNotes={storeDiaryNotes}
              crashDiagnostics={crashDiagnostics}
              remindWeeklyReview={remindWeeklyReview}
              stealthNotifications={stealthNotifications}
              remindEveningCheckIn={remindEveningCheckIn}
              onUpdateRolloverHour={(hour) => {
                const updated = habits.map((h) =>
                  h.id === activeHabit.id ? { ...h, wakeRolloverHour: hour } : h
                );
                setHabits(updated);
                void persistWorkspace({ habits_meta: buildHabitsMetaMap(updated) });
                showToast(`New day reset set to ${hour}:00 AM`);
              }}
              onUpdateBandCount={(bandCount) => {
                const updated = habits.map((h) =>
                  h.id === activeHabit.id ? { ...h, bandCount } : h
                );
                setHabits(updated);
                void persistWorkspace({ habits_meta: buildHabitsMetaMap(updated) });
                showToast(`Set to ${bandCount} tiers`);
              }}
              onUpdateLabels={(customBandLabels) => {
                if (!isPlus) return;
                const updated = habits.map((h) =>
                  h.id === activeHabit.id ? { ...h, customBandLabels } : h
                );
                setHabits(updated);
                void persistWorkspace({ habits_meta: buildHabitsMetaMap(updated) });
              }}
              onToggleStoreDiary={(v) => {
                setStoreDiaryNotes(v);
                void persistWorkspace({ store_diary_notes: v });
                showToast(v ? "Diary storage enabled" : "Diary storage paused");
              }}
              onToggleCrashDiagnostics={(v) => {
                setCrashDiagnostics(v);
                void persistWorkspace({ crash_diagnostics: v });
                showToast(v ? "Diagnostics enabled" : "Diagnostics off");
              }}
              onToggleReminder={(key, v) => {
                if (key === "weekly") {
                  setRemindWeeklyReview(v);
                  void persistWorkspace({ remind_weekly_review: v });
                }
                if (key === "stealth") {
                  setStealthNotifications(v);
                  void persistWorkspace({ stealth_notifications: v });
                }
                if (key === "evening") {
                  setRemindEveningCheckIn(v);
                  void persistWorkspace({ remind_evening_check_in: v });
                }
                showToast("Reminder preference saved");
              }}
              onOpenVaultExport={() => setVaultExportOpen(true)}
              onOpenVaultImport={() => setVaultImportOpen(true)}
              onOpenVaultSetup={() => setVaultSetupOpen(true)}
              onExportJson={handleExportJson}
              onExportCsv={handleExportCsv}
              onClearDiaryNotesOnly={handleClearDiaryNotesOnly}
              onDeleteWorkspaceData={handleDeleteWorkspaceData}
              onChangePlanTier={handleChangePlanTier}
              onSetReviewsCompleted={handleSetReviewsCompleted}
            />
          )}
        </main>

        {/* Floating Undo Toast */}
        {undoState && (
          <div className="px-4 pb-2 pt-1 shrink-0 z-30">
            <div
              className="w-full min-h-[40px] px-3.5 rounded-lg flex items-center justify-between gap-3 text-xs shadow-lg"
              style={{
                backgroundColor: "var(--hebb-ink)",
                color: "var(--hebb-surface-elevated)",
              }}
              role="status"
            >
              <span className="truncate">{undoState.message}</span>
              {undoState.restore && (
                <button
                  type="button"
                  onClick={() => {
                    const fn = undoState.restore;
                    setUndoState(null);
                    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
                    fn?.();
                  }}
                  className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 shrink-0"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  Undo
                </button>
              )}
            </div>
          </div>
        )}

        {/* Uniform 4-Tab Bottom Navigation Bar */}
        <footer
          className="shrink-0 border-t px-2 py-1.5 z-20"
          style={{
            borderColor: "var(--hebb-border)",
            backgroundColor: "var(--hebb-surface-elevated)",
          }}
        >
          <nav className="grid grid-cols-4 gap-0.5" aria-label="Primary navigation">
            {(
              [
                ["home", "Home", Home],
                ["insights", "Insights", BarChart3],
                ["research", "Research", BookOpen],
                ["settings", "Settings", Settings],
              ] as const
            ).map(([id, label, Icon]) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  aria-current={active ? "page" : undefined}
                  className="min-h-[46px] flex flex-col items-center justify-center gap-0.5 rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/60"
                  style={{
                    color: active ? "var(--hebb-green)" : "var(--hebb-ink-secondary)",
                    backgroundColor: active ? "var(--hebb-surface-recessed)" : "transparent",
                    fontWeight: active ? 600 : 400,
                  }}
                >
                  <Icon className="w-[18px] h-[18px]" />
                  <span className="text-[11px] leading-none">{label}</span>
                </button>
              );
            })}
          </nav>
        </footer>

        {/* Sheets & Overlays */}
        <AppearanceSheet
          open={appearanceOpen}
          isPlus={isPlus}
          themePref={themePref}
          artwork={artwork}
          onChangeTheme={(nextPref) => {
            setThemePref(nextPref);
            void persistWorkspace({ theme_pref: nextPref });
          }}
          onChangeArtwork={(nextArt) => {
            if (!isPlus && !FREE_ARTWORK_IDS.has(nextArt)) {
              showToast("Coastal Rail and Neural Horizon unlock in Reroute Plus.");
              return;
            }
            setArtwork(nextArt);
            void persistWorkspace({ artwork: nextArt });
          }}
          onClose={() => setAppearanceOpen(false)}
        />
        <QuickLogSheet
          open={logOpen}
          habit={activeHabit}
          todayCurrentBand={todayRecord?.band || "clean"}
          yesterdayCurrentBand={yesterdayRecord?.band || "clean"}
          onClose={() => setLogOpen(false)}
          onSave={handleSaveEntry}
        />
        <DayDetailSheet
          record={selectedRecord}
          habit={activeHabit}
          onClose={() => setSelectedDayIso(null)}
          onUpdateDay={handleUpdateDay}
          onClearDay={handleClearDay}
        />
        <SomaticSosModal
          open={sosOpen}
          habit={activeHabit}
          onClose={() => setSosOpen(false)}
          onUrgePassed={handleUrgePassed}
          onOpenLog={() => setLogOpen(true)}
        />
        <HabitProtectionSheet
          open={protectionOpen}
          habit={activeHabit}
          config={activeProtection}
          isPlus={isPlus}
          onUpdateConfig={handleUpdateProtection}
          onClose={() => setProtectionOpen(false)}
        />
        <WeeklyReviewSheet
          open={reviewOpen}
          habit={activeHabit}
          reviewsCompleted={reviewsCompleted}
          onClose={() => setReviewOpen(false)}
          onComplete={(cue, action) => {
            const prev = habits;
            const prevRev = reviewsCompleted;
            const nextHabits = habits.map((h) =>
              h.id === activeHabit.id ? { ...h, ifCue: cue, thenAction: action } : h
            );
            const nextRev = reviewsCompleted + 1;
            setHabits(nextHabits);
            setReviewsCompleted(nextRev);
            void persistWorkspace({
              habits_meta: buildHabitsMetaMap(nextHabits),
              reviews_completed: nextRev,
            });
            showToast("Weekly review saved", () => {
              setHabits(prev);
              setReviewsCompleted(prevRev);
              void persistWorkspace({
                habits_meta: buildHabitsMetaMap(prev),
                reviews_completed: prevRev,
              });
            });
          }}
        />
        <ExportModal
          isOpen={vaultExportOpen}
          onClose={() => setVaultExportOpen(false)}
          salt={vaultStatus.salt || null}
          encryptedPrivateKey={vaultStatus.encrypted_private_key || null}
        />
        <ImportModal
          isOpen={vaultImportOpen}
          onClose={() => setVaultImportOpen(false)}
          onSuccess={() => {
            void refreshFromServer();
            showToast("Encrypted import complete");
          }}
          publicKeySpki={vaultStatus.public_key_spki || null}
        />
        <VaultSetupModal
          isOpen={vaultSetupOpen}
          onClose={() => setVaultSetupOpen(false)}
          onSuccess={() => {
            setVaultSetupOpen(false);
            void refreshFromServer();
            showToast("Vault initialized");
          }}
        />
      </div>
    </div>
  );
}
