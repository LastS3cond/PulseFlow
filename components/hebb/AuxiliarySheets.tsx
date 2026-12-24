"use client";

import React, { useState } from "react";
import { PAPER_FINISH_META, VISUAL_PLATE_META } from "@/lib/hebb/data";
import type {
  Band,
  HabitTrack,
  PaperFinish,
  VisualPlate,
} from "@/lib/hebb/types";
import { Check, ChevronRight, Lock, ShieldCheck, Wind, X } from "lucide-react";

/* ==================== 1. WEEKLY REVIEW (S10 · 20s) ==================== */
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
      style={{ backgroundColor: "rgba(10, 12, 13, 0.56)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[420px] rounded-t-3xl sm:rounded-2xl border p-5 space-y-4"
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
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold">Weekly Review ({step}/3)</h2>
            <p className="text-[11px] font-mono" style={{ color: "var(--hebb-ink-tertiary)" }}>
              48h grace · Sun 18:00 → Tue 23:59
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full border"
            style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink-secondary)" }}
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {step === 1 && (
          <div className="space-y-3">
            <p className="text-sm font-medium">How steady was this week?</p>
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
            <p className="text-sm font-medium">Top trigger window: Late Night (&gt;22:00)</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="flex-1 min-h-[46px] rounded-xl text-xs font-semibold"
                style={{
                  backgroundColor: "var(--hebb-green)",
                  color: "var(--hebb-surface-elevated)",
                }}
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => {
                  setCue("Post-work fatigue before dinner");
                  setStep(3);
                }}
                className="flex-1 min-h-[46px] rounded-xl border text-xs font-semibold"
                style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink-secondary)" }}
              >
                Switch to Fatigue
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <p className="text-sm font-medium">Keep active If-Then rule?</p>
            <div
              className="rounded-xl p-3 border space-y-2 text-xs"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-surface-recessed)",
              }}
            >
              <input
                value={cue}
                onChange={(e) => setCue(e.target.value)}
                aria-label="If cue"
                className="w-full bg-transparent border-b pb-1.5 focus:outline-none"
                style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink)" }}
              />
              <input
                value={action}
                onChange={(e) => setAction(e.target.value)}
                aria-label="Then action"
                className="w-full bg-transparent pt-1 focus:outline-none"
                style={{ color: "var(--hebb-green)" }}
              />
            </div>
            <button
              type="button"
              onClick={handleFinish}
              className="w-full min-h-[48px] rounded-xl text-sm font-semibold flex items-center justify-center gap-2"
              style={{
                backgroundColor: "var(--hebb-green)",
                color: "var(--hebb-surface-elevated)",
              }}
            >
              <Check className="w-4 h-4" />
              <span>Save Review ({Math.min(4, reviewsCompleted + 1)}/4)</span>
            </button>
          </div>
        )}

        <div
          className="pt-2.5 border-t flex items-center justify-between text-[11px] font-mono"
          style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink-tertiary)" }}
        >
          <span>Monthly voucher progress</span>
          <span style={{ color: "var(--hebb-green)" }}>
            {reviewsCompleted}/4 reviews ($5.99 → $2.99)
          </span>
        </div>
      </div>
    </div>
  );
}

/* ==================== 2. STUDIO (S11 · 5 VISUAL PLATES) ==================== */
interface StudioSheetProps {
  open: boolean;
  plate: VisualPlate;
  paperFinish: PaperFinish;
  theme: "light" | "dark";
  habit: HabitTrack;
  onSelectPlate: (p: VisualPlate) => void;
  onSelectFinish: (f: PaperFinish) => void;
  onToggleTheme: () => void;
  onUpdateLabels: (labels: Record<Band, string>) => void;
  onClose: () => void;
}

export function StudioSheet({
  open,
  plate,
  paperFinish,
  theme,
  habit,
  onSelectPlate,
  onSelectFinish,
  onToggleTheme,
  onUpdateLabels,
  onClose,
}: StudioSheetProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center p-0 sm:p-4"
      style={{ backgroundColor: "rgba(10, 12, 13, 0.56)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[420px] max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border p-5 space-y-4"
        style={{
          backgroundColor: "var(--hebb-surface-elevated)",
          borderColor: "var(--hebb-border)",
          color: "var(--hebb-ink)",
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Customization Studio"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold">Studio</h2>
            <p className="text-[11px] font-mono" style={{ color: "var(--hebb-ink-tertiary)" }}>
              5 plates · paper · appearance · labels
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-full text-xs font-medium border"
            style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink)" }}
          >
            Done
          </button>
        </div>

        {/* Visual Plate Selector */}
        <div className="space-y-2">
          <div className="text-[11px] font-mono uppercase tracking-wider" style={{ color: "var(--hebb-ink-tertiary)" }}>
            Visual Plate
          </div>
          <div className="space-y-1.5">
            {VISUAL_PLATE_META.map((item) => {
              const active = item.id === plate;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectPlate(item.id)}
                  className="w-full p-2.5 rounded-xl border flex items-center justify-between text-left transition-colors"
                  style={{
                    borderColor: active ? "var(--hebb-green)" : "var(--hebb-border)",
                    backgroundColor: active ? "var(--hebb-surface-recessed)" : "transparent",
                  }}
                >
                  <div>
                    <div className="text-xs font-semibold flex items-center gap-2">
                      <span>{item.name}</span>
                      <span
                        className="text-[10px] font-mono px-1.5 py-0.5 rounded border"
                        style={{
                          borderColor: item.tier === "Free" ? "var(--hebb-green)" : "var(--hebb-border)",
                          color: item.tier === "Free" ? "var(--hebb-green)" : "var(--hebb-ink-tertiary)",
                        }}
                      >
                        {item.tier}
                      </span>
                    </div>
                    <div className="text-[11px]" style={{ color: "var(--hebb-ink-secondary)" }}>
                      {item.desc}
                    </div>
                  </div>
                  {active && <Check className="w-4 h-4 shrink-0" style={{ color: "var(--hebb-green)" }} />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Theme + Paper Finish */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider" style={{ color: "var(--hebb-ink-tertiary)" }}>
              Paper Finish
            </span>
            <button
              type="button"
              onClick={onToggleTheme}
              className="text-[11px] font-mono underline underline-offset-2"
              style={{ color: "var(--hebb-slate)" }}
            >
              Switch to {theme === "light" ? "Mineral Slate (Dark)" : "Warm Limestone (Light)"}
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {PAPER_FINISH_META.map((f) => {
              const active = f.id === paperFinish;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onSelectFinish(f.id)}
                  className="p-2 rounded-xl border text-center space-y-1.5"
                  style={{
                    borderColor: active ? "var(--hebb-green)" : "var(--hebb-border)",
                  }}
                >
                  <span
                    className="block w-full h-5 rounded border"
                    style={{ backgroundColor: f.hex, borderColor: "var(--hebb-border)" }}
                  />
                  <span className="block text-[10px] font-medium truncate">{f.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Band Labels */}
        <div className="space-y-2">
          <div className="text-[11px] font-mono uppercase tracking-wider" style={{ color: "var(--hebb-ink-tertiary)" }}>
            Custom Band Labels ({habit.name})
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(["clean", "amber", "red", "red_plus"] as const).map((b) => (
              <label key={b} className="text-[10px] font-mono space-y-1" style={{ color: "var(--hebb-ink-tertiary)" }}>
                <span>{b.toUpperCase()}</span>
                <input
                  value={habit.customBandLabels[b]}
                  onChange={(e) =>
                    onUpdateLabels({ ...habit.customBandLabels, [b]: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-sans focus:outline-none"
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
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
      style={{ backgroundColor: "rgba(10, 12, 13, 0.62)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[400px] rounded-2xl border p-5 space-y-4"
        style={{
          backgroundColor: "var(--hebb-surface-elevated)",
          borderColor: "var(--hebb-border)",
          color: "var(--hebb-ink)",
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Onboarding walkthrough"
      >
        <div className="flex items-center justify-between text-[11px] font-mono" style={{ color: "var(--hebb-ink-tertiary)" }}>
          <span>{step <= 3 ? `STEP ${step} / 3 · UNDER 60S` : "POST-SETUP · OPTION A-SOFT"}</span>
          <button type="button" onClick={onClose} className="underline">
            Skip
          </button>
        </div>

        {step === 1 && (
          <div className="space-y-3">
            <h2
              className="text-xl font-semibold tracking-tight"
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
                  className="p-3 rounded-xl border text-left"
                  style={{
                    borderColor: chosenId === id ? "var(--hebb-green)" : "var(--hebb-border)",
                    backgroundColor: chosenId === id ? "var(--hebb-surface-recessed)" : "transparent",
                  }}
                >
                  <div className="font-semibold">{name}</div>
                  <div className="text-[10px] font-mono" style={{ color: "var(--hebb-ink-tertiary)" }}>
                    {group}
                  </div>
                </button>
              ))}
            </div>
            <label className="flex items-center justify-between text-xs pt-1">
              <span style={{ color: "var(--hebb-ink-secondary)" }}>Day resets at (sleep-synced)</span>
              <select
                value={rollover}
                onChange={(e) => setRollover(e.target.value)}
                className="rounded-lg border px-2 py-1 text-xs font-mono"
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
              className="w-full min-h-[46px] rounded-xl font-semibold text-sm flex items-center justify-center gap-1"
              style={{ backgroundColor: "var(--hebb-green)", color: "var(--hebb-surface-elevated)" }}
            >
              Continue <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <h2
              className="text-xl font-semibold tracking-tight"
              style={{ fontFamily: "var(--hebb-serif)" }}
            >
              Block high-risk sites now.
            </h2>
            <div className="space-y-2 text-xs">
              <button
                type="button"
                onClick={() => setAdultAuto((v) => !v)}
                className="w-full p-3 rounded-xl border flex items-center justify-between"
                style={{ borderColor: "var(--hebb-border)", backgroundColor: "var(--hebb-surface-recessed)" }}
              >
                <span className="inline-flex items-center gap-2 font-medium">
                  <ShieldCheck className="w-4 h-4" style={{ color: "var(--hebb-green)" }} />
                  Adult Content (.auto() filter)
                </span>
                <span className="font-mono">{adultAuto ? "ON" : "OFF"}</span>
              </button>
              <button
                type="button"
                onClick={() => setGamblingPack((v) => !v)}
                className="w-full p-3 rounded-xl border flex items-center justify-between"
                style={{ borderColor: "var(--hebb-border)", backgroundColor: "var(--hebb-surface-recessed)" }}
              >
                <span className="inline-flex items-center gap-2 font-medium">
                  <Lock className="w-4 h-4" style={{ color: "var(--hebb-slate)" }} />
                  Gambling Pack (Top 35)
                </span>
                <span className="font-mono">{gamblingPack ? "ON" : "OFF"}</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="w-full min-h-[46px] rounded-xl font-semibold text-sm"
              style={{ backgroundColor: "var(--hebb-green)", color: "var(--hebb-surface-elevated)" }}
            >
              Enable Protection
            </button>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <h2
              className="text-xl font-semibold tracking-tight"
              style={{ fontFamily: "var(--hebb-serif)" }}
            >
              Set one If-Then plan.
            </h2>
            <div
              className="rounded-xl p-3.5 border space-y-2 text-xs"
              style={{ borderColor: "var(--hebb-border)", backgroundColor: "var(--hebb-surface-recessed)" }}
            >
              <div>
                <span className="font-mono uppercase text-[10px]" style={{ color: "var(--hebb-ink-tertiary)" }}>
                  If
                </span>
                <div className="font-medium mt-0.5">Late night & phone in bed</div>
              </div>
              <div className="border-t pt-2" style={{ borderColor: "var(--hebb-border)" }}>
                <span className="font-mono uppercase text-[10px]" style={{ color: "var(--hebb-green)" }}>
                  Then
                </span>
                <div className="font-medium mt-0.5">60s physiological sigh + leave phone outside</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStep(4)}
              className="w-full min-h-[46px] rounded-xl font-semibold text-sm"
              style={{ backgroundColor: "var(--hebb-green)", color: "var(--hebb-surface-elevated)" }}
            >
              Finish Setup
            </button>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-3">
            <h2
              className="text-xl font-semibold tracking-tight"
              style={{ fontFamily: "var(--hebb-serif)" }}
            >
              Plus keeps core recovery free.
            </h2>
            <ul className="space-y-1.5 text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
              <li>· Unlimited habits, custom bands &amp; all-time history</li>
              <li>· 4 extra visual plates, paper finishes &amp; 20 icons</li>
              <li>· Encrypted DoH DNS &amp; Partner Unlock (48h failsafe)</li>
              <li>· Non-clinical Weekly Pattern digest (ZDR)</li>
            </ul>
            <div
              className="rounded-xl p-2.5 border text-center text-xs font-mono tabular-nums"
              style={{ borderColor: "var(--hebb-border)", backgroundColor: "var(--hebb-surface-recessed)" }}
            >
              $44.99/yr flat &nbsp;·&nbsp; or $5.99/mo ($2.99 w/ 4 reviews)
            </div>
            {/* Equal prominence Continue Free — anti-dark-pattern mandate */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={finish}
                className="w-full min-h-[48px] rounded-xl font-semibold text-sm"
                style={{ backgroundColor: "var(--hebb-green)", color: "var(--hebb-surface-elevated)" }}
              >
                Start 14-Day Free Trial
              </button>
              <button
                type="button"
                onClick={finish}
                className="w-full min-h-[48px] rounded-xl border font-semibold text-sm"
                style={{ borderColor: "var(--hebb-ink)", color: "var(--hebb-ink)" }}
              >
                Continue Free
              </button>
            </div>
            <p className="text-[10px] text-center font-mono" style={{ color: "var(--hebb-ink-tertiary)" }}>
              Equal button height · Zero credit card required for free core
            </p>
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
      style={{ backgroundColor: "rgba(10, 12, 13, 0.72)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[360px] rounded-3xl border p-6 text-center space-y-5"
        style={{
          backgroundColor: "#F4F1EA",
          borderColor: "#D8D3C8",
          color: "#1C211E",
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="iOS ShieldConfiguration Preview"
      >
        <div className="text-[10px] font-mono tracking-widest uppercase" style={{ color: "#78807A" }}>
          iOS ShieldConfiguration · &lt;6 MB Extension
        </div>

        <div
          className="w-14 h-14 mx-auto rounded-2xl border flex items-center justify-center"
          style={{ borderColor: "#1E6B4B", backgroundColor: "#FAF8F4" }}
        >
          <Wind className="w-6 h-6" style={{ color: "#1E6B4B" }} />
        </div>

        <div className="space-y-1.5">
          <h3 className="text-lg font-semibold" style={{ fontFamily: "Georgia, serif" }}>
            Take 10 seconds first.
          </h3>
          <p className="text-xs leading-relaxed" style={{ color: "#535C56" }}>
            IF {habit.ifCue} → THEN {habit.thenAction}
          </p>
        </div>

        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={() => {
              onClose();
              onPauseAndBreathe();
            }}
            className="w-full min-h-[46px] rounded-xl text-sm font-semibold"
            style={{ backgroundColor: "#1E6B4B", color: "#FAF8F4" }}
          >
            Pause &amp; Breathe
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[42px] rounded-xl text-xs font-medium border"
            style={{ borderColor: "#D8D3C8", color: "#535C56" }}
          >
            Close Tab
          </button>
        </div>
      </div>
    </div>
  );
}
