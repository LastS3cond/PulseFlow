"use client";

import React, { useEffect, useState } from "react";
import { ARTWORK_STYLES } from "@/lib/hebb/data";
import type {
  ArtworkStyle,
  Band,
  HabitTrack,
  ScenarioPreset,
  ThemeMode,
} from "@/lib/hebb/types";
import {
  ArrowLeftRight,
  Check,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Download,
  FileText,
  Lock,
  Moon,
  Settings,
  Shield,
  ShieldCheck,
  Sun,
  Trash2,
  Wind,
  X,
} from "lucide-react";

const SCENARIO_OPTIONS: Array<{ id: ScenarioPreset; label: string }> = [
  { id: "realistic_90d", label: "Realistic 90 days" },
  { id: "day0_fresh", label: "Day 0 (Fresh start)" },
  { id: "day30_clean", label: "30 days clear" },
  { id: "day90_archival", label: "90 days clear" },
  { id: "slip_after_60d", label: "60 clear → 1 slip" },
  { id: "fail_every_7d", label: "Slip every 7 days (182d)" },
  { id: "fail_every_day", label: "Slip every day (90d)" },
];

/* ==================== 1. WEEKLY REVIEW (20s) ==================== */
interface WeeklyReviewSheetProps {
  open: boolean;
  habit: HabitTrack;
  reviewsCompleted: number;
  onClose: () => void;
  onComplete: (ifCue: string, thenAction: string) => void;
}

export function WeeklyReviewSheet({
  open,
  habit,
  reviewsCompleted,
  onClose,
  onComplete,
}: WeeklyReviewSheetProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [pulse, setPulse] = useState<"Steady" | "Mixed" | "Tough">("Steady");
  const [cue, setCue] = useState(habit.ifCue);
  const [action, setAction] = useState(habit.thenAction);

  useEffect(() => {
    setCue(habit.ifCue);
    setAction(habit.thenAction);
    setStep(1);
  }, [habit.id, habit.ifCue, habit.thenAction, open]);

  if (!open) return null;

  const handleFinish = () => {
    onComplete(cue, action);
    setStep(1);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center p-0 sm:p-4"
      style={{ backgroundColor: "rgba(10, 14, 18, 0.56)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[412px] rounded-t-3xl sm:rounded-2xl border p-5 pb-6 space-y-4"
        style={{
          backgroundColor: "var(--hebb-surface-elevated)",
          borderColor: "var(--hebb-border)",
          color: "var(--hebb-ink)",
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Weekly review"
      >
        <div className="flex items-start justify-between">
          <div>
            <h2
              className="text-xl font-semibold tracking-tight"
              style={{ fontFamily: "var(--hebb-serif)" }}
            >
              Weekly review · {step}/3
            </h2>
            <p className="text-xs mt-0.5" style={{ color: "var(--hebb-ink-secondary)" }}>
              Open Sun 6 PM through Tue midnight
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full border flex items-center justify-center shrink-0"
            style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink-secondary)" }}
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {step === 1 && (
          <div className="space-y-3">
            <p className="text-sm font-medium">How steady did this week feel?</p>
            <div className="grid grid-cols-3 gap-2">
              {(["Steady", "Mixed", "Tough"] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setPulse(opt);
                    setStep(2);
                  }}
                  className="min-h-[48px] rounded-xl border text-xs font-semibold transition-colors"
                  style={{
                    borderColor: pulse === opt ? "var(--hebb-green)" : "var(--hebb-border)",
                    backgroundColor: "var(--hebb-surface-recessed)",
                    color: "var(--hebb-ink)",
                  }}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <p className="text-sm font-medium">Most common window: after 10 PM</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="flex-1 min-h-[46px] rounded-full text-xs font-semibold"
                style={{
                  backgroundColor: "var(--hebb-green)",
                  color: "var(--hebb-surface-elevated)",
                }}
              >
                Keep this focus
              </button>
              <button
                type="button"
                onClick={() => {
                  setCue("Post-work fatigue before dinner");
                  setStep(3);
                }}
                className="flex-1 min-h-[46px] rounded-full border text-xs font-semibold"
                style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink-secondary)" }}
              >
                Switch to fatigue
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <p className="text-sm font-medium">Refine next week&apos;s plan</p>
            <div
              className="rounded-xl p-3 border space-y-2 text-xs"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-surface-recessed)",
              }}
            >
              <label className="block space-y-1">
                <span style={{ color: "var(--hebb-ink-tertiary)" }}>If</span>
                <input
                  value={cue}
                  onChange={(e) => setCue(e.target.value)}
                  className="w-full bg-transparent border-b pb-1.5 text-sm focus:outline-none"
                  style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink)" }}
                />
              </label>
              <label className="block space-y-1 pt-1">
                <span style={{ color: "var(--hebb-green)" }}>Then</span>
                <input
                  value={action}
                  onChange={(e) => setAction(e.target.value)}
                  className="w-full bg-transparent text-sm focus:outline-none"
                  style={{ color: "var(--hebb-ink)" }}
                />
              </label>
            </div>
            <button
              type="button"
              onClick={handleFinish}
              className="w-full min-h-[48px] rounded-full text-sm font-semibold flex items-center justify-center gap-2"
              style={{
                backgroundColor: "var(--hebb-green)",
                color: "var(--hebb-surface-elevated)",
              }}
            >
              <Check className="w-4 h-4" />
              <span>Save review ({Math.min(4, reviewsCompleted + 1)}/4)</span>
            </button>
          </div>
        )}

        <div
          className="pt-3 border-t flex items-center justify-between text-xs"
          style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink-secondary)" }}
        >
          <span>Monthly voucher progress</span>
          <span className="tabular-nums font-medium" style={{ color: "var(--hebb-green)" }}>
            {reviewsCompleted}/4 reviews ($2.99/mo)
          </span>
        </div>
      </div>
    </div>
  );
}

/* ==================== 2. FULL SETTINGS, BILLING, PRIVACY & LEGAL ==================== */
export interface SettingsSheetProps {
  open: boolean;
  artwork: ArtworkStyle;
  theme: ThemeMode;
  habit: HabitTrack;
  scenario: ScenarioPreset;
  hasLiveData: boolean;
  useLiveData: boolean;
  isPlusSubscribed: boolean;
  reviewsCompleted: number;
  onSelectArtwork: (a: ArtworkStyle) => void;
  onToggleTheme: () => void;
  onUpdateRolloverHour: (hour: number) => void;
  onUpdateLabels: (labels: Record<Band, string>) => void;
  onTogglePlus: () => void;
  onRestorePurchases: () => void;
  onExportData: () => void;
  onDeleteAccount: () => void;
  onSelectScenario: (s: ScenarioPreset) => void;
  onToggleLiveData: () => void;
  onOpenOnboarding: () => void;
  onSwitchToClassic: () => void;
  onClose: () => void;
}

export function SettingsSheet({
  open,
  artwork,
  theme,
  habit,
  scenario,
  hasLiveData,
  useLiveData,
  isPlusSubscribed,
  reviewsCompleted,
  onSelectArtwork,
  onToggleTheme,
  onUpdateRolloverHour,
  onUpdateLabels,
  onTogglePlus,
  onRestorePurchases,
  onExportData,
  onDeleteAccount,
  onSelectScenario,
  onToggleLiveData,
  onOpenOnboarding,
  onSwitchToClassic,
  onClose,
}: SettingsSheetProps) {
  const [showDemoTools, setShowDemoTools] = useState(false);
  const [legalOpen, setLegalOpen] = useState<"privacy" | "terms" | null>(null);
  const [deleteStep, setDeleteStep] = useState(false);
  const [deleteInput, setDeleteInput] = useState("");

  if (!open) return null;

  const voucherReady = reviewsCompleted >= 4;

  const handleClose = () => {
    setLegalOpen(null);
    setDeleteStep(false);
    setDeleteInput("");
    onClose();
  };

  const handleConfirmDelete = () => {
    if (deleteInput.trim().toUpperCase() !== "DELETE") return;
    setDeleteStep(false);
    setDeleteInput("");
    setLegalOpen(null);
    onDeleteAccount();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center p-0 sm:p-4"
      style={{ backgroundColor: "rgba(10, 14, 18, 0.56)" }}
      onClick={handleClose}
    >
      <div
        className="w-full max-w-[412px] max-h-[86dvh] flex flex-col rounded-t-3xl sm:rounded-2xl border overflow-hidden"
        style={{
          backgroundColor: "var(--hebb-surface-elevated)",
          borderColor: "var(--hebb-border)",
          color: "var(--hebb-ink)",
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
      >
        <div
          className="flex items-center justify-between px-5 pt-4 pb-3 border-b shrink-0"
          style={{ borderColor: "var(--hebb-border)" }}
        >
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4" style={{ color: "var(--hebb-ink-secondary)" }} />
            <h2
              className="text-xl font-semibold tracking-tight"
              style={{ fontFamily: "var(--hebb-serif)" }}
            >
              Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="min-h-[36px] px-4 rounded-full text-xs font-medium border"
            style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink)" }}
          >
            Done
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 pb-8 space-y-6">
          {/* 1. APPEARANCE */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--hebb-ink-tertiary)" }}>
              Appearance
            </h3>

            <div
              className="grid grid-cols-2 p-1 rounded-full border text-xs"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-surface-recessed)",
              }}
            >
              {(["light", "dark"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={theme === m}
                  onClick={() => {
                    if (theme !== m) onToggleTheme();
                  }}
                  className="min-h-[38px] rounded-full font-medium transition-colors inline-flex items-center justify-center gap-1.5"
                  style={{
                    backgroundColor: theme === m ? "var(--hebb-surface-elevated)" : "transparent",
                    color: theme === m ? "var(--hebb-ink)" : "var(--hebb-ink-secondary)",
                  }}
                >
                  {m === "light" ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                  <span>{m === "light" ? "Warm Limestone" : "Twilight Slate"}</span>
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-medium" style={{ color: "var(--hebb-ink-secondary)" }}>
                Pathway scene
              </div>
              <div
                role="radiogroup"
                aria-label="Pathway artwork scene"
                className="divide-y rounded-2xl border overflow-hidden"
                style={{ borderColor: "var(--hebb-border)" }}
              >
                {ARTWORK_STYLES.map((item) => {
                  const active = item.id === artwork;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onSelectArtwork(item.id)}
                      className="w-full p-3 flex items-center justify-between text-left transition-colors"
                      style={{
                        borderColor: "var(--hebb-border)",
                        backgroundColor: active ? "var(--hebb-surface-recessed)" : "transparent",
                      }}
                    >
                      <div className="pr-3">
                        <div className="text-sm font-semibold flex items-center gap-2">
                          <span>{item.name}</span>
                          <span
                            className="text-xs font-normal"
                            style={{
                              color: item.mood === "Calming" ? "var(--hebb-green)" : "var(--hebb-slate)",
                            }}
                          >
                            {item.mood}
                          </span>
                        </div>
                        <p className="text-xs leading-snug mt-0.5" style={{ color: "var(--hebb-ink-secondary)" }}>
                          {item.desc}
                        </p>
                      </div>
                      <div
                        className="w-5 h-5 rounded-full border flex items-center justify-center shrink-0"
                        style={{
                          borderColor: active ? "var(--hebb-green)" : "var(--hebb-border)",
                          backgroundColor: active ? "var(--hebb-green)" : "transparent",
                          color: "var(--hebb-surface-elevated)",
                        }}
                      >
                        {active && <Check className="w-3 h-3" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 2. ACTIVE HABIT & SLEEP ROLLOVER */}
          <section
            className="pt-4 border-t space-y-3"
            style={{ borderColor: "var(--hebb-border)" }}
          >
            <h3 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--hebb-ink-tertiary)" }}>
              {habit.name} preferences
            </h3>
            <label className="flex items-center justify-between text-xs gap-3">
              <span style={{ color: "var(--hebb-ink-secondary)" }}>New day begins at</span>
              <select
                value={habit.wakeRolloverHour}
                onChange={(e) => onUpdateRolloverHour(Number(e.target.value))}
                className="min-h-[38px] rounded-xl border px-3 text-xs focus:outline-none"
                style={{
                  backgroundColor: "var(--hebb-surface-recessed)",
                  borderColor: "var(--hebb-border)",
                  color: "var(--hebb-ink)",
                }}
              >
                <option value={5}>5:00 AM</option>
                <option value={6}>6:00 AM</option>
                <option value={7}>7:00 AM</option>
                <option value={9}>9:00 AM</option>
              </select>
            </label>

            <div className="space-y-1.5">
              <div className="text-xs font-medium" style={{ color: "var(--hebb-ink-secondary)" }}>
                Custom severity labels
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(["clean", "amber", "red", "red_plus"] as const).map((b) => (
                  <label key={b} className="text-xs space-y-1" style={{ color: "var(--hebb-ink-tertiary)" }}>
                    <span>
                      {b === "clean" ? "Clean" : b === "amber" ? "Drift" : b === "red" ? "Slip" : "Escalated"}
                    </span>
                    <input
                      value={habit.customBandLabels[b]}
                      onChange={(e) =>
                        onUpdateLabels({ ...habit.customBandLabels, [b]: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border text-xs focus:outline-none"
                      style={{
                        borderColor: "var(--hebb-border)",
                        backgroundColor: "var(--hebb-surface-recessed)",
                        color: "var(--hebb-ink)",
                      }}
                    />
                  </label>
                ))}
              </div>
            </div>
          </section>

          {/* 3. PLAN & SUBSCRIPTION (HEBB PLUS) */}
          <section
            className="pt-4 border-t space-y-3"
            style={{ borderColor: "var(--hebb-border)" }}
          >
            <div className="flex items-center justify-between">
              <h3
                className="text-xs font-semibold uppercase tracking-wide inline-flex items-center gap-1.5"
                style={{ color: "var(--hebb-ink-tertiary)" }}
              >
                <CreditCard className="w-3.5 h-3.5" />
                Plan &amp; subscription
              </h3>
              <span
                className="text-xs font-semibold"
                style={{ color: isPlusSubscribed ? "var(--hebb-green)" : "var(--hebb-ink-secondary)" }}
              >
                {isPlusSubscribed ? "Hebb Plus · Active" : "Free plan"}
              </span>
            </div>

            <div
              className="rounded-2xl border p-3.5 space-y-2.5 text-xs"
              style={{
                borderColor: isPlusSubscribed ? "var(--hebb-green)" : "var(--hebb-border)",
                backgroundColor: "var(--hebb-surface-recessed)",
              }}
            >
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-semibold">Hebb Plus</span>
                <span className="tabular-nums font-medium" style={{ color: "var(--hebb-ink-secondary)" }}>
                  $5.99/mo · $44.99/yr
                </span>
              </div>
              <p className="leading-relaxed" style={{ color: "var(--hebb-ink-secondary)" }}>
                Core logging, automatic content filtering, and SOS stay free forever. Plus unlocks unlimited custom sites, Encrypted DNS, partner unlock, and cross-habit summaries.
              </p>
              <div className="flex items-center justify-between pt-1 border-t" style={{ borderColor: "var(--hebb-border)" }}>
                <span style={{ color: "var(--hebb-ink-secondary)" }}>
                  Recovery voucher ({reviewsCompleted}/4 reviews)
                </span>
                <span
                  className="tabular-nums font-semibold"
                  style={{ color: voucherReady ? "var(--hebb-green)" : "var(--hebb-ink-tertiary)" }}
                >
                  {voucherReady ? "$2.99/mo unlocked" : "$2.99/mo at 4/4"}
                </span>
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={onTogglePlus}
                  className="flex-1 min-h-[40px] rounded-full text-xs font-semibold border"
                  style={{
                    backgroundColor: isPlusSubscribed ? "transparent" : "var(--hebb-green)",
                    borderColor: isPlusSubscribed ? "var(--hebb-border)" : "var(--hebb-green)",
                    color: isPlusSubscribed ? "var(--hebb-ink)" : "var(--hebb-surface-elevated)",
                  }}
                >
                  {isPlusSubscribed ? "Cancel Plus plan" : "Upgrade to Plus (14d free)"}
                </button>
                <button
                  type="button"
                  onClick={onRestorePurchases}
                  className="min-h-[40px] px-3 rounded-full text-xs font-medium border"
                  style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink-secondary)" }}
                >
                  Restore
                </button>
              </div>
            </div>
          </section>

          {/* 4. ACCOUNT, PRIVACY & LEGAL */}
          <section
            className="pt-4 border-t space-y-2.5"
            style={{ borderColor: "var(--hebb-border)" }}
          >
            <h3
              className="text-xs font-semibold uppercase tracking-wide"
              style={{ color: "var(--hebb-ink-tertiary)" }}
            >
              Account, privacy &amp; legal
            </h3>

            <div className="divide-y border-y" style={{ borderColor: "var(--hebb-border)" }}>
              <button
                type="button"
                onClick={onExportData}
                className="w-full py-3 flex items-center justify-between text-xs font-medium text-left"
              >
                <span className="inline-flex items-center gap-2">
                  <Download className="w-4 h-4" style={{ color: "var(--hebb-slate)" }} />
                  Export my data (JSON)
                </span>
                <ChevronRight className="w-4 h-4" style={{ color: "var(--hebb-ink-tertiary)" }} />
              </button>

              <button
                type="button"
                onClick={() => setLegalOpen((v) => (v === "privacy" ? null : "privacy"))}
                className="w-full py-3 flex items-center justify-between text-xs font-medium text-left"
                style={{ borderColor: "var(--hebb-border)" }}
              >
                <span className="inline-flex items-center gap-2">
                  <Shield className="w-4 h-4" style={{ color: "var(--hebb-slate)" }} />
                  Privacy policy
                </span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${legalOpen === "privacy" ? "rotate-180" : ""}`}
                  style={{ color: "var(--hebb-ink-tertiary)" }}
                />
              </button>
              {legalOpen === "privacy" && (
                <div className="py-3 text-xs leading-relaxed space-y-1.5" style={{ color: "var(--hebb-ink-secondary)" }}>
                  <p>Zero third-party ad SDKs, behavioral tracking pixels, or data brokering. Private reflection notes stay blurred by default and encrypted at rest.</p>
                  <p>You can export all logged history as JSON or permanently delete your account and stored data at any time below.</p>
                </div>
              )}

              <button
                type="button"
                onClick={() => setLegalOpen((v) => (v === "terms" ? null : "terms"))}
                className="w-full py-3 flex items-center justify-between text-xs font-medium text-left"
                style={{ borderColor: "var(--hebb-border)" }}
              >
                <span className="inline-flex items-center gap-2">
                  <FileText className="w-4 h-4" style={{ color: "var(--hebb-slate)" }} />
                  Terms of service
                </span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${legalOpen === "terms" ? "rotate-180" : ""}`}
                  style={{ color: "var(--hebb-ink-tertiary)" }}
                />
              </button>
              {legalOpen === "terms" && (
                <div className="py-3 text-xs leading-relaxed space-y-1.5" style={{ color: "var(--hebb-ink-secondary)" }}>
                  <p>Hebb is a self-directed general wellness and habit-support tool, not a medical device or clinical treatment service. In a crisis, contact 988 (US) or local emergency services.</p>
                  <p>Subscriptions renew automatically until canceled in Settings or your platform store; monthly vouchers apply to eligible month-to-month plans.</p>
                </div>
              )}

              <div className="py-3 space-y-2.5" style={{ borderColor: "var(--hebb-border)" }}>
                {!deleteStep ? (
                  <button
                    type="button"
                    onClick={() => setDeleteStep(true)}
                    className="w-full flex items-center justify-between text-xs font-medium text-left"
                    style={{ color: "var(--hebb-red)" }}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Trash2 className="w-4 h-4" />
                      Delete account &amp; all data
                    </span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs leading-relaxed" style={{ color: "var(--hebb-red)" }}>
                      Type <strong>DELETE</strong> to reset all sandbox habits, logs, and settings permanently.
                    </p>
                    <input
                      value={deleteInput}
                      onChange={(e) => setDeleteInput(e.target.value)}
                      placeholder="Type DELETE"
                      className="w-full min-h-[38px] px-3 rounded-xl border text-xs focus:outline-none"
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
                        className="flex-1 min-h-[38px] rounded-full border text-xs font-medium"
                        style={{ borderColor: "var(--hebb-border)" }}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={deleteInput.trim().toUpperCase() !== "DELETE"}
                        onClick={handleConfirmDelete}
                        className="flex-1 min-h-[38px] rounded-full text-xs font-semibold disabled:opacity-40"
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
          </section>

          {/* 5. COLLAPSED BY DEFAULT: PREVIEW & TEST CONTROLS */}
          <div className="pt-3 border-t space-y-3" style={{ borderColor: "var(--hebb-border)" }}>
            <button
              type="button"
              onClick={() => setShowDemoTools((v) => !v)}
              className="w-full flex items-center justify-between text-xs font-medium"
              style={{ color: "var(--hebb-ink-secondary)" }}
            >
              <span>Preview &amp; test controls</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${showDemoTools ? "rotate-180" : ""}`}
              />
            </button>

            {showDemoTools && (
              <div className="space-y-2.5 text-xs">
                <label className="block space-y-1">
                  <span style={{ color: "var(--hebb-ink-tertiary)" }}>Test timeline scenario</span>
                  <select
                    value={scenario}
                    onChange={(e) => onSelectScenario(e.target.value as ScenarioPreset)}
                    className="w-full min-h-[42px] px-3 rounded-xl border text-xs focus:outline-none"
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
                    className="w-full min-h-[42px] px-3 rounded-xl border flex items-center justify-between"
                    style={{ borderColor: "var(--hebb-border)" }}
                  >
                    <span>Data source</span>
                    <span style={{ color: "var(--hebb-green)" }}>
                      {useLiveData ? "Live Trajectory logs" : "Sample 90 days"}
                    </span>
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenOnboarding();
                    }}
                    className="min-h-[42px] px-3 rounded-xl border font-medium"
                    style={{ borderColor: "var(--hebb-border)" }}
                  >
                    Onboarding tour
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSwitchToClassic();
                    }}
                    className="min-h-[42px] px-3 rounded-xl border font-medium inline-flex items-center justify-center gap-1.5"
                    style={{ borderColor: "var(--hebb-border)" }}
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    <span>Classic UI</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export const StyleSheet = SettingsSheet;

/* ==================== 3. 60-SEC ONBOARDING + OPTION A-SOFT ==================== */
interface OnboardingSheetProps {
  open: boolean;
  onClose: () => void;
  onComplete: (result: {
    habitId: string;
    rolloverHour: number;
    startPlus: boolean;
  }) => void;
}

const ONBOARDING_META: Record<
  string,
  {
    primaryLabel: string;
    secondaryLabel: string;
    ifCue: string;
    thenAction: string;
    step2Heading: string;
    step2Cta: string;
  }
> = {
  pornography: {
    primaryLabel: "Automatic adult filter",
    secondaryLabel: "Bedtime lockout (11 PM – 6 AM)",
    ifCue: "Late night & phone in bed",
    thenAction: "60s breath + leave phone in kitchen",
    step2Heading: "Turn on quiet protection",
    step2Cta: "Enable protection",
  },
  gambling: {
    primaryLabel: "Top 35 gambling sites",
    secondaryLabel: "Game-day & night lockout",
    ifCue: "Weekend game thread spikes urge",
    thenAction: "Enable 24h lock + step outside 5 min",
    step2Heading: "Turn on quiet protection",
    step2Cta: "Enable protection",
  },
  alcohol: {
    primaryLabel: "Daily 2-drink limit",
    secondaryLabel: "Evening pause reminder (6:00 PM)",
    ifCue: "Post-work tension at 6:00 PM",
    thenAction: "Cold water + sparkling lime first",
    step2Heading: "Set your safeguards",
    step2Cta: "Save safeguards",
  },
  nicotine: {
    primaryLabel: "Daily taper limit",
    secondaryLabel: "Morning delay (+60 min after wake)",
    ifCue: "Mid-afternoon stress dip",
    thenAction: "30s cold face rinse + brisk stairs",
    step2Heading: "Set your safeguards",
    step2Cta: "Save safeguards",
  },
};

export function OnboardingSheet({ open, onClose, onComplete }: OnboardingSheetProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [chosenId, setChosenId] = useState("pornography");
  const [rolloverHour, setRolloverHour] = useState(6);
  const [primaryOn, setPrimaryOn] = useState(true);
  const [secondaryOn, setSecondaryOn] = useState(true);

  if (!open) return null;

  const meta = ONBOARDING_META[chosenId] || ONBOARDING_META.pornography;

  const finish = (startPlus: boolean) => {
    onComplete({ habitId: chosenId, rolloverHour, startPlus });
    setStep(1);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(10, 14, 18, 0.64)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[392px] rounded-3xl border p-5 space-y-4"
        style={{
          backgroundColor: "var(--hebb-surface-elevated)",
          borderColor: "var(--hebb-border)",
          color: "var(--hebb-ink)",
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Onboarding setup"
      >
        <div className="flex items-center justify-between text-xs" style={{ color: "var(--hebb-ink-tertiary)" }}>
          <span>{step <= 3 ? `Step ${step} of 3` : "Optional upgrade"}</span>
          <button
            type="button"
            onClick={() => {
              setStep(1);
              onClose();
            }}
            className="underline"
          >
            Skip
          </button>
        </div>

        {step === 1 && (
          <div className="space-y-3.5">
            <h2
              className="text-2xl font-semibold tracking-tight"
              style={{ fontFamily: "var(--hebb-serif)" }}
            >
              What are you resetting?
            </h2>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                ["pornography", "Pornography", "Behavioral"],
                ["gambling", "Gambling", "Behavioral"],
                ["alcohol", "Alcohol", "Substance"],
                ["nicotine", "Nicotine", "Substance"],
              ].map(([id, name, group]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setChosenId(id);
                    setPrimaryOn(true);
                    setSecondaryOn(true);
                  }}
                  className="min-h-[60px] p-3 rounded-xl border text-left"
                  style={{
                    borderColor: chosenId === id ? "var(--hebb-green)" : "var(--hebb-border)",
                    backgroundColor: chosenId === id ? "var(--hebb-surface-recessed)" : "transparent",
                  }}
                >
                  <div className="font-semibold text-sm">{name}</div>
                  <div className="text-xs mt-0.5" style={{ color: "var(--hebb-ink-tertiary)" }}>
                    {group}
                  </div>
                </button>
              ))}
            </div>
            <label className="flex items-center justify-between text-xs pt-1">
              <span style={{ color: "var(--hebb-ink-secondary)" }}>New day begins at</span>
              <select
                value={rolloverHour}
                onChange={(e) => setRolloverHour(Number(e.target.value))}
                className="rounded-lg border px-2.5 py-1.5 text-xs"
                style={{
                  backgroundColor: "var(--hebb-surface-recessed)",
                  borderColor: "var(--hebb-border)",
                  color: "var(--hebb-ink)",
                }}
              >
                <option value={5}>5:00 AM</option>
                <option value={6}>6:00 AM</option>
                <option value={7}>7:00 AM</option>
                <option value={9}>9:00 AM</option>
              </select>
            </label>
            <button
              type="button"
              onClick={() => setStep(2)}
              className="w-full min-h-[48px] rounded-full font-semibold text-sm flex items-center justify-center gap-1"
              style={{ backgroundColor: "var(--hebb-green)", color: "var(--hebb-surface-elevated)" }}
            >
              Continue <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3.5">
            <h2
              className="text-2xl font-semibold tracking-tight"
              style={{ fontFamily: "var(--hebb-serif)" }}
            >
              {meta.step2Heading}
            </h2>
            <div className="space-y-2 text-xs">
              <button
                type="button"
                onClick={() => setPrimaryOn((v) => !v)}
                className="w-full min-h-[52px] px-3.5 rounded-xl border flex items-center justify-between"
                style={{ borderColor: "var(--hebb-border)", backgroundColor: "var(--hebb-surface-recessed)" }}
              >
                <span className="inline-flex items-center gap-2 font-medium text-sm">
                  <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: "var(--hebb-green)" }} />
                  {meta.primaryLabel}
                </span>
                <span style={{ color: primaryOn ? "var(--hebb-green)" : "var(--hebb-ink-tertiary)" }}>
                  {primaryOn ? "On" : "Off"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setSecondaryOn((v) => !v)}
                className="w-full min-h-[52px] px-3.5 rounded-xl border flex items-center justify-between"
                style={{ borderColor: "var(--hebb-border)", backgroundColor: "var(--hebb-surface-recessed)" }}
              >
                <span className="inline-flex items-center gap-2 font-medium text-sm">
                  <Lock className="w-4 h-4 shrink-0" style={{ color: "var(--hebb-slate)" }} />
                  {meta.secondaryLabel}
                </span>
                <span style={{ color: secondaryOn ? "var(--hebb-green)" : "var(--hebb-ink-tertiary)" }}>
                  {secondaryOn ? "On" : "Off"}
                </span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="w-full min-h-[48px] rounded-full font-semibold text-sm"
              style={{ backgroundColor: "var(--hebb-green)", color: "var(--hebb-surface-elevated)" }}
            >
              {meta.step2Cta}
            </button>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3.5">
            <h2
              className="text-2xl font-semibold tracking-tight"
              style={{ fontFamily: "var(--hebb-serif)" }}
            >
              Choose your first plan
            </h2>
            <div
              className="rounded-xl p-4 border space-y-2.5 text-sm"
              style={{ borderColor: "var(--hebb-border)", backgroundColor: "var(--hebb-surface-recessed)" }}
            >
              <div>
                <div className="text-xs" style={{ color: "var(--hebb-ink-tertiary)" }}>If</div>
                <div className="font-medium mt-0.5">{meta.ifCue}</div>
              </div>
              <div className="border-t pt-2.5" style={{ borderColor: "var(--hebb-border)" }}>
                <div className="text-xs" style={{ color: "var(--hebb-green)" }}>Then</div>
                <div className="font-medium mt-0.5">{meta.thenAction}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStep(4)}
              className="w-full min-h-[48px] rounded-full font-semibold text-sm"
              style={{ backgroundColor: "var(--hebb-green)", color: "var(--hebb-surface-elevated)" }}
            >
              Finish setup
            </button>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-3.5">
            <h2
              className="text-2xl font-semibold tracking-tight"
              style={{ fontFamily: "var(--hebb-serif)" }}
            >
              Core blocking stays free
            </h2>
            <p className="text-xs leading-relaxed" style={{ color: "var(--hebb-ink-secondary)" }}>
              Plus unlocks multiple habits, all-time history, extra artwork scenes, encrypted DNS, and partner unlock.
            </p>
            <div
              className="rounded-xl p-3 border text-center text-xs tabular-nums"
              style={{ borderColor: "var(--hebb-border)", backgroundColor: "var(--hebb-surface-recessed)" }}
            >
              $44.99/yr flat &nbsp;·&nbsp; or $5.99/mo ($2.99 with 4 weekly reviews)
            </div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => finish(true)}
                className="w-full min-h-[48px] rounded-full font-semibold text-sm"
                style={{ backgroundColor: "var(--hebb-green)", color: "var(--hebb-surface-elevated)" }}
              >
                Start 14-day free trial
              </button>
              <button
                type="button"
                onClick={() => finish(false)}
                className="w-full min-h-[48px] rounded-full border font-semibold text-sm"
                style={{ borderColor: "var(--hebb-ink)", color: "var(--hebb-ink)" }}
              >
                Continue free
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ==================== 4. SAFARI SHIELD PREVIEW ==================== */
interface SafariShieldPreviewProps {
  open: boolean;
  habit: HabitTrack;
  onClose: () => void;
  onPauseAndBreathe: () => void;
}

export function SafariShieldPreview({
  open,
  habit,
  onClose,
  onPauseAndBreathe,
}: SafariShieldPreviewProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(10, 14, 18, 0.72)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[356px] rounded-3xl border p-6 text-center space-y-5"
        style={{
          backgroundColor: "var(--hebb-canvas)",
          borderColor: "var(--hebb-border)",
          color: "var(--hebb-ink)",
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Safari shield preview"
      >
        <div
          className="w-12 h-12 mx-auto rounded-full border flex items-center justify-center"
          style={{
            borderColor: "var(--hebb-green)",
            backgroundColor: "var(--hebb-surface-elevated)",
          }}
        >
          <Wind className="w-5 h-5" style={{ color: "var(--hebb-green)" }} />
        </div>

        <div className="space-y-2">
          <h3 className="text-xl font-semibold" style={{ fontFamily: "var(--hebb-serif)" }}>
            Take a quiet breath first
          </h3>
          <p className="text-xs leading-relaxed" style={{ color: "var(--hebb-ink-secondary)" }}>
            If {habit.ifCue.toLowerCase()}, then {habit.thenAction.toLowerCase()}.
          </p>
        </div>

        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={() => {
              onClose();
              onPauseAndBreathe();
            }}
            className="w-full min-h-[48px] rounded-full text-sm font-semibold"
            style={{
              backgroundColor: "var(--hebb-green)",
              color: "var(--hebb-surface-elevated)",
            }}
          >
            Pause &amp; breathe
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] rounded-full text-xs font-medium border"
            style={{
              borderColor: "var(--hebb-border)",
              color: "var(--hebb-ink-secondary)",
            }}
          >
            Close tab
          </button>
        </div>
      </div>
    </div>
  );
}
