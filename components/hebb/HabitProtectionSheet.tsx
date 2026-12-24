"use client";

import React, { useState } from "react";
import { TOP_35_GAMBLING_DOMAINS } from "@/lib/hebb/data";
import type { HabitTrack } from "@/lib/hebb/types";
import {
  ChevronDown,
  Clock,
  Eye,
  Lock,
  Minus,
  Plus,
  ShieldCheck,
  Unlock,
  X,
} from "lucide-react";

export interface HabitProtectionConfig {
  adultFilterOn: boolean;
  gamblingPackOn: boolean;
  bedtimeLockOn: boolean;
  strictLockHours: number | null;
  customDomains: string[];
  dailyUnitCap: number;
  delayOrReminderOn: boolean;
  replacementCue: string;
}

interface HabitProtectionSheetProps {
  open: boolean;
  habit: HabitTrack;
  config: HabitProtectionConfig;
  isPlus: boolean;
  onUpdateConfig: (next: HabitProtectionConfig, toastMsg?: string) => void;
  onPreviewShield: () => void;
  onClose: () => void;
}

export function HabitProtectionSheet({
  open,
  habit,
  config,
  isPlus,
  onUpdateConfig,
  onPreviewShield,
  onClose,
}: HabitProtectionSheetProps) {
  const [showGamblingList, setShowGamblingList] = useState(false);
  const [newDomain, setNewDomain] = useState("");
  const [confirmingLock, setConfirmingLock] = useState(false);

  if (!open) return null;

  const isPorn = habit.id === "pornography";
  const isGambling = habit.id === "gambling";
  const isAlcohol = habit.id === "alcohol";
  const isBehavioral = habit.domain === "behavioral";
  const locked = Boolean(config.strictLockHours);

  const handleClose = () => {
    setConfirmingLock(false);
    onClose();
  };

  const sheetTitle = isPorn
    ? "Pornography shield"
    : isGambling
    ? "Gambling shield"
    : isAlcohol
    ? "Alcohol safeguards"
    : "Nicotine safeguards";

  const addDomain = () => {
    const clean = newDomain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .split("/")[0];
    if (!clean || !clean.includes(".")) return;
    if (!isPlus && config.customDomains.length >= 10) {
      onUpdateConfig(config, "Free plan includes 10 custom sites");
      return;
    }
    if (!config.customDomains.includes(clean)) {
      onUpdateConfig(
        { ...config, customDomains: [...config.customDomains, clean] },
        `Blocked ${clean}`
      );
    }
    setNewDomain("");
  };

  const removeDomain = (domain: string) => {
    onUpdateConfig(
      {
        ...config,
        customDomains: config.customDomains.filter((d) => d !== domain),
      },
      `Removed ${domain}`
    );
  };

  const replacementOptions = isAlcohol
    ? ["Sparkling water + lime", "Short evening walk", "Herbal tea ritual", "Call a friend"]
    : ["30s cold face rinse", "Brisk 3-minute stairs", "Sugar-free mint + water", "Box breathing"];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center p-0 sm:p-4"
      style={{ backgroundColor: "rgba(10, 14, 18, 0.56)" }}
      onClick={handleClose}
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
        aria-label={sheetTitle}
      >
        <div
          className="flex items-center justify-between px-5 pt-4 pb-3 border-b shrink-0"
          style={{ borderColor: "var(--hebb-border)" }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: "var(--hebb-green)" }} />
            <h2
              className="text-lg font-semibold tracking-tight truncate"
              style={{ fontFamily: "var(--hebb-serif)" }}
            >
              {sheetTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="w-9 h-9 rounded-full border flex items-center justify-center shrink-0"
            style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink-secondary)" }}
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 pb-7 space-y-5">
          {locked && (
            <div
              className="p-3 rounded-xl border flex items-center justify-between text-xs"
              style={{
                borderColor: "var(--hebb-amber)",
                backgroundColor: "var(--hebb-surface-recessed)",
                color: "var(--hebb-amber)",
              }}
            >
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Lock className="w-3.5 h-3.5" />
                Locked for {config.strictLockHours}h (settings protected)
              </span>
              <button
                type="button"
                onClick={() =>
                  onUpdateConfig({ ...config, strictLockHours: null }, "Demo lock cleared")
                }
                className="underline underline-offset-2 font-semibold"
              >
                Unlock
              </button>
            </div>
          )}

          {/* ============ BEHAVIORAL: PORNOGRAPHY OR GAMBLING (STRICTLY SCOPED!) ============ */}
          {isBehavioral && (
            <>
              <div
                className="divide-y border-y"
                style={{ borderColor: "var(--hebb-border)" }}
              >
                {isPorn && (
                  <div className="py-3.5 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium">Automatic adult filter</div>
                      <div className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                        Free · Apple Screen Time content filtering
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() =>
                        onUpdateConfig({ ...config, adultFilterOn: !config.adultFilterOn })
                      }
                      className="min-h-[36px] px-3.5 rounded-full text-xs font-medium border disabled:opacity-45"
                      style={{
                        borderColor: config.adultFilterOn
                          ? "var(--hebb-green)"
                          : "var(--hebb-border)",
                        color: config.adultFilterOn
                          ? "var(--hebb-green)"
                          : "var(--hebb-ink-secondary)",
                      }}
                    >
                      {config.adultFilterOn ? "On" : "Off"}
                    </button>
                  </div>
                )}

                {isGambling && (
                  <div className="py-3.5 space-y-2.5" style={{ borderColor: "var(--hebb-border)" }}>
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-medium">Top 35 gambling sites</div>
                        <button
                          type="button"
                          onClick={() => setShowGamblingList((v) => !v)}
                          className="inline-flex items-center gap-1 text-xs underline underline-offset-2"
                          style={{ color: "var(--hebb-slate)" }}
                        >
                          <span>{showGamblingList ? "Hide list" : "View all 35 domains"}</span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform ${
                              showGamblingList ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                      </div>
                      <button
                        type="button"
                        disabled={locked}
                        onClick={() =>
                          onUpdateConfig({ ...config, gamblingPackOn: !config.gamblingPackOn })
                        }
                        className="min-h-[36px] px-3.5 rounded-full text-xs font-medium border disabled:opacity-45"
                        style={{
                          borderColor: config.gamblingPackOn
                            ? "var(--hebb-green)"
                            : "var(--hebb-border)",
                          color: config.gamblingPackOn
                            ? "var(--hebb-green)"
                            : "var(--hebb-ink-secondary)",
                        }}
                      >
                        {config.gamblingPackOn ? "On" : "Off"}
                      </button>
                    </div>
                    {showGamblingList && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {TOP_35_GAMBLING_DOMAINS.map((d) => (
                          <span
                            key={d}
                            className="px-2.5 py-1 rounded-full text-xs"
                            style={{
                              backgroundColor: "var(--hebb-surface-recessed)",
                              color: "var(--hebb-ink-secondary)",
                            }}
                          >
                            {d}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div
                  className="py-3.5 flex items-center justify-between gap-3"
                  style={{ borderColor: "var(--hebb-border)" }}
                >
                  <div>
                    <div className="text-sm font-medium">
                      {isGambling ? "Game-day & night lockout" : "Bedtime lockout"}
                    </div>
                    <div className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                      {isGambling
                        ? "11:00 PM – 6:00 AM nightly + weekend evenings"
                        : "11:00 PM – 6:00 AM nightly"}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() =>
                      onUpdateConfig({ ...config, bedtimeLockOn: !config.bedtimeLockOn })
                    }
                    className="min-h-[36px] px-3.5 rounded-full text-xs font-medium border disabled:opacity-45"
                    style={{
                      borderColor: config.bedtimeLockOn
                        ? "var(--hebb-green)"
                        : "var(--hebb-border)",
                      color: config.bedtimeLockOn
                        ? "var(--hebb-green)"
                        : "var(--hebb-ink-secondary)",
                    }}
                  >
                    {config.bedtimeLockOn ? "Armed" : "Off"}
                  </button>
                </div>

                <div
                  className="py-3.5 space-y-2.5"
                  style={{ borderColor: "var(--hebb-border)" }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium">Strict lock-in</div>
                      <div className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                        Prevents turning filters off early
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (locked) {
                          setConfirmingLock(false);
                          onUpdateConfig({ ...config, strictLockHours: null }, "Lock turned off");
                        } else {
                          setConfirmingLock(true);
                        }
                      }}
                      className="min-h-[36px] px-3.5 rounded-full text-xs font-medium border inline-flex items-center gap-1.5"
                      style={{
                        borderColor: locked ? "var(--hebb-amber)" : "var(--hebb-border)",
                        color: locked ? "var(--hebb-amber)" : "var(--hebb-ink)",
                      }}
                    >
                      {locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                      <span>{locked ? "Locked 24h" : "Lock 24h"}</span>
                    </button>
                  </div>
                  {confirmingLock && !locked && (
                    <div
                      className="rounded-xl border p-3 space-y-2 text-xs"
                      style={{
                        borderColor: "var(--hebb-amber)",
                        backgroundColor: "var(--hebb-surface-recessed)",
                      }}
                    >
                      <p className="leading-relaxed" style={{ color: "var(--hebb-ink)" }}>
                        For the next 24 hours you won&apos;t be able to turn filters off or remove blocked sites.
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmingLock(false)}
                          className="flex-1 min-h-[38px] rounded-full border font-medium"
                          style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink)" }}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmingLock(false);
                            onUpdateConfig({ ...config, strictLockHours: 24 }, "24h lock active (demo)");
                          }}
                          className="flex-1 min-h-[38px] rounded-full font-semibold"
                          style={{
                            backgroundColor: "var(--hebb-amber)",
                            color: "var(--hebb-surface-elevated)",
                          }}
                        >
                          Confirm 24h lock
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Isolated per-habit custom domains */}
              <div className="space-y-2.5">
                <div
                  className="flex items-center justify-between text-xs"
                  style={{ color: "var(--hebb-ink-secondary)" }}
                >
                  <span>{habit.name} blocked sites</span>
                  <span className="tabular-nums">
                    {config.customDomains.length} / {isPlus ? "∞" : "10 free"}
                  </span>
                </div>
                <div className="flex gap-2">
                  <input
                    value={newDomain}
                    onChange={(e) => setNewDomain(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") addDomain();
                    }}
                    placeholder={isGambling ? "add-sportsbook.com" : "add-site.com"}
                    className="flex-1 min-h-[42px] px-3.5 rounded-full border text-xs focus:outline-none"
                    style={{
                      borderColor: "var(--hebb-border)",
                      backgroundColor: "var(--hebb-surface-recessed)",
                      color: "var(--hebb-ink)",
                    }}
                  />
                  <button
                    type="button"
                    onClick={addDomain}
                    className="min-h-[42px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1"
                    style={{
                      backgroundColor: "var(--hebb-ink)",
                      color: "var(--hebb-surface-elevated)",
                    }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {config.customDomains.map((d) => (
                    <span
                      key={d}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs"
                      style={{ backgroundColor: "var(--hebb-surface-recessed)" }}
                    >
                      {d}
                      {!locked && (
                        <button
                          type="button"
                          onClick={() => removeDomain(d)}
                          className="opacity-70 hover:opacity-100"
                          aria-label={`Remove ${d}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPreviewShield();
                }}
                className="w-full min-h-[44px] rounded-full border text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                style={{ borderColor: "var(--hebb-slate)", color: "var(--hebb-slate)" }}
              >
                <Eye className="w-4 h-4" />
                <span>Preview iOS Shield overlay</span>
              </button>

              <div
                className="pt-3 border-t divide-y"
                style={{ borderColor: "var(--hebb-border)" }}
              >
                <div className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="text-sm font-medium">Encrypted DNS</div>
                    <div style={{ color: "var(--hebb-ink-secondary)" }}>
                      Blocks across private browsers &amp; desktop
                    </div>
                  </div>
                  <span style={{ color: isPlus ? "var(--hebb-green)" : "var(--hebb-ink-tertiary)" }}>
                    {isPlus ? "Included" : "Plus"}
                  </span>
                </div>
                <div
                  className="py-2.5 flex items-center justify-between text-xs"
                  style={{ borderColor: "var(--hebb-border)" }}
                >
                  <div>
                    <div className="text-sm font-medium">Partner unlock</div>
                    <div style={{ color: "var(--hebb-ink-secondary)" }}>
                      Trusted email confirm · 48h safety release
                    </div>
                  </div>
                  <span style={{ color: isPlus ? "var(--hebb-green)" : "var(--hebb-ink-tertiary)" }}>
                    {isPlus ? "Included" : "Plus"}
                  </span>
                </div>
              </div>
            </>
          )}

          {/* ============ SUBSTANCE: ALCOHOL OR NICOTINE SAFEGUARDS (NO WEB BLOCKER!) ============ */}
          {!isBehavioral && (
            <div className="space-y-4">
              <div
                className="divide-y border-y"
                style={{ borderColor: "var(--hebb-border)" }}
              >
                <div className="py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium">
                      {isAlcohol ? "Daily drink limit" : "Daily taper limit"}
                    </div>
                    <div className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                      Alerts softly before crossing your target
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-2 tabular-nums">
                    <button
                      type="button"
                      disabled={locked || config.dailyUnitCap <= 1}
                      onClick={() =>
                        onUpdateConfig({
                          ...config,
                          dailyUnitCap: Math.max(1, config.dailyUnitCap - 1),
                        })
                      }
                      className="w-8 h-8 rounded-full border flex items-center justify-center disabled:opacity-40"
                      style={{ borderColor: "var(--hebb-border)" }}
                      aria-label="Decrease limit"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-xs font-semibold min-w-[60px] text-center">
                      {config.dailyUnitCap} {habit.unitLabel || "units"}
                    </span>
                    <button
                      type="button"
                      disabled={locked || config.dailyUnitCap >= (isAlcohol ? 6 : 12)}
                      onClick={() =>
                        onUpdateConfig({
                          ...config,
                          dailyUnitCap: Math.min(isAlcohol ? 6 : 12, config.dailyUnitCap + 1),
                        })
                      }
                      className="w-8 h-8 rounded-full border flex items-center justify-center disabled:opacity-40"
                      style={{ borderColor: "var(--hebb-border)" }}
                      aria-label="Increase limit"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div
                  className="py-3.5 flex items-center justify-between gap-3"
                  style={{ borderColor: "var(--hebb-border)" }}
                >
                  <div>
                    <div className="text-sm font-medium inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" style={{ color: "var(--hebb-slate)" }} />
                      {isAlcohol ? "Evening pause reminder" : "Morning delay window"}
                    </div>
                    <div className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                      {isAlcohol
                        ? "Quiet check-in at 6:00 PM"
                        : "Hold first pouch +60 min after wake"}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() =>
                      onUpdateConfig({
                        ...config,
                        delayOrReminderOn: !config.delayOrReminderOn,
                      })
                    }
                    className="min-h-[36px] px-3.5 rounded-full text-xs font-medium border disabled:opacity-45"
                    style={{
                      borderColor: config.delayOrReminderOn
                        ? "var(--hebb-green)"
                        : "var(--hebb-border)",
                      color: config.delayOrReminderOn
                        ? "var(--hebb-green)"
                        : "var(--hebb-ink-secondary)",
                    }}
                  >
                    {config.delayOrReminderOn ? "On" : "Off"}
                  </button>
                </div>

                <div
                  className="py-3.5 space-y-2.5"
                  style={{ borderColor: "var(--hebb-border)" }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium">
                        {isAlcohol ? "Alcohol-free commitment" : "Nicotine-free commitment"}
                      </div>
                      <div className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                        Locks target to 0 for the next 24 hours
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (locked) {
                          setConfirmingLock(false);
                          onUpdateConfig({ ...config, strictLockHours: null }, "Commitment cleared");
                        } else {
                          setConfirmingLock(true);
                        }
                      }}
                      className="min-h-[36px] px-3.5 rounded-full text-xs font-medium border"
                      style={{
                        borderColor: locked ? "var(--hebb-amber)" : "var(--hebb-border)",
                        color: locked ? "var(--hebb-amber)" : "var(--hebb-ink)",
                      }}
                    >
                      {locked ? "Locked 24h" : "Commit 24h"}
                    </button>
                  </div>
                  {confirmingLock && !locked && (
                    <div
                      className="rounded-xl border p-3 space-y-2 text-xs"
                      style={{
                        borderColor: "var(--hebb-amber)",
                        backgroundColor: "var(--hebb-surface-recessed)",
                      }}
                    >
                      <p className="leading-relaxed" style={{ color: "var(--hebb-ink)" }}>
                        Lock your daily target to 0 for the next 24 hours?
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmingLock(false)}
                          className="flex-1 min-h-[38px] rounded-full border font-medium"
                          style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink)" }}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmingLock(false);
                            onUpdateConfig({ ...config, strictLockHours: 24 }, "24h commitment active");
                          }}
                          className="flex-1 min-h-[38px] rounded-full font-semibold"
                          style={{
                            backgroundColor: "var(--hebb-amber)",
                            color: "var(--hebb-surface-elevated)",
                          }}
                        >
                          Confirm 24h lock
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium" style={{ color: "var(--hebb-ink-secondary)" }}>
                  Default replacement routine
                </span>
                <select
                  value={config.replacementCue}
                  onChange={(e) =>
                    onUpdateConfig(
                      { ...config, replacementCue: e.target.value },
                      "Replacement updated"
                    )
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl border text-xs focus:outline-none"
                  style={{
                    borderColor: "var(--hebb-border)",
                    backgroundColor: "var(--hebb-surface-recessed)",
                    color: "var(--hebb-ink)",
                  }}
                >
                  {replacementOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </label>

              <p className="text-xs leading-relaxed" style={{ color: "var(--hebb-ink-tertiary)" }}>
                Website blocking stays off for physical substances so every safeguard matches real-world cues.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
