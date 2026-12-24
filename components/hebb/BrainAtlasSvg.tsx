"use client";

import React, { useState } from "react";
import { BRAIN_REGIONS } from "@/lib/hebb/data";
import type { HabitTrack } from "@/lib/hebb/types";
import { ArrowDown } from "lucide-react";

interface BrainAtlasSvgProps {
  habit: HabitTrack;
  onOpenStudy: (studyId: string) => void;
}

export function BrainAtlasSvg({ habit, onOpenStudy }: BrainAtlasSvgProps) {
  const [selectedId, setSelectedId] = useState<string>("dlpfc");
  const baseRegion = BRAIN_REGIONS.find((r) => r.id === selectedId) || BRAIN_REGIONS[0];
  const active =
    baseRegion.id === "ventral_striatum"
      ? habit.id === "pornography"
        ? {
            ...baseRegion,
            summary:
              "Fires aggressively in anticipation of predictive cues before viewing begins. Automatic adult content filtering interrupts this loop early.",
            studyId: "gola2017",
            studyCite: "Gola et al., 2017 · PMID: 28409565",
          }
        : habit.id === "gambling"
        ? {
            ...baseRegion,
            summary:
              "Fires aggressively around odds alerts and predictive betting cues. Blocking sportsbook domains interrupts anticipation before a wager starts.",
            studyId: "gruning2023",
            studyCite: "Grüning et al., 2023 · PMID: 36795756",
          }
        : {
            ...baseRegion,
            summary:
              "Fires strongly in anticipation of environmental, social, and stress cues. Delay timers and pre-planned replacement routines interrupt craving spikes early.",
            studyId: "potenza2012",
            studyCite: "Potenza et al., 2012 · PMID: 22294257",
          }
      : baseRegion;

  return (
    <section
      className="pb-5 border-b space-y-3"
      style={{ borderColor: "var(--hebb-border)" }}
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2
          className="text-base font-semibold tracking-tight"
          style={{ fontFamily: "var(--hebb-serif)", color: "var(--hebb-ink)" }}
        >
          Brain anatomy &amp; circuits
        </h2>
        <span className="text-xs" style={{ color: "var(--hebb-ink-tertiary)" }}>
          Tap region
        </span>
      </div>

      {/* Medical-editorial mid-sagittal cross-section (cerebral cortex, corpus callosum, cerebellum, brainstem) */}
      <svg
        viewBox="0 0 340 216"
        className="w-full h-auto block select-none"
        role="group"
        aria-label="Interactive mid-sagittal brain anatomy diagram"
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
              strokeWidth="1.25"
              opacity="0.52"
            />
          </pattern>
        </defs>

        {/* Brainstem (Pons bulge + tapering Medulla) */}
        <path
          d="M 176 144 C 174 156, 172 168, 178 178 C 184 186, 186 196, 188 206 L 212 206 C 210 192, 208 180, 214 166 C 218 158, 220 150, 216 142 Z"
          fill="var(--hebb-surface-recessed)"
          stroke="var(--hebb-ink-tertiary)"
          strokeWidth="1.15"
        />
        <path
          d="M 178 158 C 184 162, 186 172, 182 178"
          fill="none"
          stroke="var(--hebb-ink-tertiary)"
          strokeWidth="0.9"
          strokeOpacity="0.45"
        />

        {/* Cerebellum tucked beneath occipital pole with delicate folia */}
        <path
          d="M 216 148 C 228 138, 260 138, 272 152 C 280 164, 272 184, 250 186 C 230 188, 216 178, 214 166 Z"
          fill="var(--hebb-surface-recessed)"
          stroke="var(--hebb-ink-tertiary)"
          strokeWidth="1.15"
        />
        <g
          fill="none"
          stroke="var(--hebb-ink-tertiary)"
          strokeWidth="0.9"
          strokeLinecap="round"
          strokeOpacity="0.45"
        >
          <path d="M 220 154 C 236 148, 256 148, 268 156" />
          <path d="M 218 162 C 236 156, 258 156, 272 164" />
          <path d="M 220 170 C 236 164, 256 164, 268 172" />
          <path d="M 226 178 C 240 174, 254 174, 262 179" />
        </g>

        {/* Outer Cerebral Cortex (frontal, parietal, occipital, and temporal contours) */}
        <path
          d="M 52 122 C 42 78, 76 34, 142 26 C 208 18, 274 44, 286 96 C 294 126, 276 150, 244 154 C 228 156, 212 150, 198 156 C 176 164, 144 166, 112 158 C 78 156, 56 142, 52 122 Z"
          fill="var(--hebb-surface-recessed)"
          stroke="var(--hebb-ink)"
          strokeWidth="1.3"
          opacity="0.94"
        />

        {/* Subtle cortical sulci radiating inward from outer gyral rim */}
        <g
          fill="none"
          stroke="var(--hebb-ink)"
          strokeWidth="1"
          strokeLinecap="round"
          strokeOpacity="0.22"
        >
          <path d="M 102 42 C 106 54, 108 62, 100 72" />
          <path d="M 138 28 C 142 42, 140 54, 134 62" />
          <path d="M 176 26 C 178 40, 174 52, 168 62" />
          <path d="M 218 38 C 212 52, 208 62, 210 74" />
          <path d="M 254 60 C 242 68, 232 76, 228 90" />
          <path d="M 278 96 C 262 98, 248 102, 236 112" />
          <path d="M 272 132 C 258 128, 244 128, 230 134" />
          <path d="M 60 88 C 72 90, 82 88, 92 84" />
        </g>

        {/* Sculpted C-shaped Corpus Callosum arch */}
        <path
          d="M 108 106 C 118 76, 168 68, 214 88 C 222 92, 224 100, 216 104 C 176 88, 134 90, 120 112 C 114 116, 106 112, 108 106 Z"
          fill="var(--hebb-surface-elevated)"
          stroke="var(--hebb-ink-tertiary)"
          strokeWidth="1.05"
          opacity="0.92"
        />

        {/* Subtle front/back orientation labels */}
        <text
          x="36"
          y="128"
          fontSize="9"
          fill="var(--hebb-ink-tertiary)"
          textAnchor="middle"
        >
          Front
        </text>
        <text
          x="306"
          y="128"
          fontSize="9"
          fill="var(--hebb-ink-tertiary)"
          textAnchor="middle"
        >
          Back
        </text>

        {/* Interactive clinical regions */}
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
                strokeWidth={isActive ? "1.9" : "0.95"}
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

      {/* Plain-English explanation + scroll-to-study jump */}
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
          <ArrowDown className="w-3.5 h-3.5" />
        </button>
      </div>
    </section>
  );
}
