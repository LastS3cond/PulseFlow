"use client";

import React, { useState } from "react";
import { BRAIN_REGIONS } from "@/lib/hebb/data";
import { ArrowUpRight } from "lucide-react";

interface BrainAtlasSvgProps {
  onOpenStudy: (studyId: string) => void;
}

export function BrainAtlasSvg({ onOpenStudy }: BrainAtlasSvgProps) {
  const [selectedId, setSelectedId] = useState<string>("dlpfc");
  const active = BRAIN_REGIONS.find((r) => r.id === selectedId) || BRAIN_REGIONS[0];

  return (
    <section
      className="pt-5 border-t space-y-3"
      style={{ borderColor: "var(--hebb-border)" }}
    >
      <div className="flex items-baseline justify-between gap-2">
        <h3
          className="text-base font-semibold tracking-tight"
          style={{ fontFamily: "var(--hebb-serif)", color: "var(--hebb-ink)" }}
        >
          What changes in the brain
        </h3>
        <span className="text-xs" style={{ color: "var(--hebb-ink-tertiary)" }}>
          Tap region
        </span>
      </div>

      {/* Clean sagittal copperplate diagram — zero boxy borders, zero raw focus rect */}
      <svg
        viewBox="0 0 320 198"
        className="w-full h-auto block select-none"
        role="group"
        aria-label="Interactive sagittal brain diagram"
      >
        <defs>
          <pattern
            id="hebb-atlas-hatch"
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(42)"
          >
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="6"
              stroke="var(--hebb-green)"
              strokeWidth="1.3"
              opacity="0.55"
            />
          </pattern>
        </defs>

        <path
          d="M 46 132 C 34 94, 58 46, 118 32 C 176 18, 248 34, 272 86 C 288 122, 268 158, 226 164 C 218 164, 210 162, 206 166 L 204 188 L 176 188 L 174 162 C 148 168, 118 168, 92 162 C 62 158, 52 146, 46 132 Z"
          fill="var(--hebb-surface-recessed)"
          stroke="var(--hebb-ink)"
          strokeWidth="1.3"
          opacity="0.92"
        />

        <path
          d="M 212 154 C 230 144, 256 146, 264 160 C 254 178, 228 180, 214 168 Z"
          fill="none"
          stroke="var(--hebb-ink-tertiary)"
          strokeWidth="1"
          strokeDasharray="2 3"
        />

        {BRAIN_REGIONS.map((region) => {
          const isActive = region.id === active.id;
          return (
            <g
              key={region.id}
              onClick={() => setSelectedId(region.id)}
              className="cursor-pointer outline-none focus:outline-none"
              style={{ outline: "none", WebkitTapHighlightColor: "transparent" }}
              role="button"
              tabIndex={0}
              aria-label={`Inspect ${region.name}`}
              aria-pressed={isActive}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedId(region.id);
                }
              }}
            >
              <path
                d={region.pathD}
                fill={isActive ? "url(#hebb-atlas-hatch)" : "var(--hebb-surface-elevated)"}
                stroke={isActive ? "var(--hebb-green)" : "var(--hebb-ink-tertiary)"}
                strokeWidth={isActive ? "2" : "0.9"}
                style={{ outline: "none" }}
                opacity={isActive ? 1 : 0.72}
              />
            </g>
          );
        })}
      </svg>

      {/* Accessible 12px region switcher pills */}
      <div className="flex flex-wrap gap-1.5">
        {BRAIN_REGIONS.map((region) => {
          const isActive = region.id === active.id;
          return (
            <button
              key={region.id}
              type="button"
              onClick={() => setSelectedId(region.id)}
              className="min-h-[34px] px-3 py-1 rounded-full text-xs font-medium border transition-colors"
              style={{
                borderColor: isActive ? "var(--hebb-green)" : "var(--hebb-border)",
                backgroundColor: isActive ? "var(--hebb-green)" : "transparent",
                color: isActive ? "var(--hebb-surface-elevated)" : "var(--hebb-ink-secondary)",
              }}
            >
              {region.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Plain-English explanation */}
      <div className="space-y-1.5 pt-1">
        <div className="text-sm font-semibold" style={{ color: "var(--hebb-ink)" }}>
          {active.name}
        </div>
        <p className="text-xs leading-relaxed" style={{ color: "var(--hebb-ink-secondary)" }}>
          {active.summary}
        </p>
        <button
          type="button"
          onClick={() => onOpenStudy(active.studyId)}
          className="inline-flex items-center gap-1 text-xs font-medium underline underline-offset-2 pt-0.5"
          style={{ color: "var(--hebb-slate)" }}
        >
          <span>{active.studyCite}</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </section>
  );
}
