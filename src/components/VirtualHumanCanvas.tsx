import React, { useEffect, useRef } from 'react';
import { VirtualOrgan, resolveOrgan, type DrugEntity } from '../types/pharma';
import { computeNormalizedConcentration } from '../utils/pkMath';
import { COLORS } from '../data/mechanismProfiles';
import {
  clamp,
  drawCircle,
  drawLine,
  drawOval,
  drawRoundRect,
  fillPath,
  hexToRgba,
  strokePath,
  type Point,
} from './canvas/drawingPrimitives';

interface OrganAtlasNode {
  organ: VirtualOrgan;
  anchorNx: number;
  anchorNy: number;
  isLeftCallout: boolean;
  calloutRelY: number;
  color: string;
  tag: string;
}

const ATLAS_NODES: OrganAtlasNode[] = [
  // Coluna esquerda (7 callouts espaçados verticalmente)
  { organ: VirtualOrgan.CEREBRO, anchorNx: -0.055, anchorNy: 0.082, isLeftCallout: true, calloutRelY: 0.09, color: COLORS.NeuralIndigo, tag: 'Encéfalo' },
  { organ: VirtualOrgan.TIREOIDE, anchorNx: -0.035, anchorNy: 0.212, isLeftCallout: true, calloutRelY: 0.22, color: '#FB7185', tag: 'Tireoide' },
  { organ: VirtualOrgan.TIMO, anchorNx: -0.025, anchorNy: 0.258, isLeftCallout: true, calloutRelY: 0.35, color: '#2DD4BF', tag: 'Timo' },
  { organ: VirtualOrgan.PULMAO, anchorNx: -0.125, anchorNy: 0.312, isLeftCallout: true, calloutRelY: 0.48, color: COLORS.ElectricCyan, tag: 'Pulmões' },
  { organ: VirtualOrgan.FIGADO, anchorNx: -0.105, anchorNy: 0.422, isLeftCallout: true, calloutRelY: 0.61, color: COLORS.AmberEnzyme, tag: 'Fígado' },
  { organ: VirtualOrgan.SUPRARRENAIS, anchorNx: -0.105, anchorNy: 0.46, isLeftCallout: true, calloutRelY: 0.74, color: COLORS.AmberEnzyme, tag: 'Suprarrenais' },
  { organ: VirtualOrgan.MEDULA_SANGUE, anchorNx: -0.142, anchorNy: 0.735, isLeftCallout: true, calloutRelY: 0.87, color: '#F472B6', tag: 'Sangue/Med.' },

  // Coluna direita (8 callouts espaçados verticalmente)
  { organ: VirtualOrgan.HIPOTALAMO_HIPOFISE, anchorNx: 0.005, anchorNy: 0.13, isLeftCallout: false, calloutRelY: 0.08, color: '#38BDF8', tag: 'Hipófise' },
  { organ: VirtualOrgan.GLANDULAS_EXOCRINAS, anchorNx: 0.088, anchorNy: 0.156, isLeftCallout: false, calloutRelY: 0.195, color: COLORS.BioEmerald, tag: 'Gl. Exócrinas' },
  { organ: VirtualOrgan.CORACAO, anchorNx: 0.042, anchorNy: 0.326, isLeftCallout: false, calloutRelY: 0.31, color: COLORS.CrimsonAlert, tag: 'Coração' },
  { organ: VirtualOrgan.BACO, anchorNx: 0.184, anchorNy: 0.425, isLeftCallout: false, calloutRelY: 0.425, color: '#C084FC', tag: 'Baço' },
  { organ: VirtualOrgan.PANCREAS_TECIDO, anchorNx: 0.088, anchorNy: 0.472, isLeftCallout: false, calloutRelY: 0.54, color: COLORS.OncologyViolet, tag: 'Pâncreas' },
  { organ: VirtualOrgan.RINS, anchorNx: 0.108, anchorNy: 0.495, isLeftCallout: false, calloutRelY: 0.655, color: '#38BDF8', tag: 'Rins' },
  { organ: VirtualOrgan.INTESTINO, anchorNx: 0.105, anchorNy: 0.57, isLeftCallout: false, calloutRelY: 0.77, color: COLORS.BioEmerald, tag: 'Trato GI' },
  { organ: VirtualOrgan.GONADAS_REPRODUTOR, anchorNx: 0.062, anchorNy: 0.635, isLeftCallout: false, calloutRelY: 0.885, color: COLORS.OncologyViolet, tag: 'Gônadas/Próst.' },
];

const ORGAN_DRAW_ORDER: VirtualOrgan[] = [
  VirtualOrgan.RINS,
  VirtualOrgan.SUPRARRENAIS,
  VirtualOrgan.MEDULA_SANGUE,
  VirtualOrgan.GONADAS_REPRODUTOR,
  VirtualOrgan.PANCREAS_TECIDO,
  VirtualOrgan.INTESTINO,
  VirtualOrgan.BACO,
  VirtualOrgan.PULMAO,
  VirtualOrgan.TIMO,
  VirtualOrgan.FIGADO,
  VirtualOrgan.CORACAO,
  VirtualOrgan.TIREOIDE,
  VirtualOrgan.GLANDULAS_EXOCRINAS,
  VirtualOrgan.CEREBRO,
  VirtualOrgan.HIPOTALAMO_HIPOFISE,
];

interface AtlasFrame {
  cx: number;
  topY: number;
  bodyW: number;
  bodyH: number;
  pt: (nx: number, ny: number) => Point;
}

function computeAtlasFrame(w: number, h: number): AtlasFrame {
  const bodyH = h * 0.92;
  const bodyW = Math.min(w * 0.62, bodyH * 0.56);
  const cx = w * 0.5;
  const topY = h * 0.05;
  return {
    cx,
    topY,
    bodyW,
    bodyH,
    pt: (nx: number, ny: number) => ({
      x: cx + nx * bodyW,
      y: topY + ny * bodyH,
    }),
  };
}

interface FlowTrack {
  start: Point;
  control: Point;
  end: Point;
  color: string;
  phaseOffset: number;
}

function evalQuadBezier(p0: Point, p1: Point, p2: Point, t: number): Point {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
    y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
  };
}

function drawOrganGlow(
  ctx: CanvasRenderingContext2D,
  center: Point,
  radius: number,
  color: string,
  pulsePhase: number
) {
  const grad = ctx.createRadialGradient(center.x, center.y, 0, center.x, center.y, radius);
  grad.addColorStop(0, hexToRgba(color, clamp(0.4 * pulsePhase, 0.1, 0.65)));
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.beginPath();
  ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();
}

interface VirtualHumanCanvasProps {
  drug: DrugEntity;
  selectedOrgan: VirtualOrgan;
  doseFactor: number;
  pkTimeHours: number;
  isDark: boolean;
  onOrganSelected: (organ: VirtualOrgan) => void;
  className?: string;
}

export const VirtualHumanCanvas: React.FC<VirtualHumanCanvasProps> = ({
  drug,
  selectedOrgan,
  doseFactor,
  pkTimeHours,
  isDark,
  onOrganSelected,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const propsRef = useRef({ drug, selectedOrgan, doseFactor, pkTimeHours, isDark });
  propsRef.current = { drug, selectedOrgan, doseFactor, pkTimeHours, isDark };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let rafId = 0;
    const startTime = performance.now();

    const drawFrame = (now: number) => {
      const rect = container.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (w > 0 && h > 0) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          const {
            drug: curDrug,
            selectedOrgan: curSelected,
            doseFactor: curDose,
            pkTimeHours: curPkTime,
            isDark: dark,
          } = propsRef.current;

          const elapsed = now - startTime;
          const flowPhase = (elapsed % 2600) / 2600;
          const pingPong = (elapsed % 2100) / 1050;
          const pulseT = pingPong <= 1 ? pingPong : 2 - pingPong;
          const pulsePhase = 0.75 + 0.4 * pulseT;

          const minDim = Math.min(w, h);
          const f = computeAtlasFrame(w, h);
          const primaryTargetOrgan = resolveOrgan(curDrug);
          const plasmaLevel = computeNormalizedConcentration(curDrug, curPkTime, curDose);

          const outlineColor = dark ? '#28476B' : '#C5D6E6';
          const surfaceColor = dark ? '#0E1D2F' : '#FFFFFF';
          const textColor = dark ? '#EAF2FA' : '#0B192C';
          const primaryAccent = dark ? COLORS.ElectricCyan : '#007791';

          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, w, h);

          // Diagnostic anatomical grid
          const gridColorH = hexToRgba(outlineColor, 0.14);
          const gridColorV = hexToRgba(outlineColor, 0.1);
          for (let i = 1; i <= 9; i++) {
            drawLine(ctx, gridColorH, { x: 0, y: i * (h / 10) }, { x: w, y: i * (h / 10) }, 1);
            drawLine(ctx, gridColorV, { x: i * (w / 10), y: 0 }, { x: i * (w / 10), y: h }, 1);
          }

          // 1. Silhouette + Axial Skeleton
          const buildHead = (c: CanvasRenderingContext2D) => {
            c.moveTo(f.cx, f.topY + 0.025 * f.bodyH);
            c.bezierCurveTo(
              f.cx + 0.135 * f.bodyW, f.topY + 0.025 * f.bodyH,
              f.cx + 0.14 * f.bodyW, f.topY + 0.115 * f.bodyH,
              f.cx + 0.095 * f.bodyW, f.topY + 0.155 * f.bodyH
            );
            c.bezierCurveTo(
              f.cx + 0.068 * f.bodyW, f.topY + 0.18 * f.bodyH,
              f.cx + 0.032 * f.bodyW, f.topY + 0.186 * f.bodyH,
              f.cx, f.topY + 0.186 * f.bodyH
            );
            c.bezierCurveTo(
              f.cx - 0.032 * f.bodyW, f.topY + 0.186 * f.bodyH,
              f.cx - 0.068 * f.bodyW, f.topY + 0.18 * f.bodyH,
              f.cx - 0.095 * f.bodyW, f.topY + 0.155 * f.bodyH
            );
            c.bezierCurveTo(
              f.cx - 0.14 * f.bodyW, f.topY + 0.115 * f.bodyH,
              f.cx - 0.135 * f.bodyW, f.topY + 0.025 * f.bodyH,
              f.cx, f.topY + 0.025 * f.bodyH
            );
            c.closePath();
          };
          fillPath(ctx, buildHead, hexToRgba(surfaceColor, 0.65));
          strokePath(ctx, buildHead, hexToRgba(outlineColor, 0.7), 2.2, { join: 'round' });

          const buildTorso = (c: CanvasRenderingContext2D) => {
            c.moveTo(f.cx - 0.065 * f.bodyW, f.topY + 0.172 * f.bodyH);
            c.bezierCurveTo(
              f.cx - 0.072 * f.bodyW, f.topY + 0.212 * f.bodyH,
              f.cx - 0.145 * f.bodyW, f.topY + 0.222 * f.bodyH,
              f.cx - 0.28 * f.bodyW, f.topY + 0.245 * f.bodyH
            );
            c.bezierCurveTo(
              f.cx - 0.36 * f.bodyW, f.topY + 0.262 * f.bodyH,
              f.cx - 0.382 * f.bodyW, f.topY + 0.36 * f.bodyH,
              f.cx - 0.398 * f.bodyW, f.topY + 0.46 * f.bodyH
            );
            c.bezierCurveTo(
              f.cx - 0.415 * f.bodyW, f.topY + 0.53 * f.bodyH,
              f.cx - 0.422 * f.bodyW, f.topY + 0.595 * f.bodyH,
              f.cx - 0.395 * f.bodyW, f.topY + 0.618 * f.bodyH
            );
            c.bezierCurveTo(
              f.cx - 0.365 * f.bodyW, f.topY + 0.625 * f.bodyH,
              f.cx - 0.345 * f.bodyW, f.topY + 0.565 * f.bodyH,
              f.cx - 0.332 * f.bodyW, f.topY + 0.475 * f.bodyH
            );
            c.lineTo(f.cx - 0.262 * f.bodyW, f.topY + 0.35 * f.bodyH);
            c.bezierCurveTo(
              f.cx - 0.252 * f.bodyW, f.topY + 0.44 * f.bodyH,
              f.cx - 0.218 * f.bodyW, f.topY + 0.495 * f.bodyH,
              f.cx - 0.236 * f.bodyW, f.topY + 0.568 * f.bodyH
            );
            c.bezierCurveTo(
              f.cx - 0.252 * f.bodyW, f.topY + 0.63 * f.bodyH,
              f.cx - 0.232 * f.bodyW, f.topY + 0.725 * f.bodyH,
              f.cx - 0.205 * f.bodyW, f.topY + 0.79 * f.bodyH
            );
            c.bezierCurveTo(
              f.cx - 0.205 * f.bodyW, f.topY + 0.855 * f.bodyH,
              f.cx - 0.192 * f.bodyW, f.topY + 0.92 * f.bodyH,
              f.cx - 0.175 * f.bodyW, f.topY + 0.962 * f.bodyH
            );
            c.lineTo(f.cx - 0.088 * f.bodyW, f.topY + 0.962 * f.bodyH);
            c.bezierCurveTo(
              f.cx - 0.085 * f.bodyW, f.topY + 0.865 * f.bodyH,
              f.cx - 0.062 * f.bodyW, f.topY + 0.745 * f.bodyH,
              f.cx - 0.02 * f.bodyW, f.topY + 0.648 * f.bodyH
            );
            c.lineTo(f.cx + 0.02 * f.bodyW, f.topY + 0.648 * f.bodyH);
            c.bezierCurveTo(
              f.cx + 0.062 * f.bodyW, f.topY + 0.745 * f.bodyH,
              f.cx + 0.085 * f.bodyW, f.topY + 0.865 * f.bodyH,
              f.cx + 0.088 * f.bodyW, f.topY + 0.962 * f.bodyH
            );
            c.lineTo(f.cx + 0.175 * f.bodyW, f.topY + 0.962 * f.bodyH);
            c.bezierCurveTo(
              f.cx + 0.192 * f.bodyW, f.topY + 0.92 * f.bodyH,
              f.cx + 0.205 * f.bodyW, f.topY + 0.855 * f.bodyH,
              f.cx + 0.205 * f.bodyW, f.topY + 0.79 * f.bodyH
            );
            c.bezierCurveTo(
              f.cx + 0.232 * f.bodyW, f.topY + 0.725 * f.bodyH,
              f.cx + 0.252 * f.bodyW, f.topY + 0.63 * f.bodyH,
              f.cx + 0.236 * f.bodyW, f.topY + 0.568 * f.bodyH
            );
            c.bezierCurveTo(
              f.cx + 0.218 * f.bodyW, f.topY + 0.495 * f.bodyH,
              f.cx + 0.252 * f.bodyW, f.topY + 0.44 * f.bodyH,
              f.cx + 0.262 * f.bodyW, f.topY + 0.35 * f.bodyH
            );
            c.lineTo(f.cx + 0.332 * f.bodyW, f.topY + 0.475 * f.bodyH);
            c.bezierCurveTo(
              f.cx + 0.345 * f.bodyW, f.topY + 0.565 * f.bodyH,
              f.cx + 0.365 * f.bodyW, f.topY + 0.625 * f.bodyH,
              f.cx + 0.395 * f.bodyW, f.topY + 0.618 * f.bodyH
            );
            c.bezierCurveTo(
              f.cx + 0.422 * f.bodyW, f.topY + 0.595 * f.bodyH,
              f.cx + 0.415 * f.bodyW, f.topY + 0.53 * f.bodyH,
              f.cx + 0.398 * f.bodyW, f.topY + 0.46 * f.bodyH
            );
            c.bezierCurveTo(
              f.cx + 0.382 * f.bodyW, f.topY + 0.36 * f.bodyH,
              f.cx + 0.36 * f.bodyW, f.topY + 0.262 * f.bodyH,
              f.cx + 0.28 * f.bodyW, f.topY + 0.245 * f.bodyH
            );
            c.bezierCurveTo(
              f.cx + 0.145 * f.bodyW, f.topY + 0.222 * f.bodyH,
              f.cx + 0.072 * f.bodyW, f.topY + 0.212 * f.bodyH,
              f.cx + 0.065 * f.bodyW, f.topY + 0.172 * f.bodyH
            );
            c.closePath();
          };
          fillPath(ctx, buildTorso, hexToRgba(surfaceColor, 0.56));
          strokePath(ctx, buildTorso, hexToRgba(outlineColor, 0.68), 2.2, { join: 'round' });

          // Spine, clavicles, ribs, diaphragm
          const landmarkColor = hexToRgba(outlineColor, 0.25);
          drawLine(ctx, landmarkColor, f.pt(0, 0.19), f.pt(0, 0.62), 2, 'butt', [5, 5]);
          for (const sign of [-1, 1]) {
            strokePath(
              ctx,
              (c) => {
                c.moveTo(f.cx + sign * 0.02 * f.bodyW, f.topY + 0.228 * f.bodyH);
                c.bezierCurveTo(
                  f.cx + sign * 0.1 * f.bodyW, f.topY + 0.216 * f.bodyH,
                  f.cx + sign * 0.19 * f.bodyW, f.topY + 0.232 * f.bodyH,
                  f.cx + sign * 0.26 * f.bodyW, f.topY + 0.244 * f.bodyH
                );
              },
              landmarkColor,
              2,
              { cap: 'round' }
            );
          }
          for (let i = 0; i <= 4; i++) {
            const ry = 0.258 + i * 0.029;
            const rw = 0.185 + (i < 3 ? i * 0.015 : (4 - i) * 0.012);
            for (const sign of [-1, 1]) {
              strokePath(
                ctx,
                (c) => {
                  c.moveTo(f.cx + sign * 0.018 * f.bodyW, f.topY + ry * f.bodyH);
                  c.quadraticCurveTo(
                    f.cx + sign * (rw * 0.85) * f.bodyW,
                    f.topY + (ry + 0.004) * f.bodyH,
                    f.cx + sign * rw * f.bodyW,
                    f.topY + (ry + 0.024) * f.bodyH
                  );
                },
                hexToRgba(outlineColor, 0.17),
                1.4,
                { cap: 'round' }
              );
            }
          }
          strokePath(
            ctx,
            (c) => {
              c.moveTo(f.cx - 0.21 * f.bodyW, f.topY + 0.405 * f.bodyH);
              c.bezierCurveTo(
                f.cx - 0.09 * f.bodyW, f.topY + 0.375 * f.bodyH,
                f.cx + 0.09 * f.bodyW, f.topY + 0.382 * f.bodyH,
                f.cx + 0.21 * f.bodyW, f.topY + 0.41 * f.bodyH
              );
            },
            hexToRgba(outlineColor, 0.26),
            1.6,
            { dash: [6, 4] }
          );

          // 2. Systemic Arterial/Venous & Femoral Marrow Background
          const vesselColor = 'rgba(244, 114, 182, 0.28)';
          strokePath(
            ctx,
            (c) => {
              c.moveTo(f.cx + 0.025 * f.bodyW, f.topY + 0.315 * f.bodyH);
              c.bezierCurveTo(
                f.cx + 0.035 * f.bodyW, f.topY + 0.258 * f.bodyH,
                f.cx - 0.015 * f.bodyW, f.topY + 0.255 * f.bodyH,
                f.cx - 0.012 * f.bodyW, f.topY + 0.335 * f.bodyH
              );
              c.lineTo(f.cx - 0.01 * f.bodyW, f.topY + 0.615 * f.bodyH);
              c.lineTo(f.cx - 0.115 * f.bodyW, f.topY + 0.785 * f.bodyH);
            },
            vesselColor,
            3.2,
            { cap: 'round' }
          );
          strokePath(
            ctx,
            (c) => {
              c.moveTo(f.cx - 0.01 * f.bodyW, f.topY + 0.615 * f.bodyH);
              c.lineTo(f.cx + 0.115 * f.bodyW, f.topY + 0.785 * f.bodyH);
            },
            vesselColor,
            2.8,
            { cap: 'round' }
          );
          for (const sign of [-1, 1]) {
            strokePath(
              ctx,
              (c) => {
                c.moveTo(f.cx + sign * 0.015 * f.bodyW, f.topY + 0.265 * f.bodyH);
                c.quadraticCurveTo(
                  f.cx + sign * 0.28 * f.bodyW, f.topY + 0.275 * f.bodyH,
                  f.cx + sign * 0.365 * f.bodyW, f.topY + 0.515 * f.bodyH
                );
              },
              vesselColor,
              2.2,
              { cap: 'round' }
            );
            drawLine(
              ctx,
              'rgba(244, 114, 182, 0.28)',
              f.pt(sign * 0.145, 0.665),
              f.pt(sign * 0.14, 0.805),
              6,
              'round'
            );
          }

          // 3. Draw all 15 anatomical organs in depth order
          const brainCenter = f.pt(0, 0.088);
          const brainRx = 0.095 * f.bodyW;
          const brainRy = 0.056 * f.bodyH;
          const heartCenter = f.pt(0.025, 0.326);
          const leftKidneyCenter = f.pt(-0.105, 0.5);
          const rightKidneyCenter = f.pt(0.105, 0.488);
          const pituitaryCenter = f.pt(0, 0.13);
          const parotidLeft = f.pt(-0.088, 0.156);
          const parotidRight = f.pt(0.088, 0.156);
          const lacrimalRight = f.pt(0.068, 0.088);
          const spleenCenter = f.pt(0.184, 0.425);
          const gonadLeft = f.pt(-0.062, 0.632);
          const gonadRight = f.pt(0.062, 0.632);
          const prostateCenter = f.pt(0, 0.654);

          for (const organ of ORGAN_DRAW_ORDER) {
            const isPrimary = organ === primaryTargetOrgan;
            const isSelected = organ === curSelected;
            const fillAlpha = isSelected
              ? 0.56
              : isPrimary
              ? 0.36 + 0.32 * clamp(plasmaLevel, 0, 1)
              : 0.24;
            const sw = isSelected ? 2.8 : isPrimary ? 2.3 : 1.6;
            const selStroke = dark ? '#FFFFFF' : '#0B192C';

            switch (organ) {
              case VirtualOrgan.CEREBRO: {
                if (isPrimary || isSelected) {
                  drawOrganGlow(ctx, brainCenter, brainRx * 1.8, COLORS.NeuralIndigo, pulsePhase);
                }
                for (const sign of [-1, 1]) {
                  const buildHemi = (c: CanvasRenderingContext2D) => {
                    c.moveTo(brainCenter.x, brainCenter.y - brainRy * 0.85);
                    c.bezierCurveTo(
                      brainCenter.x + sign * brainRx * 1.05, brainCenter.y - brainRy * 0.9,
                      brainCenter.x + sign * brainRx * 1.12, brainCenter.y + brainRy * 0.55,
                      brainCenter.x + sign * brainRx * 0.25, brainCenter.y + brainRy * 0.72
                    );
                    c.lineTo(brainCenter.x, brainCenter.y + brainRy * 0.45);
                    c.closePath();
                  };
                  fillPath(ctx, buildHemi, hexToRgba(COLORS.NeuralIndigo, fillAlpha));
                  strokePath(ctx, buildHemi, isSelected ? selStroke : COLORS.NeuralIndigo, sw);
                }
                drawLine(
                  ctx,
                  COLORS.NeuralIndigo,
                  { x: brainCenter.x, y: brainCenter.y + brainRy * 0.45 },
                  { x: brainCenter.x, y: brainCenter.y + brainRy * 1.15 },
                  4,
                  'round'
                );
                ctx.save();
                ctx.beginPath();
                ctx.ellipse(
                  brainCenter.x,
                  brainCenter.y - brainRy * 0.1,
                  brainRx * 0.65,
                  brainRy * 0.35,
                  0,
                  (200 * Math.PI) / 180,
                  (340 * Math.PI) / 180
                );
                ctx.strokeStyle = 'rgba(255,255,255,0.38)';
                ctx.lineWidth = 1.3;
                ctx.stroke();
                ctx.restore();
                break;
              }
              case VirtualOrgan.PULMAO: {
                if (isPrimary || isSelected) {
                  drawOrganGlow(ctx, f.pt(-0.1, 0.31), 0.16 * f.bodyW, COLORS.ElectricCyan, pulsePhase);
                }
                drawLine(ctx, hexToRgba(COLORS.ElectricCyan, 0.75), f.pt(0, 0.195), f.pt(0, 0.268), 4);
                drawLine(ctx, hexToRgba(COLORS.ElectricCyan, 0.75), f.pt(0, 0.268), f.pt(-0.085, 0.3), 2.6);
                drawLine(ctx, hexToRgba(COLORS.ElectricCyan, 0.75), f.pt(0, 0.268), f.pt(0.085, 0.3), 2.6);

                const buildRL = (c: CanvasRenderingContext2D) => {
                  c.moveTo(f.cx - 0.032 * f.bodyW, f.topY + 0.245 * f.bodyH);
                  c.bezierCurveTo(
                    f.cx - 0.165 * f.bodyW, f.topY + 0.248 * f.bodyH,
                    f.cx - 0.215 * f.bodyW, f.topY + 0.325 * f.bodyH,
                    f.cx - 0.195 * f.bodyW, f.topY + 0.382 * f.bodyH
                  );
                  c.quadraticCurveTo(
                    f.cx - 0.105 * f.bodyW, f.topY + 0.368 * f.bodyH,
                    f.cx - 0.03 * f.bodyW, f.topY + 0.368 * f.bodyH
                  );
                  c.closePath();
                };
                const buildLL = (c: CanvasRenderingContext2D) => {
                  c.moveTo(f.cx + 0.032 * f.bodyW, f.topY + 0.245 * f.bodyH);
                  c.bezierCurveTo(
                    f.cx + 0.165 * f.bodyW, f.topY + 0.248 * f.bodyH,
                    f.cx + 0.215 * f.bodyW, f.topY + 0.325 * f.bodyH,
                    f.cx + 0.195 * f.bodyW, f.topY + 0.386 * f.bodyH
                  );
                  c.quadraticCurveTo(
                    f.cx + 0.115 * f.bodyW, f.topY + 0.372 * f.bodyH,
                    f.cx + 0.075 * f.bodyW, f.topY + 0.358 * f.bodyH
                  );
                  c.quadraticCurveTo(
                    f.cx + 0.045 * f.bodyW, f.topY + 0.328 * f.bodyH,
                    f.cx + 0.032 * f.bodyW, f.topY + 0.285 * f.bodyH
                  );
                  c.closePath();
                };
                fillPath(ctx, buildRL, hexToRgba(COLORS.ElectricCyan, fillAlpha));
                strokePath(ctx, buildRL, isSelected ? selStroke : COLORS.ElectricCyan, sw);
                fillPath(ctx, buildLL, hexToRgba(COLORS.ElectricCyan, fillAlpha));
                strokePath(ctx, buildLL, isSelected ? selStroke : COLORS.ElectricCyan, sw);
                drawLine(ctx, hexToRgba(COLORS.ElectricCyan, 0.55), f.pt(-0.17, 0.315), f.pt(-0.04, 0.328), 1.2);
                drawLine(ctx, hexToRgba(COLORS.ElectricCyan, 0.55), f.pt(0.06, 0.31), f.pt(0.18, 0.338), 1.2);
                break;
              }
              case VirtualOrgan.CORACAO: {
                if (isPrimary || isSelected) {
                  drawOrganGlow(ctx, heartCenter, 0.12 * f.bodyW, COLORS.CrimsonAlert, pulsePhase);
                }
                const wH = 0.068 * f.bodyW;
                const hH = 0.048 * f.bodyH;
                const buildHeart = (c: CanvasRenderingContext2D) => {
                  c.moveTo(heartCenter.x - wH * 0.45, heartCenter.y - hH * 0.72);
                  c.bezierCurveTo(
                    heartCenter.x + wH * 0.25, heartCenter.y - hH * 0.95,
                    heartCenter.x + wH * 1.1, heartCenter.y - hH * 0.1,
                    heartCenter.x + wH * 0.65, heartCenter.y + hH * 0.85
                  );
                  c.bezierCurveTo(
                    heartCenter.x + wH * 0.05, heartCenter.y + hH * 0.92,
                    heartCenter.x - wH * 0.85, heartCenter.y + hH * 0.25,
                    heartCenter.x - wH * 0.45, heartCenter.y - hH * 0.72
                  );
                  c.closePath();
                };
                fillPath(ctx, buildHeart, hexToRgba(COLORS.CrimsonAlert, Math.min(0.85, fillAlpha + 0.15)));
                strokePath(ctx, buildHeart, isSelected ? selStroke : COLORS.CrimsonAlert, sw);
                drawLine(
                  ctx,
                  'rgba(255,255,255,0.45)',
                  { x: heartCenter.x - wH * 0.2, y: heartCenter.y - hH * 0.2 },
                  { x: heartCenter.x + wH * 0.45, y: heartCenter.y + hH * 0.45 },
                  1.4
                );
                break;
              }
              case VirtualOrgan.FIGADO: {
                const cPos = f.pt(-0.07, 0.422);
                if (isPrimary || isSelected) {
                  drawOrganGlow(ctx, cPos, 0.16 * f.bodyW, COLORS.AmberEnzyme, pulsePhase);
                }
                const buildLiver = (c: CanvasRenderingContext2D) => {
                  c.moveTo(f.cx - 0.188 * f.bodyW, f.topY + 0.402 * f.bodyH);
                  c.bezierCurveTo(
                    f.cx - 0.11 * f.bodyW, f.topY + 0.382 * f.bodyH,
                    f.cx + 0.025 * f.bodyW, f.topY + 0.39 * f.bodyH,
                    f.cx + 0.088 * f.bodyW, f.topY + 0.412 * f.bodyH
                  );
                  c.bezierCurveTo(
                    f.cx + 0.03 * f.bodyW, f.topY + 0.44 * f.bodyH,
                    f.cx - 0.08 * f.bodyW, f.topY + 0.456 * f.bodyH,
                    f.cx - 0.175 * f.bodyW, f.topY + 0.478 * f.bodyH
                  );
                  c.bezierCurveTo(
                    f.cx - 0.198 * f.bodyW, f.topY + 0.452 * f.bodyH,
                    f.cx - 0.198 * f.bodyW, f.topY + 0.422 * f.bodyH,
                    f.cx - 0.188 * f.bodyW, f.topY + 0.402 * f.bodyH
                  );
                  c.closePath();
                };
                fillPath(ctx, buildLiver, hexToRgba(COLORS.AmberEnzyme, fillAlpha));
                strokePath(ctx, buildLiver, isSelected ? selStroke : COLORS.AmberEnzyme, sw);
                drawLine(ctx, hexToRgba(COLORS.AmberEnzyme, 0.65), f.pt(-0.03, 0.392), f.pt(-0.03, 0.435), 1.5);
                drawOval(ctx, hexToRgba(COLORS.BioEmerald, 0.7), f.pt(-0.115, 0.452), 0.036 * f.bodyW, 0.018 * f.bodyH);
                break;
              }
              case VirtualOrgan.PANCREAS_TECIDO: {
                const cPos = f.pt(0.055, 0.468);
                if (isPrimary || isSelected) {
                  drawOrganGlow(ctx, cPos, 0.13 * f.bodyW, COLORS.OncologyViolet, pulsePhase);
                }
                const buildStomach = (c: CanvasRenderingContext2D) => {
                  c.moveTo(f.cx + 0.025 * f.bodyW, f.topY + 0.408 * f.bodyH);
                  c.bezierCurveTo(
                    f.cx + 0.135 * f.bodyW, f.topY + 0.398 * f.bodyH,
                    f.cx + 0.165 * f.bodyW, f.topY + 0.458 * f.bodyH,
                    f.cx + 0.055 * f.bodyW, f.topY + 0.468 * f.bodyH
                  );
                  c.quadraticCurveTo(
                    f.cx + 0.005 * f.bodyW, f.topY + 0.462 * f.bodyH,
                    f.cx + 0.025 * f.bodyW, f.topY + 0.408 * f.bodyH
                  );
                  c.closePath();
                };
                const buildPancreas = (c: CanvasRenderingContext2D) => {
                  c.moveTo(f.cx - 0.035 * f.bodyW, f.topY + 0.482 * f.bodyH);
                  c.bezierCurveTo(
                    f.cx + 0.015 * f.bodyW, f.topY + 0.462 * f.bodyH,
                    f.cx + 0.105 * f.bodyW, f.topY + 0.456 * f.bodyH,
                    f.cx + 0.155 * f.bodyW, f.topY + 0.452 * f.bodyH
                  );
                  c.bezierCurveTo(
                    f.cx + 0.11 * f.bodyW, f.topY + 0.478 * f.bodyH,
                    f.cx + 0.018 * f.bodyW, f.topY + 0.492 * f.bodyH,
                    f.cx - 0.035 * f.bodyW, f.topY + 0.495 * f.bodyH
                  );
                  c.closePath();
                };
                fillPath(ctx, buildStomach, hexToRgba(COLORS.OncologyViolet, fillAlpha * 0.45));
                strokePath(ctx, buildStomach, hexToRgba(COLORS.OncologyViolet, 0.45), 1.3);
                fillPath(ctx, buildPancreas, hexToRgba(COLORS.OncologyViolet, Math.min(0.85, fillAlpha + 0.14)));
                strokePath(ctx, buildPancreas, isSelected ? selStroke : COLORS.OncologyViolet, sw);
                break;
              }
              case VirtualOrgan.RINS: {
                const kidneyColor = '#38BDF8';
                if (isPrimary || isSelected) {
                  drawOrganGlow(ctx, rightKidneyCenter, 0.1 * f.bodyW, kidneyColor, pulsePhase);
                  drawOrganGlow(ctx, leftKidneyCenter, 0.1 * f.bodyW, kidneyColor, pulsePhase);
                }
                const kw = 0.045 * f.bodyW;
                const kh = 0.03 * f.bodyH;
                for (const [kc, sign] of [
                  [leftKidneyCenter, -1],
                  [rightKidneyCenter, 1],
                ] as Array<[Point, number]>) {
                  const buildBean = (c: CanvasRenderingContext2D) => {
                    c.moveTo(kc.x, kc.y - kh);
                    c.bezierCurveTo(kc.x + sign * kw * 1.15, kc.y - kh, kc.x + sign * kw * 1.15, kc.y + kh, kc.x, kc.y + kh);
                    c.bezierCurveTo(kc.x - sign * kw * 0.45, kc.y + kh * 0.6, kc.x - sign * kw * 0.45, kc.y - kh * 0.6, kc.x, kc.y - kh);
                    c.closePath();
                  };
                  fillPath(ctx, buildBean, hexToRgba(kidneyColor, fillAlpha + 0.12));
                  strokePath(ctx, buildBean, isSelected ? selStroke : kidneyColor, sw);
                  drawLine(ctx, hexToRgba(kidneyColor, 0.55), { x: kc.x - sign * 3, y: kc.y + kh * 0.3 }, f.pt(sign * 0.025, 0.625), 1.6);
                }
                break;
              }
              case VirtualOrgan.INTESTINO: {
                const cPos = f.pt(0, 0.556);
                if (isPrimary || isSelected) {
                  drawOrganGlow(ctx, cPos, 0.18 * f.bodyW, COLORS.BioEmerald, pulsePhase);
                }
                const buildColon = (c: CanvasRenderingContext2D) => {
                  c.moveTo(f.cx - 0.145 * f.bodyW, f.topY + 0.605 * f.bodyH);
                  c.lineTo(f.cx - 0.148 * f.bodyW, f.topY + 0.512 * f.bodyH);
                  c.quadraticCurveTo(f.cx, f.topY + 0.502 * f.bodyH, f.cx + 0.148 * f.bodyW, f.topY + 0.512 * f.bodyH);
                  c.lineTo(f.cx + 0.145 * f.bodyW, f.topY + 0.602 * f.bodyH);
                  c.quadraticCurveTo(f.cx + 0.055 * f.bodyW, f.topY + 0.628 * f.bodyH, f.cx, f.topY + 0.635 * f.bodyH);
                };
                strokePath(ctx, buildColon, hexToRgba(COLORS.BioEmerald, fillAlpha + 0.1), 11, { cap: 'round', join: 'round' });
                strokePath(ctx, buildColon, isSelected ? selStroke : COLORS.BioEmerald, sw, { cap: 'round', join: 'round' });
                strokePath(
                  ctx,
                  (c) => {
                    c.moveTo(f.cx - 0.095 * f.bodyW, f.topY + 0.532 * f.bodyH);
                    c.bezierCurveTo(
                      f.cx + 0.095 * f.bodyW, f.topY + 0.53 * f.bodyH,
                      f.cx - 0.095 * f.bodyW, f.topY + 0.562 * f.bodyH,
                      f.cx + 0.095 * f.bodyW, f.topY + 0.56 * f.bodyH
                    );
                    c.bezierCurveTo(
                      f.cx - 0.095 * f.bodyW, f.topY + 0.592 * f.bodyH,
                      f.cx + 0.085 * f.bodyW, f.topY + 0.594 * f.bodyH,
                      f.cx - 0.045 * f.bodyW, f.topY + 0.606 * f.bodyH
                    );
                  },
                  hexToRgba(COLORS.BioEmerald, isSelected ? 0.9 : 0.55),
                  4.5,
                  { cap: 'round' }
                );
                break;
              }
              case VirtualOrgan.MEDULA_SANGUE: {
                const marrowColor = '#F472B6';
                const leftArm = f.pt(-0.348, 0.44);
                const femurNode = f.pt(-0.142, 0.735);
                if (isPrimary || isSelected) {
                  drawOrganGlow(ctx, leftArm, 0.1 * f.bodyW, marrowColor, pulsePhase);
                  drawOrganGlow(ctx, femurNode, 0.11 * f.bodyW, marrowColor, pulsePhase);
                }
                drawCircle(ctx, hexToRgba(marrowColor, fillAlpha + 0.25), 0.032 * f.bodyW, leftArm);
                drawCircle(ctx, isSelected ? selStroke : marrowColor, 0.032 * f.bodyW, leftArm, sw);
                drawCircle(ctx, hexToRgba(marrowColor, fillAlpha + 0.25), 0.036 * f.bodyW, femurNode);
                drawCircle(ctx, isSelected ? selStroke : marrowColor, 0.036 * f.bodyW, femurNode, sw);
                break;
              }
              case VirtualOrgan.HIPOTALAMO_HIPOFISE: {
                const pitColor = '#38BDF8';
                if (isPrimary || isSelected) {
                  drawOrganGlow(ctx, pituitaryCenter, 0.08 * f.bodyW, pitColor, pulsePhase);
                }
                drawLine(ctx, pitColor, f.pt(0, 0.112), pituitaryCenter, 2);
                drawCircle(ctx, hexToRgba(pitColor, fillAlpha + 0.25), 0.017 * f.bodyW, { x: pituitaryCenter.x - 3.5, y: pituitaryCenter.y });
                drawCircle(ctx, hexToRgba(pitColor, fillAlpha + 0.25), 0.014 * f.bodyW, { x: pituitaryCenter.x + 3.5, y: pituitaryCenter.y });
                drawCircle(ctx, isSelected ? selStroke : pitColor, 0.022 * f.bodyW, pituitaryCenter, sw);
                break;
              }
              case VirtualOrgan.TIREOIDE: {
                const thColor = '#FB7185';
                const cPos = f.pt(0, 0.212);
                if (isPrimary || isSelected) {
                  drawOrganGlow(ctx, cPos, 0.1 * f.bodyW, thColor, pulsePhase);
                }
                const ty = f.topY + 0.212 * f.bodyH;
                const lobeH = 0.024 * f.bodyH;
                const buildThyroid = (c: CanvasRenderingContext2D) => {
                  c.moveTo(f.cx - 0.014 * f.bodyW, ty - lobeH * 0.35);
                  c.bezierCurveTo(
                    f.cx - 0.052 * f.bodyW, ty - lobeH * 1.15,
                    f.cx - 0.06 * f.bodyW, ty + lobeH * 1.15,
                    f.cx - 0.012 * f.bodyW, ty + lobeH * 0.45
                  );
                  c.lineTo(f.cx + 0.012 * f.bodyW, ty + lobeH * 0.45);
                  c.bezierCurveTo(
                    f.cx + 0.06 * f.bodyW, ty + lobeH * 1.15,
                    f.cx + 0.052 * f.bodyW, ty - lobeH * 1.15,
                    f.cx + 0.014 * f.bodyW, ty - lobeH * 0.35
                  );
                  c.closePath();
                };
                fillPath(ctx, buildThyroid, hexToRgba(thColor, Math.min(0.88, fillAlpha + 0.22)));
                strokePath(ctx, buildThyroid, isSelected ? selStroke : thColor, sw);
                for (const pt of [
                  f.pt(-0.036, 0.205),
                  f.pt(-0.036, 0.22),
                  f.pt(0.036, 0.205),
                  f.pt(0.036, 0.22),
                ]) {
                  drawCircle(ctx, COLORS.AmberEnzyme, 2.8, pt);
                }
                break;
              }
              case VirtualOrgan.GLANDULAS_EXOCRINAS: {
                const exoColor = COLORS.BioEmerald;
                if (isPrimary || isSelected) {
                  drawOrganGlow(ctx, parotidLeft, 0.07 * f.bodyW, exoColor, pulsePhase);
                  drawOrganGlow(ctx, parotidRight, 0.07 * f.bodyW, exoColor, pulsePhase);
                }
                for (const gland of [parotidLeft, parotidRight]) {
                  drawCircle(ctx, hexToRgba(exoColor, fillAlpha + 0.22), 0.022 * f.bodyW, gland);
                  drawCircle(ctx, isSelected ? selStroke : exoColor, 0.022 * f.bodyW, gland, sw);
                }
                drawCircle(ctx, hexToRgba(COLORS.ElectricCyan, 0.85), 0.013 * f.bodyW, lacrimalRight);
                break;
              }
              case VirtualOrgan.TIMO: {
                const timoColor = '#2DD4BF';
                const cPos = f.pt(0, 0.258);
                if (isPrimary || isSelected) {
                  drawOrganGlow(ctx, cPos, 0.09 * f.bodyW, timoColor, pulsePhase);
                }
                const ty = f.topY + 0.258 * f.bodyH;
                const buildThymus = (c: CanvasRenderingContext2D) => {
                  c.moveTo(f.cx, ty - 0.018 * f.bodyH);
                  c.bezierCurveTo(
                    f.cx - 0.042 * f.bodyW, ty - 0.015 * f.bodyH,
                    f.cx - 0.048 * f.bodyW, ty + 0.025 * f.bodyH,
                    f.cx, ty + 0.02 * f.bodyH
                  );
                  c.bezierCurveTo(
                    f.cx + 0.048 * f.bodyW, ty + 0.025 * f.bodyH,
                    f.cx + 0.042 * f.bodyW, ty - 0.015 * f.bodyH,
                    f.cx, ty - 0.018 * f.bodyH
                  );
                  c.closePath();
                };
                fillPath(ctx, buildThymus, hexToRgba(timoColor, Math.min(0.85, fillAlpha + 0.2)));
                strokePath(ctx, buildThymus, isSelected ? selStroke : timoColor, sw);
                break;
              }
              case VirtualOrgan.BACO: {
                const bacoColor = '#C084FC';
                if (isPrimary || isSelected) {
                  drawOrganGlow(ctx, spleenCenter, 0.1 * f.bodyW, bacoColor, pulsePhase);
                }
                const buildSpleen = (c: CanvasRenderingContext2D) => {
                  c.moveTo(f.cx + 0.168 * f.bodyW, f.topY + 0.396 * f.bodyH);
                  c.bezierCurveTo(
                    f.cx + 0.22 * f.bodyW, f.topY + 0.402 * f.bodyH,
                    f.cx + 0.218 * f.bodyW, f.topY + 0.456 * f.bodyH,
                    f.cx + 0.164 * f.bodyW, f.topY + 0.456 * f.bodyH
                  );
                  c.bezierCurveTo(
                    f.cx + 0.152 * f.bodyW, f.topY + 0.434 * f.bodyH,
                    f.cx + 0.155 * f.bodyW, f.topY + 0.41 * f.bodyH,
                    f.cx + 0.168 * f.bodyW, f.topY + 0.396 * f.bodyH
                  );
                  c.closePath();
                };
                fillPath(ctx, buildSpleen, hexToRgba(bacoColor, Math.min(0.88, fillAlpha + 0.22)));
                strokePath(ctx, buildSpleen, isSelected ? selStroke : bacoColor, sw);
                drawLine(ctx, 'rgba(255,255,255,0.45)', f.pt(0.162, 0.422), f.pt(0.196, 0.428), 1.4);
                break;
              }
              case VirtualOrgan.SUPRARRENAIS: {
                const adrColor = COLORS.AmberEnzyme;
                const caps = [
                  { x: leftKidneyCenter.x, y: leftKidneyCenter.y - 0.036 * f.bodyH },
                  { x: rightKidneyCenter.x, y: rightKidneyCenter.y - 0.036 * f.bodyH },
                ];
                const aw = 0.038 * f.bodyW;
                const ah = 0.018 * f.bodyH;
                for (const capPos of caps) {
                  if (isPrimary || isSelected) {
                    drawOrganGlow(ctx, capPos, 0.08 * f.bodyW, adrColor, pulsePhase);
                  }
                  const buildCap = (c: CanvasRenderingContext2D) => {
                    c.moveTo(capPos.x, capPos.y - ah * 0.7);
                    c.lineTo(capPos.x + aw, capPos.y + ah * 0.55);
                    c.quadraticCurveTo(capPos.x, capPos.y + ah * 0.25, capPos.x - aw, capPos.y + ah * 0.55);
                    c.closePath();
                  };
                  fillPath(ctx, buildCap, hexToRgba(adrColor, Math.min(0.92, fillAlpha + 0.3)));
                  strokePath(ctx, buildCap, isSelected ? selStroke : adrColor, sw);
                  drawCircle(ctx, hexToRgba(COLORS.CrimsonAlert, 0.78), 2.8, { x: capPos.x, y: capPos.y + 1.5 });
                }
                break;
              }
              case VirtualOrgan.GONADAS_REPRODUTOR: {
                const gonColor = COLORS.OncologyViolet;
                if (isPrimary || isSelected) {
                  drawOrganGlow(ctx, gonadLeft, 0.07 * f.bodyW, gonColor, pulsePhase);
                  drawOrganGlow(ctx, gonadRight, 0.07 * f.bodyW, gonColor, pulsePhase);
                  drawOrganGlow(ctx, prostateCenter, 0.07 * f.bodyW, gonColor, pulsePhase);
                }
                for (const g of [gonadLeft, gonadRight]) {
                  drawCircle(ctx, hexToRgba(gonColor, fillAlpha + 0.25), 0.022 * f.bodyW, g);
                  drawCircle(ctx, isSelected ? selStroke : gonColor, 0.022 * f.bodyW, g, sw);
                }
                drawCircle(ctx, hexToRgba(COLORS.AmberEnzyme, fillAlpha + 0.22), 0.024 * f.bodyW, prostateCenter);
                drawCircle(ctx, isSelected ? selStroke : COLORS.AmberEnzyme, 0.024 * f.bodyW, prostateCenter, sw);
                break;
              }
            }
          }

          // 4. Curved Physiological ADME Flow Pathways
          const giPt = f.pt(0, 0.56);
          const liverPt = f.pt(-0.075, 0.425);
          const heartPt = f.pt(0.025, 0.326);
          const kidneyPt = f.pt(0.105, 0.49);
          const targetNode = ATLAS_NODES.find((n) => n.organ === primaryTargetOrgan) ?? ATLAS_NODES[0];
          const targetPt = f.pt(targetNode.anchorNx, targetNode.anchorNy);
          const isOral = curDrug.route.toLowerCase().includes('vo');

          const tracks: FlowTrack[] = [];
          if (isOral) {
            tracks.push({ start: giPt, control: f.pt(-0.09, 0.5), end: liverPt, color: COLORS.BioEmerald, phaseOffset: 0 });
            tracks.push({ start: liverPt, control: f.pt(-0.02, 0.36), end: heartPt, color: COLORS.AmberEnzyme, phaseOffset: 0.33 });
          } else {
            tracks.push({ start: f.pt(-0.348, 0.44), control: f.pt(-0.18, 0.26), end: heartPt, color: COLORS.ElectricCyan, phaseOffset: 0 });
          }
          if (targetNode.organ !== VirtualOrgan.CORACAO) {
            tracks.push({
              start: heartPt,
              control: {
                x: (heartPt.x + targetPt.x) * 0.5 + (targetPt.y < heartPt.y ? -0.05 * f.bodyW : 0.04 * f.bodyW),
                y: (heartPt.y + targetPt.y) * 0.5,
              },
              end: targetPt,
              color: targetNode.color,
              phaseOffset: 0.55,
            });
          }
          tracks.push({ start: heartPt, control: f.pt(0.01, 0.44), end: kidneyPt, color: '#38BDF8', phaseOffset: 0.78 });

          const flowAlpha = clamp(0.32 + 0.55 * clamp(plasmaLevel, 0, 1.2), 0.28, 0.95);
          for (const track of tracks) {
            const activeColor = hexToRgba(track.color, flowAlpha * 0.42);
            strokePath(
              ctx,
              (c) => {
                c.moveTo(track.start.x, track.start.y);
                c.quadraticCurveTo(track.control.x, track.control.y, track.end.x, track.end.y);
              },
              activeColor,
              2.6,
              { cap: 'round' }
            );
            const phase = (flowPhase + track.phaseOffset) % 1;
            for (const off of [0, 0.5]) {
              const t = (phase + off) % 1;
              const pos = evalQuadBezier(track.start, track.control, track.end, t);
              drawCircle(ctx, hexToRgba(track.color, flowAlpha * 0.55), minDim * 0.015, pos);
              drawCircle(ctx, '#FFFFFF', minDim * 0.007, pos);
            }
          }

          // 5. Atlas Margin Callouts + Crisp Leader Lines
          ctx.font = '600 10.5px "Plus Jakarta Sans", system-ui, sans-serif';
          for (const node of ATLAS_NODES) {
            const isPrimary = node.organ === primaryTargetOrgan;
            const isSelected = node.organ === curSelected;
            const isActive = isSelected || isPrimary;
            ctx.font = `${isActive ? '700' : '600'} 10.5px "Plus Jakarta Sans", system-ui, sans-serif`;
            const textW = ctx.measureText(node.tag).width;
            const padX = 8;
            const padY = 4;
            const boxW = textW + padX * 2;
            const boxH = 14 + padY * 2;

            const boxX = node.isLeftCallout ? 8 : Math.max(8, w - boxW - 8);
            const boxY = clamp(node.calloutRelY * h - boxH / 2, 26, h - boxH - 6);

            const anchorPt = f.pt(node.anchorNx, node.anchorNy);
            const edgePt = { x: node.isLeftCallout ? boxX + boxW : boxX, y: boxY + boxH / 2 };
            const elbowPt = {
              x: node.isLeftCallout ? (edgePt.x + anchorPt.x) * 0.48 : (edgePt.x + anchorPt.x) * 0.52,
              y: edgePt.y,
            };

            const lineColor = hexToRgba(node.color, isActive ? 0.9 : 0.45);
            const lineStroke = isSelected ? 2.2 : 1.2;
            drawLine(ctx, lineColor, edgePt, elbowPt, lineStroke, 'round');
            drawLine(ctx, lineColor, elbowPt, anchorPt, lineStroke, 'round');
            drawCircle(ctx, isSelected ? '#FFFFFF' : node.color, isActive ? 3.8 : 2.6, anchorPt);

            const boxBg = isActive
              ? hexToRgba(node.color, 0.9)
              : dark
              ? 'rgba(10, 21, 36, 0.80)'
              : 'rgba(255, 255, 255, 0.90)';
            drawRoundRect(ctx, boxBg, { x: boxX, y: boxY }, boxW, boxH, 7);
            if (!isActive && !dark) {
              drawRoundRect(ctx, hexToRgba(outlineColor, 0.7), { x: boxX, y: boxY }, boxW, boxH, 7, 1);
            }
            if (isSelected) {
              drawRoundRect(ctx, dark ? 'rgba(255,255,255,0.9)' : '#0B192C', { x: boxX, y: boxY }, boxW, boxH, 7, 1.5);
            }

            ctx.fillStyle = isActive ? '#FFFFFF' : hexToRgba(textColor, 0.88);
            ctx.textBaseline = 'middle';
            ctx.fillText(node.tag, boxX + padX, boxY + boxH / 2 + 0.5);
          }

          // 6. Live PK Clock Badge top-left
          const phaseIdx =
            curPkTime < 0.4
              ? 0
              : curPkTime < curDrug.tmaxHours
              ? 1
              : curPkTime < curDrug.tmaxHours + curDrug.halfLifeHours * 0.6
              ? 2
              : 3;
          const phaseLabels = [
            'ATLAS PK • Administração',
            'ATLAS PK • Absorção / Distribuição',
            'ATLAS PK • Pico Terapêutico (Cmax)',
            'ATLAS PK • Metabolismo & Depuração',
          ];
          ctx.font = '700 11px "Space Grotesk", sans-serif';
          ctx.fillStyle = primaryAccent;
          ctx.textBaseline = 'top';
          ctx.fillText(phaseLabels[phaseIdx], 12, 8);

          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleTap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    const tx = e.clientX - rect.left;
    const ty = e.clientY - rect.top;
    const frame = computeAtlasFrame(w, h);

    let best: OrganAtlasNode | null = null;
    let bestDist = Infinity;

    for (const node of ATLAS_NODES) {
      const organPt = frame.pt(node.anchorNx, node.anchorNy);
      const calloutX = node.isLeftCallout ? w * 0.11 : w * 0.89;
      const calloutPt = { x: calloutX, y: node.calloutRelY * h };
      const dist = Math.min(
        Math.hypot(tx - organPt.x, ty - organPt.y),
        Math.hypot(tx - calloutPt.x, ty - calloutPt.y)
      );
      if (dist < bestDist) {
        bestDist = dist;
        best = node;
      }
    }

    if (best && bestDist <= w * 0.18) {
      onOrganSelected(best.organ);
    }
  };

  return (
    <div ref={containerRef} className={`relative w-full h-full ${className}`}>
      <canvas
        ref={canvasRef}
        onPointerDown={handleTap}
        className="w-full h-full block cursor-pointer"
      />
    </div>
  );
};
