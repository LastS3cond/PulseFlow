"use client";

import React, { useState } from "react";
import { FREE_MAX_CUSTOM_DOMAINS, TOP_35_GAMBLING_DOMAINS } from "@/lib/hebb/data";
import type { HabitTrack } from "@/lib/hebb/types";
import {
  ChevronDown,
  Clock,
  Lock,
  Minus,
  Plus,
  ShieldCheck,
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
  onPreviewShield?: () => void;
  onClose: () => void;
}

function ToggleSwitch({
  checked,
  disabled,
  label,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  label: string;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors disabled:opacity-45 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/60"
      style={{
        backgroundColor: checked ? "var(--hebb-green)" : "var(--hebb-surface-recessed)",
        borderColor: checked ? "var(--hebb-green)" : "var(--hebb-border)",
      }}
    >
      <span
        className="inline-block h-4 w-4 rounded-full shadow-sm transition-transform"
        style={{
          backgroundColor: checked ? "var(--hebb-surface-elevated)" : "var(--hebb-ink-tertiary)",
          transform: checked ? "translateX(22px)" : "translateX(3px)",
        }}
      />
    </button>
  );
}

export function HabitProtectionSheet({
  open,
  habit,
  config,
  isPlus,
  onUpdateConfig,
  onClose,
}: HabitProtectionSheetProps) {
  const [showGamblingList, setShowGamblingList] = useState(false);
  const [newDomain, setNewDomain] = useState("");
  const [lockHoursChoice, setLockHoursChoice] = useState<number>(24);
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
    if (!isPlus && config.customDomains.length >= FREE_MAX_CUSTOM_DOMAINS) {
      onUpdateConfig(config, `Free plan includes ${FREE_MAX_CUSTOM_DOMAINS} custom sites`);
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

  const durationLabel = (h: number) =>
    h === 168 ? "7 days" : `${h} hours`;

  const replacementOptions = isAlcohol
    ? ["Sparkling water + lime", "Short evening walk", "Herbal tea ritual", "Call a friend"]
    : ["30s cold face rinse", "Brisk 3-minute stairs", "Sugar-free mint + water", "Box breathing"];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center p-0 sm:p-4"
      style={{ backgroundColor: "rgba(12, 11, 9, 0.62)" }}
      onClick={handleClose}
    >
      <div
        className="w-full max-w-[412px] max-h-[84dvh] flex flex-col rounded-t-2xl sm:rounded-xl border overflow-hidden"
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
          className="flex items-center justify-between px-5 py-3.5 border-b shrink-0"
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
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/5 shrink-0"
            style={{ color: "var(--hebb-ink-secondary)" }}
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 pb-6 space-y-5">
          {locked && (
            <div
              className="p-3 rounded-lg border flex items-center justify-between text-xs gap-2"
              style={{
                borderColor: "var(--hebb-amber)",
                backgroundColor: "var(--hebb-surface-recessed)",
                color: "var(--hebb-amber)",
              }}
            >
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                Locked for {durationLabel(config.strictLockHours || 24)}
              </span>
              <button
                type="button"
                onClick={() =>
                  onUpdateConfig({ ...config, strictLockHours: null }, "Lock cleared")
                }
                className="underline underline-offset-2 font-semibold shrink-0"
              >
                Unlock
              </button>
            </div>
          )}

          {/* ============ BEHAVIORAL: PORNOGRAPHY OR GAMBLING ============ */}
          {isBehavioral && (
            <>
              <div
                className="divide-y border-y"
                style={{ borderColor: "var(--hebb-border)" }}
              >
                {isPorn && (
                  <div className="py-3.5 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium">Adult content filter</div>
                      <div className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                        Free · Apple Screen Time
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={config.adultFilterOn}
                      disabled={locked}
                      label="Adult content filter"
                      onChange={() =>
                        onUpdateConfig({ ...config, adultFilterOn: !config.adultFilterOn })
                      }
                    />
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
                          <span>{showGamblingList ? "Hide domains" : "View 35 domains"}</span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform ${
                              showGamblingList ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                      </div>
                      <ToggleSwitch
                        checked={config.gamblingPackOn}
                        disabled={locked}
                        label="Top 35 gambling sites"
                        onChange={() =>
                          onUpdateConfig({ ...config, gamblingPackOn: !config.gamblingPackOn })
                        }
                      />
                    </div>
                    {showGamblingList && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {TOP_35_GAMBLING_DOMAINS.map((d) => (
                          <span
                            key={d}
                            className="px-2 py-0.5 rounded-md border text-[11px]"
                            style={{
                              borderColor: "var(--hebb-border)",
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
                      {isGambling ? "Game-day lockout" : "Bedtime lockout"}
                    </div>
                    <div className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                      {isGambling ? "11 PM – 6 AM + weekends" : "11 PM – 6 AM nightly"}
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={config.bedtimeLockOn}
                    disabled={locked}
                    label={isGambling ? "Game-day lockout" : "Bedtime lockout"}
                    onChange={() =>
                      onUpdateConfig({ ...config, bedtimeLockOn: !config.bedtimeLockOn })
                    }
                  />
                </div>

                {/* Strict Lock with Duration Select */}
                <div
                  className="py-3.5 space-y-2.5"
                  style={{ borderColor: "var(--hebb-border)" }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium">Strict lock-in</div>
                      <div className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                        Blocks turning filters off early
                      </div>
                    </div>
                    {!locked && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <select
                          aria-label="Lock duration"
                          value={lockHoursChoice}
                          onChange={(e) => setLockHoursChoice(Number(e.target.value))}
                          className="min-h-[34px] rounded-lg border px-2 text-xs focus:outline-none"
                          style={{
                            borderColor: "var(--hebb-border)",
                            backgroundColor: "var(--hebb-surface-recessed)",
                            color: "var(--hebb-ink)",
                          }}
                        >
                          <option value={12}>12 hours</option>
                          <option value={24}>24 hours</option>
                          <option value={48} disabled={!isPlus}>
                            {isPlus ? "48 hours" : "48 hours (Plus)"}
                          </option>
                          <option value={168} disabled={!isPlus}>
                            {isPlus ? "7 days" : "7 days (Plus)"}
                          </option>
                        </select>
                        <button
                          type="button"
                          onClick={() => setConfirmingLock(true)}
                          className="min-h-[34px] px-3 rounded-lg border text-xs font-semibold"
                          style={{
                            borderColor: "var(--hebb-amber)",
                            color: "var(--hebb-amber)",
                          }}
                        >
                          Lock
                        </button>
                      </div>
                    )}
                  </div>

                  {confirmingLock && !locked && (
                    <div
                      className="rounded-lg border p-3 space-y-2 text-xs"
                      style={{
                        borderColor: "var(--hebb-amber)",
                        backgroundColor: "var(--hebb-surface-recessed)",
                      }}
                    >
                      <p className="leading-snug" style={{ color: "var(--hebb-ink)" }}>
                        Lock filters for <strong>{durationLabel(lockHoursChoice)}</strong>? Changes stay disabled until then.
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmingLock(false)}
                          className="flex-1 min-h-[36px] rounded-lg border font-medium"
                          style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink)" }}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmingLock(false);
                            onUpdateConfig(
                              { ...config, strictLockHours: lockHoursChoice },
                              `${durationLabel(lockHoursChoice)} lock active`
                            );
                          }}
                          className="flex-1 min-h-[36px] rounded-lg font-semibold"
                          style={{
                            backgroundColor: "var(--hebb-amber)",
                            color: "var(--hebb-surface-elevated)",
                          }}
                        >
                          Confirm lock
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Custom domains */}
              <div className="space-y-2">
                <div
                  className="flex items-center justify-between text-xs"
                  style={{ color: "var(--hebb-ink-secondary)" }}
                >
                  <span>Blocked sites</span>
                  <span className="tabular-nums">
                    {config.customDomains.length} / {isPlus ? "∞" : `${FREE_MAX_CUSTOM_DOMAINS} free`}
                  </span>
                </div>
                <div className="flex gap-2">
                  <input
                    value={newDomain}
                    onChange={(e) => setNewDomain(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") addDomain();
                    }}
                    placeholder={isGambling ? "sportsbook.com" : "example.com"}
                    className="flex-1 min-h-[38px] px-3 rounded-lg border text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600/50"
                    style={{
                      borderColor: "var(--hebb-border)",
                      backgroundColor: "var(--hebb-surface-recessed)",
                      color: "var(--hebb-ink)",
                    }}
                  />
                  <button
                    type="button"
                    onClick={addDomain}
                    className="min-h-[38px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                    style={{
                      backgroundColor: "var(--hebb-ink)",
                      color: "var(--hebb-surface-elevated)",
                    }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </div>
                {config.customDomains.length > 0 && (
                  <div
                    className="divide-y rounded-lg border overflow-hidden"
                    style={{ borderColor: "var(--hebb-border)" }}
                  >
                    {config.customDomains.map((d) => (
                      <div
                        key={d}
                        className="px-3 py-2 flex items-center justify-between text-xs"
                        style={{ borderColor: "var(--hebb-border)" }}
                      >
                        <span className="truncate font-mono text-[11px]">{d}</span>
                        {!locked && (
                          <button
                            type="button"
                            onClick={() => removeDomain(d)}
                            className="p-1 rounded hover:bg-black/5 opacity-70 hover:opacity-100"
                            aria-label={`Remove ${d}`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div
                className="rounded-lg border px-3 py-2.5 text-xs leading-relaxed"
                style={{
                  borderColor: "var(--hebb-border)",
                  backgroundColor: "var(--hebb-surface-recessed)",
                  color: "var(--hebb-ink-secondary)",
                }}
              >
                Native iOS Safari &amp; app blocking activates in the iOS v1 app (in development). Your list and lock preferences save now.
              </div>

              <div
                className="pt-2 border-t divide-y"
                style={{ borderColor: "var(--hebb-border)" }}
              >
                <div className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="text-sm font-medium">Encrypted DNS</div>
                    <div style={{ color: "var(--hebb-ink-secondary)" }}>
                      Incognito &amp; desktop filtering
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
                      48h safety cooldown included
                    </div>
                  </div>
                  <span style={{ color: isPlus ? "var(--hebb-green)" : "var(--hebb-ink-tertiary)" }}>
                    {isPlus ? "Included" : "Plus"}
                  </span>
                </div>
              </div>
            </>
          )}

          {/* ============ SUBSTANCE: ALCOHOL OR NICOTINE ============ */}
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
                      Soft alert before limit
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-1.5 tabular-nums">
                    <button
                      type="button"
                      disabled={locked || config.dailyUnitCap <= 1}
                      onClick={() =>
                        onUpdateConfig({
                          ...config,
                          dailyUnitCap: Math.max(1, config.dailyUnitCap - 1),
                        })
                      }
                      className="w-8 h-8 rounded-lg border flex items-center justify-center disabled:opacity-40"
                      style={{ borderColor: "var(--hebb-border)" }}
                      aria-label="Decrease limit"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-xs font-semibold min-w-[58px] text-center">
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
                      className="w-8 h-8 rounded-lg border flex items-center justify-center disabled:opacity-40"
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
                      {isAlcohol ? "Evening pause" : "Morning delay"}
                    </div>
                    <div className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                      {isAlcohol ? "Check-in at 6:00 PM" : "First pouch +60m after wake"}
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={config.delayOrReminderOn}
                    disabled={locked}
                    label={isAlcohol ? "Evening pause" : "Morning delay"}
                    onChange={() =>
                      onUpdateConfig({
                        ...config,
                        delayOrReminderOn: !config.delayOrReminderOn,
                      })
                    }
                  />
                </div>

                <div
                  className="py-3.5 space-y-2.5"
                  style={{ borderColor: "var(--hebb-border)" }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium">Zero-target lock</div>
                      <div className="text-xs" style={{ color: "var(--hebb-ink-secondary)" }}>
                        Sets daily limit to 0
                      </div>
                    </div>
                    {!locked && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <select
                          aria-label="Commitment duration"
                          value={lockHoursChoice}
                          onChange={(e) => setLockHoursChoice(Number(e.target.value))}
                          className="min-h-[34px] rounded-lg border px-2 text-xs focus:outline-none"
                          style={{
                            borderColor: "var(--hebb-border)",
                            backgroundColor: "var(--hebb-surface-recessed)",
                            color: "var(--hebb-ink)",
                          }}
                        >
                          <option value={12}>12 hours</option>
                          <option value={24}>24 hours</option>
                          <option value={48}>48 hours</option>
                          <option value={168}>7 days</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => setConfirmingLock(true)}
                          className="min-h-[34px] px-3 rounded-lg border text-xs font-semibold"
                          style={{
                            borderColor: "var(--hebb-amber)",
                            color: "var(--hebb-amber)",
                          }}
                        >
                          Lock
                        </button>
                      </div>
                    )}
                  </div>
                  {confirmingLock && !locked && (
                    <div
                      className="rounded-lg border p-3 space-y-2 text-xs"
                      style={{
                        borderColor: "var(--hebb-amber)",
                        backgroundColor: "var(--hebb-surface-recessed)",
                      }}
                    >
                      <p className="leading-snug" style={{ color: "var(--hebb-ink)" }}>
                        Commit to 0 target for{" "}
                        <strong>{durationLabel(lockHoursChoice)}</strong>?
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmingLock(false)}
                          className="flex-1 min-h-[36px] rounded-lg border font-medium"
                          style={{ borderColor: "var(--hebb-border)", color: "var(--hebb-ink)" }}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmingLock(false);
                            onUpdateConfig(
                              { ...config, strictLockHours: lockHoursChoice },
                              `${durationLabel(lockHoursChoice)} commitment active`
                            );
                          }}
                          className="flex-1 min-h-[36px] rounded-lg font-semibold"
                          style={{
                            backgroundColor: "var(--hebb-amber)",
                            color: "var(--hebb-surface-elevated)",
                          }}
                        >
                          Confirm lock
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium" style={{ color: "var(--hebb-ink-secondary)" }}>
                  Replacement routine
                </span>
                <select
                  value={config.replacementCue}
                  onChange={(e) =>
                    onUpdateConfig(
                      { ...config, replacementCue: e.target.value },
                      "Replacement updated"
                    )
                  }
                  className="w-full min-h-[40px] px-3 rounded-lg border text-xs focus:outline-none"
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

              <p className="text-xs" style={{ color: "var(--hebb-ink-tertiary)" }}>
                Web blocking stays off for substances.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
