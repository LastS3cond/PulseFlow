"use client";

import React, { useEffect, useState } from "react";
import type { HabitTrack } from "@/lib/hebb/types";
import { AlertTriangle, Check, Phone, Wind } from "lucide-react";

interface SomaticSosModalProps {
  open: boolean;
  habit: HabitTrack;
  onClose: () => void;
  onUrgePassed: () => void;
  onOpenLog: () => void;
}

type SosTab = "breath" | "cold" | "move";

export function SomaticSosModal({
  open,
  habit,
  onClose,
  onUrgePassed,
  onOpenLog,
}: SomaticSosModalProps) {
  const [tab, setTab] = useState<SosTab>("breath");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [timerActive, setTimerActive] = useState(true);
  const [countdown, setCountdown] = useState(30);
  const [stepChecked, setStepChecked] = useState(false);
  const [justLoggedPassed, setJustLoggedPassed] = useState(false);

  useEffect(() => {
    if (!open) return;
    setElapsedMs(0);
    setTimerActive(true);
    setTab("breath");
    setCountdown(30);
    setStepChecked(false);
    setJustLoggedPassed(false);
  }, [open, habit.id]);

  useEffect(() => {
    if (!open || tab !== "breath" || !timerActive || justLoggedPassed) return;
    const id = setInterval(() => {
      setElapsedMs((prev) => {
        const next = prev + 100;
        const cyclePos = next % 10000;
        if (typeof navigator !== "undefined" && "vibrate" in navigator) {
          if (cyclePos === 2500) navigator.vibrate(25);
          if (cyclePos === 4000) navigator.vibrate(15);
        }
        return next;
      });
    }, 100);
    return () => clearInterval(id);
  }, [open, tab, timerActive, justLoggedPassed]);

  useEffect(() => {
    if (!open || tab === "breath" || justLoggedPassed) return;
    setCountdown(tab === "cold" ? 30 : 60);
    const id = setInterval(() => {
      setCountdown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [open, tab, justLoggedPassed]);

  if (!open) return null;

  const cyclePosSec = (elapsedMs % 10000) / 1000;
  const cycles = Math.floor(elapsedMs / 10000);

  let phaseLabel = "Inhale slowly";
  let ringScale = 0.65;
  if (cyclePosSec < 2.5) {
    phaseLabel = "Inhale slowly";
    ringScale = 0.62 + (cyclePosSec / 2.5) * 0.34;
  } else if (cyclePosSec < 3.5) {
    phaseLabel = "Second sip";
    ringScale = 0.96 + ((cyclePosSec - 2.5) / 1.0) * 0.14;
  } else if (cyclePosSec < 4.0) {
    phaseLabel = "Hold";
    ringScale = 1.1;
  } else {
    phaseLabel = "Long exhale";
    ringScale = 1.1 - ((cyclePosSec - 4.0) / 6.0) * 0.48;
  }

  const handleMarkPassed = () => {
    setJustLoggedPassed(true);
    onUrgePassed();
    setTimeout(() => {
      onClose();
    }, 850);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4"
      style={{ backgroundColor: "rgba(12, 11, 9, 0.88)" }}
      role="dialog"
      aria-modal="true"
      aria-label="SOS calm breathing room"
    >
      <div
        className="w-full h-[100dvh] sm:h-auto sm:max-h-[820px] max-w-[412px] sm:rounded-2xl border-0 sm:border flex flex-col justify-between p-5 overflow-y-auto"
        style={{
          backgroundColor: "#161411",
          borderColor: "#35312A",
          color: "#F2ECE1",
        }}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wind className="w-4 h-4" style={{ color: "#62BE91" }} />
              <span className="text-sm font-medium" style={{ color: "#F2ECE1" }}>
                Pause &amp; Reset
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[34px] px-3 rounded-lg text-xs font-medium border"
              style={{ borderColor: "#35312A", color: "#B5AEA0" }}
            >
              Close
            </button>
          </div>

          <div
            className="grid grid-cols-3 p-0.5 rounded-lg border text-xs"
            style={{ backgroundColor: "#211F1B", borderColor: "#35312A" }}
          >
            {(
              [
                ["breath", "Breath"],
                ["cold", "Cold"],
                ["move", "Move"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className="min-h-[34px] rounded-md font-medium transition-colors"
                style={{
                  backgroundColor: tab === id ? "#302C25" : "transparent",
                  color: tab === id ? "#F2ECE1" : "#B5AEA0",
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="py-6 flex flex-col items-center justify-center text-center">
            {justLoggedPassed ? (
              <div className="py-12 space-y-2.5">
                <div
                  className="w-12 h-12 mx-auto rounded-lg flex items-center justify-center"
                  style={{ backgroundColor: "rgba(98, 190, 145, 0.16)", color: "#62BE91" }}
                >
                  <Check className="w-6 h-6" />
                </div>
                <div
                  className="text-lg font-semibold"
                  style={{ fontFamily: "Georgia, serif", color: "#F2ECE1" }}
                >
                  Urge passed — well handled
                </div>
              </div>
            ) : tab === "breath" ? (
              <>
                <div className="relative w-44 h-44 flex items-center justify-center">
                  <div
                    className="absolute inset-0 rounded-full transition-transform duration-100 ease-linear"
                    style={{
                      background:
                        "radial-gradient(circle, rgba(98,190,145,0.18) 0%, rgba(98,190,145,0.04) 68%, rgba(98,190,145,0) 100%)",
                      border: "1px solid rgba(98, 190, 145, 0.55)",
                      transform: `scale(${ringScale})`,
                    }}
                  />
                  <div
                    className="absolute inset-6 rounded-full border transition-transform duration-100 ease-linear"
                    style={{
                      borderColor: "rgba(242, 236, 225, 0.22)",
                      transform: `scale(${0.7 + (ringScale - 0.62) * 0.6})`,
                    }}
                  />
                  <div className="relative z-10 space-y-1 px-4">
                    <div
                      className="text-lg font-medium"
                      style={{ fontFamily: "Georgia, serif" }}
                    >
                      {phaseLabel}
                    </div>
                    <div className="text-xs tabular-nums" style={{ color: "#B5AEA0" }}>
                      {cyclePosSec.toFixed(1)}s of 10s
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-3 text-xs" style={{ color: "#B5AEA0" }}>
                  <span className="tabular-nums">Cycles: {cycles}</span>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => setTimerActive((v) => !v)}
                    className="underline underline-offset-2"
                    style={{ color: "#F2ECE1" }}
                  >
                    {timerActive ? "Pause" : "Resume"}
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-2.5 py-6">
                <div
                  className="text-5xl tabular-nums font-semibold"
                  style={{ color: "#62BE91", fontFamily: "Georgia, serif" }}
                >
                  {countdown}s
                </div>
                <div className="text-sm" style={{ color: "#F2ECE1" }}>
                  {tab === "cold"
                    ? "Splash cold water on face or neck"
                    : "Climb stairs or hold a wall-sit"}
                </div>
                <div className="text-xs" style={{ color: "#B5AEA0" }}>
                  {tab === "cold"
                    ? "Triggers the calming dive reflex"
                    : "Physical reset lowers stress arousal"}
                </div>
              </div>
            )}
          </div>

          {/* Interactive Next Step Action Checkbox */}
          <label
            className="flex items-start gap-3 p-3 rounded-lg border cursor-pointer select-none"
            style={{
              backgroundColor: "#211F1B",
              borderColor: stepChecked ? "#62BE91" : "#35312A",
            }}
          >
            <input
              type="checkbox"
              checked={stepChecked}
              onChange={(e) => setStepChecked(e.target.checked)}
              className="w-4 h-4 mt-0.5 shrink-0 accent-emerald-500"
            />
            <span className="space-y-0.5 text-xs">
              <span className="block text-[11px] font-medium" style={{ color: "#968F82" }}>
                Next step
              </span>
              <span
                className={`block text-sm font-medium leading-snug ${
                  stepChecked ? "line-through opacity-75" : ""
                }`}
                style={{ color: "#F2ECE1" }}
              >
                {habit.thenAction}
              </span>
              <span className="block" style={{ color: "#B5AEA0" }}>
                When: {habit.ifCue.toLowerCase()}
              </span>
            </span>
          </label>

          {habit.id === "alcohol" && (
            <div
              className="rounded-lg border p-3 flex items-start gap-2.5 text-xs"
              style={{
                borderColor: "rgba(227, 163, 76, 0.45)",
                backgroundColor: "rgba(227, 163, 76, 0.1)",
                color: "#F2ECE1",
              }}
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "#E3A34C" }} />
              <p className="leading-snug">
                Stopping heavy daily alcohol abruptly can be dangerous. Speak with a doctor first.
              </p>
            </div>
          )}
        </div>

        <div className="space-y-3 pt-4 mt-4 border-t" style={{ borderColor: "#35312A" }}>
          <button
            type="button"
            disabled={justLoggedPassed}
            onClick={handleMarkPassed}
            className="w-full min-h-[44px] rounded-lg font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-70"
            style={{ backgroundColor: "#62BE91", color: "#161411" }}
          >
            <Check className="w-4 h-4" />
            <span>
              {cycles > 0 ? `Mark urge passed (${cycles} cycles)` : "Mark urge passed"}
            </span>
          </button>

          <div className="text-center">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLog();
              }}
              className="text-xs underline underline-offset-2"
              style={{ color: "#B5AEA0" }}
            >
              Log a slip instead
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            {(
              [
                ["988 Lifeline", "tel:988"],
                habit.id === "gambling"
                  ? ["1-800-MY-RESET", "tel:18006973738"]
                  : habit.id === "nicotine"
                  ? ["1-800-QUIT-NOW", "tel:18007848669"]
                  : ["SAMHSA 662-4357", "tel:18006624357"],
              ] as const
            ).map(([label, href]) => (
              <a
                key={label}
                href={href}
                className="min-h-[40px] px-2.5 rounded-lg border flex items-center justify-center gap-1.5 transition-opacity hover:opacity-85"
                style={{
                  borderColor: "#35312A",
                  backgroundColor: "#211F1B",
                  color: "#F2ECE1",
                }}
              >
                <Phone className="w-3.5 h-3.5 shrink-0" style={{ color: "#B5AEA0" }} />
                <span className="truncate">{label}</span>
              </a>
            ))}
          </div>

          <p className="text-center text-xs" style={{ color: "#968F82" }}>
            Always free — never behind a paywall
          </p>
        </div>
      </div>
    </div>
  );
}
