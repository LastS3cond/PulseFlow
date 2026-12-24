"use client";

import React, { useMemo } from "react";
import { SplitMix64 } from "@/lib/hebb/engine";
import type { HebbSnapshot, PaperFinish, VisualPlate } from "@/lib/hebb/types";

interface NeuralPlateCanvasProps {
  trackerId: string;
  snapshot: HebbSnapshot;
  plate: VisualPlate;
  paperFinish: PaperFinish;
  habitName: string;
  reduceMotion?: boolean;
}

interface BranchSeg {
  d: string;
  width: number;
  opacity: number;
  depth: number;
  endX: number;
  endY: number;
  hasBud: boolean;
}

function buildCajalBranches(
  trackerId: string,
  branchDepth: number,
  chosenWeight: number
): BranchSeg[] {
  const rng = new SplitMix64(trackerId, Math.max(1, branchDepth), 0);
  const segs: BranchSeg[] = [];
  const norm = (chosenWeight - 1500) / 8500; // 0..1

  const grow = (
    x: number,
    y: number,
    angleRad: number,
    length: number,
    width: number,
    level: number,
    maxLevel: number
  ) => {
    if (level > maxLevel || length < 10) return;
    const wobble = rng.nextRange(-0.18, 0.18);
    const midLen = length * 0.52;
    const cx = x + Math.cos(angleRad + wobble) * midLen;
    const cy = y + Math.sin(angleRad + wobble) * midLen;
    const ex = x + Math.cos(angleRad) * length;
    const ey = y + Math.sin(angleRad) * length;

    // Keep safely inside viewBox frame
    const clampedX = Math.max(152, Math.min(358, ex));
    const clampedY = Math.max(24, Math.min(180, ey));

    segs.push({
      d: `M ${x.toFixed(1)} ${y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${clampedX.toFixed(1)} ${clampedY.toFixed(1)}`,
      width: Math.max(0.75, width),
      opacity: Math.max(0.45, 0.96 - level * 0.08),
      depth: level,
      endX: clampedX,
      endY: clampedY,
      hasBud: level === maxLevel || (level >= 2 && rng.nextUnitFloat() > 0.45),
    });

    if (level < maxLevel) {
      const childCount = level === 0 ? 2 : rng.nextUnitFloat() > 0.35 ? 2 : 1;
      for (let i = 0; i < childCount; i++) {
        const spread = i === 0 ? -rng.nextRange(0.26, 0.52) : rng.nextRange(0.22, 0.48);
        const childLen = length * rng.nextRange(0.68, 0.80) * (0.86 + norm * 0.16);
        grow(
          clampedX,
          clampedY,
          angleRad + spread,
          childLen,
          width * 0.68,
          level + 1,
          maxLevel
        );
      }
    }
  };

  if (branchDepth >= 1) {
    // Primary offshoots along upper chosen pathway
    grow(246, 134, -0.78, 34 + norm * 16, 2.2 + norm * 1.4, 1, Math.min(4, branchDepth));
    if (branchDepth >= 2) {
      grow(218, 152, -1.28, 28 + norm * 14, 1.9 + norm * 1.0, 1, Math.min(4, branchDepth));
    }
    if (branchDepth >= 3) {
      grow(276, 108, -0.35, 28 + norm * 14, 1.7 + norm * 0.9, 2, Math.min(5, branchDepth));
    }
    if (branchDepth >= 4) {
      grow(292, 86, -1.08, 30 + norm * 12, 1.6 + norm * 0.7, 2, Math.min(5, branchDepth));
    }
    if (branchDepth >= 5) {
      grow(310, 74, -0.58, 24, 1.4, 3, 5);
    }
  }
  return segs;
}

export function NeuralPlateCanvas({
  trackerId,
  snapshot,
  plate,
  paperFinish,
  habitName,
  reduceMotion = false,
}: NeuralPlateCanvasProps) {
  const {
    chosenPathWeight,
    habitGrooveWeight,
    branchDepth,
    junctionState,
    seedHex,
  } = snapshot;

  const normChosen = (chosenPathWeight - 1500) / 8500; // 0..1
  const normHabit = (habitGrooveWeight - 1200) / 8800; // 0..1
  const isArchivalGroove = habitGrooveWeight < 3000;

  const habitStroke = 1.2 + normHabit * 5.6;
  const chosenStroke = 1.5 + normChosen * 4.4;
  const myelinWidth = chosenStroke + 3.5 + normChosen * 6.5;

  const cajalBranches = useMemo(
    () => buildCajalBranches(trackerId, branchDepth, chosenPathWeight),
    [trackerId, branchDepth, chosenPathWeight]
  );

  const paperBgOverride =
    paperFinish === "vellum"
      ? "#F7F3EA"
      : paperFinish === "sandstone"
      ? "#EFE8DB"
      : undefined;

  const accessibleSummary = `Hebbian neural pathway illustration for ${habitName}. Chosen pathway ${chosenPathWeight} of 10000 basis points, stage ${branchDepth} of 5. Habit groove ${habitGrooveWeight} of 10000 basis points.`;

  return (
    <div
      className="relative w-full overflow-hidden rounded-2xl border"
      style={{
        borderColor: "var(--hebb-border)",
        backgroundColor: paperBgOverride && plate !== "swiss_precision" ? paperBgOverride : "var(--hebb-surface-elevated)",
      }}
      role="img"
      aria-label={accessibleSummary}
    >
      <svg
        viewBox="0 0 380 256"
        className="w-full h-auto block select-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <filter id={`hebb-grain-${trackerId}`} x="0%" y="0%" width="100%" height="100%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.82"
              numOctaves="3"
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
        </defs>

        {/* Subtle archival matte paper grain */}
        <rect
          width="380"
          height="256"
          fill="transparent"
        />
        <rect
          width="380"
          height="256"
          filter={`url(#hebb-grain-${trackerId})`}
          opacity="0.036"
          style={{ pointerEvents: "none" }}
        />

        {/* Subtle botanical plate registration marks */}
        <g stroke="var(--hebb-border)" strokeWidth="0.8" fill="none" opacity="0.85">
          <path d="M 14 22 L 14 14 L 22 14" />
          <path d="M 366 22 L 366 14 L 358 14" />
          <path d="M 14 234 L 14 242 L 22 242" />
          <path d="M 366 234 L 366 242 L 358 242" />
        </g>

        {/* Plate metadata corner caption */}
        <text
          x="22"
          y="26"
          fontSize="9.5"
          letterSpacing="1.2"
          fill="var(--hebb-ink-tertiary)"
          style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}
        >
          {plate === "cajal_ink"
            ? "PLATE I · CAJAL INK"
            : plate === "reclaimed_highway"
            ? "PLATE II · RECLAIMED HIGHWAY"
            : plate === "rail_switchyard"
            ? "PLATE III · SWITCHYARD"
            : plate === "mycelial_grove"
            ? "PLATE IV · MYCELIAL GROVE"
            : "PLATE V · PRECISION TRACE"}
        </text>
        <text
          x="358"
          y="26"
          textAnchor="end"
          fontSize="9.5"
          fill="var(--hebb-ink-tertiary)"
          style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}
        >
          SEED {seedHex.slice(0, 6).toUpperCase()}
        </text>

        {/* Atmospheric overcast veil strictly on Red+ escalation */}
        {junctionState === "red_plus_overcast" && (
          <rect
            width="380"
            height="256"
            fill="var(--hebb-red-plus)"
            opacity="0.065"
          />
        )}

        {/* ==================== PLATE 1: CAJAL INK ==================== */}
        {plate === "cajal_ink" && (
          <g>
            {/* Faint architectural horizon lines */}
            <line
              x1="28"
              y1="176"
              x2="352"
              y2="176"
              stroke="var(--hebb-border)"
              strokeWidth="0.6"
              strokeDasharray="2 5"
              opacity="0.6"
            />
            <text
              x="44"
              y="52"
              fontSize="9"
              fill="var(--hebb-ink-tertiary)"
              letterSpacing="0.8"
              style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}
            >
              {isArchivalGroove ? "HABIT GROOVE (ARCHIVAL)" : "HABIT GROOVE"}
            </text>
            <text
              x="336"
              y="48"
              textAnchor="end"
              fontSize="9"
              fill="var(--hebb-green)"
              letterSpacing="0.8"
              style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}
            >
              CHOSEN PATH
            </text>

            {/* Basal dendrite roots below Origin Soma */}
            <g stroke="var(--hebb-ink)" strokeWidth="1" fill="none" opacity="0.32" strokeLinecap="round">
              <path d="M 183 224 C 170 232, 160 234, 150 239" />
              <path d="M 188 228 C 184 236, 180 240, 175 245" />
              <path d="M 197 224 C 210 232, 222 234, 232 239" />
              <path d="M 192 228 C 196 236, 200 240, 205 245" />
            </g>

            {/* Left Track: Habit Groove (fades into dashed archival ink below 3,000 bp) */}
            <path
              d="M 190 174 C 176 146, 126 126, 98 92 C 84 76, 74 68, 58 64"
              fill="none"
              stroke={isArchivalGroove ? "var(--hebb-ink-tertiary)" : "var(--hebb-ink)"}
              strokeWidth={habitStroke}
              strokeLinecap="round"
              strokeDasharray={isArchivalGroove ? "5 4" : undefined}
              opacity={isArchivalGroove ? 0.45 : 0.35 + normHabit * 0.55}
            />
            {/* Secondary withered habit spur */}
            <path
              d="M 134 128 C 122 140, 108 144, 92 148"
              fill="none"
              stroke="var(--hebb-ink-tertiary)"
              strokeWidth={Math.max(0.7, habitStroke * 0.35)}
              strokeDasharray={isArchivalGroove ? "3 3" : undefined}
              opacity={0.2 + normHabit * 0.35}
              strokeLinecap="round"
            />
            {/* Subtle notch on recent Red slip */}
            {junctionState === "red_notch" && (
              <path
                d="M 155 138 L 165 148"
                stroke="var(--hebb-red)"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            )}

            {/* Right Track: Matte Sage Myelin Sheath Halo */}
            <path
              d="M 190 174 C 204 148, 250 132, 286 96 C 304 78, 320 66, 336 60"
              fill="none"
              stroke="var(--hebb-green)"
              strokeWidth={myelinWidth}
              strokeLinecap="round"
              opacity={0.11 + normChosen * 0.16}
            />

            {/* Right Track: Primary Chosen Axon Core */}
            <path
              d="M 190 174 C 204 148, 250 132, 286 96 C 304 78, 320 66, 336 60"
              fill="none"
              stroke="var(--hebb-ink)"
              strokeWidth={chosenStroke}
              strokeLinecap="round"
              opacity={0.85}
            />

            {/* SplitMix64 Deterministic Cajal Dendrites */}
            <g strokeLinecap="round" fill="none">
              {cajalBranches.map((b, idx) => (
                <React.Fragment key={idx}>
                  <path
                    d={b.d}
                    stroke="var(--hebb-green)"
                    strokeWidth={b.width + 2.2}
                    opacity={0.1 + normChosen * 0.12}
                  />
                  <path
                    d={b.d}
                    stroke="var(--hebb-ink)"
                    strokeWidth={b.width}
                    opacity={b.opacity}
                  />
                  {b.hasBud && (
                    <circle
                      cx={b.endX}
                      cy={b.endY}
                      r={Math.max(1.4, b.width * 0.9)}
                      fill="var(--hebb-green)"
                      opacity="0.82"
                    />
                  )}
                </React.Fragment>
              ))}
            </g>

            {/* Primary Trunk from Soma to Decision Junction */}
            <path
              d="M 190 218 L 190 174"
              stroke="var(--hebb-ink)"
              strokeWidth="4.4"
              strokeLinecap="round"
            />

            {/* Origin Soma (Golgi cell body) */}
            <path
              d="M 190 212 C 199 213, 203 221, 198 227 C 194 232, 186 232, 182 227 C 177 221, 181 213, 190 212 Z"
              fill="var(--hebb-ink)"
              opacity="0.92"
            />
            <circle cx="190" cy="222" r="3" fill="var(--hebb-surface-elevated)" opacity="0.65" />

            {/* Decision Junction Signal */}
            {junctionState === "amber_pulse" && (
              <circle
                cx="190"
                cy="174"
                r="14"
                fill="none"
                stroke="var(--hebb-amber)"
                strokeWidth="1.4"
                className={reduceMotion ? "" : "hebb-breathe-ring"}
                opacity="0.85"
              />
            )}
            <circle
              cx="190"
              cy="174"
              r="5.2"
              fill={
                junctionState === "amber_pulse"
                  ? "var(--hebb-amber)"
                  : junctionState === "red_notch"
                  ? "var(--hebb-red)"
                  : junctionState === "red_plus_overcast"
                  ? "var(--hebb-red-plus)"
                  : "var(--hebb-green)"
              }
              stroke="var(--hebb-surface-elevated)"
              strokeWidth="2"
            />
          </g>
        )}

        {/* ==================== PLATE 2: RECLAIMED HIGHWAY ==================== */}
        {plate === "reclaimed_highway" && (
          <g>
            {/* Topographic elevation contour lines */}
            <g fill="none" stroke="var(--hebb-border)" strokeWidth="0.8" opacity="0.72">
              <path d="M 16 146 Q 92 104 176 128 T 364 98" />
              <path d="M 16 172 Q 112 132 192 156 T 364 128" />
              <path d="M 16 198 Q 108 164 198 186 T 364 162" />
              <path d="M 16 118 Q 84 74 178 96 T 364 68" />
              <path d="M 16 86 Q 94 48 184 68 T 364 46" />
            </g>

            {/* Left abandoned asphalt spur */}
            <path
              d="M 190 198 C 166 154, 114 122, 58 72"
              fill="none"
              stroke="var(--hebb-ink-tertiary)"
              strokeWidth={habitStroke * 1.45}
              strokeDasharray={isArchivalGroove ? "4 6" : undefined}
              opacity={isArchivalGroove ? 0.35 : 0.4 + normHabit * 0.45}
              strokeLinecap="round"
            />
            {/* Moss / lichen sprigs reclaiming old lane */}
            {Array.from({ length: Math.round((1 - normHabit) * 6) + 1 }).map((_, i) => {
              const t = 0.22 + i * 0.12;
              const mx = 190 - 122 * t;
              const my = 192 - 114 * t;
              return (
                <g key={i} opacity="0.75">
                  <circle cx={mx - 4} cy={my + 2} r="3.2" fill="var(--hebb-green)" opacity="0.45" />
                  <circle cx={mx + 3} cy={my - 2} r="2.2" fill="var(--hebb-green)" opacity="0.65" />
                </g>
              );
            })}

            {/* Right wide limestone chosen trail */}
            <path
              d="M 190 226 L 190 194 C 216 146, 266 118, 326 62"
              fill="none"
              stroke="var(--hebb-green)"
              strokeWidth={chosenStroke * 2.1 + 4}
              strokeLinecap="round"
              opacity="0.16"
            />
            <path
              d="M 190 226 L 190 194 C 216 146, 266 118, 326 62"
              fill="none"
              stroke="var(--hebb-ink)"
              strokeWidth={chosenStroke * 1.1}
              strokeLinecap="round"
              opacity="0.88"
            />

            {/* Milestone cairns representing Stages 1..5 */}
            {[
              [224, 152],
              [248, 128],
              [274, 104],
              [298, 84],
              [320, 66],
            ].map(([cx, cy], idx) => {
              const lit = idx < branchDepth;
              return (
                <g key={idx} transform={`translate(${cx}, ${cy})`}>
                  <ellipse
                    cx="0"
                    cy="0"
                    rx={lit ? 5.5 : 3.5}
                    ry={lit ? 3.5 : 2.2}
                    fill={lit ? "var(--hebb-green)" : "var(--hebb-border)"}
                  />
                  {lit && (
                    <ellipse cx="0" cy="-3.5" rx="3.2" ry="2.2" fill="var(--hebb-ink)" opacity="0.7" />
                  )}
                </g>
              );
            })}

            <text
              x="44"
              y="62"
              fontSize="9"
              fill="var(--hebb-ink-tertiary)"
              style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}
            >
              OVERGROWN SPUR
            </text>
            <text
              x="336"
              y="52"
              textAnchor="end"
              fontSize="9"
              fill="var(--hebb-green)"
              style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}
            >
              CHOSEN TRAIL
            </text>
            <circle
              cx="190"
              cy="194"
              r="5.5"
              fill={junctionState === "amber_pulse" ? "var(--hebb-amber)" : junctionState === "red_notch" ? "var(--hebb-red)" : "var(--hebb-green)"}
              stroke="var(--hebb-surface-elevated)"
              strokeWidth="2"
            />
          </g>
        )}

        {/* ==================== PLATE 3: RAIL SWITCHYARD ==================== */}
        {plate === "rail_switchyard" && (
          <g>
            {/* Subtle technical background datum grid */}
            <g stroke="var(--hebb-border)" strokeWidth="0.5" opacity="0.55">
              {[76, 114, 152, 190, 228, 266, 304].map((gx) => (
                <line key={gx} x1={gx} y1="42" x2={gx} y2="216" strokeDasharray="2 4" />
              ))}
            </g>

            {/* Retired left siding */}
            <path
              d="M 190 182 C 180 144, 134 114, 52 86"
              fill="none"
              stroke="var(--hebb-ink-tertiary)"
              strokeWidth={habitStroke * 1.15}
              strokeDasharray="6 4"
              opacity={isArchivalGroove ? 0.36 : 0.65}
            />
            <text
              x="44"
              y="72"
              fontSize="9"
              fill="var(--hebb-ink-tertiary)"
              style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}
            >
              {isArchivalGroove ? "SIDING LOCKED" : "OLD SIDING"}
            </text>

            {/* Welded right mainline sleeper ties */}
            {Array.from({ length: 14 }).map((_, i) => {
              const t = i / 13;
              const px = 190 + t * 144;
              const py = 182 - Math.pow(t, 0.85) * 116;
              return (
                <line
                  key={i}
                  x1={px - 6}
                  y1={py - 6}
                  x2={px + 6}
                  y2={py + 6}
                  stroke="var(--hebb-border)"
                  strokeWidth="2.2"
                  opacity={i <= branchDepth * 2.5 + 2 ? 0.95 : 0.35}
                />
              );
            })}

            {/* Trunk rails */}
            <line x1="185" y1="226" x2="185" y2="182" stroke="var(--hebb-ink)" strokeWidth="2.2" />
            <line x1="195" y1="226" x2="195" y2="182" stroke="var(--hebb-ink)" strokeWidth="2.2" />
            {[190, 200, 210, 220].map((sy) => (
              <line key={sy} x1="179" y1={sy} x2="201" y2={sy} stroke="var(--hebb-border)" strokeWidth="2" />
            ))}

            {/* Right mainline dual steel rails */}
            <path
              d="M 186 182 C 204 146, 258 118, 330 62"
              fill="none"
              stroke="var(--hebb-green)"
              strokeWidth={chosenStroke * 0.9 + 1.2}
              strokeLinecap="round"
            />
            <path
              d="M 194 182 C 212 148, 266 122, 336 68"
              fill="none"
              stroke="var(--hebb-ink)"
              strokeWidth={chosenStroke * 0.65 + 0.8}
              strokeLinecap="round"
            />

            {/* Mechanical point indicator housing */}
            <rect
              x="174"
              y="174"
              width="32"
              height="16"
              rx="4"
              fill="var(--hebb-surface-recessed)"
              stroke="var(--hebb-ink)"
              strokeWidth="1.2"
            />
            <circle cx="198" cy="182" r="3.5" fill="var(--hebb-green)" />
            <text
              x="338"
              y="52"
              textAnchor="end"
              fontSize="9"
              fill="var(--hebb-green)"
              style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}
            >
              MAINLINE OPEN · D{branchDepth}
            </text>
          </g>
        )}

        {/* ==================== PLATE 4: MYCELIAL GROVE ==================== */}
        {plate === "mycelial_grove" && (
          <g>
            {/* Left dimming spore web */}
            <g stroke="var(--hebb-ink-tertiary)" fill="none" opacity={isArchivalGroove ? 0.3 : 0.65}>
              <path d="M 190 198 Q 140 162 96 144" strokeWidth={habitStroke * 0.55} strokeDasharray={isArchivalGroove ? "3 4" : undefined} />
              <path d="M 140 166 Q 112 118 82 88" strokeWidth={habitStroke * 0.42} strokeDasharray={isArchivalGroove ? "3 4" : undefined} />
              <path d="M 96 144 Q 68 128 52 104" strokeWidth="1" />
              <circle cx="96" cy="144" r="4" fill="var(--hebb-ink-tertiary)" />
              <circle cx="82" cy="88" r="3.2" fill="var(--hebb-ink-tertiary)" />
            </g>

            {/* Right living mycelial nutrient web */}
            <g fill="none" stroke="var(--hebb-green)" strokeLinecap="round">
              <path d="M 190 222 Q 192 198 190 180" strokeWidth="3" stroke="var(--hebb-ink)" />
              <path d="M 190 180 Q 232 152 268 134" strokeWidth={chosenStroke * 0.85} opacity="0.88" />
              <path d="M 190 180 Q 214 134 252 96" strokeWidth={chosenStroke * 0.65} opacity="0.7" />
              <path d="M 268 134 Q 302 118 326 92" strokeWidth={Math.max(1, chosenStroke * 0.55)} opacity={branchDepth >= 2 ? 0.85 : 0.25} />
              <path d="M 252 96 Q 286 78 318 66" strokeWidth={Math.max(1, chosenStroke * 0.5)} opacity={branchDepth >= 3 ? 0.82 : 0.22} />
              <path d="M 268 134 Q 260 112 252 96" strokeWidth="1.2" opacity="0.5" />
              <path d="M 268 134 Q 294 156 322 158" strokeWidth="1.2" opacity={branchDepth >= 4 ? 0.65 : 0.2} />
            </g>
            {[
              [268, 134, 5.5, 1],
              [252, 96, 4.5, 2],
              [326, 92, 4.2, 3],
              [318, 66, 4.8, 4],
              [322, 158, 3.8, 5],
            ].map(([nx, ny, nr, stage], i) => (
              <circle
                key={i}
                cx={nx}
                cy={ny}
                r={branchDepth >= stage ? nr : 2.5}
                fill={branchDepth >= stage ? "var(--hebb-green)" : "var(--hebb-border)"}
                stroke="var(--hebb-surface-elevated)"
                strokeWidth="1.4"
              />
            ))}
            <circle cx="190" cy="180" r="6" fill="var(--hebb-ink)" />
            <circle cx="190" cy="222" r="4.5" fill="var(--hebb-green)" />
          </g>
        )}

        {/* ==================== PLATE 5: SWISS PRECISION TRACE ==================== */}
        {plate === "swiss_precision" && (
          <g style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>
            {/* Precision calibration rulers */}
            <g stroke="var(--hebb-border)" strokeWidth="0.6">
              {[48, 76, 104, 132, 160, 188].map((y) => (
                <line key={y} x1="28" y1={y} x2="352" y2={y} opacity="0.45" />
              ))}
              {[68, 114, 160, 206, 252, 298].map((x) => (
                <line key={x} x1={x} y1="42" x2={x} y2="196" opacity="0.45" />
              ))}
            </g>

            {/* Orthogonal Left Habit Trace */}
            <path
              d="M 190 186 L 190 148 L 114 148 L 114 82 L 58 82"
              fill="none"
              stroke="var(--hebb-ink-tertiary)"
              strokeWidth={Math.max(1.2, habitStroke * 0.7)}
              strokeDasharray={isArchivalGroove ? "4 4" : undefined}
              opacity={isArchivalGroove ? 0.45 : 0.78}
            />
            <rect x="44" y="72" width="22" height="20" rx="2" fill="var(--hebb-surface-recessed)" stroke="var(--hebb-ink-tertiary)" strokeWidth="1" />
            <text x="44" y="64" fontSize="8.5" fill="var(--hebb-ink-tertiary)">
              GROOVE {(habitGrooveWeight / 100).toFixed(0)}
            </text>

            {/* Orthogonal Right Chosen Trace */}
            <path
              d="M 190 218 L 190 148 L 266 148 L 266 82 L 324 82"
              fill="none"
              stroke="var(--hebb-green)"
              strokeWidth={Math.max(2, chosenStroke * 0.85)}
            />
            <rect x="316" y="72" width="22" height="20" rx="2" fill="var(--hebb-green)" />
            <text x="338" y="64" textAnchor="end" fontSize="8.5" fill="var(--hebb-green)">
              CHOSEN {(chosenPathWeight / 100).toFixed(0)}
            </text>

            {/* Stage Scale Bars (0..5) */}
            {[1, 2, 3, 4, 5].map((st) => (
              <rect
                key={st}
                x={214 + (st - 1) * 20}
                y={162}
                width="14"
                height="6"
                rx="1"
                fill={st <= branchDepth ? "var(--hebb-green)" : "var(--hebb-border)"}
              />
            ))}
            <text x="214" y="180" fontSize="8" fill="var(--hebb-ink-tertiary)">
              STAGE {branchDepth}/5
            </text>

            {/* Origin detent */}
            <circle cx="190" cy="148" r="5" fill="var(--hebb-amber)" stroke="var(--hebb-surface-elevated)" strokeWidth="2" />
            <rect x="176" y="210" width="28" height="14" rx="2" fill="var(--hebb-ink)" />
            <text x="190" y="220" textAnchor="middle" fontSize="7.5" fill="var(--hebb-surface-elevated)">
              CUE
            </text>
          </g>
        )}

        {/* Quiet bottom telemetry hairline */}
        <line
          x1="20"
          y1="234"
          x2="360"
          y2="234"
          stroke="var(--hebb-border)"
          strokeWidth="0.6"
          opacity="0.7"
        />
        <text
          x="22"
          y="246"
          fontSize="9.5"
          fill="var(--hebb-ink-secondary)"
          style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}
        >
          STAGE {branchDepth}/5
        </text>
        <text
          x="190"
          y="246"
          textAnchor="middle"
          fontSize="9.5"
          fill="var(--hebb-green)"
          style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}
        >
          CHOSEN {chosenPathWeight.toLocaleString()} bp
        </text>
        <text
          x="358"
          y="246"
          textAnchor="end"
          fontSize="9.5"
          fill="var(--hebb-ink-tertiary)"
          style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}
        >
          GROOVE {habitGrooveWeight.toLocaleString()} bp
        </text>
      </svg>
    </div>
  );
}
