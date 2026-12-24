"use server";

import { revalidatePath } from "next/cache";
import { getServiceSupabase } from "@/lib/supabase/server";
import type { DashboardIncident } from "@/app/actions/incidents";
import type { VaultStatus } from "@/app/actions/vault";
import type { ArtworkStyle, Band, ThemePreference } from "@/lib/hebb/types";

export interface HabitMetaPatch {
  ifCue?: string;
  thenAction?: string;
  wakeRolloverHour?: number;
  bandCount?: 3 | 4;
  customBandLabels?: Record<Band, string>;
}

export interface HebbProtectionPayload {
  adultFilterOn: boolean;
  gamblingPackOn: boolean;
  bedtimeLockOn: boolean;
  strictLockHours: number | null;
  customDomains: string[];
  dailyUnitCap: number;
  delayOrReminderOn: boolean;
  replacementCue: string;
}

export interface HebbWorkspaceRow {
  id: string;
  active_habit_id: string;
  theme_pref: ThemePreference;
  artwork: ArtworkStyle;
  plan_tier: "free" | "plus";
  reviews_completed: number;
  store_diary_notes: boolean;
  crash_diagnostics: boolean;
  remind_weekly_review: boolean;
  stealth_notifications: boolean;
  remind_evening_check_in: boolean;
  habits_meta: Record<string, HabitMetaPatch>;
  protections: Record<string, HebbProtectionPayload>;
  updated_at?: string;
}

export interface HebbDayLogRow {
  id?: string;
  habit_id: string;
  logical_date: string;
  band: Band;
  defended: boolean;
  urges_surfed: number;
  triggers: string[];
  units: number | null;
  sleep_hours: number | null;
  hour_logged: number | null;
  diary_note: string | null;
  updated_at?: string;
}

export interface HebbBootstrapData {
  dbConnected: boolean;
  workspace: HebbWorkspaceRow;
  dayLogs: HebbDayLogRow[];
  sourceIncidents: DashboardIncident[];
  vaultStatus: VaultStatus;
}

const DEFAULT_WORKSPACE: HebbWorkspaceRow = {
  id: "default",
  active_habit_id: "pornography",
  theme_pref: "system",
  artwork: "valley_path",
  plan_tier: "free",
  reviews_completed: 0,
  store_diary_notes: true,
  crash_diagnostics: false,
  remind_weekly_review: false,
  stealth_notifications: true,
  remind_evening_check_in: false,
  habits_meta: {},
  protections: {},
};

function hasServerSupabaseEnv(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.sb_secret;
  return Boolean(url && key);
}

export async function loadHebbWorkspace(): Promise<HebbBootstrapData> {
  if (!hasServerSupabaseEnv()) {
    return {
      dbConnected: false,
      workspace: DEFAULT_WORKSPACE,
      dayLogs: [],
      sourceIncidents: [],
      vaultStatus: { initialized: false },
    };
  }

  try {
    const supabase = getServiceSupabase();
    const [wsRes, logsRes, incRes, vaultRes] = await Promise.all([
      supabase.from("hebb_workspace").select("*").eq("id", "default").maybeSingle(),
      supabase
        .from("hebb_day_logs")
        .select(
          "id, habit_id, logical_date, band, defended, urges_surfed, triggers, units, sleep_hours, hour_logged, diary_note, updated_at"
        )
        .order("logical_date", { ascending: true }),
      supabase
        .from("incidents")
        .select(
          "id, created_at, logical_date, start_time, end_time, tier_level, defense_occurred, surge_occurred, points"
        )
        .order("start_time", { ascending: false }),
      supabase
        .from("vault_config")
        .select("public_key_spki, encrypted_private_key, salt, created_at")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    const wsRow = wsRes.data as Partial<HebbWorkspaceRow> | null;
    const workspace: HebbWorkspaceRow = {
      ...DEFAULT_WORKSPACE,
      ...(wsRow || {}),
      id: "default",
      plan_tier: "free",
      habits_meta: (wsRow?.habits_meta as Record<string, HabitMetaPatch>) || {},
      protections: (wsRow?.protections as Record<string, HebbProtectionPayload>) || {},
    };

    const rawLogs = (logsRes.data || []) as Array<Record<string, unknown>>;
    const dayLogs: HebbDayLogRow[] = rawLogs.map((r) => ({
      id: r.id ? String(r.id) : undefined,
      habit_id: String(r.habit_id),
      logical_date: String(r.logical_date),
      band: (r.band as Band) || "clean",
      defended: Boolean(r.defended),
      urges_surfed: Number(r.urges_surfed || 0),
      triggers: Array.isArray(r.triggers) ? r.triggers.map(String) : [],
      units: r.units === null || r.units === undefined ? null : Number(r.units),
      sleep_hours:
        r.sleep_hours === null || r.sleep_hours === undefined ? null : Number(r.sleep_hours),
      hour_logged:
        r.hour_logged === null || r.hour_logged === undefined ? null : Number(r.hour_logged),
      diary_note: r.diary_note === null || r.diary_note === undefined ? null : String(r.diary_note),
      updated_at: r.updated_at ? String(r.updated_at) : undefined,
    }));

    const vaultRow = vaultRes.data;
    const vaultStatus: VaultStatus = vaultRow
      ? {
          initialized: true,
          public_key_spki: vaultRow.public_key_spki,
          encrypted_private_key: vaultRow.encrypted_private_key,
          salt: vaultRow.salt,
          created_at: vaultRow.created_at,
        }
      : { initialized: false };

    return {
      dbConnected: true,
      workspace,
      dayLogs,
      sourceIncidents: (incRes.data || []) as DashboardIncident[],
      vaultStatus,
    };
  } catch (err) {
    console.error("Failed to load Hebb workspace:", err);
    return {
      dbConnected: false,
      workspace: DEFAULT_WORKSPACE,
      dayLogs: [],
      sourceIncidents: [],
      vaultStatus: { initialized: false },
    };
  }
}

export async function upsertHebbDayLog(payload: {
  habit_id: string;
  logical_date: string;
  band: Band;
  defended: boolean;
  urges_surfed: number;
  triggers: string[];
  units?: number | null;
  sleep_hours?: number | null;
  hour_logged?: number | null;
  diary_note?: string | null;
}): Promise<{ success: boolean; error?: string }> {
  if (!hasServerSupabaseEnv()) return { success: true };

  try {
    const supabase = getServiceSupabase();
    const { error } = await supabase.from("hebb_day_logs").upsert(
      {
        habit_id: payload.habit_id,
        logical_date: payload.logical_date,
        band: payload.band,
        defended: payload.defended,
        urges_surfed: Math.max(0, Math.round(payload.urges_surfed)),
        triggers: payload.triggers,
        units: payload.units ?? null,
        sleep_hours: payload.sleep_hours ?? null,
        hour_logged: payload.hour_logged ?? null,
        diary_note: payload.diary_note ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "habit_id,logical_date" }
    );
    if (error) return { success: false, error: error.message };
    revalidatePath("/");
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Failed to save log" };
  }
}

export async function incrementHebbUrgePassed(
  habitId: string,
  logicalDate: string
): Promise<{ success: boolean; urges_surfed?: number; error?: string }> {
  if (!hasServerSupabaseEnv()) return { success: true };

  try {
    const supabase = getServiceSupabase();
    const { data: existing } = await supabase
      .from("hebb_day_logs")
      .select("band, defended, urges_surfed, triggers, units, sleep_hours, hour_logged, diary_note")
      .eq("habit_id", habitId)
      .eq("logical_date", logicalDate)
      .maybeSingle();

    const nextCount = Number(existing?.urges_surfed || 0) + 1;
    const { error } = await supabase.from("hebb_day_logs").upsert(
      {
        habit_id: habitId,
        logical_date: logicalDate,
        band: (existing?.band as Band) || "clean",
        defended: Boolean(existing?.defended),
        urges_surfed: nextCount,
        triggers: Array.isArray(existing?.triggers) ? existing.triggers : [],
        units: existing?.units ?? null,
        sleep_hours: existing?.sleep_hours ?? null,
        hour_logged: existing?.hour_logged ?? null,
        diary_note: existing?.diary_note ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "habit_id,logical_date" }
    );

    if (error) return { success: false, error: error.message };
    revalidatePath("/");
    return { success: true, urges_surfed: nextCount };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Failed to log urge" };
  }
}

export async function clearHebbDayLog(
  habitId: string,
  logicalDate: string
): Promise<{ success: boolean; error?: string }> {
  if (!hasServerSupabaseEnv()) return { success: true };

  try {
    const supabase = getServiceSupabase();
    const { data: existing } = await supabase
      .from("hebb_day_logs")
      .select("urges_surfed, units, sleep_hours, hour_logged, diary_note")
      .eq("habit_id", habitId)
      .eq("logical_date", logicalDate)
      .maybeSingle();

    const { error } = await supabase.from("hebb_day_logs").upsert(
      {
        habit_id: habitId,
        logical_date: logicalDate,
        band: "clean",
        defended: false,
        urges_surfed: Number(existing?.urges_surfed || 0),
        triggers: [],
        units: existing?.units ?? null,
        sleep_hours: existing?.sleep_hours ?? null,
        hour_logged: existing?.hour_logged ?? null,
        diary_note: existing?.diary_note ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "habit_id,logical_date" }
    );

    if (error) return { success: false, error: error.message };
    revalidatePath("/");
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Failed to clear day" };
  }
}

export async function saveHebbWorkspacePatch(
  patch: Partial<Omit<HebbWorkspaceRow, "id" | "plan_tier" | "updated_at">>
): Promise<{ success: boolean; error?: string }> {
  if (!hasServerSupabaseEnv()) return { success: true };

  try {
    const supabase = getServiceSupabase();
    const { error } = await supabase.from("hebb_workspace").upsert(
      {
        id: "default",
        plan_tier: "free",
        ...patch,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

    if (error) return { success: false, error: error.message };
    revalidatePath("/");
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Failed to save settings" };
  }
}

export async function clearAllHebbDiaryNotes(): Promise<{ success: boolean; error?: string }> {
  if (!hasServerSupabaseEnv()) return { success: true };

  try {
    const supabase = getServiceSupabase();
    const { error } = await supabase
      .from("hebb_day_logs")
      .update({ diary_note: null, updated_at: new Date().toISOString() })
      .not("diary_note", "is", null);

    if (error) return { success: false, error: error.message };
    revalidatePath("/");
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Failed to clear notes" };
  }
}

/**
 * Resets Hebb daily logs and workspace preferences ONLY.
 * Leaves public.incidents and public.vault_config untouched to preserve encrypted archive.
 */
export async function resetHebbWorkspaceData(): Promise<{ success: boolean; error?: string }> {
  if (!hasServerSupabaseEnv()) return { success: true };

  try {
    const supabase = getServiceSupabase();
    const [delRes, wsRes] = await Promise.all([
      supabase.from("hebb_day_logs").delete().neq("habit_id", "__never__"),
      supabase.from("hebb_workspace").upsert(
        {
          ...DEFAULT_WORKSPACE,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      ),
    ]);

    if (delRes.error) return { success: false, error: delRes.error.message };
    if (wsRes.error) return { success: false, error: wsRes.error.message };
    revalidatePath("/");
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Failed to reset data" };
  }
}
