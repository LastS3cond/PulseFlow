"use client";

import React, { useEffect, useState } from "react";
import { formatReadableDate } from "@/lib/hebb/engine";
import type { Band, HabitTrack, HebbDayRecord } from "@/lib/hebb/types";
import {
  Circle,
  Diamond,
  Eye,
  Lock,
  Octagon,
  RotateCcw,
  Triangle,
  X,
} from "lucide-react";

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
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [pendingSlipBand, setPendingSlipBand] = useState<Band | null>(null);

  useEffect(() => {
    setRevealStep(0);
    setEditingNote(false);
    setConfirmingReset(false);
    setPendingSlipBand(null);
  }, [record?.logicalDate]);

  if (!record) return null;

  const bands: Array<{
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

  const handleBandChange = (nextBand: Band) => {
    const currentlyNonSlip = record.band === "clean" || record.band === "amber";
    const targetSlip = nextBand === "red" || nextBand === "red_plus";
    if (currentlyNonSlip && targetSlip) {
      setPendingSlipBand(nextBand);
      return;
    }
    setPendingSlipBand(null);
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ backgroundColor: "rgba(10, 14, 18, 0.56)" }}
      onClick={() => {
        setRevealStep(0);
        setEditingNote(false);
        setPendingSlipBand(null);
        onClose();
      }}
    >
      <div
        className="w-full max-w-[412px] max-h-[85dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border p-5 pb-6 space-y-5"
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
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2
              className="text-xl font-semibold tracking-tight"
              style={{ fontFamily: "var(--hebb-serif)" }}
            >
              {formatReadableDate(record.logicalDate)}
            </h2>
            <p className="text-xs mt-0.5" style={{ color: "var(--hebb-ink-secondary)" }}>
              {habit.name} · Sleep {(record.sleepHours ?? 7.2).toFixed(1)}h ·{" "}
              {record.urgesSurfed} {record.urgesSurfed === 1 ? "urge" : "urges"} passed
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setRevealStep(0);
              setEditingNote(false);
              setPendingSlipBand(null);
              onClose();
            }}
            className="w-10 h-10 rounded-full flex items-center justify-center border shrink-0"
            style={{
              borderColor: "var(--hebb-border)",
              color: "var(--hebb-ink-secondary)",
            }}
            aria-label="Close day details"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Inline Status Edit (UX Principle 5: User Control) */}
        <div className="space-y-2">
          <div className="text-xs font-medium" style={{ color: "var(--hebb-ink-secondary)" }}>
            Day status
          </div>
          <div className="grid grid-cols-2 gap-2">
            {bands.map(({ id, label, color, Icon }, idx) => {
              const active = record.band === id;
              const spanLast = habit.bandCount === 3 && idx === 2;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleBandChange(id)}
                  className={`min-h-[44px] px-3 rounded-xl border flex items-center gap-2 text-xs font-medium transition-colors ${
                    spanLast ? "col-span-2" : ""
                  }`}
                  style={{
                    borderColor: active ? color : "var(--hebb-border)",
                    backgroundColor: active ? "var(--hebb-surface-recessed)" : "transparent",
                    color: active ? color : "var(--hebb-ink-secondary)",
                    borderWidth: active ? "1.5px" : "1px",
                  }}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {pendingSlipBand && (
            <div
              className="rounded-xl border p-3 space-y-2 text-xs"
              style={{
                borderColor: "var(--hebb-red)",
                backgroundColor: "var(--hebb-surface-recessed)",
              }}
            >
              <p style={{ color: "var(--hebb-ink)" }}>
                Mark this day as <strong>{habit.customBandLabels[pendingSlipBand]}</strong>?
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPendingSlipBand(null)}
                  className="flex-1 min-h-[38px] rounded-full border font-medium"
                  style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink)" }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateDay({ ...record, band: pendingSlipBand });
                    setPendingSlipBand(null);
                  }}
                  className="flex-1 min-h-[38px] rounded-full font-semibold"
                  style={{
                    backgroundColor: "var(--hebb-red)",
                    color: "var(--hebb-surface-elevated)",
                  }}
                >
                  Confirm
                </button>
              </div>
            </div>
          )}

          {record.band !== "clean" && (
            <button
              type="button"
              onClick={() => onUpdateDay({ ...record, defended: !record.defended })}
              className="w-full min-h-[44px] px-3.5 rounded-xl border flex items-center justify-between text-xs font-medium"
              style={{
                borderColor: record.defended ? "var(--hebb-green)" : "var(--hebb-border)",
                color: record.defended ? "var(--hebb-green)" : "var(--hebb-ink)",
              }}
            >
              <span>Caught myself early (Defended)</span>
              <span>{record.defended ? "Yes" : "No"}</span>
            </button>
          )}
        </div>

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
                  className="px-2.5 py-1 rounded-full text-xs"
                  style={{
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

        {/* Ported Classic Trajectory Incident Records (full data fidelity!) */}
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
                  <span style={{ color: "var(--hebb-ink-secondary)" }}>
                    {inc.points} pts
                  </span>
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
                placeholder="What happened 15 min before? Skip explicit details."
                className="w-full rounded-xl border p-3 text-xs leading-relaxed focus:outline-none"
                style={{
                  backgroundColor: "var(--hebb-surface-recessed)",
                  borderColor: "var(--hebb-border)",
                  color: "var(--hebb-ink)",
                }}
              />
              <div className="flex justify-end gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setEditingNote(false)}
                  className="px-3 py-1.5 rounded-lg"
                  style={{ color: "var(--hebb-ink-secondary)" }}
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
                  Reading past failure notes can trigger urges. Tap Confirm to view.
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
              No note recorded for this day.
            </p>
          )}
        </div>

        {/* Reset day to baseline (with deliberate 2-step error friction) */}
        {record.band !== "clean" && (
          <div className="pt-2">
            {!confirmingReset ? (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setConfirmingReset(true)}
                  className="inline-flex items-center gap-1.5 text-xs underline underline-offset-2"
                  style={{ color: "var(--hebb-ink-tertiary)" }}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset day to clear
                </button>
              </div>
            ) : (
              <div
                className="rounded-xl border p-3 space-y-2 text-xs"
                style={{
                  borderColor: "var(--hebb-amber)",
                  backgroundColor: "var(--hebb-surface-recessed)",
                }}
              >
                <p style={{ color: "var(--hebb-ink)" }}>
                  Reset this day to clear?
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmingReset(false)}
                    className="flex-1 min-h-[38px] rounded-full border font-medium"
                    style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink)" }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmingReset(false);
                      onClearDay(record.logicalDate);
                      onClose();
                    }}
                    className="flex-1 min-h-[38px] rounded-full font-semibold"
                    style={{
                      backgroundColor: "var(--hebb-amber)",
                      color: "var(--hebb-surface-elevated)",
                    }}
                  >
                    Confirm reset
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
