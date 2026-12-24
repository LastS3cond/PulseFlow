"use client";

import React, { useState } from "react";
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

  if (!open) return null;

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

  const handleSave = () => {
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
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:p-4"
      style={{ backgroundColor: "rgba(10, 12, 13, 0.56)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[420px] rounded-t-3xl sm:rounded-2xl border p-4 pb-6 space-y-4"
        style={{
          backgroundColor: "var(--hebb-surface-elevated)",
          borderColor: "var(--hebb-border)",
          color: "var(--hebb-ink)",
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Quick log entry"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold tracking-tight">Log Entry</h2>
            <p className="text-[11px] font-mono" style={{ color: "var(--hebb-ink-tertiary)" }}>
              {habit.name} · 4s check-in
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full border"
            style={{
              borderColor: "var(--hebb-border)",
              color: "var(--hebb-ink-secondary)",
            }}
            aria-label="Cancel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Accessible geometric band badges */}
        <div className={`grid gap-2 ${habit.bandCount === 4 ? "grid-cols-2" : "grid-cols-3"}`}>
          {availableBands.map(({ id, label, color, Icon }) => {
            const active = band === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setBand(id)}
                className="min-h-[48px] px-3 py-2 rounded-xl border flex items-center gap-2 text-xs font-semibold transition-colors"
                style={{
                  borderColor: active ? color : "var(--hebb-border)",
                  backgroundColor: active ? "var(--hebb-surface-recessed)" : "transparent",
                  borderWidth: active ? "1.5px" : "1px",
                  color: active ? color : "var(--hebb-ink-secondary)",
                }}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Defended toggle (only when slip/drift selected) */}
        {band !== "clean" && (
          <button
            type="button"
            onClick={() => setDefended((v) => !v)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border flex items-center justify-between text-xs font-medium"
            style={{
              borderColor: defended ? "var(--hebb-green)" : "var(--hebb-border)",
              backgroundColor: defended ? "var(--hebb-surface-recessed)" : "transparent",
              color: defended ? "var(--hebb-green)" : "var(--hebb-ink)",
            }}
          >
            <span>Defended (Stopped early)</span>
            <span
              className="w-4 h-4 rounded border flex items-center justify-center text-[10px]"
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

        {/* Substance unit stepper */}
        {habit.domain === "substance" && band !== "clean" && (
          <div
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border"
            style={{
              borderColor: "var(--hebb-border)",
              backgroundColor: "var(--hebb-surface-recessed)",
            }}
          >
            <span className="text-xs font-medium" style={{ color: "var(--hebb-ink-secondary)" }}>
              Units ({habit.unitLabel || "units"})
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setUnits((u) => Math.max(0, u - 1))}
                className="w-8 h-8 rounded-full border flex items-center justify-center"
                style={{ borderColor: "var(--hebb-border)" }}
                aria-label="Decrease units"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="text-sm font-mono tabular-nums font-semibold w-6 text-center">
                {units}
              </span>
              <button
                type="button"
                onClick={() => setUnits((u) => Math.min(30, u + 1))}
                className="w-8 h-8 rounded-full border flex items-center justify-center"
                style={{ borderColor: "var(--hebb-border)" }}
                aria-label="Increase units"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* HALT+ Triggers */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider" style={{ color: "var(--hebb-ink-tertiary)" }}>
            <span>Triggers (HALT+)</span>
            <span>{triggers.length}/3</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {HALT_TRIGGERS.map((t) => {
              const selected = triggers.includes(t);
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => toggleTrigger(t)}
                  className="px-2.5 py-1.5 rounded-full text-xs font-medium border transition-colors"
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

        {/* Collapsed Personal Diary (auto-blurred on save) */}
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
            className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-medium"
            style={{ color: "var(--hebb-ink-secondary)" }}
          >
            <span className="inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" />
              Personal diary (auto-blurred)
            </span>
            <span className="font-mono text-[11px]">{showDiary ? "Hide" : "Add"}</span>
          </button>
          {showDiary && (
            <div className="px-3.5 pb-3 space-y-1">
              <textarea
                maxLength={280}
                rows={2}
                value={diaryNote}
                onChange={(e) => setDiaryNote(e.target.value)}
                placeholder="What happened 15 min before? (Skip explicit details)"
                className="w-full rounded-lg border p-2 text-xs resize-none focus:outline-none"
                style={{
                  backgroundColor: "var(--hebb-surface-elevated)",
                  borderColor: "var(--hebb-border)",
                  color: "var(--hebb-ink)",
                }}
              />
              <div className="flex items-center justify-between text-[10px] font-mono" style={{ color: "var(--hebb-ink-tertiary)" }}>
                <span>Stored blurred · 2-tap reveal gate</span>
                <span>{diaryNote.length}/280</span>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleSave}
          className="w-full min-h-[48px] rounded-xl font-semibold text-sm transition-opacity hover:opacity-90"
          style={{
            backgroundColor: "var(--hebb-green)",
            color: "var(--hebb-surface-elevated)",
          }}
        >
          Save Entry
        </button>
      </div>
    </div>
  );
}
