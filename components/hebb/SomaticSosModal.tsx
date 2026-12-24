"use client";

import React, { useEffect, useState } from "react";
import type { HabitTrack } from "@/lib/hebb/types";
import { AlertTriangle, Check, Phone, Wind, X } from "lucide-react";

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

  // Reset on open
  useEffect(() => {
    if (!open) return;
    setElapsedMs(0);
    setTimerActive(true);
    setTab("breath");
    setCountdown(30);
  }, [open]);

  // 10.0s Physiological Sigh pacing loop
  useEffect(() => {
    if (!open || tab !== "breath" || !timerActive) return;
    const id = setInterval(() => {
      setElapsedMs((prev) => {
        const next = prev + 100;
        const cyclePos = next % 10000;
        // Subtle tactile hint if supported on mobile browsers
        if (typeof navigator !== "undefined" && "vibrate" in navigator) {
          if (cyclePos === 2500) navigator.vibrate(25);
          if (cyclePos === 4000) navigator.vibrate(15);
        }
        return next;
      });
    }, 100);
    return () => clearInterval(id);
  }, [open, tab, timerActive]);

  // Cold (30s) & Move (60s) countdowns
  useEffect(() => {
    if (!open || tab === "breath") return;
    const initial = tab === "cold" ? 30 : 60;
    setCountdown(initial);
    const id = setInterval(() => {
      setCountdown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [open, tab]);

  if (!open) return null;

  const cyclePosSec = (elapsedMs % 10000) / 1000;
  const cycles = Math.floor(elapsedMs / 10000);

  let phaseLabel = "Inhale";
  let ringScale = 0.65;
  if (cyclePosSec < 2.5) {
    phaseLabel = "Inhale slowly";
    ringScale = 0.62 + (cyclePosSec / 2.5) * 0.34;
  } else if (cyclePosSec < 3.5) {
    phaseLabel = "Top-up sniff";
    ringScale = 0.96 + ((cyclePosSec - 2.5) / 1.0) * 0.14;
  } else if (cyclePosSec < 4.0) {
    phaseLabel = "Hold";
    ringScale = 1.1;
  } else {
    phaseLabel = "Long slow exhale";
    ringScale = 1.1 - ((cyclePosSec - 4.0) / 6.0) * 0.48;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4"
      style={{ backgroundColor: "#0E1012" }}
      role="dialog"
      aria-modal="true"
      aria-label="Somatic SOS breathing room"
    >
      <div
        className="w-full h-full sm:h-auto sm:max-h-[820px] max-w-[420px] sm:rounded-3xl border-0 sm:border flex flex-col justify-between p-5 overflow-y-auto"
        style={{
          backgroundColor: "#141618",
          borderColor: "#2F353B",
          color: "#ECE9E2",
        }}
      >
        <div className="space-y-4">
          {/* Calm header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wind className="w-4 h-4" style={{ color: "#4EB889" }} />
              <span className="text-xs font-mono uppercase tracking-widest" style={{ color: "#9CA49F" }}>
                SOS · Calm Room
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-full text-xs border"
              style={{ borderColor: "#2F353B", color: "#9CA49F" }}
            >
              Close
            </button>
          </div>

          {/* 3 somatic tabs */}
          <div
            className="grid grid-cols-3 p-1 rounded-xl border text-xs"
            style={{ backgroundColor: "#1C2023", borderColor: "#2F353B" }}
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
                className="py-2 rounded-lg font-medium transition-colors"
                style={{
                  backgroundColor: tab === id ? "#23282D" : "transparent",
                  color: tab === id ? "#ECE9E2" : "#9CA49F",
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Center calm visual */}
          <div className="py-7 flex flex-col items-center justify-center text-center">
            {tab === "breath" ? (
              <>
                <div className="relative w-44 h-44 flex items-center justify-center">
                  <div
                    className="absolute inset-0 rounded-full border transition-transform duration-100 ease-linear"
                    style={{
                      borderColor: "#4EB889",
                      backgroundColor: "rgba(78, 184, 137, 0.08)",
                      transform: `scale(${ringScale})`,
                    }}
                  />
                  <div
                    className="absolute inset-5 rounded-full border transition-transform duration-100 ease-linear"
                    style={{
                      borderColor: "rgba(236, 233, 226, 0.25)",
                      transform: `scale(${0.7 + (ringScale - 0.62) * 0.6})`,
                    }}
                  />
                  <div className="relative z-10 space-y-1 px-4">
                    <div className="text-base font-medium tracking-tight">{phaseLabel}</div>
                    <div
                      className="text-xs font-mono tabular-nums"
                      style={{ color: "#9CA49F" }}
                    >
                      {cyclePosSec.toFixed(1)}s / 10.0s
                    </div>
                  </div>
                </div>
                <div className="mt-5 flex items-center gap-3 text-xs font-mono" style={{ color: "#9CA49F" }}>
                  <span>Cycles: {cycles}</span>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => setTimerActive((v) => !v)}
                    className="underline underline-offset-2"
                    style={{ color: "#ECE9E2" }}
                  >
                    {timerActive ? "Pause" : "Resume"}
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-3 py-4">
                <div className="text-5xl font-mono tabular-nums font-semibold" style={{ color: "#4EB889" }}>
                  {countdown}s
                </div>
                <div className="text-sm" style={{ color: "#ECE9E2" }}>
                  {tab === "cold"
                    ? "Cold water on face or lateral neck"
                    : "Brisk stairs or wall-sit until warm"}
                </div>
                <div className="text-xs font-mono" style={{ color: "#9CA49F" }}>
                  {tab === "cold"
                    ? "Trigeminal-vagal dive reflex (Jungmann 2018)"
                    : "Short anaerobic reset (DBT TIPP)"}
                </div>
              </div>
            )}
          </div>

          {/* Pre-committed If-Then plan */}
          <div
            className="rounded-xl border-l-2 p-3.5 border"
            style={{
              backgroundColor: "#1C2023",
              borderColor: "#2F353B",
              borderLeftColor: "#7DA6C4",
            }}
          >
            <div className="text-[10px] font-mono uppercase tracking-wider mb-1" style={{ color: "#9CA49F" }}>
              Your If-Then Plan
            </div>
            <div className="text-xs leading-relaxed">
              <span style={{ color: "#9CA49F" }}>IF</span> {habit.ifCue}{" "}
              <span style={{ color: "#4EB889" }}>→ THEN</span> {habit.thenAction}
            </div>
          </div>

          {/* Mandatory Alcohol detox notice */}
          {habit.id === "alcohol" && (
            <div
              className="rounded-xl border p-3 flex items-start gap-2.5 text-xs"
              style={{
                borderColor: "rgba(224, 154, 67, 0.45)",
                backgroundColor: "rgba(224, 154, 67, 0.1)",
                color: "#ECE9E2",
              }}
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "#E09A43" }} />
              <p className="leading-snug">
                Stopping heavy daily alcohol abruptly can cause dangerous withdrawal. Seek medical supervision first.
              </p>
            </div>
          )}
        </div>

        {/* Bottom action + verified 2026 helplines */}
        <div className="space-y-3 pt-4 mt-4 border-t" style={{ borderColor: "#2F353B" }}>
          <button
            type="button"
            onClick={() => {
              onUrgePassed();
              onClose();
            }}
            className="w-full min-h-[48px] rounded-xl font-semibold text-sm flex items-center justify-center gap-2"
            style={{ backgroundColor: "#4EB889", color: "#141618" }}
          >
            <Check className="w-4 h-4" />
            <span>Urge Passed · +0 Penalty</span>
          </button>

          <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono">
            {[
              ["988 Lifeline", "tel:988"],
              ["1-800-MY-RESET", "tel:18006973738"],
              ["SAMHSA 662-4357", "tel:18006624357"],
              ["1-800-QUIT-NOW", "tel:18007848669"],
            ].map(([label, href]) => (
              <a
                key={label}
                href={href}
                className="px-2.5 py-2 rounded-lg border flex items-center justify-center gap-1.5 transition-opacity hover:opacity-80"
                style={{
                  borderColor: "#2F353B",
                  backgroundColor: "#1C2023",
                  color: "#9CA49F",
                }}
              >
                <Phone className="w-3 h-3 shrink-0" />
                <span className="truncate">{label}</span>
              </a>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full text-[11px] font-mono flex items-center justify-center gap-1 py-1"
            style={{ color: "#6E7771" }}
          >
            <X className="w-3 h-3" />
            Free forever · zero paywall
          </button>
        </div>
      </div>
    </div>
  );
}
