"use client";

import React, { useEffect, useState } from "react";
import { formatReadableDate } from "@/lib/hebb/engine";
import type { Band, HabitTrack, HebbDayRecord } from "@/lib/hebb/types";
import { BAND_CUES } from "@/lib/hebb/ui";
import { Eye, Lock, RotateCcw, X } from "lucide-react";

interface DayDetailSheetProps {
  record: HebbDayRecord | null;
  habit: HabitTrack;
  onClose: () => void;
  onUpdateDay: (updated: HebbDayRecord) => void;
  onClearDay: (logicalDate: string) => void;
}

export function DayDetailSheet({
  record,
  habit,
  onClose,
  onUpdateDay,
  onClearDay,
}: DayDetailSheetProps) {
  const [revealStep, setRevealStep] = useState<0 | 1 | 2>(0);
  const [editingNote, setEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");
  const [confirmingClear, setConfirmingClear] = useState(false);

  useEffect(() => {
    setRevealStep(0);
    setEditingNote(false);
    setConfirmingClear(false);
  }, [record?.logicalDate]);

  if (!record) return null;

  const bands: Array<{ id: Band; label: string; color: string; cue: string }> = [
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

  const handleBandChange = (nextBand: Band) => {
    if (nextBand === record.band) return;
    // Asymmetric confirmation:
    // Escalating or moving between non-clean tiers is immediate (1-tap).
    // Moving back to baseline (clean) requires confirmation!
    if (nextBand === "clean" && record.band !== "clean") {
      setConfirmingClear(true);
      return;
    }
    setConfirmingClear(false);
    onUpdateDay({
      ...record,
      band: nextBand,
      defended: nextBand === "clean" ? false : record.defended,
    });
  };

  const handleSaveNote = () => {
    onUpdateDay({
      ...record,
      diaryNote: noteDraft.trim() ? noteDraft.trim().slice(0, 280) : undefined,
      diaryBlurred: true,
    });
    setEditingNote(false);
    setRevealStep(0);
  };

  const closeAll = () => {
    setRevealStep(0);
    setEditingNote(false);
    setConfirmingClear(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ backgroundColor: "rgba(12, 11, 9, 0.62)" }}
      onClick={closeAll}
    >
      <div
        className="w-full max-w-[412px] max-h-[85dvh] flex flex-col rounded-t-2xl sm:rounded-xl border overflow-hidden"
        style={{
          backgroundColor: "var(--hebb-surface-elevated)",
          borderColor: "var(--hebb-border)",
          color: "var(--hebb-ink)",
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Details for ${formatReadableDate(record.logicalDate)}`}
      >
        {/* Header */}
        <div
          className="flex items-start justify-between gap-2 px-5 py-3.5 border-b shrink-0"
          style={{ borderColor: "var(--hebb-border)" }}
        >
          <div>
            <h2
              className="text-lg font-semibold tracking-tight leading-tight"
              style={{ fontFamily: "var(--hebb-serif)" }}
            >
              {formatReadableDate(record.logicalDate)}
            </h2>
            <p className="text-xs mt-0.5 tabular-nums" style={{ color: "var(--hebb-ink-secondary)" }}>
              {habit.name} · Sleep {(record.sleepHours ?? 7.2).toFixed(1)}h · {record.urgesSurfed}{" "}
              {record.urgesSurfed === 1 ? "urge" : "urges"} passed
            </p>
          </div>
          <button
            type="button"
            onClick={closeAll}
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/5 shrink-0"
            style={{ color: "var(--hebb-ink-secondary)" }}
            aria-label="Close day details"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-4">
          {/* Vertical Radio List matching QuickLogSheet */}
          <fieldset className="space-y-1.5 shrink-0">
            <legend
              className="text-xs font-medium mb-1.5"
              style={{ color: "var(--hebb-ink-secondary)" }}
            >
              Day status
            </legend>
            <div
              className="divide-y rounded-lg border overflow-hidden shrink-0"
              style={{ borderColor: "var(--hebb-border)" }}
            >
              {bands.map(({ id, label, color, cue }) => {
                const active = record.band === id;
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
                      name="day-detail-band"
                      value={id}
                      checked={active}
                      onChange={() => handleBandChange(id)}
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

          {/* Confirm Revert Back to Clear */}
          {confirmingClear && record.band !== "clean" && (
            <div
              className="rounded-lg border p-3 space-y-2.5 text-xs"
              style={{
                borderColor: "var(--hebb-amber)",
                backgroundColor: "var(--hebb-surface-recessed)",
              }}
            >
              <p className="leading-snug" style={{ color: "var(--hebb-ink)" }}>
                Revert this day back to <strong>{habit.customBandLabels.clean}</strong>? Only change if logged by mistake.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmingClear(false)}
                  className="flex-1 min-h-[38px] rounded-lg border font-medium"
                  style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink)" }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmingClear(false);
                    onClearDay(record.logicalDate);
                    onClose();
                  }}
                  className="flex-1 min-h-[38px] rounded-lg font-semibold"
                  style={{
                    backgroundColor: "var(--hebb-amber)",
                    color: "var(--hebb-surface-elevated)",
                  }}
                >
                  Confirm {habit.customBandLabels.clean}
                </button>
              </div>
            </div>
          )}

          {/* Defended Checkbox */}
          {record.band !== "clean" && (
            <label
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg border cursor-pointer select-none text-xs"
              style={{
                borderColor: record.defended ? "var(--hebb-green)" : "var(--hebb-border)",
                backgroundColor: record.defended ? "var(--hebb-surface-recessed)" : "transparent",
              }}
            >
              <input
                type="checkbox"
                checked={record.defended}
                onChange={(e) => onUpdateDay({ ...record, defended: e.target.checked })}
                className="w-4 h-4 shrink-0 accent-emerald-700"
              />
              <span className="font-medium text-sm" style={{ color: "var(--hebb-ink)" }}>
                Caught myself early
              </span>
            </label>
          )}

          {/* Triggers */}
          {record.triggers.length > 0 && (
            <div className="pt-3 border-t space-y-2" style={{ borderColor: "var(--hebb-border)" }}>
              <div className="text-xs font-medium" style={{ color: "var(--hebb-ink-secondary)" }}>
                Context noted
              </div>
              <div className="flex flex-wrap gap-1.5">
                {record.triggers.map((tr) => (
                  <span
                    key={tr}
                    className="px-2.5 py-1 rounded-md text-xs border"
                    style={{
                      borderColor: "var(--hebb-border)",
                      backgroundColor: "var(--hebb-surface-recessed)",
                      color: "var(--hebb-ink)",
                    }}
                  >
                    {tr}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Ported Classic Trajectory Incident Records */}
          {record.portedIncidents && record.portedIncidents.length > 0 && (
            <div className="pt-3 border-t space-y-2" style={{ borderColor: "var(--hebb-border)" }}>
              <div className="text-xs font-medium" style={{ color: "var(--hebb-ink-secondary)" }}>
                Original Trajectory entries
              </div>
              <div className="divide-y" style={{ borderColor: "var(--hebb-border)" }}>
                {record.portedIncidents.map((inc) => (
                  <div
                    key={inc.id}
                    className="py-2 flex items-center justify-between text-xs tabular-nums"
                    style={{ borderColor: "var(--hebb-border)" }}
                  >
                    <span>
                      L{inc.tierLevel}
                      {inc.defended ? " · Defended" : ""} ·{" "}
                      {new Date(inc.startTime).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    <span style={{ color: "var(--hebb-ink-secondary)" }}>{inc.points} pts</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Personal Diary w/ 2-tap blur protection */}
          <div className="pt-3 border-t space-y-2" style={{ borderColor: "var(--hebb-border)" }}>
            <div className="flex items-center justify-between">
              <span
                className="inline-flex items-center gap-1.5 text-xs font-medium"
                style={{ color: "var(--hebb-ink-secondary)" }}
              >
                <Lock className="w-3.5 h-3.5" />
                Personal diary
              </span>
              {!editingNote && (
                <div className="flex items-center gap-3 text-xs">
                  {record.diaryNote && revealStep < 2 && (
                    <button
                      type="button"
                      onClick={() => setRevealStep((s) => (s === 0 ? 1 : 2))}
                      className="inline-flex items-center gap-1 underline underline-offset-2"
                      style={{ color: "var(--hebb-slate)" }}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      {revealStep === 0 ? "Reveal" : "Confirm"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setNoteDraft(record.diaryNote || "");
                      setEditingNote(true);
                    }}
                    className="underline underline-offset-2"
                    style={{ color: "var(--hebb-ink-secondary)" }}
                  >
                    {record.diaryNote ? "Edit" : "Add note"}
                  </button>
                </div>
              )}
            </div>

            {editingNote ? (
              <div className="space-y-2">
                <textarea
                  rows={3}
                  maxLength={280}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Brief context before the urge."
                  className="w-full rounded-lg border p-2.5 text-xs leading-relaxed focus:outline-none focus:ring-1 focus:ring-emerald-600/50"
                  style={{
                    backgroundColor: "var(--hebb-surface-recessed)",
                    borderColor: "var(--hebb-border)",
                    color: "var(--hebb-ink)",
                  }}
                />
                <p className="text-[11px] leading-snug" style={{ color: "var(--hebb-amber)" }}>
                  Avoid graphic details, real names, or sensitive personal info.
                </p>
                <div className="flex justify-end gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setEditingNote(false)}
                    className="px-3 py-1.5 rounded-lg border"
                    style={{
                      borderColor: "var(--hebb-border)",
                      color: "var(--hebb-ink-secondary)",
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveNote}
                    className="px-3.5 py-1.5 rounded-lg font-medium"
                    style={{
                      backgroundColor: "var(--hebb-green)",
                      color: "var(--hebb-surface-elevated)",
                    }}
                  >
                    Save blurred
                  </button>
                </div>
              </div>
            ) : record.diaryNote ? (
              <>
                {revealStep === 1 && (
                  <p className="text-xs" style={{ color: "var(--hebb-amber)" }}>
                    Past notes can trigger urges. Tap Confirm to view.
                  </p>
                )}
                <p
                  className="text-xs leading-relaxed transition-all"
                  style={{
                    filter: revealStep === 2 ? "none" : "blur(4.5px)",
                    userSelect: revealStep === 2 ? "auto" : "none",
                  }}
                >
                  {record.diaryNote}
                </p>
              </>
            ) : (
              <p className="text-xs" style={{ color: "var(--hebb-ink-tertiary)" }}>
                No note recorded.
              </p>
            )}
          </div>

          {/* Quiet Reset link triggers same Clear confirmation */}
          {record.band !== "clean" && !confirmingClear && (
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setConfirmingClear(true)}
                className="inline-flex items-center gap-1.5 text-xs underline underline-offset-2"
                style={{ color: "var(--hebb-ink-tertiary)" }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset day to clear
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
