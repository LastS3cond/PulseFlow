"use client";

import React, { useState } from "react";
import type { Band, HabitTrack, ScenarioPreset } from "@/lib/hebb/types";
import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Download,
  KeyRound,
  LogOut,
  Shield,
  Trash2,
} from "lucide-react";

type SettingsView = "root" | "tiers" | "billing" | "account" | "privacy" | "demo";

const SCENARIO_OPTIONS: Array<{ id: ScenarioPreset; label: string }> = [
  { id: "realistic_90d", label: "Realistic 90 days" },
  { id: "day0_fresh", label: "Day 0 (Fresh start)" },
  { id: "day30_clean", label: "30 days clear" },
  { id: "day90_archival", label: "90 days clear" },
  { id: "slip_after_60d", label: "60 clear → 1 slip" },
  { id: "fail_every_7d", label: "Slip every 7 days (182d)" },
  { id: "fail_every_day", label: "Slip every day (90d)" },
];

export interface SettingsTabViewProps {
  habit: HabitTrack;
  scenario: ScenarioPreset;
  hasLiveData: boolean;
  useLiveData: boolean;
  isPlusSubscribed: boolean;
  reviewsCompleted: number;
  storeDiaryNotes: boolean;
  crashDiagnostics: boolean;
  remindWeeklyReview: boolean;
  stealthNotifications: boolean;
  remindEveningCheckIn: boolean;
  onUpdateRolloverHour: (hour: number) => void;
  onUpdateBandCount: (count: 3 | 4) => void;
  onUpdateLabels: (labels: Record<Band, string>) => void;
  onToggleStoreDiary: (val: boolean) => void;
  onToggleCrashDiagnostics: (val: boolean) => void;
  onToggleReminder: (key: "weekly" | "stealth" | "evening", val: boolean) => void;
  onTogglePlus: () => void;
  onRestorePurchases: () => void;
  onExportJson: () => void;
  onExportCsv: () => void;
  onClearDiaryNotesOnly: () => void;
  onDeleteAccount: () => void;
  onPasswordUpdated: (msg: string) => void;
  onSignOutAllDevices: () => void;
  onSelectScenario: (s: ScenarioPreset) => void;
  onToggleLiveData: () => void;
  onOpenOnboarding: () => void;
  onSwitchToClassic: () => void;
}

function SubHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <div
      className="flex items-center gap-2 pb-3 border-b"
      style={{ borderColor: "var(--hebb-border)" }}
    >
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1 text-xs font-medium py-1 pr-2 rounded-lg hover:bg-black/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/60"
        style={{ color: "var(--hebb-slate)" }}
      >
        <ChevronLeft className="w-4 h-4" />
        Settings
      </button>
      <h2
        className="text-base font-semibold tracking-tight"
        style={{ fontFamily: "var(--hebb-serif)", color: "var(--hebb-ink)" }}
      >
        {title}
      </h2>
    </div>
  );
}

function ToggleRow({
  label,
  sublabel,
  checked,
  disabled,
  badge,
  onChange,
}: {
  label: string;
  sublabel?: string;
  checked: boolean;
  disabled?: boolean;
  badge?: string;
  onChange: () => void;
}) {
  return (
    <div className="py-3 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{label}</span>
          {badge && (
            <span
              className="px-1.5 py-0.5 rounded border text-[10px] font-medium"
              style={{
                borderColor: "var(--hebb-border)",
                color: "var(--hebb-ink-tertiary)",
              }}
            >
              {badge}
            </span>
          )}
        </div>
        {sublabel && (
          <div className="text-xs mt-0.5" style={{ color: "var(--hebb-ink-secondary)" }}>
            {sublabel}
          </div>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={onChange}
        className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors disabled:opacity-45"
        style={{
          backgroundColor: checked ? "var(--hebb-green)" : "var(--hebb-surface-recessed)",
          borderColor: checked ? "var(--hebb-green)" : "var(--hebb-border)",
        }}
      >
        <span
          className="inline-block h-4 w-4 rounded-full shadow-sm transition-transform"
          style={{
            backgroundColor: checked ? "var(--hebb-surface-elevated)" : "var(--hebb-ink-tertiary)",
            transform: checked ? "translateX(22px)" : "translateX(3px)",
          }}
        />
      </button>
    </div>
  );
}

export function SettingsTabView({
  habit,
  scenario,
  hasLiveData,
  useLiveData,
  isPlusSubscribed,
  reviewsCompleted,
  storeDiaryNotes,
  crashDiagnostics,
  remindWeeklyReview,
  stealthNotifications,
  remindEveningCheckIn,
  onUpdateRolloverHour,
  onUpdateBandCount,
  onUpdateLabels,
  onToggleStoreDiary,
  onToggleCrashDiagnostics,
  onToggleReminder,
  onTogglePlus,
  onRestorePurchases,
  onExportJson,
  onExportCsv,
  onClearDiaryNotesOnly,
  onDeleteAccount,
  onPasswordUpdated,
  onSignOutAllDevices,
  onSelectScenario,
  onToggleLiveData,
  onOpenOnboarding,
  onSwitchToClassic,
}: SettingsTabViewProps) {
  const [view, setView] = useState<SettingsView>("root");

  // Account security form state
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwError, setPwError] = useState<string | null>(null);
  const [confirmSignOutAll, setConfirmSignOutAll] = useState(false);

  // Erasure confirmation state
  const [confirmClearNotes, setConfirmClearNotes] = useState(false);
  const [deleteStep, setDeleteStep] = useState(false);
  const [deleteInput, setDeleteInput] = useState("");

  const voucherReady = reviewsCompleted >= 4;

  const goRoot = () => {
    setView("root");
    setPwError(null);
    setConfirmSignOutAll(false);
    setConfirmClearNotes(false);
    setDeleteStep(false);
    setDeleteInput("");
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPw) {
      setPwError("Enter your current password.");
      return;
    }
    if (newPw.length < 12) {
      setPwError("Use at least 12 characters.");
      return;
    }
    if (newPw !== confirmPw) {
      setPwError("Passwords do not match.");
      return;
    }
    setPwError(null);
    setCurrentPw("");
    setNewPw("");
    setConfirmPw("");
    onPasswordUpdated("Password updated (demo)");
  };

  const handleConfirmDelete = () => {
    if (deleteInput.trim().toUpperCase() !== "DELETE") return;
    setDeleteStep(false);
    setDeleteInput("");
    onDeleteAccount();
    setView("root");
  };

  return (
    <div className="px-5 pt-4 pb-8 space-y-5">
      {/* ==================== ROOT SETTINGS LIST ==================== */}
      {view === "root" && (
        <>
          <section className="space-y-1.5">
            <h2
              className="text-[11px] font-semibold uppercase tracking-wider px-0.5"
              style={{ color: "var(--hebb-ink-tertiary)" }}
            >
              {habit.name}
            </h2>
            <div
              className="divide-y rounded-lg border px-3.5"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-surface-elevated)",
              }}
            >
              <label className="py-3 flex items-center justify-between gap-3 text-sm">
                <span className="font-medium">New day begins</span>
                <select
                  value={habit.wakeRolloverHour}
                  onChange={(e) => onUpdateRolloverHour(Number(e.target.value))}
                  className="min-h-[34px] rounded-lg border px-2.5 text-xs focus:outline-none"
                  style={{
                    backgroundColor: "var(--hebb-surface-recessed)",
                    borderColor: "var(--hebb-border)",
                    color: "var(--hebb-ink)",
                  }}
                >
                  {[4, 5, 6, 7, 8, 9, 10].map((hr) => (
                    <option key={hr} value={hr}>
                      {hr}:00 AM
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={() => setView("tiers")}
                className="w-full py-3 flex items-center justify-between gap-3 text-left"
                style={{ borderColor: "var(--hebb-border)" }}
              >
                <div>
                  <div className="text-sm font-medium">Severity tiers</div>
                  <div className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                    Customize count and labels
                  </div>
                </div>
                <span
                  className="inline-flex items-center gap-1 text-xs shrink-0 tabular-nums"
                  style={{ color: "var(--hebb-ink-tertiary)" }}
                >
                  {habit.bandCount} tiers
                  <ChevronRight className="w-4 h-4" />
                </span>
              </button>
            </div>
          </section>

          <section className="space-y-1.5">
            <h2
              className="text-[11px] font-semibold uppercase tracking-wider px-0.5"
              style={{ color: "var(--hebb-ink-tertiary)" }}
            >
              Reminders (opt-in)
            </h2>
            <div
              className="divide-y rounded-lg border px-3.5"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-surface-elevated)",
              }}
            >
              <label className="py-3 flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={remindWeeklyReview}
                  onChange={(e) => onToggleReminder("weekly", e.target.checked)}
                  className="w-4 h-4 accent-emerald-700"
                />
                <span className="text-sm font-medium">Weekly review window</span>
              </label>
              <label
                className="py-3 flex items-center gap-3 cursor-pointer select-none"
                style={{ borderColor: "var(--hebb-border)" }}
              >
                <input
                  type="checkbox"
                  checked={stealthNotifications}
                  onChange={(e) => onToggleReminder("stealth", e.target.checked)}
                  className="w-4 h-4 accent-emerald-700"
                />
                <span className="text-sm font-medium">Discreet notification text</span>
              </label>
              <label
                className="py-3 flex items-center gap-3 cursor-pointer select-none"
                style={{ borderColor: "var(--hebb-border)" }}
              >
                <input
                  type="checkbox"
                  checked={remindEveningCheckIn}
                  onChange={(e) => onToggleReminder("evening", e.target.checked)}
                  className="w-4 h-4 accent-emerald-700"
                />
                <span className="text-sm font-medium">Evening check-in reminder</span>
              </label>
            </div>
          </section>

          <section className="space-y-1.5">
            <h2
              className="text-[11px] font-semibold uppercase tracking-wider px-0.5"
              style={{ color: "var(--hebb-ink-tertiary)" }}
            >
              Subscription
            </h2>
            <div
              className="divide-y rounded-lg border px-3.5"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-surface-elevated)",
              }}
            >
              <button
                type="button"
                onClick={() => setView("billing")}
                className="w-full py-3 flex items-center justify-between gap-3 text-left"
              >
                <div>
                  <div className="text-sm font-medium">Plan &amp; billing</div>
                  <div className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                    Trial, voucher, AI status
                  </div>
                </div>
                <span
                  className="inline-flex items-center gap-1 text-xs font-medium shrink-0"
                  style={{
                    color: isPlusSubscribed ? "var(--hebb-green)" : "var(--hebb-ink-tertiary)",
                  }}
                >
                  {isPlusSubscribed ? "Hebb Plus" : "Free"}
                  <ChevronRight className="w-4 h-4" />
                </span>
              </button>
            </div>
          </section>

          <section className="space-y-1.5">
            <h2
              className="text-[11px] font-semibold uppercase tracking-wider px-0.5"
              style={{ color: "var(--hebb-ink-tertiary)" }}
            >
              Account &amp; legal
            </h2>
            <div
              className="divide-y rounded-lg border px-3.5"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-surface-elevated)",
              }}
            >
              <button
                type="button"
                onClick={() => setView("account")}
                className="w-full py-3 flex items-center justify-between gap-3 text-left"
              >
                <div>
                  <div className="text-sm font-medium">Account &amp; security</div>
                  <div className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                    Password, sessions, deletion
                  </div>
                </div>
                <ChevronRight className="w-4 h-4" style={{ color: "var(--hebb-ink-tertiary)" }} />
              </button>

              <button
                type="button"
                onClick={() => setView("privacy")}
                className="w-full py-3 flex items-center justify-between gap-3 text-left"
                style={{ borderColor: "var(--hebb-border)" }}
              >
                <div>
                  <div className="text-sm font-medium">Privacy, data &amp; legal</div>
                  <div className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                    GDPR, CCPA, exports, policy
                  </div>
                </div>
                <ChevronRight className="w-4 h-4" style={{ color: "var(--hebb-ink-tertiary)" }} />
              </button>
            </div>
          </section>

          <section className="space-y-1.5">
            <h2
              className="text-[11px] font-semibold uppercase tracking-wider px-0.5"
              style={{ color: "var(--hebb-ink-tertiary)" }}
            >
              Preview
            </h2>
            <div
              className="divide-y rounded-lg border px-3.5"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-surface-elevated)",
              }}
            >
              <button
                type="button"
                onClick={() => setView("demo")}
                className="w-full py-3 flex items-center justify-between gap-3 text-left"
              >
                <div>
                  <div className="text-sm font-medium">Demo &amp; preview tools</div>
                  <div className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                    Scenarios, onboarding, Classic UI
                  </div>
                </div>
                <ChevronRight className="w-4 h-4" style={{ color: "var(--hebb-ink-tertiary)" }} />
              </button>
            </div>
          </section>

          <p className="text-[11px] px-0.5" style={{ color: "var(--hebb-ink-tertiary)" }}>
            Appearance controls live directly on Home.
          </p>
        </>
      )}

      {/* ==================== SUB-VIEW: SEVERITY TIERS ==================== */}
      {view === "tiers" && (
        <div className="space-y-5">
          <SubHeader title="Severity tiers" onBack={goRoot} />

          <fieldset className="space-y-2">
            <legend className="text-xs font-medium" style={{ color: "var(--hebb-ink-secondary)" }}>
              Number of tiers ({habit.name})
            </legend>
            <div
              className="divide-y rounded-lg border overflow-hidden"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-surface-elevated)",
              }}
            >
              {([3, 4] as const).map((cnt) => (
                <label
                  key={cnt}
                  className="flex items-center justify-between px-3.5 py-3 cursor-pointer text-sm"
                  style={{ borderColor: "var(--hebb-border)" }}
                >
                  <span className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="band-count"
                      value={cnt}
                      checked={habit.bandCount === cnt}
                      onChange={() => onUpdateBandCount(cnt)}
                      className="w-4 h-4 accent-emerald-700"
                    />
                    <span className="font-medium">{cnt} tiers</span>
                  </span>
                  <span className="text-xs" style={{ color: "var(--hebb-ink-tertiary)" }}>
                    {cnt === 3 ? "Simple scale" : "Adds escalated level"}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="space-y-2.5">
            <div className="text-xs font-medium" style={{ color: "var(--hebb-ink-secondary)" }}>
              Tier labels
            </div>
            {(["clean", "amber", "red", ...(habit.bandCount === 4 ? ["red_plus"] : [])] as Band[]).map(
              (b) => (
                <label key={b} className="block space-y-1 text-xs">
                  <span style={{ color: "var(--hebb-ink-tertiary)" }}>
                    {b === "clean"
                      ? "Baseline"
                      : b === "amber"
                      ? "Early drift"
                      : b === "red"
                      ? "Slip"
                      : "Escalated"}
                  </span>
                  <input
                    value={habit.customBandLabels[b]}
                    onChange={(e) =>
                      onUpdateLabels({ ...habit.customBandLabels, [b]: e.target.value })
                    }
                    className="w-full min-h-[38px] px-3 rounded-lg border text-sm focus:outline-none focus:ring-1 focus:ring-emerald-600/50"
                    style={{
                      borderColor: "var(--hebb-border)",
                      backgroundColor: "var(--hebb-surface-elevated)",
                      color: "var(--hebb-ink)",
                    }}
                  />
                </label>
              )
            )}
          </div>
        </div>
      )}

      {/* ==================== SUB-VIEW: PLAN & BILLING ==================== */}
      {view === "billing" && (
        <div className="space-y-5">
          <SubHeader title="Plan & billing" onBack={goRoot} />

          <div
            className="rounded-lg border p-4 space-y-3 text-xs"
            style={{
              borderColor: isPlusSubscribed ? "var(--hebb-green)" : "var(--hebb-border)",
              backgroundColor: "var(--hebb-surface-elevated)",
            }}
          >
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <div className="text-sm font-semibold">
                  {isPlusSubscribed ? "Hebb Plus" : "Free plan"}
                </div>
                <div style={{ color: "var(--hebb-ink-secondary)" }}>
                  {isPlusSubscribed ? "Demo trial active" : "Core tracking & SOS free forever"}
                </div>
              </div>
              <span className="tabular-nums font-medium" style={{ color: "var(--hebb-ink-secondary)" }}>
                $5.99/mo · $44.99/yr
              </span>
            </div>

            <div
              className="pt-3 border-t space-y-2"
              style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink-secondary)" }}
            >
              <div className="flex items-center justify-between">
                <span>Unlimited blocked sites</span>
                <span style={{ color: "var(--hebb-green)" }}>Plus</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Encrypted DNS &amp; partner unlock</span>
                <span style={{ color: "var(--hebb-green)" }}>Plus</span>
              </div>
              <div className="flex items-center justify-between">
                <span>AI pattern coaching</span>
                <span
                  className="px-1.5 py-0.5 rounded border text-[10px] font-medium"
                  style={{
                    borderColor: "var(--hebb-border)",
                    color: "var(--hebb-ink-tertiary)",
                  }}
                >
                  Coming soon
                </span>
              </div>
            </div>

            <div
              className="pt-3 border-t flex items-center justify-between"
              style={{ borderColor: "var(--hebb-border)" }}
            >
              <span style={{ color: "var(--hebb-ink-secondary)" }}>
                Voucher ({reviewsCompleted}/4 reviews)
              </span>
              <strong
                className="tabular-nums"
                style={{ color: voucherReady ? "var(--hebb-green)" : "var(--hebb-ink-tertiary)" }}
              >
                {voucherReady ? "$2.99/mo unlocked" : "$2.99/mo at 4/4"}
              </strong>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={onTogglePlus}
                className="flex-1 min-h-[40px] rounded-lg text-xs font-semibold border"
                style={{
                  backgroundColor: isPlusSubscribed ? "transparent" : "var(--hebb-green)",
                  borderColor: isPlusSubscribed ? "var(--hebb-border)" : "var(--hebb-green)",
                  color: isPlusSubscribed ? "var(--hebb-ink)" : "var(--hebb-surface-elevated)",
                }}
              >
                {isPlusSubscribed ? "Cancel Plus" : "Start 14-day free trial"}
              </button>
              <button
                type="button"
                onClick={onRestorePurchases}
                className="min-h-[40px] px-3 rounded-lg text-xs font-medium border"
                style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink-secondary)" }}
              >
                Restore
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== SUB-VIEW: ACCOUNT & SECURITY ==================== */}
      {view === "account" && (
        <div className="space-y-5">
          <SubHeader title="Account & security" onBack={goRoot} />

          <div
            className="rounded-lg border px-3.5 py-3 text-xs space-y-0.5"
            style={{
              borderColor: "var(--hebb-border)",
              backgroundColor: "var(--hebb-surface-elevated)",
            }}
          >
            <div className="font-medium text-sm">demo@hebb.local</div>
            <div style={{ color: "var(--hebb-ink-tertiary)" }}>Local demo session</div>
          </div>

          <form
            onSubmit={handlePasswordSubmit}
            className="rounded-lg border p-3.5 space-y-3"
            style={{
              borderColor: "var(--hebb-border)",
              backgroundColor: "var(--hebb-surface-elevated)",
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium inline-flex items-center gap-1.5">
                <KeyRound className="w-4 h-4" style={{ color: "var(--hebb-slate)" }} />
                Reset password
              </h3>
              <button
                type="button"
                onClick={() => onPasswordUpdated("Password reset email sent (demo)")}
                className="text-xs underline underline-offset-2"
                style={{ color: "var(--hebb-slate)" }}
              >
                Email reset link
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <label className="block space-y-1">
                <span style={{ color: "var(--hebb-ink-secondary)" }}>Current password</span>
                <input
                  type="password"
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  className="w-full min-h-[38px] px-3 rounded-lg border text-sm focus:outline-none"
                  style={{
                    borderColor: "var(--hebb-border)",
                    backgroundColor: "var(--hebb-surface-recessed)",
                    color: "var(--hebb-ink)",
                  }}
                />
              </label>
              <label className="block space-y-1">
                <span style={{ color: "var(--hebb-ink-secondary)" }}>
                  New password (12+ characters)
                </span>
                <input
                  type="password"
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  className="w-full min-h-[38px] px-3 rounded-lg border text-sm focus:outline-none"
                  style={{
                    borderColor: "var(--hebb-border)",
                    backgroundColor: "var(--hebb-surface-recessed)",
                    color: "var(--hebb-ink)",
                  }}
                />
              </label>
              <label className="block space-y-1">
                <span style={{ color: "var(--hebb-ink-secondary)" }}>Confirm new password</span>
                <input
                  type="password"
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  className="w-full min-h-[38px] px-3 rounded-lg border text-sm focus:outline-none"
                  style={{
                    borderColor: "var(--hebb-border)",
                    backgroundColor: "var(--hebb-surface-recessed)",
                    color: "var(--hebb-ink)",
                  }}
                />
              </label>
            </div>

            {pwError && (
              <p className="text-xs" style={{ color: "var(--hebb-red)" }}>
                {pwError}
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[40px] rounded-lg text-xs font-semibold"
              style={{
                backgroundColor: "var(--hebb-ink)",
                color: "var(--hebb-surface-elevated)",
              }}
            >
              Update password
            </button>
          </form>

          <div
            className="divide-y rounded-lg border px-3.5"
            style={{
              borderColor: "var(--hebb-border)",
              backgroundColor: "var(--hebb-surface-elevated)",
            }}
          >
            <ToggleRow
              label="Two-factor authentication"
              sublabel="Authenticator app protection"
              checked={false}
              disabled
              badge="Coming soon"
              onChange={() => {}}
            />
            <div className="py-3 space-y-2" style={{ borderColor: "var(--hebb-border)" }}>
              {!confirmSignOutAll ? (
                <button
                  type="button"
                  onClick={() => setConfirmSignOutAll(true)}
                  className="w-full flex items-center justify-between text-sm font-medium"
                >
                  <span className="inline-flex items-center gap-2">
                    <LogOut className="w-4 h-4" style={{ color: "var(--hebb-slate)" }} />
                    Sign out of all devices
                  </span>
                  <ChevronRight className="w-4 h-4" style={{ color: "var(--hebb-ink-tertiary)" }} />
                </button>
              ) : (
                <div className="space-y-2 text-xs">
                  <p>Revoke all active demo sessions?</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmSignOutAll(false)}
                      className="flex-1 min-h-[36px] rounded-lg border font-medium"
                      style={{ borderColor: "var(--hebb-border)" }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmSignOutAll(false);
                        onSignOutAllDevices();
                      }}
                      className="flex-1 min-h-[36px] rounded-lg font-semibold"
                      style={{
                        backgroundColor: "var(--hebb-ink)",
                        color: "var(--hebb-surface-elevated)",
                      }}
                    >
                      Confirm sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Danger zone */}
          <div
            className="rounded-lg border p-3.5 space-y-2.5"
            style={{
              borderColor: "var(--hebb-red)",
              backgroundColor: "var(--hebb-surface-elevated)",
            }}
          >
            {!deleteStep ? (
              <button
                type="button"
                onClick={() => setDeleteStep(true)}
                className="w-full flex items-center justify-between text-sm font-medium"
                style={{ color: "var(--hebb-red)" }}
              >
                <span className="inline-flex items-center gap-2">
                  <Trash2 className="w-4 h-4" />
                  Delete account &amp; all data
                </span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <div className="space-y-2 text-xs">
                <p style={{ color: "var(--hebb-red)" }}>
                  Type <strong>DELETE</strong> to erase all local sandbox data.
                </p>
                <input
                  value={deleteInput}
                  onChange={(e) => setDeleteInput(e.target.value)}
                  placeholder="Type DELETE"
                  className="w-full min-h-[38px] px-3 rounded-lg border text-xs focus:outline-none"
                  style={{
                    borderColor: "var(--hebb-red)",
                    backgroundColor: "var(--hebb-surface-recessed)",
                    color: "var(--hebb-ink)",
                  }}
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteStep(false);
                      setDeleteInput("");
                    }}
                    className="flex-1 min-h-[38px] rounded-lg border font-medium"
                    style={{ borderColor: "var(--hebb-border)" }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deleteInput.trim().toUpperCase() !== "DELETE"}
                    onClick={handleConfirmDelete}
                    className="flex-1 min-h-[38px] rounded-lg font-semibold disabled:opacity-40"
                    style={{
                      backgroundColor: "var(--hebb-red)",
                      color: "var(--hebb-surface-elevated)",
                    }}
                  >
                    Confirm delete
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== SUB-VIEW: PRIVACY, GDPR & CCPA ==================== */}
      {view === "privacy" && (
        <div className="space-y-5">
          <SubHeader title="Privacy, data & legal" onBack={goRoot} />

          <section className="space-y-1.5">
            <h3
              className="text-[11px] font-semibold uppercase tracking-wider px-0.5"
              style={{ color: "var(--hebb-ink-tertiary)" }}
            >
              Consent &amp; choices (GDPR / CCPA)
            </h3>
            <div
              className="divide-y rounded-lg border px-3.5 text-xs"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-surface-elevated)",
              }}
            >
              <label className="py-3 flex items-start gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={storeDiaryNotes}
                  onChange={(e) => onToggleStoreDiary(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-emerald-700"
                />
                <span>
                  <span className="block text-sm font-medium" style={{ color: "var(--hebb-ink)" }}>
                    Store private diary notes
                  </span>
                  <span style={{ color: "var(--hebb-ink-secondary)" }}>
                    Kept blurred behind 2-tap warning
                  </span>
                </span>
              </label>

              <label
                className="py-3 flex items-start gap-3 cursor-pointer select-none"
                style={{ borderColor: "var(--hebb-border)" }}
              >
                <input
                  type="checkbox"
                  checked={crashDiagnostics}
                  onChange={(e) => onToggleCrashDiagnostics(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-emerald-700"
                />
                <span>
                  <span className="block text-sm font-medium" style={{ color: "var(--hebb-ink)" }}>
                    Anonymous crash diagnostics
                  </span>
                  <span style={{ color: "var(--hebb-ink-secondary)" }}>
                    Off by default (GDPR opt-in)
                  </span>
                </span>
              </label>

              <label
                className="py-3 flex items-start gap-3 select-none"
                style={{ borderColor: "var(--hebb-border)" }}
              >
                <input
                  type="checkbox"
                  checked
                  readOnly
                  className="w-4 h-4 mt-0.5 accent-emerald-700"
                />
                <span>
                  <span className="block text-sm font-medium" style={{ color: "var(--hebb-ink)" }}>
                    Do not sell or share personal info
                  </span>
                  <span style={{ color: "var(--hebb-ink-secondary)" }}>
                    Zero ad SDKs · enforced globally (CCPA)
                  </span>
                </span>
              </label>

              <label
                className="py-3 flex items-start gap-3 opacity-60 select-none"
                style={{ borderColor: "var(--hebb-border)" }}
              >
                <input type="checkbox" checked={false} disabled className="w-4 h-4 mt-0.5" />
                <span>
                  <span className="flex items-center gap-2 text-sm font-medium">
                    AI pattern analysis
                    <span
                      className="px-1.5 py-0.5 rounded border text-[10px]"
                      style={{ borderColor: "var(--hebb-border)" }}
                    >
                      Coming soon
                    </span>
                  </span>
                  <span style={{ color: "var(--hebb-ink-secondary)" }}>
                    Opt-in required before launch
                  </span>
                </span>
              </label>
            </div>
          </section>

          <section className="space-y-1.5">
            <h3
              className="text-[11px] font-semibold uppercase tracking-wider px-0.5"
              style={{ color: "var(--hebb-ink-tertiary)" }}
            >
              Your data rights
            </h3>
            <div
              className="divide-y rounded-lg border px-3.5"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-surface-elevated)",
              }}
            >
              <button
                type="button"
                onClick={onExportJson}
                className="w-full py-3 flex items-center justify-between text-sm font-medium"
              >
                <span className="inline-flex items-center gap-2">
                  <Download className="w-4 h-4" style={{ color: "var(--hebb-slate)" }} />
                  Export all data (JSON)
                </span>
                <ChevronRight className="w-4 h-4" style={{ color: "var(--hebb-ink-tertiary)" }} />
              </button>

              <button
                type="button"
                onClick={onExportCsv}
                className="w-full py-3 flex items-center justify-between text-sm font-medium"
                style={{ borderColor: "var(--hebb-border)" }}
              >
                <span className="inline-flex items-center gap-2">
                  <Download className="w-4 h-4" style={{ color: "var(--hebb-slate)" }} />
                  Export daily logs (CSV)
                </span>
                <ChevronRight className="w-4 h-4" style={{ color: "var(--hebb-ink-tertiary)" }} />
              </button>

              <div className="py-3 space-y-2" style={{ borderColor: "var(--hebb-border)" }}>
                {!confirmClearNotes ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClearNotes(true)}
                    className="w-full flex items-center justify-between text-sm font-medium"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Shield className="w-4 h-4" style={{ color: "var(--hebb-amber)" }} />
                      Clear diary notes only
                    </span>
                    <ChevronRight className="w-4 h-4" style={{ color: "var(--hebb-ink-tertiary)" }} />
                  </button>
                ) : (
                  <div className="space-y-2 text-xs">
                    <p>Erase all saved diary text while keeping dates?</p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmClearNotes(false)}
                        className="flex-1 min-h-[36px] rounded-lg border font-medium"
                        style={{ borderColor: "var(--hebb-border)" }}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmClearNotes(false);
                          onClearDiaryNotesOnly();
                        }}
                        className="flex-1 min-h-[36px] rounded-lg font-semibold"
                        style={{
                          backgroundColor: "var(--hebb-amber)",
                          color: "var(--hebb-surface-elevated)",
                        }}
                      >
                        Confirm erase
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setView("account")}
                className="w-full py-3 flex items-center justify-between text-sm font-medium"
                style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-red)" }}
              >
                <span className="inline-flex items-center gap-2">
                  <Trash2 className="w-4 h-4" />
                  Request account deletion
                </span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </section>

          <section className="space-y-2">
            <h3
              className="text-[11px] font-semibold uppercase tracking-wider px-0.5"
              style={{ color: "var(--hebb-ink-tertiary)" }}
            >
              Legal notices
            </h3>
            <details
              className="rounded-lg border px-3.5 py-2.5 text-xs"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-surface-elevated)",
              }}
            >
              <summary className="text-sm font-medium cursor-pointer select-none">
                Privacy Policy (GDPR &amp; CCPA)
              </summary>
              <div
                className="pt-2.5 space-y-1.5 leading-relaxed"
                style={{ color: "var(--hebb-ink-secondary)" }}
              >
                <p>
                  <strong>Controller &amp; lawful basis:</strong> Self-directed habit logs are processed strictly under contract performance and explicit opt-in consent (GDPR Art. 6(1)(a)/(b), Art. 9).
                </p>
                <p>
                  <strong>Zero tracking or sale:</strong> No ad SDKs, cross-context behavioral pixels, or data brokers. California residents: data is never sold or shared under CCPA/CPRA.
                </p>
                <p>
                  <strong>Retention &amp; rights:</strong> Access, rectify, export (JSON/CSV), restrict, or erase data anytime above. Contact: privacy@hebb.app (placeholder).
                </p>
              </div>
            </details>
            <details
              className="rounded-lg border px-3.5 py-2.5 text-xs"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-surface-elevated)",
              }}
            >
              <summary className="text-sm font-medium cursor-pointer select-none">
                Terms of Service
              </summary>
              <div
                className="pt-2.5 space-y-1.5 leading-relaxed"
                style={{ color: "var(--hebb-ink-secondary)" }}
              >
                <p>
                  Hebb is a general wellness tool, not medical care or crisis treatment. In danger, call 988 (US) or emergency services.
                </p>
                <p>
                  Subscriptions auto-renew until canceled in your store settings. Earned vouchers discount eligible monthly renewals.
                </p>
              </div>
            </details>
          </section>
        </div>
      )}

      {/* ==================== SUB-VIEW: DEMO TOOLS ==================== */}
      {view === "demo" && (
        <div className="space-y-4">
          <SubHeader title="Demo & preview tools" onBack={goRoot} />

          <div
            className="rounded-lg border p-3.5 space-y-3 text-xs"
            style={{
              borderColor: "var(--hebb-border)",
              backgroundColor: "var(--hebb-surface-elevated)",
            }}
          >
            <label className="block space-y-1">
              <span style={{ color: "var(--hebb-ink-secondary)" }}>Timeline scenario</span>
              <select
                value={scenario}
                onChange={(e) => onSelectScenario(e.target.value as ScenarioPreset)}
                className="w-full min-h-[38px] px-3 rounded-lg border text-xs focus:outline-none"
                style={{
                  borderColor: "var(--hebb-border)",
                  backgroundColor: "var(--hebb-surface-recessed)",
                  color: "var(--hebb-ink)",
                }}
              >
                {SCENARIO_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            {hasLiveData && (
              <button
                type="button"
                onClick={onToggleLiveData}
                className="w-full min-h-[38px] px-3 rounded-lg border flex items-center justify-between"
                style={{ borderColor: "var(--hebb-border)" }}
              >
                <span>Data source</span>
                <span style={{ color: "var(--hebb-green)" }}>
                  {useLiveData ? "Live Trajectory" : "Sample 90 days"}
                </span>
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onOpenOnboarding}
                className="min-h-[38px] px-3 rounded-lg border font-medium"
                style={{ borderColor: "var(--hebb-border)" }}
              >
                Replay onboarding
              </button>
              <button
                type="button"
                onClick={onSwitchToClassic}
                className="min-h-[38px] px-3 rounded-lg border font-medium inline-flex items-center justify-center gap-1.5"
                style={{ borderColor: "var(--hebb-border)" }}
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Classic UI</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
