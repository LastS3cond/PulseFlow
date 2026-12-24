"use client";

import React, { useState } from "react";
import type { VaultStatus } from "@/app/actions/vault";
import type { Band, HabitTrack } from "@/lib/hebb/types";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  KeyRound,
  Lock,
  Shield,
  Trash2,
  UploadCloud,
} from "lucide-react";

type SettingsView = "root" | "tiers" | "billing" | "vault" | "account" | "privacy";

export interface SettingsTabViewProps {
  habit: HabitTrack;
  isPlus: boolean;
  dbConnected: boolean;
  vaultStatus: VaultStatus;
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
  onOpenVaultExport: () => void;
  onOpenVaultImport: () => void;
  onOpenVaultSetup: () => void;
  onExportJson: () => void;
  onExportCsv: () => void;
  onClearDiaryNotesOnly: () => void;
  onDeleteWorkspaceData: () => void;
  onChangePlanTier: (tier: "free" | "plus") => void;
  onSetReviewsCompleted: (count: number) => void;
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

export function SettingsTabView({
  habit,
  isPlus,
  dbConnected,
  vaultStatus,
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
  onOpenVaultExport,
  onOpenVaultImport,
  onOpenVaultSetup,
  onExportJson,
  onExportCsv,
  onClearDiaryNotesOnly,
  onDeleteWorkspaceData,
  onChangePlanTier,
  onSetReviewsCompleted,
}: SettingsTabViewProps) {
  const [view, setView] = useState<SettingsView>("root");
  const [confirmClearNotes, setConfirmClearNotes] = useState(false);
  const [deleteStep, setDeleteStep] = useState(false);
  const [deleteInput, setDeleteInput] = useState("");

  const voucherReady = reviewsCompleted >= 4;

  const goRoot = () => {
    setView("root");
    setConfirmClearNotes(false);
    setDeleteStep(false);
    setDeleteInput("");
  };

  const handleConfirmDelete = () => {
    if (deleteInput.trim().toUpperCase() !== "DELETE") return;
    setDeleteStep(false);
    setDeleteInput("");
    onDeleteWorkspaceData();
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
                    3 or 4 preset tiers{isPlus ? " · custom labels" : ""}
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
                    Switch Free ↔ Plus to review features
                  </div>
                </div>
                <span
                  className="inline-flex items-center gap-1 text-xs font-medium shrink-0"
                  style={{ color: "var(--hebb-green)" }}
                >
                  {isPlus ? "Plus · Review" : "Free · v1"}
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
              Encrypted Vault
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
                onClick={() => setView("vault")}
                className="w-full py-3 flex items-center justify-between gap-3 text-left"
              >
                <div>
                  <div className="text-sm font-medium">Vault export &amp; keys</div>
                  <div className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                    Password-locked RSA-OAEP archive
                  </div>
                </div>
                <span
                  className="inline-flex items-center gap-1 text-xs shrink-0"
                  style={{
                    color: vaultStatus.initialized
                      ? "var(--hebb-green)"
                      : "var(--hebb-ink-tertiary)",
                  }}
                >
                  {vaultStatus.initialized ? "Active" : "Not set"}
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
              Workspace &amp; legal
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
                  <div className="text-sm font-medium">Workspace &amp; reset</div>
                  <div className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                    Sync status and data reset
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

          <p className="text-[11px] px-0.5" style={{ color: "var(--hebb-ink-tertiary)" }}>
            Change theme or scene from Appearance on Home.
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
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium" style={{ color: "var(--hebb-ink-secondary)" }}>
                Tier labels
              </span>
              {!isPlus && (
                <span
                  className="px-1.5 py-0.5 rounded border text-[10px] font-medium"
                  style={{
                    borderColor: "var(--hebb-border)",
                    color: "var(--hebb-ink-tertiary)",
                  }}
                >
                  Plus
                </span>
              )}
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
                    disabled={!isPlus}
                    onChange={(e) => {
                      if (isPlus) {
                        onUpdateLabels({ ...habit.customBandLabels, [b]: e.target.value });
                      }
                    }}
                    className="w-full min-h-[38px] px-3 rounded-lg border text-sm focus:outline-none focus:ring-1 focus:ring-emerald-600/50 disabled:opacity-60 disabled:cursor-not-allowed"
                    style={{
                      borderColor: "var(--hebb-border)",
                      backgroundColor: "var(--hebb-surface-elevated)",
                      color: "var(--hebb-ink)",
                    }}
                  />
                </label>
              )
            )}
            {!isPlus && (
              <p className="text-[11px]" style={{ color: "var(--hebb-ink-tertiary)" }}>
                Custom tier labels unlock in Hebb Plus.
              </p>
            )}
          </div>
        </div>
      )}

      {/* ==================== SUB-VIEW: PLAN & BILLING ==================== */}
      {view === "billing" && (
        <div className="space-y-5">
          <SubHeader title="Plan & billing" onBack={goRoot} />

          <div
            className="rounded-lg border p-3.5 space-y-2.5 text-xs"
            style={{
              borderColor: "var(--hebb-border)",
              backgroundColor: "var(--hebb-surface-elevated)",
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold" style={{ color: "var(--hebb-ink)" }}>
                Preview plan (review mode)
              </span>
              <span
                className="px-1.5 py-0.5 rounded border text-[10px] font-medium"
                style={{
                  borderColor: "var(--hebb-border)",
                  color: "var(--hebb-ink-secondary)",
                }}
              >
                No charge
              </span>
            </div>
            <div
              className="grid grid-cols-2 p-0.5 rounded-lg border"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-surface-recessed)",
              }}
              role="group"
              aria-label="Preview plan"
            >
              {(
                [
                  ["free", "Free (v1)"],
                  ["plus", "Plus (all features)"],
                ] as const
              ).map(([tier, label]) => {
                const active = (tier === "plus") === isPlus;
                return (
                  <button
                    key={tier}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChangePlanTier(tier)}
                    className="min-h-[36px] rounded-md font-medium transition-colors"
                    style={{
                      backgroundColor: active ? "var(--hebb-surface-elevated)" : "transparent",
                      color: active ? "var(--hebb-ink)" : "var(--hebb-ink-secondary)",
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] leading-snug" style={{ color: "var(--hebb-ink-tertiary)" }}>
              Switches live between Free (v1) and Plus to review gated habits, scenes, custom tier labels, history depth, and blocker limits.
            </p>
          </div>

          <div
            className="rounded-lg border p-4 space-y-3 text-xs"
            style={{
              borderColor: !isPlus ? "var(--hebb-green)" : "var(--hebb-border)",
              backgroundColor: "var(--hebb-surface-elevated)",
            }}
          >
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <div className="text-sm font-semibold flex items-center gap-2">
                  <span>Free plan · v1</span>
                  {!isPlus && (
                    <span
                      className="px-1.5 py-0.5 rounded text-[10px] font-semibold"
                      style={{
                        backgroundColor: "var(--hebb-surface-recessed)",
                        color: "var(--hebb-green)",
                      }}
                    >
                      Active
                    </span>
                  )}
                </div>
                <div style={{ color: "var(--hebb-ink-secondary)" }}>
                  Core recovery &amp; SOS free forever
                </div>
              </div>
              <span
                className="tabular-nums font-semibold"
                style={{ color: !isPlus ? "var(--hebb-green)" : "var(--hebb-ink-secondary)" }}
              >
                $0
              </span>
            </div>

            <div
              className="pt-3 border-t space-y-1.5"
              style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink-secondary)" }}
            >
              <div
                className="text-[11px] font-semibold uppercase tracking-wider pb-0.5"
                style={{ color: "var(--hebb-ink-tertiary)" }}
              >
                Included in Free (v1)
              </div>
              {[
                "2 active habits (Pornography, Gambling)",
                "3 or 4 preset severity tiers",
                "90-day insights & on-device pattern summary",
                "SOS breathing & verified helplines",
                "24h strict lock & 15 custom blocked sites",
                "Valley Path scene + System/Light/Dark",
                "Password-locked Encrypted Vault export",
              ].map((item) => (
                <div key={item} className="flex items-center justify-between gap-2">
                  <span>{item}</span>
                  <span style={{ color: "var(--hebb-green)" }}>Included</span>
                </div>
              ))}
            </div>

            <button
              type="button"
              disabled={!isPlus}
              onClick={() => onChangePlanTier("free")}
              className="w-full min-h-[38px] rounded-lg border text-center font-medium transition-colors disabled:cursor-default"
              style={{
                borderColor: !isPlus ? "var(--hebb-border)" : "var(--hebb-green)",
                backgroundColor: !isPlus ? "var(--hebb-surface-recessed)" : "transparent",
                color: !isPlus ? "var(--hebb-ink-secondary)" : "var(--hebb-green)",
              }}
            >
              {!isPlus ? "Active plan" : "Use Free plan"}
            </button>
          </div>

          <div
            className="rounded-lg border p-4 space-y-3 text-xs"
            style={{
              borderColor: isPlus ? "var(--hebb-green)" : "var(--hebb-border)",
              backgroundColor: "var(--hebb-surface-elevated)",
            }}
          >
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <div className="text-sm font-semibold flex items-center gap-2">
                  <span>Reroute Plus</span>
                  {isPlus && (
                    <span
                      className="px-1.5 py-0.5 rounded text-[10px] font-semibold"
                      style={{
                        backgroundColor: "var(--hebb-surface-recessed)",
                        color: "var(--hebb-green)",
                      }}
                    >
                      Active
                    </span>
                  )}
                </div>
                <div style={{ color: "var(--hebb-ink-secondary)" }}>
                  Optional upgrade — never blocks recovery tools
                </div>
              </div>
              <span
                className="tabular-nums font-medium"
                style={{ color: isPlus ? "var(--hebb-green)" : "var(--hebb-ink-secondary)" }}
              >
                $5.99/mo · $44.99/yr
              </span>
            </div>

            <div
              className="pt-3 border-t space-y-1.5"
              style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink-secondary)" }}
            >
              {[
                "Unlimited habits & custom tier labels",
                "Coastal Rail & Neural Horizon scenes",
                "All-time insights history",
                "Encrypted DNS & partner unlock",
                "48h–7d strict locks & unlimited sites",
              ].map((item) => (
                <div key={item} className="flex items-center justify-between gap-2">
                  <span>{item}</span>
                  <span style={{ color: isPlus ? "var(--hebb-green)" : "var(--hebb-ink-tertiary)" }}>
                    {isPlus ? "Unlocked" : "Plus"}
                  </span>
                </div>
              ))}
            </div>

            <div
              className="pt-3 border-t flex items-center justify-between gap-2"
              style={{ borderColor: "var(--hebb-border)" }}
            >
              <div className="flex items-center gap-2">
                <span style={{ color: "var(--hebb-ink-secondary)" }}>
                  Voucher ({reviewsCompleted}/4 reviews)
                </span>
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Decrease completed reviews"
                    disabled={reviewsCompleted <= 0}
                    onClick={() => onSetReviewsCompleted(Math.max(0, reviewsCompleted - 1))}
                    className="w-6 h-6 rounded border text-xs font-semibold flex items-center justify-center disabled:opacity-40"
                    style={{
                      borderColor: "var(--hebb-border)",
                      backgroundColor: "var(--hebb-surface-recessed)",
                      color: "var(--hebb-ink)",
                    }}
                  >
                    −
                  </button>
                  <button
                    type="button"
                    aria-label="Increase completed reviews"
                    disabled={reviewsCompleted >= 4}
                    onClick={() => onSetReviewsCompleted(Math.min(4, reviewsCompleted + 1))}
                    className="w-6 h-6 rounded border text-xs font-semibold flex items-center justify-center disabled:opacity-40"
                    style={{
                      borderColor: "var(--hebb-border)",
                      backgroundColor: "var(--hebb-surface-recessed)",
                      color: "var(--hebb-ink)",
                    }}
                  >
                    +
                  </button>
                </div>
              </div>
              <strong
                className="tabular-nums shrink-0"
                style={{ color: voucherReady ? "var(--hebb-green)" : "var(--hebb-ink-tertiary)" }}
              >
                {voucherReady ? "$2.99/mo eligible" : "$2.99/mo at 4/4"}
              </strong>
            </div>

            <button
              type="button"
              disabled={isPlus}
              onClick={() => onChangePlanTier("plus")}
              className="w-full min-h-[38px] rounded-lg border text-center font-semibold transition-colors disabled:cursor-default"
              style={{
                borderColor: isPlus ? "var(--hebb-border)" : "var(--hebb-green)",
                backgroundColor: isPlus ? "var(--hebb-surface-recessed)" : "var(--hebb-green)",
                color: isPlus ? "var(--hebb-ink-secondary)" : "var(--hebb-surface-elevated)",
              }}
            >
              {isPlus ? "Active plan" : "Switch to Plus"}
            </button>
          </div>
        </div>
      )}

      {/* ==================== SUB-VIEW: ENCRYPTED VAULT ==================== */}
      {view === "vault" && (
        <div className="space-y-5">
          <SubHeader title="Encrypted Vault" onBack={goRoot} />

          <div
            className="rounded-lg border px-3.5 py-3 text-xs space-y-1"
            style={{
              borderColor: vaultStatus.initialized ? "var(--hebb-green)" : "var(--hebb-border)",
              backgroundColor: "var(--hebb-surface-elevated)",
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium inline-flex items-center gap-1.5">
                <Lock
                  className="w-4 h-4"
                  style={{
                    color: vaultStatus.initialized
                      ? "var(--hebb-green)"
                      : "var(--hebb-ink-tertiary)",
                  }}
                />
                {vaultStatus.initialized ? "Vault initialized" : "Vault not initialized"}
              </span>
              <span
                className="text-[11px] font-medium"
                style={{
                  color: vaultStatus.initialized
                    ? "var(--hebb-green)"
                    : "var(--hebb-ink-tertiary)",
                }}
              >
                RSA-OAEP + AES-GCM
              </span>
            </div>
            <p className="leading-relaxed" style={{ color: "var(--hebb-ink-secondary)" }}>
              Coaching exports remain password-locked client-side. New non-clear Pornography logs encrypt with your vault public key when connected.
            </p>
          </div>

          <div
            className="divide-y rounded-lg border px-3.5"
            style={{
              borderColor: "var(--hebb-border)",
              backgroundColor: "var(--hebb-surface-elevated)",
            }}
          >
            {!vaultStatus.initialized ? (
              <button
                type="button"
                onClick={onOpenVaultSetup}
                className="w-full py-3.5 flex items-center justify-between text-left"
              >
                <div className="flex items-center gap-2.5">
                  <KeyRound className="w-4 h-4 shrink-0" style={{ color: "var(--hebb-green)" }} />
                  <div>
                    <div className="text-sm font-medium">Set vault password</div>
                    <div className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                      Create RSA-OAEP keys for export decryption
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 shrink-0" style={{ color: "var(--hebb-ink-tertiary)" }} />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onOpenVaultExport}
                  className="w-full py-3.5 flex items-center justify-between text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <KeyRound className="w-4 h-4 shrink-0" style={{ color: "var(--hebb-green)" }} />
                    <div>
                      <div className="text-sm font-medium">Coaching export</div>
                      <div className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                        Unlock with vault password to export
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 shrink-0" style={{ color: "var(--hebb-ink-tertiary)" }} />
                </button>

                <button
                  type="button"
                  onClick={onOpenVaultImport}
                  className="w-full py-3.5 flex items-center justify-between text-left"
                  style={{ borderColor: "var(--hebb-border)" }}
                >
                  <div className="flex items-center gap-2.5">
                    <UploadCloud className="w-4 h-4 shrink-0" style={{ color: "var(--hebb-slate)" }} />
                    <div>
                      <div className="text-sm font-medium">Encrypted bulk import</div>
                      <div className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                        Import CSV / JSON directly into Vault
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 shrink-0" style={{ color: "var(--hebb-ink-tertiary)" }} />
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* ==================== SUB-VIEW: WORKSPACE & RESET ==================== */}
      {view === "account" && (
        <div className="space-y-5">
          <SubHeader title="Workspace & reset" onBack={goRoot} />

          <div
            className="rounded-lg border px-3.5 py-3 text-xs space-y-1"
            style={{
              borderColor: "var(--hebb-border)",
              backgroundColor: "var(--hebb-surface-elevated)",
            }}
          >
            <div className="font-medium text-sm">Personal workspace</div>
            <div style={{ color: "var(--hebb-ink-secondary)" }}>
              Direct access (no login required) ·{" "}
              <span style={{ color: dbConnected ? "var(--hebb-green)" : "var(--hebb-amber)" }}>
                {dbConnected ? "Synced to Supabase" : "Local browser session"}
              </span>
            </div>
          </div>

          <div
            className="rounded-lg border p-3.5 text-xs leading-relaxed"
            style={{
              borderColor: "var(--hebb-border)",
              backgroundColor: "var(--hebb-surface-recessed)",
              color: "var(--hebb-ink-secondary)",
            }}
          >
            Login gating has been removed for personal testing. Your Encrypted Vault password stays separate under Settings → Encrypted Vault.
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
                  Delete Hebb logs &amp; settings
                </span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <div className="space-y-2 text-xs">
                <p style={{ color: "var(--hebb-red)" }}>
                  Type <strong>DELETE</strong> to erase Hebb daily logs and settings. Encrypted Vault records remain untouched.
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
                  Request workspace reset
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
    </div>
  );
}
