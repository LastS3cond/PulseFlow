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
              "Fires ahead of visual cues; adult filtering interrupts anticipation before viewing begins.",
            studyId: "gola2017",
            studyCite: "Gola et al., 2017 · PMID: 28409565",
          }
        : habit.id === "gambling"
        ? {
            ...baseRegion,
            summary:
              "Spikes around odds alerts; blocking sportsbooks stops anticipation before a wager starts.",
            studyId: "gruning2023",
            studyCite: "Grüning et al., 2023 · PMID: 36795756",
          }
        : {
            ...baseRegion,
            summary:
              "Reacts to social and stress cues; delay timers dampen craving spikes early.",
            studyId: "potenza2012",
            studyCite: "Potenza et al., 2012 · PMID: 22294257",
          }
      : baseRegion;

  return (
    <section
      className="rounded-lg border p-3.5 space-y-3"
      style={{
        borderColor: "var(--hebb-border)",
        backgroundColor: "var(--hebb-surface-elevated)",
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <h2
          className="text-base font-semibold tracking-tight shrink-0"
          style={{ fontFamily: "var(--hebb-serif)", color: "var(--hebb-ink)" }}
        >
          Brain circuits
        </h2>
        <select
          aria-label="Select brain region"
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="min-h-[34px] max-w-[180px] rounded-lg border px-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600/50"
          style={{
            borderColor: "var(--hebb-border)",
            backgroundColor: "var(--hebb-surface-recessed)",
            color: "var(--hebb-ink)",
          }}
        >
          {BRAIN_REGIONS.map((region) => (
            <option key={region.id} value={region.id}>
              {region.shortLabel}
            </option>
          ))}
        </select>
      </div>

      {/* Compact framed mid-sagittal figure */}
      <div
        className="rounded-md border px-2 py-1"
        style={{
          borderColor: "var(--hebb-border)",
          backgroundColor: "var(--hebb-surface-recessed)",
        }}
      >
        <svg
          viewBox="16 14 310 198"
          className="w-full h-auto max-h-[188px] block select-none mx-auto"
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
            fill="var(--hebb-surface-elevated)"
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

          {/* Cerebellum with folia */}
          <path
            d="M 216 148 C 228 138, 260 138, 272 152 C 280 164, 272 184, 250 186 C 230 188, 216 178, 214 166 Z"
            fill="var(--hebb-surface-elevated)"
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

          {/* Outer Cerebral Cortex */}
          <path
            d="M 52 122 C 42 78, 76 34, 142 26 C 208 18, 274 44, 286 96 C 294 126, 276 150, 244 154 C 228 156, 212 150, 198 156 C 176 164, 144 166, 112 158 C 78 156, 56 142, 52 122 Z"
            fill="var(--hebb-surface-elevated)"
            stroke="var(--hebb-ink)"
            strokeWidth="1.3"
            opacity="0.94"
          />

          {/* Cortical sulci */}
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

          {/* Corpus Callosum */}
          <path
            d="M 108 106 C 118 76, 168 68, 214 88 C 222 92, 224 100, 216 104 C 176 88, 134 90, 120 112 C 114 116, 106 112, 108 106 Z"
            fill="var(--hebb-surface-recessed)"
            stroke="var(--hebb-ink-tertiary)"
            strokeWidth="1.05"
            opacity="0.92"
          />

          <text
            x="34"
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
                  fill={isActive ? "url(#hebb-atlas-hatch)" : "var(--hebb-surface-recessed)"}
                  stroke={isActive ? "var(--hebb-green)" : "var(--hebb-ink-tertiary)"}
                  strokeWidth={isActive ? "1.9" : "0.95"}
                  style={{ outline: "none" }}
                  opacity={isActive ? 1 : 0.72}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Crisp 1-sentence caption + direct study jump */}
      <div className="space-y-1">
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
          <span>Read study · {active.studyCite}</span>
          <ArrowDown className="w-3.5 h-3.5" />
        </button>
      </div>
    </section>
  );
}
