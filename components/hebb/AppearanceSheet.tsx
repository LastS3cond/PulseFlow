"use client";

import React from "react";
import { ARTWORK_STYLES } from "@/lib/hebb/data";
import type { ArtworkStyle, ThemePreference } from "@/lib/hebb/types";
import { X } from "lucide-react";

interface AppearanceSheetProps {
  open: boolean;
  isPlus?: boolean;
  themePref: ThemePreference;
  artwork: ArtworkStyle;
  onChangeTheme: (pref: ThemePreference) => void;
  onChangeArtwork: (art: ArtworkStyle) => void;
  onClose: () => void;
}

export function AppearanceSheet({
  open,
  isPlus = false,
  themePref,
  artwork,
  onChangeTheme,
  onChangeArtwork,
  onClose,
}: AppearanceSheetProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center p-0 sm:p-4"
      style={{ backgroundColor: "rgba(12, 11, 9, 0.62)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[412px] rounded-t-2xl sm:rounded-xl border overflow-hidden"
        style={{
          backgroundColor: "var(--hebb-surface-elevated)",
          borderColor: "var(--hebb-border)",
          color: "var(--hebb-ink)",
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Appearance settings"
      >
        <div
          className="flex items-center justify-between px-5 py-3.5 border-b"
          style={{ borderColor: "var(--hebb-border)" }}
        >
          <h2
            className="text-lg font-semibold tracking-tight leading-tight"
            style={{ fontFamily: "var(--hebb-serif)" }}
          >
            Appearance
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/60"
            style={{ color: "var(--hebb-ink-secondary)" }}
            aria-label="Close appearance settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-4 space-y-4">
          <div className="space-y-1.5">
            <div className="text-xs font-medium" style={{ color: "var(--hebb-ink-secondary)" }}>
              Theme
            </div>
            <div
              className="grid grid-cols-3 p-0.5 rounded-lg border text-xs"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-surface-recessed)",
              }}
              role="group"
              aria-label="Theme preference"
            >
              {(
                [
                  ["system", "System"],
                  ["light", "Light"],
                  ["dark", "Dark"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={themePref === id}
                  onClick={() => onChangeTheme(id)}
                  className="min-h-[34px] rounded-md font-medium transition-colors"
                  style={{
                    backgroundColor:
                      themePref === id ? "var(--hebb-surface-elevated)" : "transparent",
                    color: themePref === id ? "var(--hebb-ink)" : "var(--hebb-ink-secondary)",
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <fieldset className="space-y-1.5">
            <legend className="text-xs font-medium" style={{ color: "var(--hebb-ink-secondary)" }}>
              Scene
            </legend>
            <div
              className="divide-y rounded-lg border overflow-hidden"
              style={{
                borderColor: "var(--hebb-border)",
                backgroundColor: "var(--hebb-surface-elevated)",
              }}
            >
              {ARTWORK_STYLES.map((item) => {
                const locked = !isPlus && item.tier === "Plus";
                const active = item.id === artwork && !locked;
                return (
                  <label
                    key={item.id}
                    className={`flex items-center gap-3 px-3.5 py-2.5 select-none ${
                      locked ? "opacity-65 cursor-not-allowed" : "cursor-pointer"
                    }`}
                    style={{
                      borderColor: "var(--hebb-border)",
                      backgroundColor: active ? "var(--hebb-surface-recessed)" : "transparent",
                    }}
                  >
                    <input
                      type="radio"
                      name="sheet-scene"
                      value={item.id}
                      checked={active}
                      disabled={locked}
                      onChange={() => {
                        if (!locked) onChangeArtwork(item.id);
                      }}
                      className="w-4 h-4 shrink-0 accent-emerald-700"
                    />
                    <span className="flex-1 min-w-0">
                      <span className="flex items-center justify-between gap-2">
                        <span className="block text-sm font-medium leading-tight">{item.name}</span>
                        {locked && (
                          <span
                            className="px-1.5 py-0.5 rounded border text-[10px] font-medium shrink-0"
                            style={{
                              borderColor: "var(--hebb-border)",
                              color: "var(--hebb-ink-tertiary)",
                            }}
                          >
                            Plus
                          </span>
                        )}
                      </span>
                      <span
                        className="block text-xs leading-snug mt-0.5"
                        style={{ color: "var(--hebb-ink-secondary)" }}
                      >
                        {locked ? "Included in Hebb Plus" : item.desc}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </div>

        <div
          className="px-5 py-3.5 border-t"
          style={{
            borderColor: "var(--hebb-border)",
            backgroundColor: "var(--hebb-surface-elevated)",
          }}
        >
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[42px] rounded-lg font-semibold text-sm"
            style={{
              backgroundColor: "var(--hebb-green)",
              color: "var(--hebb-surface-elevated)",
            }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
