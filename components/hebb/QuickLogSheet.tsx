"use client";

import React, { useEffect, useState } from "react";
import { HALT_TRIGGERS } from "@/lib/hebb/data";
import type { Band, HabitTrack } from "@/lib/hebb/types";
import { Circle, Diamond, Lock, Minus, Octagon, Plus, Triangle, X } from "lucide-react";

interface QuickLogSheetProps {
  open: boolean;
  habit: HabitTrack;
  onClose: () => void;
  onSave: (entry: {
    band: Band;
    defended: boolean;
    triggers: string[];
    units?: number;
    diaryNote?: string;
  }) => void;
}

export function QuickLogSheet({ open, habit, onClose, onSave }: QuickLogSheetProps) {
  const [band, setBand] = useState<Band>("amber");
  const [defended, setDefended] = useState(false);
  const [triggers, setTriggers] = useState<string[]>([]);
  const [units, setUnits] = useState(habit.domain === "substance" ? 1 : 0);
  const [showDiary, setShowDiary] = useState(false);
  const [diaryNote, setDiaryNote] = useState("");
  const [confirmingSlip, setConfirmingSlip] = useState(false);

  useEffect(() => {
    if (!open) return;
    setBand("amber");
    setUnits(habit.domain === "substance" ? 1 : 0);
    setConfirmingSlip(false);
  }, [habit.id, habit.domain, open]);

  if (!open) return null;

  const isHighImpact = band === "red" || band === "red_plus";

  const availableBands: Array<{
    id: Band;
    label: string;
    color: string;
    Icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "clean", label: habit.customBandLabels.clean, color: "var(--hebb-green)", Icon: Circle },
    { id: "amber", label: habit.customBandLabels.amber, color: "var(--hebb-amber)", Icon: Triangle },
    { id: "red", label: habit.customBandLabels.red, color: "var(--hebb-red)", Icon: Diamond },
    ...(habit.bandCount === 4
      ? [
          {
            id: "red_plus" as const,
            label: habit.customBandLabels.red_plus,
            color: "var(--hebb-red-plus)",
            Icon: Octagon,
          },
        ]
      : []),
  ];

  const toggleTrigger = (t: string) => {
    setTriggers((prev) =>
      prev.includes(t) ? prev.filter((x) => x !== t) : prev.length < 3 ? [...prev, t] : prev
    );
  };

  const commitSave = () => {
    onSave({
      band,
      defended: band === "clean" ? false : defended,
      triggers,
      units: habit.domain === "substance" ? units : undefined,
      diaryNote: diaryNote.trim() ? diaryNote.trim().slice(0, 280) : undefined,
    });
    setDiaryNote("");
    setShowDiary(false);
    setTriggers([]);
    setDefended(false);
    setConfirmingSlip(false);
    onClose();
  };

  const handleSave = () => {
    if (isHighImpact && !confirmingSlip) {
      setConfirmingSlip(true);
      return;
    }
    commitSave();
  };

  const handleClose = () => {
    setConfirmingSlip(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center p-0 sm:p-4"
      style={{ backgroundColor: "rgba(10, 14, 18, 0.56)" }}
      onClick={handleClose}
    >
      <div
        className="w-full max-w-[412px] max-h-[88dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border p-5 pb-6 space-y-4"
        style={{
          backgroundColor: "var(--hebb-surface-elevated)",
          borderColor: "var(--hebb-border)",
          color: "var(--hebb-ink)",
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Log entry"
      >
        <div className="flex items-start justify-between">
          <div>
            <h2
              className="text-xl font-semibold tracking-tight"
              style={{ fontFamily: "var(--hebb-serif)" }}
            >
              How did today go?
            </h2>
            <p className="text-xs mt-0.5" style={{ color: "var(--hebb-ink-secondary)" }}>
              {habit.name} · takes 4 seconds
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="w-10 h-10 rounded-full border flex items-center justify-center shrink-0"
            style={{
              borderColor: "var(--hebb-border)",
              color: "var(--hebb-ink-secondary)",
            }}
            aria-label="Cancel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Accessible geometric band buttons */}
        <div className="grid grid-cols-2 gap-2">
          {availableBands.map(({ id, label, color, Icon }, idx) => {
            const active = band === id;
            const spanLast = habit.bandCount === 3 && idx === 2;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setBand(id);
                  setConfirmingSlip(false);
                }}
                className={`min-h-[48px] px-3 py-2 rounded-xl border flex items-center gap-2 text-xs font-semibold transition-colors ${
                  spanLast ? "col-span-2" : ""
                }`}
                style={{
                  borderColor: active ? color : "var(--hebb-border)",
                  backgroundColor: active ? "var(--hebb-surface-recessed)" : "transparent",
                  borderWidth: active ? "1.5px" : "1px",
                  color: active ? color : "var(--hebb-ink-secondary)",
                }}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {band !== "clean" && (
          <button
            type="button"
            onClick={() => setDefended((v) => !v)}
            className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border flex items-center justify-between text-xs font-medium"
            style={{
              borderColor: defended ? "var(--hebb-green)" : "var(--hebb-border)",
              backgroundColor: defended ? "var(--hebb-surface-recessed)" : "transparent",
              color: defended ? "var(--hebb-green)" : "var(--hebb-ink)",
            }}
          >
            <span>Caught myself early (Defended)</span>
            <span
              className="w-5 h-5 rounded-md border flex items-center justify-center text-xs"
              style={{
                borderColor: defended ? "var(--hebb-green)" : "var(--hebb-ink-tertiary)",
                backgroundColor: defended ? "var(--hebb-green)" : "transparent",
                color: "var(--hebb-surface-elevated)",
              }}
            >
              {defended ? "✓" : ""}
            </span>
          </button>
        )}

        {habit.domain === "substance" && band !== "clean" && (
          <div
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border"
            style={{
              borderColor: "var(--hebb-border)",
              backgroundColor: "var(--hebb-surface-recessed)",
            }}
          >
            <span className="text-xs font-medium" style={{ color: "var(--hebb-ink-secondary)" }}>
              Amount ({habit.unitLabel || "units"})
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setUnits((u) => Math.max(0, u - 1))}
                className="w-9 h-9 rounded-full border flex items-center justify-center"
                style={{ borderColor: "var(--hebb-border)" }}
                aria-label="Decrease units"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="text-sm tabular-nums font-semibold w-6 text-center">
                {units}
              </span>
              <button
                type="button"
                onClick={() => setUnits((u) => Math.min(30, u + 1))}
                className="w-9 h-9 rounded-full border flex items-center justify-center"
                style={{ borderColor: "var(--hebb-border)" }}
                aria-label="Increase units"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* HALT+ context tags */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
            <span>What was going on?</span>
            <span className="tabular-nums" style={{ color: "var(--hebb-ink-tertiary)" }}>
              {triggers.length}/3
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {HALT_TRIGGERS.map((t) => {
              const selected = triggers.includes(t);
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => toggleTrigger(t)}
                  className="min-h-[36px] px-3 py-1 rounded-full text-xs font-medium border transition-colors"
                  style={{
                    borderColor: selected ? "var(--hebb-slate)" : "var(--hebb-border)",
                    backgroundColor: selected ? "var(--hebb-slate)" : "transparent",
                    color: selected ? "var(--hebb-surface-elevated)" : "var(--hebb-ink-secondary)",
                  }}
                >
                  {t}
                </button>
              );
            })}
          </div>
        </div>

        {/* Auto-blurred personal diary */}
        <div
          className="rounded-xl border overflow-hidden"
          style={{
            borderColor: "var(--hebb-border)",
            backgroundColor: "var(--hebb-surface-recessed)",
          }}
        >
          <button
            type="button"
            onClick={() => setShowDiary((v) => !v)}
            className="w-full min-h-[44px] px-3.5 py-2 flex items-center justify-between text-xs font-medium"
            style={{ color: "var(--hebb-ink-secondary)" }}
          >
            <span className="inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" />
              Private note (kept blurred)
            </span>
            <span>{showDiary ? "Hide" : "Add"}</span>
          </button>
          {showDiary && (
            <div className="px-3.5 pb-3 space-y-1">
              <textarea
                maxLength={280}
                rows={2}
                value={diaryNote}
                onChange={(e) => setDiaryNote(e.target.value)}
                placeholder="What happened 15 min before? Skip explicit details."
                className="w-full rounded-lg border p-2.5 text-xs resize-none focus:outline-none"
                style={{
                  backgroundColor: "var(--hebb-surface-elevated)",
                  borderColor: "var(--hebb-border)",
                  color: "var(--hebb-ink)",
                }}
              />
              <div className="flex items-center justify-between text-xs" style={{ color: "var(--hebb-ink-tertiary)" }}>
                <span>Protected behind 2-tap warning</span>
                <span className="tabular-nums">{diaryNote.length}/280</span>
              </div>
            </div>
          )}
        </div>

        {confirmingSlip ? (
          <div
            className="rounded-xl border p-3.5 space-y-2.5 text-xs"
            style={{
              borderColor: "var(--hebb-red)",
              backgroundColor: "var(--hebb-surface-recessed)",
            }}
          >
            <p className="leading-relaxed" style={{ color: "var(--hebb-ink)" }}>
              Logging a slip resets your clear streak (past history stays intact). You can edit this day later.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmingSlip(false)}
                className="flex-1 min-h-[42px] rounded-full border font-medium"
                style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink)" }}
              >
                Go back
              </button>
              <button
                type="button"
                onClick={commitSave}
                className="flex-1 min-h-[42px] rounded-full font-semibold"
                style={{
                  backgroundColor: "var(--hebb-red)",
                  color: "var(--hebb-surface-elevated)",
                }}
              >
                Confirm &amp; save
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleSave}
            className="w-full min-h-[48px] rounded-full font-semibold text-sm transition-opacity hover:opacity-90"
            style={{
              backgroundColor: "var(--hebb-green)",
              color: "var(--hebb-surface-elevated)",
            }}
          >
            Save Entry
          </button>
        )}
      </div>
    </div>
  );
}
