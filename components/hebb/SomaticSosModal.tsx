"use client";

import React, { useEffect, useState } from "react";
import type { HabitTrack } from "@/lib/hebb/types";
import { AlertTriangle, Check, Phone, Wind } from "lucide-react";

interface SomaticSosModalProps {
  open: boolean;
  habit: HabitTrack;
  onClose: () => void;
  onUrgePassed: () => void;
}

type SosTab = "breath" | "cold" | "move";

export function SomaticSosModal({
  open,
  habit,
  onClose,
  onUrgePassed,
}: SomaticSosModalProps) {
  const [tab, setTab] = useState<SosTab>("breath");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [timerActive, setTimerActive] = useState(true);
  const [countdown, setCountdown] = useState(30);

  useEffect(() => {
    if (!open) return;
    setElapsedMs(0);
    setTimerActive(true);
    setTab("breath");
    setCountdown(30);
  }, [open]);

  useEffect(() => {
    if (!open || tab !== "breath" || !timerActive) return;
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
  }, [open, tab, timerActive]);

  useEffect(() => {
    if (!open || tab === "breath") return;
    setCountdown(tab === "cold" ? 30 : 60);
    const id = setInterval(() => {
      setCountdown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [open, tab]);

  if (!open) return null;

  const cyclePosSec = (elapsedMs % 10000) / 1000;
  const cycles = Math.floor(elapsedMs / 10000);

  let phaseLabel = "Inhale slowly";
  let ringScale = 0.65;
  if (cyclePosSec < 2.5) {
    phaseLabel = "Inhale slowly";
    ringScale = 0.62 + (cyclePosSec / 2.5) * 0.34;
  } else if (cyclePosSec < 3.5) {
    phaseLabel = "Second sip of air";
    ringScale = 0.96 + ((cyclePosSec - 2.5) / 1.0) * 0.14;
  } else if (cyclePosSec < 4.0) {
    phaseLabel = "Hold";
    ringScale = 1.1;
  } else {
    phaseLabel = "Long exhale";
    ringScale = 1.1 - ((cyclePosSec - 4.0) / 6.0) * 0.48;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4"
      style={{ backgroundColor: "rgba(10, 14, 18, 0.88)" }}
      role="dialog"
      aria-modal="true"
      aria-label="SOS calm breathing room"
    >
      <div
        className="w-full h-[100dvh] sm:h-auto sm:max-h-[820px] max-w-[412px] sm:rounded-[32px] border-0 sm:border flex flex-col justify-between p-5 overflow-y-auto"
        style={{
          backgroundColor: "#111519",
          borderColor: "#262F38",
          color: "#EFECE6",
        }}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wind className="w-4 h-4" style={{ color: "#54B88A" }} />
              <span className="text-sm font-medium" style={{ color: "#EFECE6" }}>
                Pause &amp; Reset
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 rounded-full text-xs font-medium border"
              style={{ borderColor: "#262F38", color: "#98A2A8" }}
            >
              Close
            </button>
          </div>

          <div
            className="grid grid-cols-3 p-1 rounded-full border text-xs"
            style={{ backgroundColor: "#191F25", borderColor: "#262F38" }}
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
                className="min-h-[38px] rounded-full font-medium transition-colors"
                style={{
                  backgroundColor: tab === id ? "#242D36" : "transparent",
                  color: tab === id ? "#EFECE6" : "#98A2A8",
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="py-7 flex flex-col items-center justify-center text-center">
            {tab === "breath" ? (
              <>
                <div className="relative w-48 h-48 flex items-center justify-center">
                  <div
                    className="absolute inset-0 rounded-full transition-transform duration-100 ease-linear"
                    style={{
                      background:
                        "radial-gradient(circle, rgba(84,184,138,0.18) 0%, rgba(84,184,138,0.04) 68%, rgba(84,184,138,0) 100%)",
                      border: "1px solid rgba(84, 184, 138, 0.55)",
                      transform: `scale(${ringScale})`,
                    }}
                  />
                  <div
                    className="absolute inset-6 rounded-full border transition-transform duration-100 ease-linear"
                    style={{
                      borderColor: "rgba(239, 236, 230, 0.22)",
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
                    <div className="text-xs tabular-nums" style={{ color: "#98A2A8" }}>
                      {cyclePosSec.toFixed(1)}s of 10s
                    </div>
                  </div>
                </div>
                <div className="mt-5 flex items-center gap-3 text-xs" style={{ color: "#98A2A8" }}>
                  <span className="tabular-nums">Cycles: {cycles}</span>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => setTimerActive((v) => !v)}
                    className="underline underline-offset-2"
                    style={{ color: "#EFECE6" }}
                  >
                    {timerActive ? "Pause" : "Resume"}
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-2.5 py-6">
                <div
                  className="text-5xl tabular-nums font-semibold"
                  style={{ color: "#54B88A", fontFamily: "Georgia, serif" }}
                >
                  {countdown}s
                </div>
                <div className="text-sm" style={{ color: "#EFECE6" }}>
                  {tab === "cold"
                    ? "Splash cold water on your face or neck"
                    : "Climb stairs or hold a wall-sit until warm"}
                </div>
                <div className="text-xs" style={{ color: "#98A2A8" }}>
                  {tab === "cold"
                    ? "Triggers the calming dive reflex"
                    : "Short physical reset lowers stress arousal"}
                </div>
              </div>
            )}
          </div>

          <div
            className="pl-3.5 border-l-2 py-1 space-y-1"
            style={{ borderColor: "#86ACC8" }}
          >
            <div className="text-xs font-medium" style={{ color: "#98A2A8" }}>
              Your plan
            </div>
            <p className="text-sm leading-snug" style={{ color: "#EFECE6" }}>
              If {habit.ifCue.toLowerCase()}, then {habit.thenAction.toLowerCase()}.
            </p>
          </div>

          {habit.id === "alcohol" && (
            <div
              className="rounded-xl border p-3 flex items-start gap-2.5 text-xs"
              style={{
                borderColor: "rgba(223, 156, 72, 0.45)",
                backgroundColor: "rgba(223, 156, 72, 0.1)",
                color: "#EFECE6",
              }}
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "#DF9C48" }} />
              <p className="leading-snug">
                Stopping heavy daily alcohol abruptly can be dangerous. Speak with a doctor before detoxing.
              </p>
            </div>
          )}
        </div>

        <div className="space-y-3 pt-5 mt-4 border-t" style={{ borderColor: "#262F38" }}>
          <button
            type="button"
            onClick={() => {
              onUrgePassed();
              onClose();
            }}
            className="w-full min-h-[48px] rounded-full font-semibold text-sm flex items-center justify-center gap-2"
            style={{ backgroundColor: "#54B88A", color: "#111519" }}
          >
            <Check className="w-4 h-4" />
            <span>The urge passed</span>
          </button>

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
                className="min-h-[44px] px-2.5 rounded-xl border flex items-center justify-center gap-1.5 transition-opacity hover:opacity-85"
                style={{
                  borderColor: "#262F38",
                  backgroundColor: "#191F25",
                  color: "#EFECE6",
                }}
              >
                <Phone className="w-3.5 h-3.5 shrink-0" style={{ color: "#98A2A8" }} />
                <span className="truncate">{label}</span>
              </a>
            ))}
          </div>

          <p className="text-center text-xs" style={{ color: "#8C979E" }}>
            Always free — never behind a paywall
          </p>
        </div>
      </div>
    </div>
  );
}
