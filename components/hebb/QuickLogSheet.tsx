"use client";

import React, { useEffect, useState } from "react";
import { HALT_TRIGGERS } from "@/lib/hebb/data";
import type { Band, HabitTrack } from "@/lib/hebb/types";
import { BAND_CUES } from "@/lib/hebb/ui";
import { Lock, Minus, Plus, X } from "lucide-react";

interface QuickLogSheetProps {
  open: boolean;
  habit: HabitTrack;
  todayCurrentBand?: Band;
  yesterdayCurrentBand?: Band;
  onClose: () => void;
  onSave: (entry: {
    band: Band;
    defended: boolean;
    triggers: string[];
    units?: number;
    diaryNote?: string;
    dateOffset: 0 | 1;
  }) => void;
}

export function QuickLogSheet({
  open,
  habit,
  todayCurrentBand = "clean",
  yesterdayCurrentBand = "clean",
  onClose,
  onSave,
}: QuickLogSheetProps) {
  const [dateOffset, setDateOffset] = useState<0 | 1>(0);
  const [band, setBand] = useState<Band>("amber");
  const [defended, setDefended] = useState(false);
  const [triggers, setTriggers] = useState<string[]>([]);
  const [units, setUnits] = useState(habit.domain === "substance" ? 1 : 0);
  const [diaryNote, setDiaryNote] = useState("");
  const [confirmingClear, setConfirmingClear] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDateOffset(0);
    setBand("amber");
    setDefended(false);
    setTriggers([]);
    setUnits(habit.domain === "substance" ? 1 : 0);
    setDiaryNote("");
    setConfirmingClear(false);
  }, [habit.id, habit.domain, open]);

  if (!open) return null;

  const existingBand: Band = dateOffset === 0 ? todayCurrentBand : yesterdayCurrentBand;
  const needsClearConfirm = band === "clean" && existingBand !== "clean";

  const availableBands: Array<{ id: Band; label: string; color: string; cue: string }> = [
    {
      id: "clean",
      label: habit.customBandLabels.clean,
      color: "var(--hebb-green)",
      cue: BAND_CUES.clean,
    },
    {
      id: "amber",
      label: habit.customBandLabels.amber,
      color: "var(--hebb-amber)",
      cue: BAND_CUES.amber,
    },
    {
      id: "red",
      label: habit.customBandLabels.red,
      color: "var(--hebb-red)",
      cue: BAND_CUES.red,
    },
    ...(habit.bandCount === 4
      ? [
          {
            id: "red_plus" as const,
            label: habit.customBandLabels.red_plus,
            color: "var(--hebb-red-plus)",
            cue: BAND_CUES.red_plus,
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
      dateOffset,
    });
    setConfirmingClear(false);
    onClose();
  };

  const handleSave = () => {
    // Escalating or logging non-clean is instant (1-tap).
    // Reverting an existing non-clean day back to Clear requires confirmation.
    if (needsClearConfirm && !confirmingClear) {
      setConfirmingClear(true);
      return;
    }
    commitSave();
  };

  const handleClose = () => {
    setConfirmingClear(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center p-0 sm:p-4"
      style={{ backgroundColor: "rgba(12, 11, 9, 0.62)" }}
      onClick={handleClose}
    >
      <div
        className="w-full max-w-[412px] max-h-[88dvh] flex flex-col rounded-t-2xl sm:rounded-xl border overflow-hidden"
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
        {/* Header */}
        <div
          className="flex items-center justify-between gap-3 px-5 py-3.5 border-b shrink-0"
          style={{ borderColor: "var(--hebb-border)" }}
        >
          <div className="min-w-0">
            <h2
              className="text-lg font-semibold tracking-tight leading-tight"
              style={{ fontFamily: "var(--hebb-serif)" }}
            >
              Log entry
            </h2>
            <p className="text-xs mt-0.5 truncate" style={{ color: "var(--hebb-ink-secondary)" }}>
              {habit.name}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div
              className="grid grid-cols-2 p-0.5 rounded-lg border text-xs"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-surface-recessed)",
              }}
              role="group"
              aria-label="Entry day"
            >
              {([0, 1] as const).map((off) => (
                <button
                  key={off}
                  type="button"
                  onClick={() => {
                    setDateOffset(off);
                    setConfirmingClear(false);
                  }}
                  aria-pressed={dateOffset === off}
                  className="px-2.5 py-1 rounded-md font-medium transition-colors"
                  style={{
                    backgroundColor:
                      dateOffset === off ? "var(--hebb-surface-elevated)" : "transparent",
                    color: dateOffset === off ? "var(--hebb-ink)" : "var(--hebb-ink-secondary)",
                  }}
                >
                  {off === 0 ? "Today" : "Yesterday"}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/60"
              style={{ color: "var(--hebb-ink-secondary)" }}
              aria-label="Close log"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-4">
          {/* Vertical Radio List (no truncated 2x2 pills!) */}
          <fieldset className="space-y-1.5 shrink-0">
            <legend
              className="text-xs font-medium mb-1.5"
              style={{ color: "var(--hebb-ink-secondary)" }}
            >
              Status for {dateOffset === 0 ? "today" : "yesterday"}
            </legend>
            <div
              className="divide-y rounded-lg border overflow-hidden shrink-0"
              style={{ borderColor: "var(--hebb-border)" }}
            >
              {availableBands.map(({ id, label, color, cue }) => {
                const active = band === id;
                return (
                  <label
                    key={id}
                    className="flex items-center gap-3 px-3 py-2.5 cursor-pointer select-none transition-colors"
                    style={{
                      borderColor: "var(--hebb-border)",
                      backgroundColor: active ? "var(--hebb-surface-recessed)" : "transparent",
                      borderLeftWidth: "3px",
                      borderLeftColor: active ? color : "transparent",
                    }}
                  >
                    <input
                      type="radio"
                      name="quick-log-band"
                      value={id}
                      checked={active}
                      onChange={() => {
                        setBand(id);
                        setConfirmingClear(false);
                      }}
                      className="w-4 h-4 shrink-0 accent-emerald-700"
                    />
                    <span className="flex-1 min-w-0 flex items-baseline justify-between gap-2">
                      <span
                        className="text-sm font-medium truncate"
                        style={{ color: active ? color : "var(--hebb-ink)" }}
                      >
                        {label}
                      </span>
                      <span
                        className="text-xs shrink-0"
                        style={{ color: "var(--hebb-ink-tertiary)" }}
                      >
                        {cue}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* Defended Checkbox */}
          {band !== "clean" && (
            <label
              className="flex items-start gap-3 px-3 py-2.5 rounded-lg border cursor-pointer select-none"
              style={{
                borderColor: defended ? "var(--hebb-green)" : "var(--hebb-border)",
                backgroundColor: defended ? "var(--hebb-surface-recessed)" : "transparent",
              }}
            >
              <input
                type="checkbox"
                checked={defended}
                onChange={(e) => setDefended(e.target.checked)}
                className="w-4 h-4 mt-0.5 rounded shrink-0 accent-emerald-700"
              />
              <span className="text-xs leading-snug">
                <span className="block font-medium text-sm" style={{ color: "var(--hebb-ink)" }}>
                  Caught myself early
                </span>
                <span style={{ color: "var(--hebb-ink-secondary)" }}>
                  Stopped before escalating
                </span>
              </span>
            </label>
          )}

          {/* Substance Unit Stepper */}
          {habit.domain === "substance" && band !== "clean" && (
            <div
              className="flex items-center justify-between px-3 py-2 rounded-lg border"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-surface-recessed)",
              }}
            >
              <span className="text-xs font-medium" style={{ color: "var(--hebb-ink-secondary)" }}>
                Amount ({habit.unitLabel || "units"})
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setUnits((u) => Math.max(0, u - 1))}
                  className="w-8 h-8 rounded-lg border flex items-center justify-center"
                  style={{
                    borderColor: "var(--hebb-border)",
                    backgroundColor: "var(--hebb-surface-elevated)",
                  }}
                  aria-label="Decrease units"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="text-sm tabular-nums font-semibold w-7 text-center">{units}</span>
                <button
                  type="button"
                  onClick={() => setUnits((u) => Math.min(30, u + 1))}
                  className="w-8 h-8 rounded-lg border flex items-center justify-center"
                  style={{
                    borderColor: "var(--hebb-border)",
                    backgroundColor: "var(--hebb-surface-elevated)",
                  }}
                  aria-label="Increase units"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* HALT+ Context Checkboxes (3-column compact grid, zero pill spam) */}
          <fieldset className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <legend className="font-medium" style={{ color: "var(--hebb-ink-secondary)" }}>
                Context
              </legend>
              <span className="tabular-nums" style={{ color: "var(--hebb-ink-tertiary)" }}>
                {triggers.length}/3 selected
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {HALT_TRIGGERS.map((t) => {
                const selected = triggers.includes(t);
                const disabled = !selected && triggers.length >= 3;
                return (
                  <label
                    key={t}
                    className={`flex items-center gap-1.5 px-2 py-2 rounded-lg border text-xs select-none transition-colors ${
                      disabled ? "opacity-45 cursor-not-allowed" : "cursor-pointer"
                    }`}
                    style={{
                      borderColor: selected ? "var(--hebb-slate)" : "var(--hebb-border)",
                      backgroundColor: selected ? "var(--hebb-surface-recessed)" : "transparent",
                      color: selected ? "var(--hebb-ink)" : "var(--hebb-ink-secondary)",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      disabled={disabled}
                      onChange={() => toggleTrigger(t)}
                      className="w-3.5 h-3.5 shrink-0 accent-slate-600"
                    />
                    <span className="truncate">{t}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* Native collapsible diary */}
          <details
            className="rounded-lg border overflow-hidden"
            style={{
              borderColor: "var(--hebb-border)",
              backgroundColor: "var(--hebb-surface-recessed)",
            }}
          >
            <summary
              className="px-3 py-2.5 text-xs font-medium cursor-pointer flex items-center gap-1.5 select-none"
              style={{ color: "var(--hebb-ink-secondary)" }}
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>Private note (kept blurred)</span>
            </summary>
            <div className="px-3 pb-3 space-y-1.5">
              <textarea
                maxLength={280}
                rows={2}
                value={diaryNote}
                onChange={(e) => setDiaryNote(e.target.value)}
                placeholder="Brief context before the urge."
                className="w-full rounded-lg border p-2.5 text-xs resize-none focus:outline-none focus:ring-1 focus:ring-emerald-600/50"
                style={{
                  backgroundColor: "var(--hebb-surface-elevated)",
                  borderColor: "var(--hebb-border)",
                  color: "var(--hebb-ink)",
                }}
              />
              <p className="text-[11px] leading-snug" style={{ color: "var(--hebb-amber)" }}>
                Avoid graphic details, real names, or sensitive personal info.
              </p>
              <div
                className="flex items-center justify-between text-[11px]"
                style={{ color: "var(--hebb-ink-tertiary)" }}
              >
                <span>Stored blurred · 2-tap warning to view</span>
                <span className="tabular-nums">{diaryNote.length}/280</span>
              </div>
            </div>
          </details>
        </div>

        {/* Footer: Asymmetric confirmation (Clear-only confirm; escalating is instant!) */}
        <div
          className="px-5 py-3.5 border-t shrink-0"
          style={{
            borderColor: "var(--hebb-border)",
            backgroundColor: "var(--hebb-surface-elevated)",
          }}
        >
          {confirmingClear ? (
            <div className="space-y-2.5 text-xs">
              <p className="leading-snug" style={{ color: "var(--hebb-ink)" }}>
                Currently marked{" "}
                <strong>{habit.customBandLabels[existingBand]}</strong>. Switch back to{" "}
                <strong>{habit.customBandLabels.clean}</strong>?
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmingClear(false)}
                  className="flex-1 min-h-[40px] rounded-lg border font-medium"
                  style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink)" }}
                >
                  Keep {habit.customBandLabels[existingBand]}
                </button>
                <button
                  type="button"
                  onClick={commitSave}
                  className="flex-1 min-h-[40px] rounded-lg font-semibold"
                  style={{
                    backgroundColor: "var(--hebb-amber)",
                    color: "var(--hebb-surface-elevated)",
                  }}
                >
                  Confirm {habit.customBandLabels.clean}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleSave}
              className="w-full min-h-[44px] rounded-lg font-semibold text-sm transition-opacity hover:opacity-90"
              style={{
                backgroundColor:
                  band === "clean"
                    ? "var(--hebb-green)"
                    : band === "amber"
                    ? "var(--hebb-amber)"
                    : "var(--hebb-red)",
                color: "var(--hebb-surface-elevated)",
              }}
            >
              {band === "clean" ? "Save clear day" : "Save log"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
