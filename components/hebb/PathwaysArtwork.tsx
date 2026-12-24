"use client";

import React, { useEffect, useRef } from "react";
import type { ArtworkStyle, HebbSnapshot, ThemeMode } from "@/lib/hebb/types";

interface PathwaysArtworkProps {
  snapshot: HebbSnapshot;
  artwork: ArtworkStyle;
  theme: ThemeMode;
  habitName: string;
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
  isDark: boolean
) {
  const normChosen = clamp((snap.chosenPathWeight - 1500) / 8500, 0, 1);
  const normHabit = clamp((snap.habitGrooveWeight - 1200) / 8800, 0, 1);
  const horizonY = h * 0.45;
  const forkX = w * 0.5;
  const forkY = h * 0.88;

  // 1. Sky gradient (Warm limestone dawn vs Moonlit coastal twilight)
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 34);
  if (isDark) {
    sky.addColorStop(0, "#0A1219");
    sky.addColorStop(0.55, "#152530");
    sky.addColorStop(1, snap.junctionState === "amber_pulse" ? "#383029" : "#223842");
  } else {
    sky.addColorStop(0, "#B7C8C5");
    sky.addColorStop(0.45, "#DDE1D4");
    sky.addColorStop(0.84, snap.junctionState === "amber_pulse" ? "#F0DDC0" : "#EFE6D2");
    sky.addColorStop(1, "#F5EFE1");
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Positioned cleanly in open center-right sky away from top-right Sliders/SOS pills!
  const orbX = w * 0.55;
  const orbY = h * 0.31;
  if (isDark) {
    ctx.fillStyle = "rgba(239, 236, 230, 0.52)";
    const stars = [
      [0.12, 0.24, 1.0], [0.22, 0.30, 0.8], [0.32, 0.16, 1.1], [0.43, 0.25, 0.85],
      [0.68, 0.24, 0.9], [0.81, 0.29, 0.75], [0.89, 0.35, 1.0], [0.08, 0.36, 0.7],
      [0.46, 0.14, 0.7], [0.62, 0.15, 0.8],
    ];
    for (let i = 0; i < stars.length; i++) {
      const [sx, sy, sr] = stars[i];
      ctx.globalAlpha = 0.4 + 0.38 * Math.sin(t * 0.85 + i * 1.7);
      ctx.beginPath();
      ctx.arc(sx * w, sy * h, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    const mGlow = ctx.createRadialGradient(orbX, orbY, 2, orbX, orbY, 54);
    mGlow.addColorStop(0, "rgba(239, 236, 224, 0.32)");
    mGlow.addColorStop(1, "rgba(239, 236, 224, 0)");
    ctx.fillStyle = mGlow;
    ctx.beginPath();
    ctx.arc(orbX, orbY, 54, 0, Math.PI * 2);
    ctx.fill();

    drawTranslucentCrescentMoon(ctx, orbX, orbY, 13);
  } else {
    const sunHalo = ctx.createRadialGradient(orbX, orbY, 8, orbX, orbY, 92);
    sunHalo.addColorStop(0, "rgba(255, 246, 218, 0.9)");
    sunHalo.addColorStop(0.4, "rgba(247, 224, 178, 0.34)");
    sunHalo.addColorStop(1, "rgba(247, 224, 178, 0)");
    ctx.fillStyle = sunHalo;
    ctx.beginPath();
    ctx.arc(orbX, orbY, 92, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#FFF7E2";
    ctx.beginPath();
    ctx.arc(orbX, orbY, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Four atmospheric mountain & hill layers
  drawLayeredRidge(
    ctx, w, h, horizonY, 17, 9, 2.2, 4.1, 0.7,
    isDark ? "#1C2F39" : "#AEBEB7"
  );

  const mistShift = Math.sin(t * 0.22) * 14;
  const mist1 = ctx.createLinearGradient(0, horizonY - 8, 0, horizonY + 34);
  mist1.addColorStop(0, isDark ? "rgba(180,200,206,0)" : "rgba(245,240,228,0)");
  mist1.addColorStop(0.5, isDark ? "rgba(180,200,206,0.12)" : "rgba(248,243,232,0.52)");
  mist1.addColorStop(1, isDark ? "rgba(180,200,206,0)" : "rgba(245,240,228,0)");
  ctx.fillStyle = mist1;
  ctx.fillRect(0, horizonY - 8 + mistShift * 0.1, w, 42);

  drawLayeredRidge(
    ctx, w, h, horizonY + 24, 13, 10, 2.7, 3.3, 2.1,
    isDark ? "#1A2B30" : "#8EA698"
  );
  drawLayeredRidge(
    ctx, w, h, horizonY + 46, 11, 7, 2.0, 4.2, 4.0,
    isDark ? "#182826" : "#6D8C79"
  );

  // Foreground rolling meadow floor
  const floorGrad = ctx.createLinearGradient(0, horizonY + 44, 0, h);
  if (isDark) {
    floorGrad.addColorStop(0, "#1D302A");
    floorGrad.addColorStop(0.55, "#192622");
    floorGrad.addColorStop(1, "#12161A");
  } else {
    floorGrad.addColorStop(0, "#7D9B7E");
    floorGrad.addColorStop(0.5, "#9EB08D");
    floorGrad.addColorStop(1, "#E8E2D2");
  }
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 54);
  ctx.quadraticCurveTo(w * 0.5, horizonY + 34, w, horizonY + 52);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fillStyle = floorGrad;
  ctx.fill();

  // 3. Left Path: Old Worn Road (reclaimed softly by moss & grass)
  const oldOpacity = 0.24 + normHabit * 0.7;
  const oldBaseWidth = 10 + normHabit * 22;
  ctx.save();
  ctx.globalAlpha = oldOpacity;
  ctx.beginPath();
  ctx.moveTo(forkX - 4, h + 6);
  ctx.bezierCurveTo(forkX - 24, h * 0.80, w * 0.25, h * 0.68, w * 0.14, horizonY + 50);
  ctx.lineTo(w * 0.14 + 5 + normHabit * 4, horizonY + 50);
  ctx.bezierCurveTo(
    w * 0.28 + oldBaseWidth * 0.4, h * 0.68,
    forkX + oldBaseWidth * 0.25, h * 0.82,
    forkX + oldBaseWidth * 0.8, h + 6
  );
  ctx.closePath();
  ctx.fillStyle = isDark ? "#333A3F" : "#A69B8A";
  ctx.fill();
  ctx.restore();

  // Soft grass/moss clumps reclaiming old road
  const reclaimCount = Math.round((1 - normHabit) * 10);
  const mossBase = isDark ? "#244338" : "#5B7E60";
  const mossTip = isDark ? "#4B7A63" : "#3E6247";
  for (let i = 0; i < reclaimCount; i++) {
    const p = 0.18 + (i / 10) * 0.64;
    const gx = forkX + (w * 0.16 - forkX) * p + Math.sin(i * 4.3) * 10;
    const gy = forkY + (horizonY + 52 - forkY) * p;
    drawSoftGrassClump(ctx, gx, gy, 0.72 + (1 - p) * 0.38, Math.sin(t * 1.2 + i) * 0.2, mossBase, mossTip);
  }

  // 4. Right Path: Sunlit Open Path (widens smoothly with subtle warm stones)
  const newWidth = 10 + normChosen * 26;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(forkX - 6, h + 6);
  ctx.bezierCurveTo(forkX + 12, h * 0.78, w * 0.68, h * 0.68, w * 0.78, horizonY + 48);
  ctx.lineTo(w * 0.78 + 6 + normChosen * 9, horizonY + 48);
  ctx.bezierCurveTo(
    w * 0.74 + newWidth * 0.45, h * 0.68,
    forkX + newWidth * 0.88, h * 0.80,
    forkX + newWidth * 1.22, h + 6
  );
  ctx.closePath();

  const pathGrad = ctx.createLinearGradient(forkX, h, w * 0.78, horizonY + 48);
  if (isDark) {
    pathGrad.addColorStop(0, "#2F4540");
    pathGrad.addColorStop(0.55, "#4E7060");
    pathGrad.addColorStop(1, "#A8B59B");
  } else {
    pathGrad.addColorStop(0, "#D8CEB8");
    pathGrad.addColorStop(0.55, "#EAE1CA");
    pathGrad.addColorStop(1, "#FCF4DE");
  }
  ctx.fillStyle = pathGrad;
  ctx.fill();

  // Subtle widely-spaced stepping stones well clear of bottom gradient feather
  const stoneCount = Math.min(7, Math.round(normChosen * 8));
  for (let i = 0; i < stoneCount; i++) {
    const p = 0.20 + i * 0.105;
    const sx = forkX + (w * 0.78 - forkX) * Math.pow(p, 0.92);
    const sy = forkY + (horizonY + 52 - forkY) * p;
    const sr = (1 - p * 0.62) * (5 + normChosen * 2.5);
    ctx.beginPath();
    ctx.ellipse(sx, sy, sr * 1.25, sr * 0.36, -0.22, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? "rgba(224, 228, 214, 0.26)" : "rgba(255, 250, 236, 0.66)";
    ctx.fill();
  }
  ctx.restore();

  // 5. Layered painterly pine groves
  const treeDark = isDark ? "#1C3530" : "#2D5242";
  const treeLight = isDark ? "#335B4C" : "#4E7C5E";
  const treeSpecs = [
    { x: 0.08, y: horizonY + 56, s: 0.84, req: 0 },
    { x: 0.92, y: horizonY + 58, s: 0.80, req: 0 },
    { x: 0.64, y: h * 0.62, s: 0.56, req: 0.14 },
    { x: 0.86, y: h * 0.66, s: 0.72, req: 0.24 },
    { x: 0.57, y: h * 0.68, s: 0.64, req: 0.38 },
    { x: 0.94, y: h * 0.74, s: 0.90, req: 0.48 },
    { x: 0.67, y: h * 0.59, s: 0.50, req: 0.56 },
    { x: 0.78, y: h * 0.76, s: 0.78, req: 0.66 },
    { x: 0.88, y: h * 0.80, s: 0.96, req: 0.76 },
    { x: 0.52, y: h * 0.64, s: 0.60, req: 0.86 },
  ];

  for (let i = 0; i < treeSpecs.length; i++) {
    const tr = treeSpecs[i];
    if (normChosen < tr.req) continue;
    const grow = clamp((normChosen - tr.req) / 0.16, 0.35, 1);
    const sway = Math.sin(t * 0.72 + i * 1.1) * 0.025;
    drawPineTree(ctx, tr.x * w, tr.y, tr.s * grow, sway, treeDark, treeLight);
  }

  // Warm stone lantern near right shoulder (away from bottom fade edge)
  if (normChosen > 0.18 || snap.junctionState === "amber_pulse") {
    const glow =
      snap.junctionState === "amber_pulse"
        ? 0.55 + 0.14 * Math.sin(t * 1.8)
        : isDark
        ? 0.46
        : 0.24;
    drawStoneLantern(ctx, forkX + 38, forkY - 28, 0.92, glow, isDark);
  }

  // 6. Calm atmospheric weather response on recent slips
  if (snap.junctionState === "red_notch") {
    ctx.strokeStyle = isDark ? "rgba(210, 224, 232, 0.20)" : "rgba(70, 96, 108, 0.16)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 22; i++) {
      const rx = ((i * 39 + t * 48) % (w + 40)) - 20;
      const ry = ((i * 55 + t * 155) % h);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 16);
      ctx.stroke();
    }
  } else if (snap.junctionState === "red_plus_overcast") {
    ctx.fillStyle = isDark ? "rgba(18, 22, 26, 0.32)" : "rgba(232, 228, 218, 0.34)";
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
 * Overhauled Coastal Rail: true open 5-arch stone viaduct over shimmering sea,
 * left headland supporting the bridge abutment, and a C1-smooth mainline track
 * sweeping up the embankment directly onto the flat viaduct parapet deck.
 */
function renderCoastalRail(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  snap: HebbSnapshot,
  isDark: boolean
) {
  const normChosen = clamp((snap.chosenPathWeight - 1500) / 8500, 0, 1);
  const normHabit = clamp((snap.habitGrooveWeight - 1200) / 8800, 0, 1);
  const horizonY = h * 0.42;
  const seaBottomY = horizonY + 86;

  // 1. Sky
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
  if (isDark) {
    sky.addColorStop(0, "#0A131C");
    sky.addColorStop(1, "#1D3645");
  } else {
    sky.addColorStop(0, "#ADC3CC");
    sky.addColorStop(0.55, "#D6E1DF");
    sky.addColorStop(1, "#F3EBDC");
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Soft distant headland behind sea
  drawLayeredRidge(
    ctx, w, horizonY + 2, horizonY - 2, 12, 6, 1.8, 3.1, 0.4,
    isDark ? "#152630" : "#8AA2A4"
  );

  // Warm distant station lighthouse glow (well clear of top-right UI buttons)
  const bx = w * 0.78;
  const by = horizonY - 4;
  const beacon = ctx.createRadialGradient(bx, by, 1, bx, by, 34);
  beacon.addColorStop(0, `rgba(250, 214, 138, ${isDark ? 0.85 : 0.62})`);
  beacon.addColorStop(1, "rgba(250, 214, 138, 0)");
  ctx.fillStyle = beacon;
  ctx.beginPath();
  ctx.arc(bx, by, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFF2C8";
  ctx.beginPath();
  ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // 2. Luminous calm sea bay
  const sea = ctx.createLinearGradient(0, horizonY, 0, seaBottomY);
  if (isDark) {
    sea.addColorStop(0, "#193342");
    sea.addColorStop(0.5, "#152B37");
    sea.addColorStop(1, "#10212B");
  } else {
    sea.addColorStop(0, "#759AA6");
    sea.addColorStop(0.55, "#8CADB5");
    sea.addColorStop(1, "#A6BEBC");
  }
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizonY, w, seaBottomY - horizonY + 18);

  // Golden lighthouse vertical reflection shimmer on the water
  for (let i = 0; i < 9; i++) {
    const wy = horizonY + 6 + i * 5.8;
    const half = 3 + (i % 3) * 4 + Math.sin(t * 1.1 + i * 0.9) * 2.5;
    ctx.strokeStyle = isDark
      ? `rgba(250, 218, 146, ${0.34 - i * 0.03})`
      : `rgba(255, 248, 224, ${0.52 - i * 0.04})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(bx - half, wy);
    ctx.lineTo(bx + half, wy);
    ctx.stroke();
  }

  // 3. True Multi-Arch Stone Viaduct spanning cleanly over the open bay
  const vStartX = w * 0.42;
  const vTopY = horizonY + 26;
  const vDeckH = 6;
  const vPierBottom = seaBottomY + 8;
  const archCount = 5;
  const spanW = (w + 18 - vStartX) / archCount;

  // Punched-out semi-circular arches via evenodd fill so shimmering water shows through!
  ctx.save();
  ctx.beginPath();
  ctx.rect(vStartX, vTopY, w + 24 - vStartX, vPierBottom - vTopY);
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
  ctx.fillStyle = isDark ? "#28363E" : "#CEC6B6";
  ctx.fill("evenodd");

  // Crisp parapet rim highlight & subtle inner arch shadow lines
  ctx.fillStyle = isDark ? "#3A4B54" : "#DED7C8";
  ctx.fillRect(vStartX, vTopY - 2, w + 24 - vStartX, 5);
  ctx.strokeStyle = isDark ? "#1B262C" : "#9E9584";
  ctx.lineWidth = 1.2;
  for (let i = 0; i < archCount; i++) {
    const acx = vStartX + (i + 0.5) * spanW;
    const archR = spanW * 0.34;
    const archSpringY = vTopY + vDeckH + 22;
    ctx.beginPath();
    ctx.arc(acx, archSpringY, archR, Math.PI, 0, false);
    ctx.stroke();
  }
  ctx.restore();

  // 4. Left grassy headland meeting the left stone viaduct abutment cleanly
  const land = ctx.createLinearGradient(0, vTopY + 2, 0, h);
  if (isDark) {
    land.addColorStop(0, "#1D322D");
    land.addColorStop(0.55, "#172521");
    land.addColorStop(1, "#12161A");
  } else {
    land.addColorStop(0, "#7E9A7D");
    land.addColorStop(0.55, "#9BA98B");
    land.addColorStop(1, "#E8E2D2");
  }
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 34);
  ctx.quadraticCurveTo(w * 0.24, horizonY + 24, vStartX + 2, vTopY + 2);
  ctx.lineTo(vStartX + 2, vTopY + 22);
  ctx.quadraticCurveTo(vStartX + 4, seaBottomY - 6, vStartX + 12, seaBottomY + 8);
  ctx.lineTo(w, seaBottomY + 8);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fillStyle = land;
  ctx.fill();

  // Soft shoreline shadow along the headland drop-off
  ctx.strokeStyle = isDark ? "rgba(12, 20, 18, 0.45)" : "rgba(62, 86, 68, 0.24)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(vStartX + 2, vTopY + 2);
  ctx.lineTo(vStartX + 2, vTopY + 22);
  ctx.quadraticCurveTo(vStartX + 4, seaBottomY - 6, vStartX + 12, seaBottomY + 8);
  ctx.stroke();

  // Coastal cypress accents along the upper-left grassy headland
  drawPineTree(
    ctx, w * 0.09, horizonY + 46, 0.72, Math.sin(t * 0.7) * 0.02,
    isDark ? "#19302C" : "#2E5242", isDark ? "#2E5346" : "#4E7C5E"
  );
  if (normChosen > 0.35) {
    drawPineTree(
      ctx, w * 0.19, horizonY + 48, 0.56, Math.sin(t * 0.8 + 1) * 0.02,
      isDark ? "#19302C" : "#2E5242", isDark ? "#2E5346" : "#4E7C5E"
    );
  }

  // 5. Left retired siding rail fading gracefully into mossy grass
  const forkX = w * 0.30;
  const forkY = h * 0.85;
  const sidP0: [number, number] = [forkX, h + 10];
  const sidCP: [number, number] = [w * 0.18, h * 0.70];
  const sidP1: [number, number] = [-10, horizonY + 54];

  ctx.save();
  ctx.globalAlpha = 0.24 + normHabit * 0.62;
  ctx.strokeStyle = isDark ? "#535F66" : "#7C7365";
  ctx.lineWidth = 1.8;
  for (const offset of [-4.5, 4.5]) {
    ctx.beginPath();
    for (let s = 0; s <= 20; s++) {
      const u = s / 20;
      const [px, py] = qPoint(sidP0[0], sidP0[1], sidCP[0], sidCP[1], sidP1[0], sidP1[1], u);
      const [tx, ty] = qTangent(sidP0[0], sidP0[1], sidCP[0], sidCP[1], sidP1[0], sidP1[1], u);
      const nx = -ty * offset * (1 - u * 0.55);
      const ny = tx * offset * (1 - u * 0.55);
      if (s === 0) ctx.moveTo(px + nx, py + ny);
      else ctx.lineTo(px + nx, py + ny);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Soft meadow moss reclaiming the quiet siding
  const reclaimCount = Math.round((1 - normHabit) * 8);
  for (let i = 0; i < reclaimCount; i++) {
    const u = 0.22 + i * 0.085;
    const [gx, gy] = qPoint(sidP0[0], sidP0[1], sidCP[0], sidCP[1], sidP1[0], sidP1[1], u);
    drawSoftGrassClump(
      ctx, gx + Math.sin(i * 2.4) * 5, gy, 0.72, Math.sin(t + i) * 0.16,
      isDark ? "#244338" : "#5B7E60", isDark ? "#4B7A63" : "#3E6247"
    );
  }

  // 6. C1-smooth Mainline Track: sweeps up the embankment & rides directly on the viaduct deck!
  const deckY = vTopY - 1;
  const mP0: [number, number] = [forkX, h + 12];
  const mCP1: [number, number] = [w * 0.30, deckY + 58];
  const mCP2: [number, number] = [vStartX - 28, deckY];
  const mP1: [number, number] = [vStartX + 2, deckY];
  const deckEndX = w + 18;

  type RailSample = { x: number; y: number; tx: number; ty: number; halfGauge: number };
  const samples: RailSample[] = [];
  const curveSteps = 24;
  for (let i = 0; i <= curveSteps; i++) {
    const u = i / curveSteps;
    const [x, y] = cPoint(mP0[0], mP0[1], mCP1[0], mCP1[1], mCP2[0], mCP2[1], mP1[0], mP1[1], u);
    const [tx, ty] = cTangent(mP0[0], mP0[1], mCP1[0], mCP1[1], mCP2[0], mCP2[1], mP1[0], mP1[1], u);
    samples.push({ x, y, tx, ty, halfGauge: 5.5 * (1 - u * 0.62) });
  }
  const deckSteps = 18;
  for (let i = 1; i <= deckSteps; i++) {
    const u = i / deckSteps;
    samples.push({
      x: mP1[0] + (deckEndX - mP1[0]) * u,
      y: deckY,
      tx: 1,
      ty: 0,
      halfGauge: 5.5 * 0.38,
    });
  }

  // Sleepers: perpendicular along the embankment approach, short perspective ties across the viaduct deck
  ctx.strokeStyle = isDark ? "#3B474F" : "#6D6052";
  ctx.lineCap = "round";
  for (let i = 0; i < curveSteps; i += 2) {
    const u = i / curveSteps;
    const sp = samples[i];
    const halfTie = 10.5 * (1 - u * 0.56);
    ctx.lineWidth = Math.max(1.4, 3.6 * (1 - u * 0.58));
    ctx.beginPath();
    ctx.moveTo(sp.x - sp.ty * halfTie, sp.y + sp.tx * halfTie);
    ctx.lineTo(sp.x + sp.ty * halfTie, sp.y - sp.tx * halfTie);
    ctx.stroke();
  }
  ctx.lineWidth = 1.4;
  for (let x = mP1[0] + 6; x < deckEndX; x += 14) {
    ctx.beginPath();
    ctx.moveTo(x, deckY - 3.2);
    ctx.lineTo(x, deckY + 2.8);
    ctx.stroke();
  }

  // Twin gleaming parallel steel rails along the unified curve + viaduct deck
  const railGrad = ctx.createLinearGradient(forkX, h, w, deckY);
  railGrad.addColorStop(0, isDark ? "#87A597" : "#44544D");
  railGrad.addColorStop(0.58, isDark ? "#A9C4B4" : "#326B52");
  railGrad.addColorStop(1, isDark ? "#F0D59A" : "#C9A659");
  ctx.strokeStyle = railGrad;
  for (const sign of [-1, 1]) {
    ctx.lineWidth = 1.9 + normChosen * 1.05;
    ctx.beginPath();
    for (let i = 0; i < samples.length; i++) {
      const sp = samples[i];
      const rx = sp.x - sp.ty * sp.halfGauge * sign;
      const ry = sp.y + sp.tx * sp.halfGauge * sign;
      if (i === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.stroke();
  }

  // Subtle moving sunlight glint gliding seamlessly up the curve and across the viaduct
  if (normChosen > 0.12) {
    const idx = Math.floor(((t * 0.16) % 1) * (samples.length - 1));
    const gp = samples[idx];
    const gl = ctx.createRadialGradient(gp.x, gp.y, 0, gp.x, gp.y, 17);
    gl.addColorStop(0, "rgba(244, 224, 165, 0.72)");
    gl.addColorStop(1, "rgba(244, 224, 165, 0)");
    ctx.fillStyle = gl;
    ctx.beginPath();
    ctx.arc(gp.x, gp.y, 17, 0, Math.PI * 2);
    ctx.fill();
  }

  // Quiet switch lantern beside turnout (clear of bottom fade)
  drawStoneLantern(ctx, forkX - 28, forkY - 12, 0.86, isDark ? 0.52 : 0.25, isDark);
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
  habitName: string
) {
  const normChosen = clamp((snap.chosenPathWeight - 1500) / 8500, 0, 1);
  const normHabit = clamp((snap.habitGrooveWeight - 1200) / 8800, 0, 1);
  // Positioned cleanly between floating top header pills and feathered bottom horizon
  const cx = w * 0.5;
  const cy = h * 0.49;
  const s = Math.min(w / 390, h / 270) * 0.82;

  const bg = ctx.createRadialGradient(cx, cy, 12, cx, cy, Math.max(w, h) * 0.78);
  if (isDark) {
    bg.addColorStop(0, "#1A252B");
    bg.addColorStop(0.58, "#13191F");
    bg.addColorStop(1, "#0E1216");
  } else {
    bg.addColorStop(0, "#FAF8F2");
    bg.addColorStop(0.6, "#ECEAE1");
    bg.addColorStop(1, "#E0DED4");
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);

  // Concentric optical calibration rings
  ctx.strokeStyle = isDark ? "rgba(180, 200, 206, 0.08)" : "rgba(28, 33, 30, 0.06)";
  ctx.lineWidth = 1;
  [82, 118, 152].forEach((r) => {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  const outlineColor = isDark ? "rgba(220, 228, 224, 0.30)" : "rgba(28, 33, 30, 0.24)";
  const sulciColor = isDark ? "rgba(218, 230, 226, 0.16)" : "rgba(28, 33, 30, 0.14)";

  // Cerebellum peeking beneath posterior occipital poles with subtle horizontal folia
  for (const sign of [-1, 1] as const) {
    ctx.save();
    ctx.scale(sign, 1);
    ctx.beginPath();
    ctx.ellipse(24, 62, 26, 17, -0.14, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? "rgba(125, 166, 196, 0.07)" : "rgba(51, 84, 109, 0.05)";
    ctx.fill();
    ctx.strokeStyle = isDark ? "rgba(220, 228, 224, 0.22)" : "rgba(28, 33, 30, 0.18)";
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

  // Distinct left (habit loop) and right (chosen path) hemisphere fills
  const leftFill = ctx.createLinearGradient(-90, -80, 0, 70);
  if (isDark) {
    leftFill.addColorStop(0, `rgba(223, 156, 72, ${0.06 + normHabit * 0.09})`);
    leftFill.addColorStop(1, "rgba(125, 166, 196, 0.04)");
  } else {
    leftFill.addColorStop(0, `rgba(154, 90, 18, ${0.05 + normHabit * 0.08})`);
    leftFill.addColorStop(1, "rgba(51, 84, 109, 0.03)");
  }
  const rightFill = ctx.createLinearGradient(0, -80, 90, 70);
  if (isDark) {
    rightFill.addColorStop(0, `rgba(84, 184, 138, ${0.06 + normChosen * 0.10})`);
    rightFill.addColorStop(1, "rgba(125, 166, 196, 0.04)");
  } else {
    rightFill.addColorStop(0, `rgba(31, 104, 73, ${0.05 + normChosen * 0.09})`);
    rightFill.addColorStop(1, "rgba(51, 84, 109, 0.03)");
  }

  drawBrainHemisphere(ctx, -1, leftFill, outlineColor, sulciColor);
  drawBrainHemisphere(ctx, 1, rightFill, outlineColor, sulciColor);

  // Subtle longitudinal fissure depth line along midline
  ctx.strokeStyle = isDark ? "rgba(10, 14, 18, 0.55)" : "rgba(28, 33, 30, 0.22)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -76);
  ctx.lineTo(0, 52);
  ctx.stroke();

  // Midbrain / corpus callosum choice junction
  const ox = 0;
  const oy = 32;
  const greenRgb = isDark ? "84, 184, 138" : "31, 104, 73";
  const amberRgb = isDark ? "223, 156, 72" : "154, 90, 18";
  const goldRgb = isDark ? "242, 208, 138" : "180, 132, 46";

  // Symmetric 5-branch cortical tracts per hemisphere
  const baseTracts = [
    { cp1x: 22, cp1y: 6, cp2x: 54, cp2y: -20, ex: 68, ey: -44, req: 0 },
    { cp1x: 12, cp1y: -4, cp2x: 24, cp2y: -36, ex: 32, ey: -66, req: 0.14 },
    { cp1x: 28, cp1y: 12, cp2x: 62, cp2y: 6, ex: 78, ey: -14, req: 0.28 },
    { cp1x: 18, cp1y: -12, cp2x: 38, cp2y: -32, ex: 52, ey: -56, req: 0.45 },
    { cp1x: 24, cp1y: 24, cp2x: 48, cp2y: 30, ex: 64, ey: 18, req: 0.62 },
  ];

  // LEFT HEMISPHERE: Compulsive / Habit loop (always readable, dims gracefully as recovery strengthens)
  for (let i = 0; i < baseTracts.length; i++) {
    const tr = baseTracts[i];
    const strength = clamp(0.30 + normHabit * 0.70 - i * 0.05, 0.22, 1);

    ctx.strokeStyle = `rgba(${amberRgb}, ${0.11 * strength})`;
    ctx.lineWidth = 4.4 + strength * 4.8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.bezierCurveTo(-tr.cp1x, tr.cp1y, -tr.cp2x, tr.cp2y, -tr.ex, tr.ey);
    ctx.stroke();

    ctx.strokeStyle = `rgba(${amberRgb}, ${0.28 + strength * 0.62})`;
    ctx.lineWidth = 1.2 + strength * 1.9;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.bezierCurveTo(-tr.cp1x, tr.cp1y, -tr.cp2x, tr.cp2y, -tr.ex, tr.ey);
    ctx.stroke();

    if (normHabit > 0.18 && i < 3) {
      const p = (t * (0.20 + i * 0.025) + i * 0.31) % 1;
      const [px, py] = cPoint(ox, oy, -tr.cp1x, tr.cp1y, -tr.cp2x, tr.cp2y, -tr.ex, tr.ey, p);
      const glow = ctx.createRadialGradient(px, py, 0, px, py, 7.5);
      glow.addColorStop(0, `rgba(${amberRgb}, ${0.65 * normHabit})`);
      glow.addColorStop(1, `rgba(${amberRgb}, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = `rgba(${amberRgb}, ${0.38 + strength * 0.56})`;
    ctx.beginPath();
    ctx.arc(-tr.ex, tr.ey, 2.0 + strength * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // RIGHT HEMISPHERE: Chosen / Rewired path
  for (let i = 0; i < baseTracts.length; i++) {
    const tr = baseTracts[i];
    const unlocked = normChosen >= tr.req || i === 0;
    const strength = unlocked
      ? i === 0
        ? Math.max(0.28, normChosen)
        : clamp(0.24 + ((normChosen - tr.req) / 0.25) * 0.76, 0.24, 1)
      : 0.16;

    ctx.strokeStyle = `rgba(${greenRgb}, ${0.12 * strength})`;
    ctx.lineWidth = 4.6 + strength * 5.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.bezierCurveTo(tr.cp1x, tr.cp1y, tr.cp2x, tr.cp2y, tr.ex, tr.ey);
    ctx.stroke();

    ctx.strokeStyle = `rgba(${greenRgb}, ${0.26 + strength * 0.68})`;
    ctx.lineWidth = 1.2 + strength * 2.0;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.bezierCurveTo(tr.cp1x, tr.cp1y, tr.cp2x, tr.cp2y, tr.ex, tr.ey);
    ctx.stroke();

    if (normChosen > 0.1 && unlocked) {
      const p = (t * (0.28 + i * 0.03) + i * 0.19) % 1;
      const [px, py] = cPoint(ox, oy, tr.cp1x, tr.cp1y, tr.cp2x, tr.cp2y, tr.ex, tr.ey, p);
      const glow = ctx.createRadialGradient(px, py, 0, px, py, 8.5);
      glow.addColorStop(0, `rgba(${goldRgb}, ${0.84 * strength})`);
      glow.addColorStop(1, `rgba(${goldRgb}, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py, 8.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = `rgba(${greenRgb}, ${0.36 + strength * 0.62})`;
    ctx.beginPath();
    ctx.arc(tr.ex, tr.ey, 2.0 + strength * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle corpus callosum / optical aperture choice origin
  ctx.fillStyle = isDark ? "#151B20" : "#FAF8F2";
  ctx.beginPath();
  ctx.arc(ox, oy, 8.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = isDark ? "rgba(220, 228, 224, 0.35)" : "rgba(51, 84, 109, 0.45)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(ox, oy, 8.2 + Math.sin(t * 1.4) * 1.1, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = isDark ? "#EFECE6" : "#33546D";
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
  ctx.fillStyle = `rgba(${greenRgb}, ${0.72 + normChosen * 0.24})`;
  ctx.fillText("Chosen path", 64, 88);

  ctx.restore();
}

export function PathwaysArtwork({
  snapshot,
  artwork,
  theme,
  habitName,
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

      if (artwork === "valley_path") {
        renderValleyPath(ctx, w, h, elapsed, snapshot, isDark);
      } else if (artwork === "coastal_rail") {
        renderCoastalRail(ctx, w, h, elapsed, snapshot, isDark);
      } else {
        renderNeuralHorizon(ctx, w, h, elapsed, snapshot, isDark, habitName);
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
  }, [snapshot, artwork, theme, habitName]);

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
