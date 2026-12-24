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
    <div
      className="rounded-2xl border p-3.5 space-y-3"
      style={{
        borderColor: "var(--hebb-border)",
        backgroundColor: "var(--hebb-surface-elevated)",
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-mono uppercase tracking-wider" style={{ color: "var(--hebb-ink-secondary)" }}>
            Brain Atlas · 2D Copperplate
          </h3>
        </div>
        <span className="text-[11px] font-mono" style={{ color: "var(--hebb-ink-tertiary)" }}>
          Tap region
        </span>
      </div>

      {/* Crisp sagittal architectural copperplate SVG */}
      <svg
        viewBox="0 0 320 205"
        className="w-full h-auto block select-none"
        role="group"
        aria-label="Interactive 2D sagittal brain anatomy atlas"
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
              strokeWidth="1.2"
              opacity="0.55"
            />
          </pattern>
        </defs>

        {/* Outer cortical silhouette */}
        <path
          d="M 46 132 C 34 94, 58 46, 118 32 C 176 18, 248 34, 272 86 C 288 122, 268 158, 226 164 C 218 164, 210 162, 206 166 L 204 188 L 176 188 L 174 162 C 148 168, 118 168, 92 162 C 62 158, 52 146, 46 132 Z"
          fill="var(--hebb-surface-recessed)"
          stroke="var(--hebb-ink)"
          strokeWidth="1.4"
          opacity="0.9"
        />

        {/* Delicate cerebellum hatch contour */}
        <path
          d="M 212 154 C 230 144, 256 146, 264 160 C 254 178, 228 180, 214 168 Z"
          fill="none"
          stroke="var(--hebb-ink-tertiary)"
          strokeWidth="1"
          strokeDasharray="2 3"
        />

        {/* Interactive regions */}
        {BRAIN_REGIONS.map((region) => {
          const isActive = region.id === active.id;
          return (
            <g
              key={region.id}
              onClick={() => setSelectedId(region.id)}
              className="cursor-pointer"
              role="button"
              tabIndex={0}
              aria-label={`Inspect ${region.name}`}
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
                strokeWidth={isActive ? "1.8" : "0.9"}
                opacity={isActive ? 1 : 0.72}
              />
            </g>
          );
        })}

        {/* Quiet leader text for selected region */}
        <text
          x="160"
          y="198"
          textAnchor="middle"
          fontSize="10"
          fill="var(--hebb-ink-secondary)"
          style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}
        >
          {active.shortLabel.toUpperCase()}
        </text>
      </svg>

      {/* Selector pills for effortless thumb tapping on mobile */}
      <div className="flex flex-wrap gap-1.5">
        {BRAIN_REGIONS.map((region) => {
          const isActive = region.id === active.id;
          return (
            <button
              key={region.id}
              type="button"
              onClick={() => setSelectedId(region.id)}
              className="px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors"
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

      {/* Selected explanation */}
      <div
        className="rounded-xl p-3 border space-y-2"
        style={{
          borderColor: "var(--hebb-border)",
          backgroundColor: "var(--hebb-surface-recessed)",
        }}
      >
        <div className="text-xs font-semibold" style={{ color: "var(--hebb-ink)" }}>
          {active.name}
        </div>
        <p className="text-xs leading-relaxed" style={{ color: "var(--hebb-ink-secondary)" }}>
          {active.summary}
        </p>
        <button
          type="button"
          onClick={() => onOpenStudy(active.studyId)}
          className="inline-flex items-center gap-1 text-[11px] font-mono font-medium underline underline-offset-2"
          style={{ color: "var(--hebb-slate)" }}
        >
          <span>{active.studyCite}</span>
          <ArrowUpRight className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}
