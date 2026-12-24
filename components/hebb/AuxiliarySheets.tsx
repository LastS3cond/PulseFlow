"use client";

import React, { useEffect, useState } from "react";
import type { HabitTrack } from "@/lib/hebb/types";
import { Check, ChevronRight, Lock, ShieldCheck, Wind, X } from "lucide-react";

/* ==================== 1. WEEKLY REVIEW ==================== */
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
      style={{ backgroundColor: "rgba(12, 11, 9, 0.62)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[412px] rounded-t-2xl sm:rounded-xl border p-5 pb-6 space-y-4"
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
              className="text-lg font-semibold tracking-tight"
              style={{ fontFamily: "var(--hebb-serif)" }}
            >
              Weekly review · {step}/3
            </h2>
            <p className="text-xs mt-0.5" style={{ color: "var(--hebb-ink-secondary)" }}>
              Sun 6 PM – Tue midnight
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/5 shrink-0"
            style={{ color: "var(--hebb-ink-secondary)" }}
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {step === 1 && (
          <div className="space-y-3">
            <p className="text-sm font-medium">How steady was this week?</p>
            <div
              className="divide-y rounded-lg border overflow-hidden"
              style={{ borderColor: "var(--hebb-border)" }}
            >
              {(["Steady", "Mixed", "Tough"] as const).map((opt) => (
                <label
                  key={opt}
                  className="flex items-center gap-3 px-3.5 py-2.5 cursor-pointer text-sm"
                  style={{
                    borderColor: "var(--hebb-border)",
                    backgroundColor: pulse === opt ? "var(--hebb-surface-recessed)" : "transparent",
                  }}
                >
                  <input
                    type="radio"
                    name="review-pulse"
                    checked={pulse === opt}
                    onChange={() => setPulse(opt)}
                    className="w-4 h-4 accent-emerald-700"
                  />
                  <span className="font-medium">{opt}</span>
                </label>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setStep(2)}
              className="w-full min-h-[42px] rounded-lg text-sm font-semibold"
              style={{
                backgroundColor: "var(--hebb-green)",
                color: "var(--hebb-surface-elevated)",
              }}
            >
              Next
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <p className="text-sm font-medium">Most common window: after 10 PM</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="flex-1 min-h-[42px] rounded-lg text-xs font-semibold"
                style={{
                  backgroundColor: "var(--hebb-green)",
                  color: "var(--hebb-surface-elevated)",
                }}
              >
                Keep focus
              </button>
              <button
                type="button"
                onClick={() => {
                  setCue("Post-work fatigue before dinner");
                  setStep(3);
                }}
                className="flex-1 min-h-[42px] rounded-lg border text-xs font-medium"
                style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink-secondary)" }}
              >
                Switch to fatigue
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <p className="text-sm font-medium">Next week&apos;s plan</p>
            <div
              className="rounded-lg p-3 border space-y-2 text-xs"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-surface-recessed)",
              }}
            >
              <label className="block space-y-1">
                <span style={{ color: "var(--hebb-ink-tertiary)" }}>When</span>
                <input
                  value={cue}
                  onChange={(e) => setCue(e.target.value)}
                  className="w-full bg-transparent border-b pb-1.5 text-sm focus:outline-none"
                  style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink)" }}
                />
              </label>
              <label className="block space-y-1 pt-1">
                <span style={{ color: "var(--hebb-green)" }}>I&apos;ll</span>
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
              className="w-full min-h-[44px] rounded-lg text-sm font-semibold flex items-center justify-center gap-2"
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
          <span>Voucher progress</span>
          <span className="tabular-nums font-medium" style={{ color: "var(--hebb-green)" }}>
            {reviewsCompleted}/4 reviews ($2.99/mo)
          </span>
        </div>
      </div>
    </div>
  );
}

/* ==================== 2. 60-SEC ONBOARDING ==================== */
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
    step2Heading: "Enable protection",
    step2Cta: "Continue",
  },
  gambling: {
    primaryLabel: "Top 35 gambling sites",
    secondaryLabel: "Game-day & night lockout",
    ifCue: "Weekend game thread spikes urge",
    thenAction: "Enable 24h lock + step outside 5 min",
    step2Heading: "Enable protection",
    step2Cta: "Continue",
  },
  alcohol: {
    primaryLabel: "Daily 2-drink limit",
    secondaryLabel: "Evening pause (6:00 PM)",
    ifCue: "Post-work tension at 6:00 PM",
    thenAction: "Cold water + sparkling lime first",
    step2Heading: "Set safeguards",
    step2Cta: "Continue",
  },
  nicotine: {
    primaryLabel: "Daily taper limit",
    secondaryLabel: "Morning delay (+60m)",
    ifCue: "Mid-afternoon stress dip",
    thenAction: "30s cold face rinse + brisk stairs",
    step2Heading: "Set safeguards",
    step2Cta: "Continue",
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
      style={{ backgroundColor: "rgba(12, 11, 9, 0.68)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[392px] rounded-xl border p-5 space-y-4"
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
        <div
          className="flex items-center justify-between text-xs"
          style={{ color: "var(--hebb-ink-tertiary)" }}
        >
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
              className="text-xl font-semibold tracking-tight"
              style={{ fontFamily: "var(--hebb-serif)" }}
            >
              What are you resetting?
            </h2>
            <div
              className="divide-y rounded-lg border overflow-hidden"
              style={{ borderColor: "var(--hebb-border)" }}
            >
              {[
                ["pornography", "Pornography", "Behavioral"],
                ["gambling", "Gambling", "Behavioral"],
                ["alcohol", "Alcohol", "Substance"],
                ["nicotine", "Nicotine", "Substance"],
              ].map(([id, name, group]) => (
                <label
                  key={id}
                  className="flex items-center justify-between px-3.5 py-2.5 cursor-pointer"
                  style={{
                    borderColor: "var(--hebb-border)",
                    backgroundColor:
                      chosenId === id ? "var(--hebb-surface-recessed)" : "transparent",
                  }}
                >
                  <span className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="onb-habit"
                      checked={chosenId === id}
                      onChange={() => {
                        setChosenId(id);
                        setPrimaryOn(true);
                        setSecondaryOn(true);
                      }}
                      className="w-4 h-4 accent-emerald-700"
                    />
                    <span className="font-medium text-sm">{name}</span>
                  </span>
                  <span className="text-xs" style={{ color: "var(--hebb-ink-tertiary)" }}>
                    {group}
                  </span>
                </label>
              ))}
            </div>
            <label className="flex items-center justify-between text-xs pt-1">
              <span style={{ color: "var(--hebb-ink-secondary)" }}>New day begins</span>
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
                {[5, 6, 7, 9].map((hr) => (
                  <option key={hr} value={hr}>
                    {hr}:00 AM
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => setStep(2)}
              className="w-full min-h-[44px] rounded-lg font-semibold text-sm flex items-center justify-center gap-1"
              style={{ backgroundColor: "var(--hebb-green)", color: "var(--hebb-surface-elevated)" }}
            >
              Continue <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3.5">
            <h2
              className="text-xl font-semibold tracking-tight"
              style={{ fontFamily: "var(--hebb-serif)" }}
            >
              {meta.step2Heading}
            </h2>
            <div
              className="divide-y rounded-lg border px-3.5"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-surface-recessed)",
              }}
            >
              <label className="py-3 flex items-center gap-3 cursor-pointer text-sm">
                <input
                  type="checkbox"
                  checked={primaryOn}
                  onChange={(e) => setPrimaryOn(e.target.checked)}
                  className="w-4 h-4 accent-emerald-700"
                />
                <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: "var(--hebb-green)" }} />
                <span className="font-medium">{meta.primaryLabel}</span>
              </label>
              <label
                className="py-3 flex items-center gap-3 cursor-pointer text-sm"
                style={{ borderColor: "var(--hebb-border)" }}
              >
                <input
                  type="checkbox"
                  checked={secondaryOn}
                  onChange={(e) => setSecondaryOn(e.target.checked)}
                  className="w-4 h-4 accent-emerald-700"
                />
                <Lock className="w-4 h-4 shrink-0" style={{ color: "var(--hebb-slate)" }} />
                <span className="font-medium">{meta.secondaryLabel}</span>
              </label>
            </div>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="w-full min-h-[44px] rounded-lg font-semibold text-sm"
              style={{ backgroundColor: "var(--hebb-green)", color: "var(--hebb-surface-elevated)" }}
            >
              {meta.step2Cta}
            </button>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3.5">
            <h2
              className="text-xl font-semibold tracking-tight"
              style={{ fontFamily: "var(--hebb-serif)" }}
            >
              First plan
            </h2>
            <div
              className="rounded-lg p-3.5 border space-y-2.5 text-sm"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-surface-recessed)",
              }}
            >
              <div>
                <div className="text-xs" style={{ color: "var(--hebb-ink-tertiary)" }}>
                  When
                </div>
                <div className="font-medium mt-0.5">{meta.ifCue}</div>
              </div>
              <div className="border-t pt-2.5" style={{ borderColor: "var(--hebb-border)" }}>
                <div className="text-xs" style={{ color: "var(--hebb-green)" }}>
                  I&apos;ll
                </div>
                <div className="font-medium mt-0.5">{meta.thenAction}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStep(4)}
              className="w-full min-h-[44px] rounded-lg font-semibold text-sm"
              style={{ backgroundColor: "var(--hebb-green)", color: "var(--hebb-surface-elevated)" }}
            >
              Finish setup
            </button>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-3.5">
            <h2
              className="text-xl font-semibold tracking-tight"
              style={{ fontFamily: "var(--hebb-serif)" }}
            >
              Core stays free
            </h2>
            <p className="text-xs leading-relaxed" style={{ color: "var(--hebb-ink-secondary)" }}>
              Plus adds unlimited blocked sites, custom scenes, Encrypted DNS, and partner unlock.
            </p>
            <div
              className="rounded-lg p-3 border text-center text-xs tabular-nums"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-surface-recessed)",
              }}
            >
              $44.99/yr · $5.99/mo ($2.99 at 4/4 reviews)
            </div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => finish(true)}
                className="w-full min-h-[44px] rounded-lg font-semibold text-sm"
                style={{
                  backgroundColor: "var(--hebb-green)",
                  color: "var(--hebb-surface-elevated)",
                }}
              >
                Start 14-day free trial
              </button>
              <button
                type="button"
                onClick={() => finish(false)}
                className="w-full min-h-[44px] rounded-lg border font-medium text-sm"
                style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink)" }}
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

/* ==================== 3. SAFARI SHIELD PREVIEW ==================== */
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
      style={{ backgroundColor: "rgba(12, 11, 9, 0.72)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[356px] rounded-xl border p-6 text-center space-y-5"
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
          className="w-11 h-11 mx-auto rounded-lg border flex items-center justify-center"
          style={{
            borderColor: "var(--hebb-green)",
            backgroundColor: "var(--hebb-surface-elevated)",
          }}
        >
          <Wind className="w-5 h-5" style={{ color: "var(--hebb-green)" }} />
        </div>

        <div className="space-y-1.5">
          <h3 className="text-lg font-semibold" style={{ fontFamily: "var(--hebb-serif)" }}>
            Take a quiet breath
          </h3>
          <p className="text-xs leading-relaxed" style={{ color: "var(--hebb-ink-secondary)" }}>
            When {habit.ifCue.toLowerCase()}, I&apos;ll {habit.thenAction.toLowerCase()}.
          </p>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onPauseAndBreathe();
            }}
            className="w-full min-h-[44px] rounded-lg text-sm font-semibold"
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
            className="w-full min-h-[40px] rounded-lg text-xs font-medium border"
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
