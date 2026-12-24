"use client";

import React, { useState } from "react";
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
  Lock,
  ShieldCheck,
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

/* ==================== 2. APPEARANCE, ARTWORK & DEMO CONTROLS ==================== */
interface StyleSheetProps {
  open: boolean;
  artwork: ArtworkStyle;
  theme: ThemeMode;
  habit: HabitTrack;
  scenario: ScenarioPreset;
  hasLiveData: boolean;
  useLiveData: boolean;
  onSelectArtwork: (a: ArtworkStyle) => void;
  onToggleTheme: () => void;
  onUpdateLabels: (labels: Record<Band, string>) => void;
  onSelectScenario: (s: ScenarioPreset) => void;
  onToggleLiveData: () => void;
  onOpenOnboarding: () => void;
  onSwitchToClassic: () => void;
  onClose: () => void;
}

export function StyleSheet({
  open,
  artwork,
  theme,
  habit,
  scenario,
  hasLiveData,
  useLiveData,
  onSelectArtwork,
  onToggleTheme,
  onUpdateLabels,
  onSelectScenario,
  onToggleLiveData,
  onOpenOnboarding,
  onSwitchToClassic,
  onClose,
}: StyleSheetProps) {
  const [showDemoTools, setShowDemoTools] = useState(true);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center p-0 sm:p-4"
      style={{ backgroundColor: "rgba(10, 14, 18, 0.56)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[412px] max-h-[84dvh] flex flex-col rounded-t-3xl sm:rounded-2xl border overflow-hidden"
        style={{
          backgroundColor: "var(--hebb-surface-elevated)",
          borderColor: "var(--hebb-border)",
          color: "var(--hebb-ink)",
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Appearance and preview controls"
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b shrink-0" style={{ borderColor: "var(--hebb-border)" }}>
          <h2
            className="text-xl font-semibold tracking-tight"
            style={{ fontFamily: "var(--hebb-serif)" }}
          >
            Appearance
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-4 rounded-full text-xs font-medium border"
            style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink)" }}
          >
            Done
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 pb-8 space-y-5">
        {/* Light / Dark Mode Switch */}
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
              className="min-h-[38px] rounded-full font-medium transition-colors"
              style={{
                backgroundColor: theme === m ? "var(--hebb-surface-elevated)" : "transparent",
                color: theme === m ? "var(--hebb-ink)" : "var(--hebb-ink-secondary)",
              }}
            >
              {m === "light" ? "Warm Limestone" : "Twilight Slate"}
            </button>
          ))}
        </div>

        {/* 3 Distinct Artwork Styles (Calming vs Futuristic) */}
        <div className="space-y-2">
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
                  className="w-full p-3.5 flex items-center justify-between text-left transition-colors"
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

        {/* Custom Band Labels */}
        <div className="space-y-2">
          <div className="text-xs font-medium" style={{ color: "var(--hebb-ink-secondary)" }}>
            Band labels for {habit.name}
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

        {/* Discreet Collapsible Demo Controls (keeps primary UI clutter-free!) */}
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

/* ==================== 3. 60-SEC ONBOARDING + OPTION A-SOFT ==================== */
interface OnboardingSheetProps {
  open: boolean;
  onClose: () => void;
  onSelectHabit: (habitId: string) => void;
}

export function OnboardingSheet({ open, onClose, onSelectHabit }: OnboardingSheetProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [chosenId, setChosenId] = useState("pornography");
  const [rollover, setRollover] = useState("06:00 AM");
  const [adultAuto, setAdultAuto] = useState(true);
  const [gamblingPack, setGamblingPack] = useState(true);

  if (!open) return null;

  const finish = () => {
    onSelectHabit(chosenId);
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
          <button type="button" onClick={onClose} className="underline">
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
                  onClick={() => setChosenId(id)}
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
                value={rollover}
                onChange={(e) => setRollover(e.target.value)}
                className="rounded-lg border px-2.5 py-1.5 text-xs"
                style={{
                  backgroundColor: "var(--hebb-surface-recessed)",
                  borderColor: "var(--hebb-border)",
                  color: "var(--hebb-ink)",
                }}
              >
                <option>05:00 AM</option>
                <option>06:00 AM</option>
                <option>07:00 AM</option>
                <option>09:00 AM</option>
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
              Turn on quiet protection
            </h2>
            <div className="space-y-2 text-xs">
              <button
                type="button"
                onClick={() => setAdultAuto((v) => !v)}
                className="w-full min-h-[52px] px-3.5 rounded-xl border flex items-center justify-between"
                style={{ borderColor: "var(--hebb-border)", backgroundColor: "var(--hebb-surface-recessed)" }}
              >
                <span className="inline-flex items-center gap-2 font-medium text-sm">
                  <ShieldCheck className="w-4 h-4" style={{ color: "var(--hebb-green)" }} />
                  Adult content filter
                </span>
                <span style={{ color: adultAuto ? "var(--hebb-green)" : "var(--hebb-ink-tertiary)" }}>
                  {adultAuto ? "On" : "Off"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setGamblingPack((v) => !v)}
                className="w-full min-h-[52px] px-3.5 rounded-xl border flex items-center justify-between"
                style={{ borderColor: "var(--hebb-border)", backgroundColor: "var(--hebb-surface-recessed)" }}
              >
                <span className="inline-flex items-center gap-2 font-medium text-sm">
                  <Lock className="w-4 h-4" style={{ color: "var(--hebb-slate)" }} />
                  Top 35 gambling sites
                </span>
                <span style={{ color: gamblingPack ? "var(--hebb-green)" : "var(--hebb-ink-tertiary)" }}>
                  {gamblingPack ? "On" : "Off"}
                </span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="w-full min-h-[48px] rounded-full font-semibold text-sm"
              style={{ backgroundColor: "var(--hebb-green)", color: "var(--hebb-surface-elevated)" }}
            >
              Enable protection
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
                <div className="font-medium mt-0.5">Late night &amp; phone in bed</div>
              </div>
              <div className="border-t pt-2.5" style={{ borderColor: "var(--hebb-border)" }}>
                <div className="text-xs" style={{ color: "var(--hebb-green)" }}>Then</div>
                <div className="font-medium mt-0.5">60s breath + leave phone in kitchen</div>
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
                onClick={finish}
                className="w-full min-h-[48px] rounded-full font-semibold text-sm"
                style={{ backgroundColor: "var(--hebb-green)", color: "var(--hebb-surface-elevated)" }}
              >
                Start 14-day free trial
              </button>
              <button
                type="button"
                onClick={finish}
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
          backgroundColor: "#F5F0E6",
          borderColor: "#D9D2C4",
          color: "#1A1F1C",
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Safari shield preview"
      >
        <div
          className="w-12 h-12 mx-auto rounded-full border flex items-center justify-center"
          style={{ borderColor: "#1F6849", backgroundColor: "#FBF8F2" }}
        >
          <Wind className="w-5 h-5" style={{ color: "#1F6849" }} />
        </div>

        <div className="space-y-2">
          <h3 className="text-xl font-semibold" style={{ fontFamily: "Georgia, serif" }}>
            Take a quiet breath first
          </h3>
          <p className="text-xs leading-relaxed" style={{ color: "#4F5852" }}>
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
            style={{ backgroundColor: "#1F6849", color: "#FBF8F2" }}
          >
            Pause &amp; breathe
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] rounded-full text-xs font-medium border"
            style={{ borderColor: "#D9D2C4", color: "#4F5852" }}
          >
            Close tab
          </button>
        </div>
      </div>
    </div>
  );
}
