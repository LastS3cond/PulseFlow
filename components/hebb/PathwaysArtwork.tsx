"use client";

import React, { useEffect, useRef } from "react";
import type { ArtworkStyle, HebbSnapshot, ThemeMode } from "@/lib/hebb/types";

interface PathwaysArtworkProps {
  snapshot: HebbSnapshot;
  artwork: ArtworkStyle;
  theme: ThemeMode;
  habitName: string;
  reversionPulseAt?: number | null;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function qPoint(
  p0x: number, p0y: number,
  cpx: number, cpy: number,
  p1x: number, p1y: number,
  t: number
): [number, number] {
  const m = 1 - t;
  return [
    m * m * p0x + 2 * m * t * cpx + t * t * p1x,
    m * m * p0y + 2 * m * t * cpy + t * t * p1y,
  ];
}

function qTangent(
  p0x: number, p0y: number,
  cpx: number, cpy: number,
  p1x: number, p1y: number,
  t: number
): [number, number] {
  const dx = 2 * (1 - t) * (cpx - p0x) + 2 * t * (p1x - cpx);
  const dy = 2 * (1 - t) * (cpy - p0y) + 2 * t * (p1y - cpy);
  const len = Math.hypot(dx, dy) || 1;
  return [dx / len, dy / len];
}

function drawLayeredRidge(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  baseY: number,
  amp1: number,
  amp2: number,
  freq1: number,
  freq2: number,
  phase: number,
  fill: string
) {
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 6) {
    const t = x / w;
    const y =
      baseY +
      Math.sin(t * Math.PI * freq1 + phase) * amp1 +
      Math.cos(t * Math.PI * freq2 + phase * 1.4) * amp2;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawPineTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  sway: number,
  colorDark: string,
  colorLight: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);

  // Soft ground shadow
  ctx.fillStyle = "rgba(0,0,0,0.08)";
  ctx.beginPath();
  ctx.ellipse(0, 1.5 * scale, 10 * scale, 2.8 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Trunk
  ctx.fillStyle = colorDark;
  ctx.fillRect(-1.3 * scale, -8 * scale, 2.6 * scale, 9 * scale);

  const tiers = [
    { wy: -9.5, ww: 11.5, wh: 12.5 },
    { wy: -17.5, ww: 9.0, wh: 11.5 },
    { wy: -24.5, ww: 6.2, wh: 9.5 },
  ];
  for (let i = 0; i < tiers.length; i++) {
    const tr = tiers[i];
    ctx.beginPath();
    ctx.moveTo(0, (tr.wy - tr.wh) * scale);
    ctx.quadraticCurveTo(
      tr.ww * 0.45 * scale,
      (tr.wy - tr.wh * 0.35) * scale,
      tr.ww * scale,
      tr.wy * scale
    );
    ctx.lineTo(-tr.ww * scale, tr.wy * scale);
    ctx.quadraticCurveTo(
      -tr.ww * 0.45 * scale,
      (tr.wy - tr.wh * 0.35) * scale,
      0,
      (tr.wy - tr.wh) * scale
    );
    ctx.closePath();
    ctx.fillStyle = i === 2 ? colorLight : colorDark;
    ctx.fill();

    // Sunlit right-side edge highlight
    ctx.beginPath();
    ctx.moveTo(0, (tr.wy - tr.wh) * scale);
    ctx.quadraticCurveTo(
      tr.ww * 0.45 * scale,
      (tr.wy - tr.wh * 0.35) * scale,
      tr.ww * scale,
      tr.wy * scale
    );
    ctx.lineTo(0, tr.wy * scale);
    ctx.closePath();
    ctx.fillStyle = colorLight;
    ctx.globalAlpha = 0.45;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawStoneLantern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  glowAlpha: number,
  isDark: boolean
) {
  ctx.save();
  ctx.translate(x, y);
  const halo = ctx.createRadialGradient(0, -10 * scale, 0, 0, -10 * scale, 22 * scale);
  halo.addColorStop(0, `rgba(242, 198, 114, ${glowAlpha})`);
  halo.addColorStop(1, "rgba(242, 198, 114, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, -10 * scale, 22 * scale, 0, Math.PI * 2);
  ctx.fill();

  const stone = isDark ? "#536068" : "#6B706A";
  ctx.fillStyle = stone;
  ctx.fillRect(-3.4 * scale, -4 * scale, 6.8 * scale, 4 * scale);
  ctx.fillRect(-1.7 * scale, -9.5 * scale, 3.4 * scale, 5.5 * scale);
  ctx.fillStyle = "#F5D08A";
  ctx.fillRect(-2.2 * scale, -13.2 * scale, 4.4 * scale, 3.8 * scale);
  ctx.beginPath();
  ctx.moveTo(-5.8 * scale, -13.2 * scale);
  ctx.lineTo(0, -17.8 * scale);
  ctx.lineTo(5.8 * scale, -13.2 * scale);
  ctx.closePath();
  ctx.fillStyle = stone;
  ctx.fill();
  ctx.restore();
}

/**
 * Soft organic meadow grass/moss patch (replaces stiff V-shaped lines!)
 */
function drawSoftGrassClump(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  sway: number,
  colorBase: string,
  colorTip: string
) {
  ctx.save();
  ctx.translate(x, y);
  // Subtle rounded moss cushion
  ctx.fillStyle = colorBase;
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  ctx.ellipse(0, 0, 7.5 * scale, 2.8 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = colorTip;
  ctx.lineWidth = Math.max(0.9, 1.15 * scale);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-2.2 * scale, 0);
  ctx.quadraticCurveTo(-3.8 * scale, -4 * scale, -3.2 * scale + sway * 3, -6.5 * scale);
  ctx.moveTo(0.2 * scale, 0);
  ctx.quadraticCurveTo(0.5 * scale, -4.5 * scale, 1.0 * scale + sway * 3.5, -7.8 * scale);
  ctx.moveTo(2.6 * scale, 0);
  ctx.quadraticCurveTo(4.0 * scale, -3.5 * scale, 4.4 * scale + sway * 3, -5.8 * scale);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws a true translucent crescent moon via an offscreen destination-out mask
 * so zero opaque dark-disc "eclipse sticker" artifact ever appears over the sky!
 */
function drawTranslucentCrescentMoon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number
) {
  const size = Math.ceil(r * 3);
  const off = document.createElement("canvas");
  off.width = size;
  off.height = size;
  const octx = off.getContext("2d");
  if (!octx) return;

  const mid = size / 2;
  octx.fillStyle = "#EFECE0";
  octx.beginPath();
  octx.arc(mid, mid, r, 0, Math.PI * 2);
  octx.fill();

  octx.globalCompositeOperation = "destination-out";
  octx.beginPath();
  octx.arc(mid + r * 0.44, mid - r * 0.24, r * 0.88, 0, Math.PI * 2);
  octx.fill();

  ctx.drawImage(off, cx - mid, cy - mid);
}

function renderValleyPath(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  snap: HebbSnapshot,
  isDark: boolean,
  revPulse: number
) {
  const normChosen = clamp((snap.chosenPathWeight - 1500) / 8500, 0, 1);
  const normHabit = clamp((snap.habitGrooveWeight - 1200) / 8800, 0, 1);
  const horizonY = h * 0.44;
  const forkX = w * 0.5;
  const forkY = h * 0.88;

  // 1. Sky gradient (Warm limestone dawn vs Warm Charcoal pine twilight)
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 34);
  if (isDark) {
    sky.addColorStop(0, "#131413");
    sky.addColorStop(0.55, "#1E221E");
    sky.addColorStop(
      1,
      snap.junctionState === "amber_pulse" || revPulse > 0.05 ? "#382D21" : "#2B2F27"
    );
  } else {
    sky.addColorStop(0, "#AFC2BE");
    sky.addColorStop(0.45, "#D9DDD0");
    sky.addColorStop(
      0.84,
      snap.junctionState === "amber_pulse" || revPulse > 0.05 ? "#F2DBB6" : "#EEE4CE"
    );
    sky.addColorStop(1, "#F5EFE1");
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  const orbX = w * 0.57;
  const orbY = h * 0.29;
  if (isDark) {
    ctx.fillStyle = "rgba(242, 236, 225, 0.48)";
    const stars = [
      [0.12, 0.22, 1.0], [0.22, 0.28, 0.8], [0.32, 0.14, 1.1], [0.43, 0.23, 0.85],
      [0.70, 0.22, 0.9], [0.81, 0.27, 0.75], [0.89, 0.33, 1.0], [0.08, 0.34, 0.7],
      [0.46, 0.12, 0.7], [0.64, 0.13, 0.8],
    ];
    for (let i = 0; i < stars.length; i++) {
      const [sx, sy, sr] = stars[i];
      ctx.globalAlpha = 0.38 + 0.36 * Math.sin(t * 0.85 + i * 1.7);
      ctx.beginPath();
      ctx.arc(sx * w, sy * h, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    const mGlow = ctx.createRadialGradient(orbX, orbY, 2, orbX, orbY, 58);
    mGlow.addColorStop(0, "rgba(242, 232, 208, 0.32)");
    mGlow.addColorStop(1, "rgba(242, 232, 208, 0)");
    ctx.fillStyle = mGlow;
    ctx.beginPath();
    ctx.arc(orbX, orbY, 58, 0, Math.PI * 2);
    ctx.fill();

    drawTranslucentCrescentMoon(ctx, orbX, orbY, 13);
  } else {
    const sunHalo = ctx.createRadialGradient(orbX, orbY, 8, orbX, orbY, 96);
    sunHalo.addColorStop(0, "rgba(255, 245, 212, 0.95)");
    sunHalo.addColorStop(0.42, "rgba(245, 218, 162, 0.42)");
    sunHalo.addColorStop(1, "rgba(245, 218, 162, 0)");
    ctx.fillStyle = sunHalo;
    ctx.beginPath();
    ctx.arc(orbX, orbY, 96, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#FFF7E0";
    ctx.beginPath();
    ctx.arc(orbX, orbY, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Layered atmospheric ridges
  drawLayeredRidge(
    ctx, w, h, horizonY, 17, 9, 2.2, 4.1, 0.7,
    isDark ? "#232622" : "#9EB3AB"
  );

  const mistShift = Math.sin(t * 0.22) * 14;
  const mist1 = ctx.createLinearGradient(0, horizonY - 8, 0, horizonY + 34);
  mist1.addColorStop(0, isDark ? "rgba(204,196,180,0)" : "rgba(245,240,228,0)");
  mist1.addColorStop(0.5, isDark ? "rgba(204,196,180,0.09)" : "rgba(248,243,232,0.52)");
  mist1.addColorStop(1, isDark ? "rgba(204,196,180,0)" : "rgba(245,240,228,0)");
  ctx.fillStyle = mist1;
  ctx.fillRect(0, horizonY - 8 + mistShift * 0.1, w, 42);

  drawLayeredRidge(
    ctx, w, h, horizonY + 24, 13, 10, 2.7, 3.3, 2.1,
    isDark ? "#1F2420" : "#7A9585"
  );
  drawLayeredRidge(
    ctx, w, h, horizonY + 46, 11, 7, 2.0, 4.2, 4.0,
    isDark ? "#1C231D" : "#5B7D68"
  );

  // Foreground rolling meadow floor (deeper in Light mode so sunlit trail pops clearly!)
  const floorGrad = ctx.createLinearGradient(0, horizonY + 42, 0, h);
  if (isDark) {
    floorGrad.addColorStop(0, "#232B23");
    floorGrad.addColorStop(0.58, "#1E201B");
    floorGrad.addColorStop(1, "#181613");
  } else {
    floorGrad.addColorStop(0, "#5E7F61");
    floorGrad.addColorStop(0.56, "#789472");
    floorGrad.addColorStop(0.84, "#A2AE8F");
    floorGrad.addColorStop(1, "#D8D2C0");
  }
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 52);
  ctx.quadraticCurveTo(w * 0.5, horizonY + 32, w, horizonY + 50);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fillStyle = floorGrad;
  ctx.fill();

  // 3. Left Path: Old Worn Road (cooler muted grey-taupe, briefly sharpens on reversionPulse)
  const oldOpacity = clamp(0.24 + normHabit * 0.62 + revPulse * 0.25, 0.24, 0.96);
  const oldBaseWidth = 10 + normHabit * 22;
  ctx.save();
  ctx.globalAlpha = oldOpacity;
  ctx.beginPath();
  ctx.moveTo(forkX - 4, h + 6);
  ctx.bezierCurveTo(forkX - 24, h * 0.80, w * 0.25, h * 0.68, w * 0.14, horizonY + 48);
  ctx.lineTo(w * 0.14 + 5 + normHabit * 4, horizonY + 48);
  ctx.bezierCurveTo(
    w * 0.28 + oldBaseWidth * 0.4, h * 0.68,
    forkX + oldBaseWidth * 0.25, h * 0.82,
    forkX + oldBaseWidth * 0.8, h + 6
  );
  ctx.closePath();
  ctx.fillStyle = isDark ? "#3B362E" : "#918A7D";
  ctx.fill();
  if (revPulse > 0.04) {
    ctx.strokeStyle = `rgba(227, 163, 76, ${revPulse * 0.55})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();

  // Soft grass/moss clumps reclaiming old road
  const reclaimCount = Math.round((1 - normHabit) * 10);
  const mossBase = isDark ? "#2A3E31" : "#4E7052";
  const mossTip = isDark ? "#4D7359" : "#34543B";
  for (let i = 0; i < reclaimCount; i++) {
    const p = 0.18 + (i / 10) * 0.64;
    const gx = forkX + (w * 0.16 - forkX) * p + Math.sin(i * 4.3) * 10;
    const gy = forkY + (horizonY + 50 - forkY) * p;
    drawSoftGrassClump(ctx, gx, gy, 0.72 + (1 - p) * 0.38, Math.sin(t * 1.2 + i) * 0.2, mossBase, mossTip);
  }

  // 4. Right Path: Luminous Sunlit Chosen Trail (high Light-mode figure-ground contrast!)
  const newWidth = 14 + normChosen * 28;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(forkX - 8, h + 6);
  ctx.bezierCurveTo(forkX + 10, h * 0.78, w * 0.67, h * 0.67, w * 0.77, horizonY + 46);
  ctx.lineTo(w * 0.77 + 8 + normChosen * 10, horizonY + 46);
  ctx.bezierCurveTo(
    w * 0.74 + newWidth * 0.48, h * 0.67,
    forkX + newWidth * 0.92, h * 0.79,
    forkX + newWidth * 1.28, h + 6
  );
  ctx.closePath();

  // Subtle sunlit border glow so the trail pops crisply off the meadow
  ctx.shadowColor = isDark ? "rgba(229, 198, 132, 0.22)" : "rgba(255, 244, 200, 0.68)";
  ctx.shadowBlur = isDark ? 12 : 16;

  const pathGrad = ctx.createLinearGradient(forkX, h, w * 0.78, horizonY + 46);
  if (isDark) {
    pathGrad.addColorStop(0, "#3D473C");
    pathGrad.addColorStop(0.55, "#607860");
    pathGrad.addColorStop(1, "#C8BD96");
  } else {
    pathGrad.addColorStop(0, "#E6D3A7");
    pathGrad.addColorStop(0.52, "#F5E7C4");
    pathGrad.addColorStop(1, "#FFF7DF");
  }
  ctx.fillStyle = pathGrad;
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = isDark ? "rgba(232, 214, 168, 0.28)" : "rgba(255, 249, 224, 0.85)";
  ctx.lineWidth = isDark ? 1.0 : 1.4;
  ctx.stroke();

  // Crisp stepping stones along the sunlit trail
  const stoneCount = Math.min(7, Math.round(normChosen * 8));
  for (let i = 0; i < stoneCount; i++) {
    const p = 0.20 + i * 0.105;
    const sx = forkX + (w * 0.78 - forkX) * Math.pow(p, 0.92);
    const sy = forkY + (horizonY + 50 - forkY) * p;
    const sr = (1 - p * 0.60) * (5.2 + normChosen * 2.6);
    ctx.beginPath();
    ctx.ellipse(sx, sy, sr * 1.28, sr * 0.36, -0.22, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? "rgba(242, 234, 210, 0.34)" : "rgba(255, 252, 240, 0.92)";
    ctx.fill();
    ctx.strokeStyle = isDark ? "rgba(40, 48, 38, 0.25)" : "rgba(154, 134, 96, 0.30)";
    ctx.lineWidth = 0.75;
    ctx.stroke();
  }
  ctx.restore();

  // 5. Layered painterly pine groves
  const treeDark = isDark ? "#1E2D24" : "#254638";
  const treeLight = isDark ? "#385642" : "#447052";
  const treeSpecs = [
    { x: 0.08, y: horizonY + 54, s: 0.84, req: 0 },
    { x: 0.92, y: horizonY + 56, s: 0.80, req: 0 },
    { x: 0.64, y: h * 0.61, s: 0.56, req: 0.14 },
    { x: 0.86, y: h * 0.65, s: 0.72, req: 0.24 },
    { x: 0.57, y: h * 0.67, s: 0.64, req: 0.38 },
    { x: 0.94, y: h * 0.73, s: 0.90, req: 0.48 },
    { x: 0.67, y: h * 0.58, s: 0.50, req: 0.56 },
    { x: 0.78, y: h * 0.75, s: 0.78, req: 0.66 },
    { x: 0.88, y: h * 0.79, s: 0.96, req: 0.76 },
    { x: 0.52, y: h * 0.63, s: 0.60, req: 0.86 },
  ];

  for (let i = 0; i < treeSpecs.length; i++) {
    const tr = treeSpecs[i];
    if (normChosen < tr.req) continue;
    const grow = clamp((normChosen - tr.req) / 0.16, 0.35, 1);
    const sway = Math.sin(t * 0.72 + i * 1.1) * 0.025;
    drawPineTree(ctx, tr.x * w, tr.y, tr.s * grow, sway, treeDark, treeLight);
  }

  // Warm stone lantern near right shoulder
  if (normChosen > 0.18 || snap.junctionState === "amber_pulse" || revPulse > 0.05) {
    const glow =
      revPulse > 0.05
        ? 0.42 + revPulse * 0.35
        : snap.junctionState === "amber_pulse"
        ? 0.55 + 0.14 * Math.sin(t * 1.8)
        : isDark
        ? 0.50
        : 0.28;
    drawStoneLantern(ctx, forkX + 38, forkY - 28, 0.92, glow, isDark);
  }

  // Gentle amber dew shimmer across fork during 2.4s reversion pulse
  if (revPulse > 0.04) {
    const sweep = ctx.createRadialGradient(forkX - 18, forkY - 12, 4, forkX - 18, forkY - 12, w * 0.42);
    sweep.addColorStop(0, `rgba(227, 163, 76, ${revPulse * 0.26})`);
    sweep.addColorStop(1, "rgba(227, 163, 76, 0)");
    ctx.fillStyle = sweep;
    ctx.fillRect(0, horizonY, w, h - horizonY);
  }

  // 6. Calm atmospheric weather response on recent slips
  if (snap.junctionState === "red_notch") {
    ctx.strokeStyle = isDark ? "rgba(220, 212, 198, 0.20)" : "rgba(70, 96, 108, 0.16)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 22; i++) {
      const rx = ((i * 39 + t * 48) % (w + 40)) - 20;
      const ry = (i * 55 + t * 155) % h;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 16);
      ctx.stroke();
    }
  } else if (snap.junctionState === "red_plus_overcast") {
    ctx.fillStyle = isDark ? "rgba(24, 22, 19, 0.34)" : "rgba(232, 228, 218, 0.34)";
    ctx.fillRect(0, 0, w, h);
  }
}

function cPoint(
  p0x: number, p0y: number,
  cp1x: number, cp1y: number,
  cp2x: number, cp2y: number,
  p1x: number, p1y: number,
  t: number
): [number, number] {
  const m = 1 - t;
  return [
    m * m * m * p0x + 3 * m * m * t * cp1x + 3 * m * t * t * cp2x + t * t * t * p1x,
    m * m * m * p0y + 3 * m * m * t * cp1y + 3 * m * t * t * cp2y + t * t * t * p1y,
  ];
}

function cTangent(
  p0x: number, p0y: number,
  cp1x: number, cp1y: number,
  cp2x: number, cp2y: number,
  p1x: number, p1y: number,
  t: number
): [number, number] {
  const m = 1 - t;
  const dx =
    3 * m * m * (cp1x - p0x) +
    6 * m * t * (cp2x - cp1x) +
    3 * t * t * (p1x - cp2x);
  const dy =
    3 * m * m * (cp1y - p0y) +
    6 * m * t * (cp2y - cp1y) +
    3 * t * t * (p1y - cp2y);
  const len = Math.hypot(dx, dy) || 1;
  return [dx / len, dy / len];
}

/**
 * Grounded Coastal Rail: unified 3/4 oblique perspective where the grassy
 * headland rises cleanly above the curved embankment approach so no rail or
 * sleeper ever crosses empty sky. Gravel ballast bed, tangent-matched turnout
 * siding, monotonic rail gauge, and sunlit active mainline.
 */
function renderCoastalRail(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  snap: HebbSnapshot,
  isDark: boolean,
  revPulse: number
) {
  const normChosen = clamp((snap.chosenPathWeight - 1500) / 8500, 0, 1);
  const normHabit = clamp((snap.habitGrooveWeight - 1200) / 8800, 0, 1);
  const horizonY = h * 0.40;
  const vStartX = w * 0.48;
  const vTopY = horizonY + 34;
  const deckY = vTopY + 1;
  const seaBottomY = horizonY + 94;

  // 1. Sky
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 8);
  if (isDark) {
    sky.addColorStop(0, "#121314");
    sky.addColorStop(0.55, "#1E2223");
    sky.addColorStop(1, revPulse > 0.05 ? "#382C21" : "#292D2C");
  } else {
    sky.addColorStop(0, "#A9C0C8");
    sky.addColorStop(0.55, "#D2DFDC");
    sky.addColorStop(1, revPulse > 0.05 ? "#F2DCBB" : "#F3EBDC");
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Soft distant headland behind sea
  drawLayeredRidge(
    ctx, w, horizonY + 4, horizonY - 2, 11, 5, 1.8, 3.1, 0.4,
    isDark ? "#1F2526" : "#8AA2A4"
  );

  // Distant station lighthouse glow
  const bx = w * 0.80;
  const by = horizonY - 4;
  const beacon = ctx.createRadialGradient(bx, by, 1, bx, by, 34);
  beacon.addColorStop(0, `rgba(250, 214, 138, ${isDark ? 0.82 : 0.65})`);
  beacon.addColorStop(1, "rgba(250, 214, 138, 0)");
  ctx.fillStyle = beacon;
  ctx.beginPath();
  ctx.arc(bx, by, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFF4CE";
  ctx.beginPath();
  ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // 2. Calm bay water
  const sea = ctx.createLinearGradient(0, horizonY, 0, seaBottomY);
  if (isDark) {
    sea.addColorStop(0, "#1C292E");
    sea.addColorStop(0.55, "#192226");
    sea.addColorStop(1, "#151A1C");
  } else {
    sea.addColorStop(0, "#6E94A1");
    sea.addColorStop(0.55, "#87A8B1");
    sea.addColorStop(1, "#A2BAB8");
  }
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizonY, w, seaBottomY - horizonY + 20);

  // Golden water shimmer beneath beacon
  for (let i = 0; i < 8; i++) {
    const wy = horizonY + 6 + i * 6.2;
    const half = 3 + (i % 3) * 4 + Math.sin(t * 1.1 + i * 0.9) * 2.5;
    ctx.strokeStyle = isDark
      ? `rgba(244, 214, 146, ${0.32 - i * 0.03})`
      : `rgba(255, 248, 224, ${0.56 - i * 0.05})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(bx - half, wy);
    ctx.lineTo(bx + half, wy);
    ctx.stroke();
  }

  // 3. Multi-Arch Stone Viaduct spanning cleanly across bay
  const vDeckH = 8;
  const vPierBottom = seaBottomY + 10;
  const archCount = 5;
  const spanW = (w + 18 - vStartX) / archCount;

  ctx.save();
  ctx.beginPath();
  ctx.rect(vStartX - 6, vTopY - 4, w + 28 - vStartX, vPierBottom - vTopY + 4);
  for (let i = 0; i < archCount; i++) {
    const acx = vStartX + (i + 0.5) * spanW;
    const archR = spanW * 0.34;
    const archSpringY = vTopY + vDeckH + 22;
    ctx.moveTo(acx - archR, vPierBottom + 2);
    ctx.lineTo(acx - archR, archSpringY);
    ctx.arc(acx, archSpringY, archR, Math.PI, 0, false);
    ctx.lineTo(acx + archR, vPierBottom + 2);
    ctx.closePath();
  }
  ctx.fillStyle = isDark ? "#312F2B" : "#C9C0AF";
  ctx.fill("evenodd");

  // Rear stone parapet rim (sits behind viaduct rails)
  ctx.fillStyle = isDark ? "#433F38" : "#E1DACA";
  ctx.fillRect(vStartX - 6, vTopY - 6, w + 28 - vStartX, 6);

  // Subtle inner arch shadows
  ctx.strokeStyle = isDark ? "#1C1A17" : "#968C7B";
  ctx.lineWidth = 1.25;
  for (let i = 0; i < archCount; i++) {
    const acx = vStartX + (i + 0.5) * spanW;
    const archR = spanW * 0.34;
    const archSpringY = vTopY + vDeckH + 22;
    ctx.beginPath();
    ctx.arc(acx, archSpringY, archR, Math.PI, 0, false);
    ctx.stroke();
  }
  ctx.restore();

  // 4. Grassy coastal headland rising well ABOVE the entire approach curve
  //    so zero sleepers or rails ever poke into the sky.
  const land = ctx.createLinearGradient(0, horizonY + 8, 0, h);
  if (isDark) {
    land.addColorStop(0, "#242C24");
    land.addColorStop(0.56, "#1E201B");
    land.addColorStop(1, "#181613");
  } else {
    land.addColorStop(0, "#628263");
    land.addColorStop(0.56, "#7A9473");
    land.addColorStop(0.84, "#A7B293");
    land.addColorStop(1, "#DCD6C4");
  }
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 12);
  ctx.bezierCurveTo(
    w * 0.18, horizonY + 4,
    w * 0.36, horizonY + 12,
    vStartX + 4, vTopY - 7
  );
  ctx.lineTo(vStartX + 6, vTopY + 12);
  ctx.quadraticCurveTo(vStartX + 6, seaBottomY - 6, vStartX + 16, seaBottomY + 10);
  ctx.lineTo(w, seaBottomY + 10);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fillStyle = land;
  ctx.fill();

  // Warm stone bridge abutment cap anchoring land to viaduct
  ctx.fillStyle = isDark ? "#3D3932" : "#CFC6B5";
  ctx.fillRect(vStartX - 3, vTopY - 6, 9, 28);
  ctx.strokeStyle = isDark ? "rgba(18, 16, 13, 0.52)" : "rgba(70, 82, 66, 0.25)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(vStartX - 3, vTopY - 6);
  ctx.lineTo(vStartX - 3, vTopY + 22);
  ctx.stroke();

  // Coastal cypress accents seated safely behind the curve
  drawPineTree(
    ctx, w * 0.08, horizonY + 28, 0.72, Math.sin(t * 0.7) * 0.02,
    isDark ? "#1E2D24" : "#254638", isDark ? "#385642" : "#447052"
  );
  if (normChosen > 0.32) {
    drawPineTree(
      ctx, w * 0.18, horizonY + 26, 0.54, Math.sin(t * 0.8 + 1) * 0.02,
      isDark ? "#1E2D24" : "#254638", isDark ? "#385642" : "#447052"
    );
  }
  drawPineTree(
    ctx, w * 0.39, horizonY + 20, 0.46, Math.sin(t * 0.65 + 2) * 0.02,
    isDark ? "#1E2D24" : "#254638", isDark ? "#385642" : "#447052"
  );

  // 5. Compute unified Mainline samples (monotonic vertical rise -> flat viaduct deck)
  const mP0: [number, number] = [w * 0.34, h + 10];
  const mCP1: [number, number] = [w * 0.34, deckY + 54];
  const mCP2: [number, number] = [vStartX - 40, deckY];
  const mP1: [number, number] = [vStartX + 4, deckY];
  const deckEndX = w + 18;

  type RailSample = {
    x: number;
    y: number;
    tx: number;
    ty: number;
    nx: number;
    ny: number;
    halfGauge: number;
  };
  const samples: RailSample[] = [];
  const curveSteps = 30;
  const deckSteps = 22;
  const totalSteps = curveSteps + deckSteps;

  for (let i = 0; i <= curveSteps; i++) {
    const u = i / curveSteps;
    const [x, y] = cPoint(mP0[0], mP0[1], mCP1[0], mCP1[1], mCP2[0], mCP2[1], mP1[0], mP1[1], u);
    const [tx, ty] = cTangent(mP0[0], mP0[1], mCP1[0], mCP1[1], mCP2[0], mCP2[1], mP1[0], mP1[1], u);
    const overall = i / totalSteps;
    const halfGauge = 5.0 - overall * 2.2;
    // Blend sleeper normal subtly upright near bridge so no awkward kink at abutment
    const blend = Math.pow(u, 2.2);
    const rawNx = -ty;
    const rawNy = tx;
    const bxn = rawNx * (1 - blend) + 0 * blend;
    const byn = rawNy * (1 - blend) + 1 * blend;
    const blen = Math.hypot(bxn, byn) || 1;
    samples.push({ x, y, tx, ty, nx: bxn / blen, ny: byn / blen, halfGauge });
  }
  for (let i = 1; i <= deckSteps; i++) {
    const u = i / deckSteps;
    const overall = (curveSteps + i) / totalSteps;
    samples.push({
      x: mP1[0] + (deckEndX - mP1[0]) * u,
      y: deckY,
      tx: 1,
      ty: 0,
      nx: 0,
      ny: 1,
      halfGauge: 5.0 - overall * 2.2,
    });
  }

  // 6. Anchor retired siding directly at a tangent-matched turnout switch (idx 7 ≈ 23%)
  const swIdx = 7;
  const sw = samples[swIdx];
  const sidP0: [number, number] = [sw.x, sw.y];
  const sidCP1: [number, number] = [sw.x + sw.tx * 28 - 22, sw.y + sw.ty * 28 - 22];
  const sidP1: [number, number] = [w * 0.04, horizonY + 46];

  ctx.save();
  ctx.globalAlpha = clamp(0.28 + normHabit * 0.56 + revPulse * 0.28, 0.28, 0.96);
  // Muted siding gravel bed
  ctx.strokeStyle = isDark ? "rgba(56, 51, 44, 0.55)" : "rgba(138, 128, 110, 0.42)";
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(sidP0[0], sidP0[1]);
  ctx.quadraticCurveTo(sidCP1[0], sidCP1[1], sidP1[0], sidP1[1]);
  ctx.stroke();

  // Siding sleepers
  ctx.strokeStyle = isDark ? "#433E36" : "#7E7262";
  ctx.lineWidth = 2;
  for (let s = 1; s < 14; s++) {
    const u = s / 14;
    const [px, py] = qPoint(sidP0[0], sidP0[1], sidCP1[0], sidCP1[1], sidP1[0], sidP1[1], u);
    const [tx, ty] = qTangent(sidP0[0], sidP0[1], sidCP1[0], sidCP1[1], sidP1[0], sidP1[1], u);
    const halfTie = 6.2 * (1 - u * 0.48);
    ctx.beginPath();
    ctx.moveTo(px - ty * halfTie, py + tx * halfTie);
    ctx.lineTo(px + ty * halfTie, py - tx * halfTie);
    ctx.stroke();
  }

  // Oxidized siding rails
  ctx.strokeStyle = revPulse > 0.05 ? "#DF9C48" : isDark ? "#5A5348" : "#857A6B";
  ctx.lineWidth = 1.6;
  for (const sign of [-1, 1]) {
    ctx.beginPath();
    for (let s = 0; s <= 22; s++) {
      const u = s / 22;
      const [px, py] = qPoint(sidP0[0], sidP0[1], sidCP1[0], sidCP1[1], sidP1[0], sidP1[1], u);
      const [tx, ty] = qTangent(sidP0[0], sidP0[1], sidCP1[0], sidCP1[1], sidP1[0], sidP1[1], u);
      const hg = sw.halfGauge * (1 - u * 0.56);
      const rx = px - ty * hg * sign;
      const ry = py + tx * hg * sign;
      if (s === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Sage moss reclaiming unused siding
  const reclaimCount = Math.round((1 - normHabit) * 8);
  for (let i = 0; i < reclaimCount; i++) {
    const u = 0.24 + i * 0.088;
    const [gx, gy] = qPoint(sidP0[0], sidP0[1], sidCP1[0], sidCP1[1], sidP1[0], sidP1[1], u);
    drawSoftGrassClump(
      ctx, gx + Math.sin(i * 2.4) * 5, gy, 0.7, Math.sin(t + i) * 0.16,
      isDark ? "#2A3E31" : "#4E7052", isDark ? "#4D7359" : "#34543B"
    );
  }

  // 7. Sunlit Gravel Ballast Roadbed under the active mainline (keeps light mode crisp & grounded!)
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (let i = 0; i < samples.length; i++) {
    const sp = samples[i];
    if (i === 0) ctx.moveTo(sp.x, sp.y + 1);
    else ctx.lineTo(sp.x, sp.y + 1);
  }
  ctx.strokeStyle = isDark ? "rgba(22, 20, 17, 0.45)" : "rgba(74, 92, 68, 0.28)";
  ctx.lineWidth = 17.5;
  ctx.stroke();

  ctx.beginPath();
  for (let i = 0; i < samples.length; i++) {
    const sp = samples[i];
    if (i === 0) ctx.moveTo(sp.x, sp.y + 0.5);
    else ctx.lineTo(sp.x, sp.y + 0.5);
  }
  ctx.strokeStyle = isDark ? "#3A352D" : "#F1E6CE";
  ctx.lineWidth = 14;
  ctx.stroke();
  ctx.restore();

  // 8. Mainline sleepers (tucked cleanly onto ballast bed, zero overhang above headland!)
  ctx.strokeStyle = isDark ? "#4C453B" : "#6A5D4D";
  ctx.lineCap = "round";
  for (let i = 0; i < samples.length; i += 2) {
    const sp = samples[i];
    const halfTie = sp.halfGauge + 2.4;
    ctx.lineWidth = Math.max(1.3, 3.0 - (i / samples.length) * 1.6);
    ctx.beginPath();
    ctx.moveTo(sp.x + sp.nx * halfTie, sp.y + sp.ny * halfTie);
    ctx.lineTo(sp.x - sp.nx * halfTie, sp.y - sp.ny * halfTie);
    ctx.stroke();
  }

  // 9. Twin emphasized mainline steel rails (deep emerald base + bright burnished gold-ivory top edge)
  const railBaseGrad = ctx.createLinearGradient(w * 0.34, h, w, deckY);
  if (isDark) {
    railBaseGrad.addColorStop(0, "#75B494");
    railBaseGrad.addColorStop(0.55, "#9DD1B3");
    railBaseGrad.addColorStop(1, "#F3D999");
  } else {
    railBaseGrad.addColorStop(0, "#206346");
    railBaseGrad.addColorStop(0.58, "#1F6849");
    railBaseGrad.addColorStop(1, "#B0893D");
  }
  for (const sign of [-1, 1]) {
    ctx.strokeStyle = railBaseGrad;
    ctx.lineWidth = 2.4 + normChosen * 0.9;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i < samples.length; i++) {
      const sp = samples[i];
      const rx = sp.x + sp.nx * sp.halfGauge * sign;
      const ry = sp.y + sp.ny * sp.halfGauge * sign;
      if (i === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.stroke();

    // Burnished sunlit inner highlight
    ctx.strokeStyle = isDark ? "rgba(255, 240, 198, 0.42)" : "rgba(249, 230, 172, 0.85)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (let i = 0; i < samples.length; i++) {
      const sp = samples[i];
      const rx = sp.x + sp.nx * (sp.halfGauge * sign) - sp.nx * 0.4;
      const ry = sp.y + sp.ny * (sp.halfGauge * sign) - 0.8;
      if (i === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.stroke();
  }

  // Front thin stone viaduct parapet fascia so rails look seated inside the bridge deck
  ctx.fillStyle = isDark ? "#3A3630" : "#D6CEBD";
  ctx.fillRect(vStartX - 2, deckY + 4.5, w + 24 - vStartX, 3.2);

  // Subtle moving sunlight glint gliding smoothly up mainline and over the viaduct
  if (normChosen > 0.12) {
    const idx = Math.floor(((t * 0.16) % 1) * (samples.length - 1));
    const gp = samples[idx];
    const gl = ctx.createRadialGradient(gp.x, gp.y, 0, gp.x, gp.y, 18);
    gl.addColorStop(0, "rgba(250, 230, 172, 0.78)");
    gl.addColorStop(1, "rgba(250, 230, 172, 0)");
    ctx.fillStyle = gl;
    ctx.beginPath();
    ctx.arc(gp.x, gp.y, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Turnout switch lantern right beside the frog (flashes warm amber during reversionPulse)
  const lanternGlow =
    revPulse > 0.05
      ? 0.55 + revPulse * 0.4
      : isDark
      ? 0.52
      : 0.28;
  drawStoneLantern(ctx, sw.x - 24, sw.y + 4, 0.84, lanternGlow, isDark);

  if (revPulse > 0.05) {
    const swGlow = ctx.createRadialGradient(sw.x, sw.y, 0, sw.x, sw.y, 34);
    swGlow.addColorStop(0, `rgba(227, 163, 76, ${revPulse * 0.46})`);
    swGlow.addColorStop(1, "rgba(227, 163, 76, 0)");
    ctx.fillStyle = swGlow;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, 34, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBrainHemisphere(
  ctx: CanvasRenderingContext2D,
  sign: -1 | 1,
  fill: CanvasGradient | string,
  stroke: string,
  sulciColor: string
) {
  ctx.save();
  ctx.scale(sign, 1);

  // Outer sculpted cortical lobe (anterior frontal pole -> lateral parietal/temporal -> occipital pole -> fissure)
  ctx.beginPath();
  ctx.moveTo(0, -76);
  ctx.bezierCurveTo(6, -86, 26, -88, 42, -80);
  ctx.bezierCurveTo(62, -70, 78, -50, 84, -26);
  // Subtle lateral Sylvian / temporal contour
  ctx.bezierCurveTo(96, -12, 98, 12, 88, 30);
  ctx.bezierCurveTo(84, 48, 70, 62, 48, 67);
  ctx.bezierCurveTo(28, 72, 10, 64, 0, 52);
  ctx.closePath();

  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Editorial cortical sulci (gyral folds) — subtle hairline curves giving unmistakable brain anatomy
  ctx.strokeStyle = sulciColor;
  ctx.lineWidth = 1.05;
  ctx.lineCap = "round";

  const sulci: Array<[number, number, number, number, number, number, number, number]> = [
    // Superior frontal gyrus
    [14, -68, 28, -58, 26, -42, 14, -30],
    // Middle / inferior frontal sulcus
    [34, -70, 52, -58, 56, -42, 42, -32],
    // Precentral curve
    [16, -24, 38, -22, 62, -26, 74, -14],
    // Central sulcus (signature oblique ridge)
    [10, -4, 34, -8, 60, -2, 82, 10],
    // Postcentral / lateral curve
    [48, 12, 64, 22, 74, 18, 82, 26],
    // Parietal fold
    [16, 18, 34, 22, 46, 36, 56, 48],
    // Occipital curve
    [16, 46, 32, 54, 48, 56, 60, 48],
  ];

  for (const [x0, y0, c1x, c1y, c2x, c2y, x1, y1] of sulci) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, x1, y1);
    ctx.stroke();
  }

  ctx.restore();
}

function renderNeuralHorizon(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  snap: HebbSnapshot,
  isDark: boolean,
  habitName: string,
  revPulse: number
) {
  const normChosen = clamp((snap.chosenPathWeight - 1500) / 8500, 0, 1);
  const normHabit = clamp((snap.habitGrooveWeight - 1200) / 8800, 0, 1);
  const cx = w * 0.5;
  const cy = h * 0.49;
  const s = Math.min(w / 390, h / 270) * 0.82;

  const bg = ctx.createRadialGradient(cx, cy, 12, cx, cy, Math.max(w, h) * 0.78);
  if (isDark) {
    bg.addColorStop(0, "#23201B");
    bg.addColorStop(0.58, "#1B1915");
    bg.addColorStop(1, "#181613");
  } else {
    bg.addColorStop(0, "#FAF7EF");
    bg.addColorStop(0.62, "#EAE5D8");
    bg.addColorStop(1, "#DDD7C8");
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);

  // Concentric optical calibration rings
  ctx.strokeStyle = isDark ? "rgba(218, 208, 190, 0.08)" : "rgba(28, 33, 30, 0.07)";
  ctx.lineWidth = 1;
  [82, 118, 152].forEach((r) => {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  const outlineColor = isDark ? "rgba(232, 224, 210, 0.30)" : "rgba(28, 33, 30, 0.28)";
  const sulciColor = isDark ? "rgba(226, 216, 198, 0.16)" : "rgba(28, 33, 30, 0.15)";

  // Cerebellum peeking beneath posterior occipital poles with horizontal folia
  for (const sign of [-1, 1] as const) {
    ctx.save();
    ctx.scale(sign, 1);
    ctx.beginPath();
    ctx.ellipse(24, 62, 26, 17, -0.14, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? "rgba(181, 174, 160, 0.07)" : "rgba(51, 84, 109, 0.06)";
    ctx.fill();
    ctx.strokeStyle = isDark ? "rgba(232, 224, 210, 0.22)" : "rgba(28, 33, 30, 0.20)";
    ctx.lineWidth = 1.05;
    ctx.stroke();

    ctx.strokeStyle = sulciColor;
    ctx.lineWidth = 0.85;
    for (const fy of [57, 62, 67]) {
      ctx.beginPath();
      ctx.moveTo(6, fy - 1);
      ctx.quadraticCurveTo(24, fy + 2.5, 42, fy - 1.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Distinct left (habit loop) and strongly emphasized right (chosen path) hemisphere fills
  const leftFill = ctx.createLinearGradient(-90, -80, 0, 70);
  if (isDark) {
    leftFill.addColorStop(0, `rgba(227, 163, 76, ${0.06 + normHabit * 0.10 + revPulse * 0.10})`);
    leftFill.addColorStop(1, "rgba(143, 176, 196, 0.03)");
  } else {
    leftFill.addColorStop(0, `rgba(154, 90, 18, ${0.04 + normHabit * 0.12 + revPulse * 0.14})`);
    leftFill.addColorStop(1, "rgba(120, 108, 92, 0.03)");
  }
  const rightFill = ctx.createLinearGradient(0, -80, 90, 70);
  if (isDark) {
    rightFill.addColorStop(0, `rgba(98, 190, 145, ${0.10 + normChosen * 0.14})`);
    rightFill.addColorStop(1, "rgba(143, 176, 196, 0.04)");
  } else {
    rightFill.addColorStop(0, `rgba(21, 93, 63, ${0.12 + normChosen * 0.16})`);
    rightFill.addColorStop(1, `rgba(44, 163, 112, ${0.06 + normChosen * 0.08})`);
  }

  drawBrainHemisphere(ctx, -1, leftFill, outlineColor, sulciColor);
  drawBrainHemisphere(ctx, 1, rightFill, outlineColor, sulciColor);

  // Subtle longitudinal fissure depth line along midline
  ctx.strokeStyle = isDark ? "rgba(17, 16, 14, 0.60)" : "rgba(28, 33, 30, 0.25)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -76);
  ctx.lineTo(0, 52);
  ctx.stroke();

  const ox = 0;
  const oy = 32;
  const greenRgb = isDark ? "98, 190, 145" : "21, 93, 63";
  const greenBrightRgb = isDark ? "134, 214, 175" : "44, 163, 112";
  const amberRgb = isDark ? "227, 163, 76" : "154, 90, 18";
  const goldRgb = isDark ? "245, 216, 146" : "214, 160, 48";

  // Symmetric 5-branch cortical tracts per hemisphere
  const baseTracts = [
    { cp1x: 22, cp1y: 6, cp2x: 54, cp2y: -20, ex: 68, ey: -44, req: 0 },
    { cp1x: 12, cp1y: -4, cp2x: 24, cp2y: -36, ex: 32, ey: -66, req: 0.14 },
    { cp1x: 28, cp1y: 12, cp2x: 62, cp2y: 6, ex: 78, ey: -14, req: 0.28 },
    { cp1x: 18, cp1y: -12, cp2x: 38, cp2y: -32, ex: 52, ey: -56, req: 0.45 },
    { cp1x: 24, cp1y: 24, cp2x: 48, cp2y: 30, ex: 64, ey: 18, req: 0.62 },
  ];

  // LEFT HEMISPHERE: Compulsive / Habit loop (thinner when low, pulses gently on reversion)
  for (let i = 0; i < baseTracts.length; i++) {
    const tr = baseTracts[i];
    const strength = clamp(0.24 + normHabit * 0.72 + revPulse * 0.32 - i * 0.05, 0.18, 1);

    ctx.strokeStyle = `rgba(${amberRgb}, ${0.10 * strength})`;
    ctx.lineWidth = 4.0 + strength * 4.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.bezierCurveTo(-tr.cp1x, tr.cp1y, -tr.cp2x, tr.cp2y, -tr.ex, tr.ey);
    ctx.stroke();

    ctx.strokeStyle = `rgba(${amberRgb}, ${0.24 + strength * 0.62})`;
    ctx.lineWidth = 1.0 + strength * 1.8;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.bezierCurveTo(-tr.cp1x, tr.cp1y, -tr.cp2x, tr.cp2y, -tr.ex, tr.ey);
    ctx.stroke();

    if ((normHabit > 0.18 && i < 3) || revPulse > 0.05) {
      const p = revPulse > 0.05 ? 1 - revPulse : (t * (0.20 + i * 0.025) + i * 0.31) % 1;
      const [px, py] = cPoint(ox, oy, -tr.cp1x, tr.cp1y, -tr.cp2x, tr.cp2y, -tr.ex, tr.ey, p);
      const glow = ctx.createRadialGradient(px, py, 0, px, py, revPulse > 0.05 ? 10 : 7.5);
      glow.addColorStop(0, `rgba(${amberRgb}, ${revPulse > 0.05 ? 0.85 * revPulse : 0.65 * normHabit})`);
      glow.addColorStop(1, `rgba(${amberRgb}, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py, revPulse > 0.05 ? 10 : 7.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = `rgba(${amberRgb}, ${0.34 + strength * 0.56})`;
    ctx.beginPath();
    ctx.arc(-tr.ex, tr.ey, 1.8 + strength * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // RIGHT HEMISPHERE: Strongly emphasized myelinated Chosen path
  for (let i = 0; i < baseTracts.length; i++) {
    const tr = baseTracts[i];
    const unlocked = normChosen >= tr.req || i === 0;
    const strength = unlocked
      ? i === 0
        ? Math.max(0.36, normChosen)
        : clamp(0.30 + ((normChosen - tr.req) / 0.25) * 0.70, 0.30, 1)
      : 0.18;

    ctx.strokeStyle = `rgba(${greenBrightRgb}, ${0.22 * strength})`;
    ctx.lineWidth = 6.2 + strength * 5.8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.bezierCurveTo(tr.cp1x, tr.cp1y, tr.cp2x, tr.cp2y, tr.ex, tr.ey);
    ctx.stroke();

    ctx.strokeStyle = `rgba(${greenRgb}, ${0.42 + strength * 0.56})`;
    ctx.lineWidth = 1.6 + strength * 2.5;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.bezierCurveTo(tr.cp1x, tr.cp1y, tr.cp2x, tr.cp2y, tr.ex, tr.ey);
    ctx.stroke();

    if (normChosen > 0.08 && unlocked) {
      const p = (t * (0.28 + i * 0.03) + i * 0.19) % 1;
      const [px, py] = cPoint(ox, oy, tr.cp1x, tr.cp1y, tr.cp2x, tr.cp2y, tr.ex, tr.ey, p);
      const glow = ctx.createRadialGradient(px, py, 0, px, py, 9.5);
      glow.addColorStop(0, `rgba(${goldRgb}, ${0.92 * strength})`);
      glow.addColorStop(1, `rgba(${goldRgb}, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py, 9.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = `rgba(${greenRgb}, ${0.50 + strength * 0.48})`;
    ctx.beginPath();
    ctx.arc(tr.ex, tr.ey, 2.4 + strength * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Corpus callosum choice origin
  ctx.fillStyle = isDark ? "#211F1B" : "#FAF7EF";
  ctx.beginPath();
  ctx.arc(ox, oy, 8.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = isDark ? "rgba(232, 224, 210, 0.35)" : "rgba(21, 93, 63, 0.55)";
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(ox, oy, 8.2 + Math.sin(t * 1.4) * 1.1, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = isDark ? "#F2ECE1" : "#155D3F";
  ctx.beginPath();
  ctx.arc(ox, oy, 3.6, 0, Math.PI * 2);
  ctx.fill();

  // Whisper-quiet hemisphere labels seated cleanly beneath each lobe
  const shortHabit = habitName.length > 14 ? `${habitName.slice(0, 12)}…` : habitName;
  ctx.font = '600 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.fillStyle = `rgba(${amberRgb}, ${0.72 + normHabit * 0.24})`;
  ctx.fillText(`${shortHabit} loop`, -64, 88);
  ctx.fillStyle = `rgba(${greenRgb}, ${0.80 + normChosen * 0.20})`;
  ctx.fillText("Chosen path", 64, 88);

  ctx.restore();
}

export function PathwaysArtwork({
  snapshot,
  artwork,
  theme,
  habitName,
  reversionPulseAt,
}: PathwaysArtworkProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    const startMs = performance.now();

    const drawFrame = (nowMs: number) => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(300, Math.round(rect.width));
      const h = Math.max(220, Math.round(rect.height));
      const dpr = Math.min(2, window.devicePixelRatio || 1);

      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const elapsed = prefersReduced ? 0 : (nowMs - startMs) / 1000;
      const isDark = theme === "dark";
      const revAge = reversionPulseAt ? Date.now() - reversionPulseAt : 9999;
      const revPulse =
        !prefersReduced && revAge >= 0 && revAge < 2400
          ? Math.max(0, 1 - revAge / 2400)
          : 0;

      if (artwork === "valley_path") {
        renderValleyPath(ctx, w, h, elapsed, snapshot, isDark, revPulse);
      } else if (artwork === "coastal_rail") {
        renderCoastalRail(ctx, w, h, elapsed, snapshot, isDark, revPulse);
      } else {
        renderNeuralHorizon(ctx, w, h, elapsed, snapshot, isDark, habitName, revPulse);
      }

      ctx.restore();

      if (!prefersReduced) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [snapshot, artwork, theme, habitName, reversionPulseAt]);

  const ariaScene =
    artwork === "valley_path"
      ? `Valley Path scene for ${habitName}: ${snapshot.cleanStreakDays} clear days strengthening the sunlit trail as soft meadow grass reclaims the old road.`
      : artwork === "coastal_rail"
      ? `Coastal Rail scene for ${habitName}: ${snapshot.cleanStreakDays} clear days guiding the main line across a stone arch viaduct past a quiet siding.`
      : `Neural Horizon scene for ${habitName}: ${snapshot.cleanStreakDays} clear days reinforcing chosen pathways while the old loop dims.`;

  return (
    <div
      className="relative w-full h-[270px] sm:h-[285px] overflow-hidden shrink-0 select-none"
      role="img"
      aria-label={ariaScene}
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-14"
        style={{
          background:
            "linear-gradient(to bottom, rgba(0,0,0,0) 0%, var(--hebb-canvas) 96%)",
        }}
      />
    </div>
  );
}
