import { COLORS, type MechanismVisualProfile } from '../../data/mechanismProfiles';
import type { ImmunologicalOutcomeInfo } from '../../data/immunologicalOutcomes';
import type { TargetCellType } from '../../types/pharma';

export interface Point {
  x: number;
  y: number;
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function lerpOffset(a: Point, b: Point, t: number): Point {
  const ct = clamp(t, 0, 1);
  return {
    x: a.x + (b.x - a.x) * ct,
    y: a.y + (b.y - a.y) * ct,
  };
}

export function hexToRgba(hex: string, alpha = 1): string {
  const clean = hex.replace('#', '').trim();
  const a = clamp(alpha, 0, 1);
  if (clean.length === 8) {
    // AARRGGBB
    const baseAlpha = parseInt(clean.slice(0, 2), 16) / 255;
    const r = parseInt(clean.slice(2, 4), 16);
    const g = parseInt(clean.slice(4, 6), 16);
    const b = parseInt(clean.slice(6, 8), 16);
    return `rgba(${r}, ${g}, ${b}, ${(baseAlpha * a).toFixed(3)})`;
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
  }
  return hex;
}

export function drawCircle(
  ctx: CanvasRenderingContext2D,
  color: string,
  radius: number,
  center: Point,
  strokeWidth?: number,
  dash?: number[]
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(center.x, center.y, Math.max(0.5, radius), 0, Math.PI * 2);
  if (strokeWidth !== undefined) {
    ctx.strokeStyle = color;
    ctx.lineWidth = strokeWidth;
    if (dash) ctx.setLineDash(dash);
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.restore();
}

export function drawOval(
  ctx: CanvasRenderingContext2D,
  color: string,
  topLeft: Point,
  width: number,
  height: number,
  strokeWidth?: number,
  dash?: number[]
) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(
    topLeft.x + width / 2,
    topLeft.y + height / 2,
    Math.max(0.5, width / 2),
    Math.max(0.5, height / 2),
    0,
    0,
    Math.PI * 2
  );
  if (strokeWidth !== undefined) {
    ctx.strokeStyle = color;
    ctx.lineWidth = strokeWidth;
    if (dash) ctx.setLineDash(dash);
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.restore();
}

export function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  color: string,
  topLeft: Point,
  width: number,
  height: number,
  radius: number,
  strokeWidth?: number,
  dash?: number[]
) {
  ctx.save();
  ctx.beginPath();
  const r = Math.min(radius, Math.abs(width) / 2, Math.abs(height) / 2);
  ctx.roundRect(topLeft.x, topLeft.y, width, height, Math.max(0, r));
  if (strokeWidth !== undefined) {
    ctx.strokeStyle = color;
    ctx.lineWidth = strokeWidth;
    if (dash) ctx.setLineDash(dash);
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.restore();
}

export function drawLine(
  ctx: CanvasRenderingContext2D,
  color: string,
  start: Point,
  end: Point,
  strokeWidth = 2,
  cap: CanvasLineCap = 'butt',
  dash?: number[]
) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.lineTo(end.x, end.y);
  ctx.strokeStyle = color;
  ctx.lineWidth = strokeWidth;
  ctx.lineCap = cap;
  if (dash) ctx.setLineDash(dash);
  ctx.stroke();
  ctx.restore();
}

export function strokePath(
  ctx: CanvasRenderingContext2D,
  buildPath: (ctx: CanvasRenderingContext2D) => void,
  color: string,
  strokeWidth = 2.5,
  options?: {
    cap?: CanvasLineCap;
    join?: CanvasLineJoin;
    dash?: number[];
  }
) {
  ctx.save();
  ctx.beginPath();
  buildPath(ctx);
  ctx.strokeStyle = color;
  ctx.lineWidth = strokeWidth;
  if (options?.cap) ctx.lineCap = options.cap;
  if (options?.join) ctx.lineJoin = options.join;
  if (options?.dash) ctx.setLineDash(options.dash);
  ctx.stroke();
  ctx.restore();
}

export function fillPath(
  ctx: CanvasRenderingContext2D,
  buildPath: (ctx: CanvasRenderingContext2D) => void,
  color: string | CanvasGradient
) {
  ctx.save();
  ctx.beginPath();
  buildPath(ctx);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function drawSceneLabel(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  text: string,
  pos: Point,
  color: string,
  fontSize = 10.5
) {
  ctx.save();
  ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textBaseline = 'top';
  const x = clamp(pos.x, 8, Math.max(8, w - 155));
  const y = clamp(pos.y, 24, Math.max(24, h - 20));
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function drawCellLabel(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  text: string,
  pos: Point,
  color: string
) {
  ctx.save();
  ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = color;
  ctx.textBaseline = 'top';
  const x = clamp(pos.x, 8, Math.max(8, w - 150));
  const y = clamp(pos.y, 6, Math.max(6, h - 18));
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function drawBlockX(
  ctx: CanvasRenderingContext2D,
  center: Point,
  r: number,
  color: string
) {
  drawLine(ctx, color, { x: center.x - r, y: center.y - r }, { x: center.x + r, y: center.y + r }, 2.8, 'round');
  drawLine(ctx, color, { x: center.x + r, y: center.y - r }, { x: center.x - r, y: center.y + r }, 2.8, 'round');
}

export function drawReceptorCup(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  center: Point,
  label: string,
  baseColor: string,
  activeColor: string,
  activation: number,
  effectTag = ''
) {
  const act = clamp(activation, 0, 1);
  const tone = act > 0.35 ? activeColor : baseColor;
  if (act > 0.15) {
    drawCircle(ctx, hexToRgba(tone, 0.22 * act), 22, center);
  }
  drawRoundRect(ctx, hexToRgba(tone, 0.25), { x: center.x - 10, y: center.y - 6 }, 20, 22, 4);
  drawRoundRect(ctx, tone, { x: center.x - 10, y: center.y - 6 }, 20, 22, 4, 2.2);
  drawLine(ctx, tone, { x: center.x - 12, y: center.y - 16 }, { x: center.x - 6, y: center.y - 6 }, 3, 'round');
  drawLine(ctx, tone, { x: center.x + 12, y: center.y - 16 }, { x: center.x + 6, y: center.y - 6 }, 3, 'round');
  drawSceneLabel(ctx, w, h, label, { x: center.x - 20, y: center.y - 31 }, tone);
  if (effectTag && act > 0.3) {
    drawSceneLabel(ctx, w, h, effectTag, { x: center.x - 22, y: center.y + 18 }, hexToRgba(activeColor, act));
  }
}

export function drawIonChannel(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  center: Point,
  label: string,
  color: string,
  openAmount: number,
  blocked = false
) {
  const gap = 4 + 7 * clamp(openAmount, 0, 1);
  drawRoundRect(ctx, hexToRgba(color, 0.28), { x: center.x - gap - 8, y: center.y - 15 }, 8, 30, 3);
  drawRoundRect(ctx, color, { x: center.x - gap - 8, y: center.y - 15 }, 8, 30, 3, 2);
  drawRoundRect(ctx, hexToRgba(color, 0.28), { x: center.x + gap, y: center.y - 15 }, 8, 30, 3);
  drawRoundRect(ctx, color, { x: center.x + gap, y: center.y - 15 }, 8, 30, 3, 2);
  if (blocked) {
    drawCircle(ctx, COLORS.CrimsonAlert, 5.5, center);
    drawBlockX(ctx, center, 9, COLORS.CrimsonAlert);
  }
  drawSceneLabel(ctx, w, h, label, { x: center.x - 26, y: center.y - 31 }, color);
}

export function drawEnzymePocket(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  center: Point,
  label: string,
  color: string,
  locked = false,
  progress = 1
) {
  const r = 15;
  drawCircle(ctx, hexToRgba(color, 0.22), r, center);
  drawCircle(ctx, color, r, center, 2.4);
  if (locked && progress > 0.25) {
    drawBlockX(ctx, center, 8, COLORS.CrimsonAlert);
  } else {
    drawCircle(ctx, hexToRgba(color, 0.75), 4.5, center);
  }
  drawSceneLabel(ctx, w, h, label, { x: center.x - 26, y: center.y - 30 }, color);
}

export function drawTransporterGate(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  center: Point,
  label: string,
  color: string,
  blocked = false
) {
  drawRoundRect(ctx, hexToRgba(color, 0.22), { x: center.x - 14, y: center.y - 9 }, 28, 18, 7);
  drawRoundRect(ctx, color, { x: center.x - 14, y: center.y - 9 }, 28, 18, 7, 2.2);
  if (blocked) {
    drawBlockX(ctx, center, 8, COLORS.CrimsonAlert);
  } else {
    drawLine(ctx, color, { x: center.x - 6, y: center.y }, { x: center.x + 6, y: center.y }, 2, 'round');
  }
  drawSceneLabel(ctx, w, h, label, { x: center.x - 22, y: center.y - 24 }, color);
}

export function drawLigandOrb(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  center: Point,
  tag: string,
  color: string,
  radius = 6.5
) {
  drawCircle(ctx, hexToRgba(color, 0.3), radius * 1.65, center);
  drawCircle(ctx, color, radius, center);
  drawCircle(ctx, 'rgba(255, 255, 255, 0.85)', radius * 0.36, center);
  if (tag) {
    drawSceneLabel(ctx, w, h, tag, { x: center.x - 16, y: center.y - radius - 14 }, color);
  }
}

export function drawAntibodyShape(
  ctx: CanvasRenderingContext2D,
  base: Point,
  color: string,
  scale = 1
) {
  const s = scale;
  drawLine(ctx, color, { x: base.x, y: base.y + 11 * s }, base, 3, 'round');
  drawLine(ctx, color, base, { x: base.x - 8.5 * s, y: base.y - 9 * s }, 3, 'round');
  drawLine(ctx, color, base, { x: base.x + 8.5 * s, y: base.y - 9 * s }, 3, 'round');
}

export function drawSceneArrow(
  ctx: CanvasRenderingContext2D,
  start: Point,
  end: Point,
  color: string,
  progress = 1
) {
  const tip = lerpOffset(start, end, clamp(progress, 0, 1));
  drawLine(ctx, color, start, tip, 2.4, 'round');
  if (progress > 0.2) {
    drawCircle(ctx, color, 3.6, tip);
  }
}

export function drawPentamerRing(
  ctx: CanvasRenderingContext2D,
  center: Point,
  radius: number,
  color: string,
  highlightSubunitColor: string,
  poreOpenFactor: number
) {
  for (let i = 0; i < 5; i++) {
    const a = ((i * 72 - 90) * Math.PI) / 180;
    const subCenter = {
      x: center.x + radius * Math.cos(a),
      y: center.y + radius * Math.sin(a),
    };
    const c = i === 0 || i === 2 ? highlightSubunitColor : color;
    drawCircle(ctx, hexToRgba(c, 0.34), 8.5, subCenter);
    drawCircle(ctx, c, 8.5, subCenter, 2);
  }
  const poreR = 4.5 + 5.5 * clamp(poreOpenFactor, 0, 1);
  drawCircle(ctx, hexToRgba(COLORS.BioEmerald, 0.25 + 0.35 * poreOpenFactor), poreR, center);
}

export function drawOutcomeBanner(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  text: string,
  center: Point,
  accent: string,
  intensity: number
) {
  if (intensity <= 0.12) return;
  ctx.save();
  const label = `✓ ${text}`;
  ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
  const metrics = ctx.measureText(label);
  const bw = metrics.width + 18;
  const bh = 22;
  const x = clamp(center.x - bw / 2, 8, Math.max(8, w - bw - 8));
  const y = clamp(center.y - bh / 2, 24, Math.max(24, h - bh - 24));

  drawRoundRect(ctx, `rgba(6, 19, 31, ${(0.88 * intensity).toFixed(3)})`, { x, y }, bw, bh, 8);
  drawRoundRect(ctx, hexToRgba(accent, intensity), { x, y }, bw, bh, 8, 1.6);

  ctx.fillStyle = `rgba(255, 255, 255, ${intensity.toFixed(3)})`;
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 9, y + bh / 2 + 0.5);
  ctx.restore();
}

export function drawImmunologicalOutcomeOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  minD: number,
  _cellType: TargetCellType,
  outcome: ImmunologicalOutcomeInfo,
  immuneProgress: number
) {
  if (immuneProgress <= 0.02) return;

  const p = clamp(immuneProgress, 0, 1);
  const accent = outcome.isPathogenOrTumorClearance ? COLORS.BioEmerald : COLORS.ElectricCyan;

  if (outcome.isPathogenOrTumorClearance) {
    const immuneStartX = w * 0.9;
    const immuneEndX = w * 0.78;
    const ix = immuneStartX + (immuneEndX - immuneStartX) * p;
    const iy = h * 0.3;
    const ir = minD * 0.13;

    const grad = ctx.createRadialGradient(ix, iy, 0, ix, iy, ir * 2.1);
    grad.addColorStop(0, hexToRgba(accent, 0.4 * p));
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.beginPath();
    ctx.arc(ix, iy, ir * 2.1, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();

    const buildEffector = (c: CanvasRenderingContext2D) => {
      c.moveTo(ix - ir, iy);
      c.bezierCurveTo(
        ix - ir * 1.15,
        iy - ir * 0.75,
        ix - ir * 0.1,
        iy - ir * 1.15,
        ix + ir * 0.65,
        iy - ir * 0.8
      );
      c.bezierCurveTo(
        ix + ir * 1.2,
        iy - ir * 0.2,
        ix + ir * 1.0,
        iy + ir * 0.95,
        ix + ir * 0.1,
        iy + ir * 0.95
      );
      c.bezierCurveTo(
        ix - ir * 0.75,
        iy + ir * 1.05,
        ix - ir * 1.25,
        iy + ir * 0.35,
        ix - ir,
        iy
      );
      c.closePath();
    };
    fillPath(ctx, buildEffector, hexToRgba(accent, 0.28 * p));
    strokePath(ctx, buildEffector, hexToRgba(accent, 0.95 * p), 2.8, { join: 'round' });

    drawCircle(ctx, hexToRgba(COLORS.NeuralIndigo, 0.85 * p), ir * 0.28, {
      x: ix + ir * 0.15,
      y: iy - ir * 0.1,
    });
    drawCircle(ctx, hexToRgba(COLORS.NeuralIndigo, 0.85 * p), ir * 0.22, {
      x: ix - ir * 0.18,
      y: iy + ir * 0.2,
    });

    const antibodyOffsets = [
      { x: w * 0.64, y: h * 0.35 },
      { x: w * 0.68, y: h * 0.46 },
    ];
    for (const ab of antibodyOffsets) {
      const abX = ab.x + (1 - p) * 28;
      const abY = ab.y - (1 - p) * 22;
      const abColor = hexToRgba(COLORS.AmberEnzyme, p);
      drawLine(ctx, abColor, { x: abX, y: abY + 7 }, { x: abX, y: abY }, 2.4, 'round');
      drawLine(ctx, abColor, { x: abX, y: abY }, { x: abX - 6, y: abY - 6 }, 2.4, 'round');
      drawLine(ctx, abColor, { x: abX, y: abY }, { x: abX + 6, y: abY - 6 }, 2.4, 'round');
    }

    const targetCenter = { x: w * 0.55, y: h * 0.53 };
    drawCircle(ctx, hexToRgba(accent, 0.75 * p), minD * (0.28 + 0.08 * p), targetCenter, 2.4, [10, 8]);

    if (p > 0.4) {
      const fragP = (p - 0.4) / 0.6;
      drawCircle(ctx, hexToRgba(COLORS.CrimsonAlert, 0.85 * fragP), 5, {
        x: w * (0.58 + 0.12 * fragP),
        y: h * (0.48 - 0.12 * fragP),
      });
      drawCircle(ctx, hexToRgba(COLORS.AmberEnzyme, 0.85 * fragP), 4, {
        x: w * (0.62 + 0.1 * fragP),
        y: h * (0.54 - 0.15 * fragP),
      });
    }

    drawSceneLabel(
      ctx,
      w,
      h,
      outcome.effectorCell.split('+')[0].trim(),
      { x: Math.max(8, ix - ir * 1.1), y: Math.max(22, iy - ir - 16) },
      accent
    );
  } else {
    const shieldCenter = { x: w * 0.82, y: h * 0.3 };
    const shieldR = minD * 0.12;
    const grad = ctx.createRadialGradient(
      shieldCenter.x,
      shieldCenter.y,
      0,
      shieldCenter.x,
      shieldCenter.y,
      shieldR * 2.2
    );
    grad.addColorStop(0, hexToRgba(accent, 0.35 * p));
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.beginPath();
    ctx.arc(shieldCenter.x, shieldCenter.y, shieldR * 2.2, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();

    const buildShield = (c: CanvasRenderingContext2D) => {
      c.moveTo(shieldCenter.x, shieldCenter.y - shieldR);
      c.lineTo(shieldCenter.x + shieldR * 0.85, shieldCenter.y - shieldR * 0.55);
      c.bezierCurveTo(
        shieldCenter.x + shieldR * 0.85,
        shieldCenter.y + shieldR * 0.3,
        shieldCenter.x + shieldR * 0.25,
        shieldCenter.y + shieldR * 0.85,
        shieldCenter.x,
        shieldCenter.y + shieldR
      );
      c.bezierCurveTo(
        shieldCenter.x - shieldR * 0.25,
        shieldCenter.y + shieldR * 0.85,
        shieldCenter.x - shieldR * 0.85,
        shieldCenter.y + shieldR * 0.3,
        shieldCenter.x - shieldR * 0.85,
        shieldCenter.y - shieldR * 0.55
      );
      c.closePath();
    };
    fillPath(ctx, buildShield, hexToRgba(accent, 0.26 * p));
    strokePath(ctx, buildShield, hexToRgba(accent, 0.95 * p), 2.6, { join: 'round' });

    const white = `rgba(255, 255, 255, ${p.toFixed(3)})`;
    drawLine(
      ctx,
      white,
      { x: shieldCenter.x - shieldR * 0.32, y: shieldCenter.y + 2 },
      { x: shieldCenter.x - shieldR * 0.05, y: shieldCenter.y + shieldR * 0.3 },
      2.6,
      'round'
    );
    drawLine(
      ctx,
      white,
      { x: shieldCenter.x - shieldR * 0.05, y: shieldCenter.y + shieldR * 0.3 },
      { x: shieldCenter.x + shieldR * 0.38, y: shieldCenter.y - shieldR * 0.24 },
      2.6,
      'round'
    );

    drawCircle(
      ctx,
      hexToRgba(accent, 0.55 * p),
      minD * (0.31 + 0.04 * p),
      { x: w * 0.54, y: h * 0.52 },
      2.2,
      [8, 6]
    );

    drawSceneLabel(
      ctx,
      w,
      h,
      'Homeostase Imune',
      { x: Math.max(8, shieldCenter.x - shieldR * 1.4), y: Math.max(22, shieldCenter.y - shieldR - 16) },
      accent
    );
  }

  if (p >= 0.95) {
    const badgeText = outcome.isPathogenOrTumorClearance
      ? 'CLEARANCE IMUNE OK'
      : 'RESOLUÇÃO IMUNE OK';
    ctx.save();
    ctx.font = '700 10px "Plus Jakarta Sans", system-ui, sans-serif';
    const bw = ctx.measureText(badgeText).width + 14;
    const bx = Math.max(8, w - bw - 12);
    drawRoundRect(ctx, hexToRgba(accent, 0.88), { x: bx, y: 6 }, bw, 19, 6);
    ctx.fillStyle = '#FFFFFF';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, bx + 7, 15.5);
    ctx.restore();
  }
}

export type MechanismProfileArg = MechanismVisualProfile;
