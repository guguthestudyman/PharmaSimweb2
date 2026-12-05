import React, { useEffect, useRef } from 'react';
import type { DrugEntity } from '../types/pharma';
import { COLORS } from '../data/mechanismProfiles';
import { drawCircle, drawLine, drawRoundRect, hexToRgba, strokePath, type Point } from './canvas/drawingPrimitives';

export enum HepatocyteZone {
  UPTAKE = 'UPTAKE',
  PHASE1 = 'PHASE1',
  PHASE2 = 'PHASE2',
  EFFLUX = 'EFFLUX',
}

export const HEPATOCYTE_ZONE_META: Record<HepatocyteZone, { title: string; subtitle: string }> = {
  [HepatocyteZone.UPTAKE]: {
    title: 'Captação Sinusoidal',
    subtitle: 'Transporte passivo e OATP1B1/OCT1 da veia porta',
  },
  [HepatocyteZone.PHASE1]: {
    title: 'Fase I — Retículo Liso (CYP450)',
    subtitle: 'Oxidação, redução e hidrólise via NADPH + O₂',
  },
  [HepatocyteZone.PHASE2]: {
    title: 'Fase II — Conjugação Citosólica',
    subtitle: 'UGT (UDPGA), SULT (PAPS), GST (GSH) e NAT2',
  },
  [HepatocyteZone.EFFLUX]: {
    title: 'Efluxo Biliar & Renal',
    subtitle: 'Excreção canalicular (P-gp/MRP2) vs sinusoidal (MRP3/4 -> Rim)',
  },
};

export type CypModulatorMode = 'NORMAL' | 'INHIBITOR' | 'INDUCER';

interface HepatocyteCanvasProps {
  drug: DrugEntity;
  selectedZone: HepatocyteZone;
  cypModulatorMode: CypModulatorMode;
  isDark: boolean;
  onZoneSelected: (zone: HepatocyteZone) => void;
  className?: string;
}

const ZONE_COORDS: Array<{ zone: HepatocyteZone; relX: number; relY: number }> = [
  { zone: HepatocyteZone.UPTAKE, relX: 0.16, relY: 0.5 },
  { zone: HepatocyteZone.PHASE1, relX: 0.42, relY: 0.38 },
  { zone: HepatocyteZone.PHASE2, relX: 0.62, relY: 0.62 },
  { zone: HepatocyteZone.EFFLUX, relX: 0.86, relY: 0.48 },
];

function drawStationBox(
  ctx: CanvasRenderingContext2D,
  line1: string,
  line2: string,
  center: Point,
  color: string,
  isSelected: boolean,
  isDark: boolean
) {
  const boxW = 104;
  const boxH = 50;
  const x = center.x - boxW / 2;
  const y = center.y - boxH / 2;

  drawRoundRect(
    ctx,
    isSelected ? hexToRgba(color, 0.35) : isDark ? 'rgba(11, 25, 44, 0.84)' : 'rgba(15, 23, 42, 0.86)',
    { x, y },
    boxW,
    boxH,
    12
  );
  drawRoundRect(ctx, isSelected ? '#FFFFFF' : color, { x, y }, boxW, boxH, 12, isSelected ? 3.2 : 2);

  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.textBaseline = 'top';
  ctx.font = '700 10.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(line1, x + 9, y + 9);
  ctx.font = '600 9.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
  ctx.fillText(line2, x + 9, y + 25);
  ctx.restore();
}

export const HepatocyteCanvas: React.FC<HepatocyteCanvasProps> = ({
  drug,
  selectedZone,
  cypModulatorMode,
  isDark,
  onZoneSelected,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const propsRef = useRef({ drug, selectedZone, cypModulatorMode, isDark });
  propsRef.current = { drug, selectedZone, cypModulatorMode, isDark };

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
            selectedZone: curZone,
            cypModulatorMode: curMode,
            isDark: dark,
          } = propsRef.current;

          const duration = curMode === 'INHIBITOR' ? 3800 : curMode === 'INDUCER' ? 1450 : 2400;
          const phase = ((now - startTime) % duration) / duration;

          const streamColor =
            curMode === 'INHIBITOR'
              ? COLORS.CrimsonAlert
              : curMode === 'INDUCER'
              ? COLORS.BioEmerald
              : COLORS.ElectricCyan;

          const outlineColor = dark ? '#28476B' : '#C5D6E6';
          const surfaceColor = dark ? '#0E1D2F' : '#FFFFFF';

          const p0 = { x: w * 0.16, y: h * 0.5 };
          const p1 = { x: w * 0.42, y: h * 0.38 };
          const p2 = { x: w * 0.62, y: h * 0.62 };
          const p3 = { x: w * 0.86, y: h * 0.48 };

          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, w, h);

          // Left: Sinusoidal Blood Vessel
          drawRoundRect(ctx, hexToRgba(COLORS.CrimsonAlert, 0.16), { x: 8, y: 12 }, w * 0.15, h - 24, 14);
          ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
          ctx.fillStyle = COLORS.CrimsonAlert;
          ctx.textBaseline = 'top';
          ctx.fillText('Sinusóide', 14, 22);
          ctx.fillText('Portal', 14, 36);

          // Center: Polygonal Hepatocyte Membrane
          const hepRectLeft = w * 0.2;
          const hepRectWidth = w * 0.58;
          drawRoundRect(ctx, hexToRgba(surfaceColor, 0.78), { x: hepRectLeft, y: 12 }, hepRectWidth, h - 24, 24);
          drawRoundRect(ctx, outlineColor, { x: hepRectLeft, y: 12 }, hepRectWidth, h - 24, 24, 2.8);

          // Nucleus
          const nucleusRadius = Math.min(w, h) * 0.13;
          const nucleusCenter = { x: w * 0.36, y: h * 0.72 };
          drawCircle(ctx, hexToRgba(COLORS.NeuralIndigo, 0.22), nucleusRadius, nucleusCenter);
          drawCircle(ctx, COLORS.NeuralIndigo, nucleusRadius, nucleusCenter, 2);
          ctx.font = '700 10px "Plus Jakarta Sans", system-ui, sans-serif';
          ctx.fillStyle = COLORS.NeuralIndigo;
          ctx.fillText('Núcleo', w * 0.31, h * 0.67);
          ctx.fillText('(PXR/CAR)', w * 0.31, h * 0.73);

          // Right: Bile Canaliculus & Renal Efflux
          drawRoundRect(ctx, hexToRgba(COLORS.BioEmerald, 0.16), { x: w * 0.82, y: 12 }, w * 0.16, h - 24, 14);
          ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
          ctx.fillStyle = COLORS.BioEmerald;
          ctx.fillText('Bile / Rim', w * 0.835, 22);
          ctx.fillText('(MRP2/OAT)', w * 0.835, 36);

          // Metabolic flow track
          strokePath(
            ctx,
            (c) => {
              c.moveTo(p0.x, p0.y);
              c.lineTo(p1.x, p1.y);
              c.lineTo(p2.x, p2.y);
              c.lineTo(p3.x, p3.y);
            },
            hexToRgba(streamColor, 0.45),
            4,
            { cap: 'round' }
          );

          // Animated drug/metabolite particle
          const seg = Math.min(2.999, phase * 3);
          const segIdx = Math.floor(seg);
          const localT = seg - segIdx;
          const [a, b] =
            segIdx === 0 ? [p0, p1] : segIdx === 1 ? [p1, p2] : [p2, p3];
          const mx = a.x + (b.x - a.x) * localT;
          const my = a.y + (b.y - a.y) * localT;
          drawCircle(ctx, hexToRgba(streamColor, 0.5), 14, { x: mx, y: my });
          drawCircle(ctx, '#FFFFFF', 6, { x: mx, y: my });

          // Station boxes
          drawStationBox(ctx, 'OATP1B1', 'Captação', p0, COLORS.ElectricCyan, curZone === HepatocyteZone.UPTAKE, dark);
          drawStationBox(ctx, 'FASE I', 'CYP450 / REL', p1, COLORS.AmberEnzyme, curZone === HepatocyteZone.PHASE1, dark);
          drawStationBox(ctx, 'FASE II', 'UGT/SULT/GSH', p2, COLORS.OncologyViolet, curZone === HepatocyteZone.PHASE2, dark);
          drawStationBox(
            ctx,
            'EFLUXO',
            curDrug.biliaryRenalSplit.slice(0, 15),
            p3,
            COLORS.BioEmerald,
            curZone === HepatocyteZone.EFFLUX,
            dark
          );

          // Connector tick marks at station centers
          drawLine(ctx, 'transparent', p0, p0, 1);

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
    const tx = e.clientX - rect.left;
    const ty = e.clientY - rect.top;

    let bestZone = HepatocyteZone.UPTAKE;
    let bestDist = Infinity;
    for (const z of ZONE_COORDS) {
      const dist = Math.hypot(tx - z.relX * rect.width, ty - z.relY * rect.height);
      if (dist < bestDist) {
        bestDist = dist;
        bestZone = z.zone;
      }
    }
    onZoneSelected(bestZone);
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
