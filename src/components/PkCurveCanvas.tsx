import React, { useEffect, useRef, useState } from 'react';
import type { DrugEntity } from '../types/pharma';
import {
  REGIMEN_MODE_META,
  type CypModulatorMode,
  type PatientPhysiologyProfile,
  type PkRegimenMode,
} from '../types/clinical';
import { computeConcentrationAtTime } from '../utils/pkMath';
import { COLORS } from '../data/mechanismProfiles';

interface PkCurveCanvasProps {
  drug: DrugEntity;
  secondaryDrug?: DrugEntity | null;
  pkTimeHours: number;
  doseFactor: number;
  regimenMode?: PkRegimenMode;
  patientProfile?: PatientPhysiologyProfile;
  cypModulator?: CypModulatorMode;
  isDark: boolean;
  onTimeScrub?: (hours: number) => void;
  className?: string;
}

export const PkCurveCanvas: React.FC<PkCurveCanvasProps> = ({
  drug,
  secondaryDrug = null,
  pkTimeHours,
  doseFactor,
  regimenMode = 'SINGLE',
  patientProfile = 'NORMAL',
  cypModulator = 'NORMAL',
  isDark,
  onTimeScrub,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hoverProbe, setHoverProbe] = useState<{ t: number; c: number } | null>(null);

  const maxHours = REGIMEN_MODE_META[regimenMode].maxHours;

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const render = () => {
      const rect = container.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (w <= 0 || h <= 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const outlineColor = isDark ? '#233856' : '#CBD5E1';
      const labelColor = isDark ? '#94A3B8' : '#475569';
      const primaryStroke = isDark ? COLORS.ElectricCyan : '#0284C7';
      const secondaryStroke = isDark ? '#A78BFA' : '#6D28D9';
      const baselineGhostStroke = isDark ? 'rgba(148, 163, 184, 0.45)' : 'rgba(100, 116, 139, 0.45)';

      const padL = 42;
      const padR = 16;
      const padT = 20;
      const padB = 26;
      const plotW = Math.max(10, w - padL - padR);
      const plotH = Math.max(10, h - padT - padB);

      const steps = 110;
      const primaryVals: number[] = [];
      const baselineVals: number[] = [];
      const secondaryVals: number[] = [];
      let peakFound = 1.4;

      const showBaselineGhost = patientProfile !== 'NORMAL' || cypModulator !== 'NORMAL';

      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * maxHours;
        const c = computeConcentrationAtTime(
          drug,
          t,
          doseFactor,
          regimenMode,
          patientProfile,
          cypModulator
        );
        primaryVals.push(c);
        if (c > peakFound) peakFound = c;

        if (showBaselineGhost) {
          const baseC = computeConcentrationAtTime(drug, t, doseFactor, regimenMode, 'NORMAL', 'NORMAL');
          baselineVals.push(baseC);
          if (baseC > peakFound) peakFound = baseC;
        }
        if (secondaryDrug) {
          const secC = computeConcentrationAtTime(
            secondaryDrug,
            t,
            1.0,
            regimenMode,
            patientProfile,
            'NORMAL'
          );
          secondaryVals.push(secC);
          if (secC > peakFound) peakFound = secC;
        }
      }

      const maxY = Math.min(3.2, Math.max(1.8, Math.ceil((peakFound * 1.12) * 5) / 5));

      const mecY = padT + plotH * (1 - 0.35 / maxY);
      const mtcY = padT + plotH * (1 - 1.15 / maxY);

      // Therapeutic window band (0.35 .. 1.15)
      ctx.fillStyle = isDark ? 'rgba(16, 185, 129, 0.11)' : 'rgba(5, 150, 105, 0.09)';
      ctx.fillRect(padL, mtcY, plotW, mecY - mtcY);

      // MTC dashed line
      ctx.save();
      ctx.setLineDash([7, 5]);
      ctx.strokeStyle = isDark ? 'rgba(248, 113, 113, 0.65)' : 'rgba(220, 38, 38, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(padL, mtcY);
      ctx.lineTo(padL + plotW, mtcY);
      ctx.stroke();

      // CME dashed line
      ctx.strokeStyle = isDark ? 'rgba(16, 185, 129, 0.65)' : 'rgba(5, 150, 105, 0.55)';
      ctx.beginPath();
      ctx.moveTo(padL, mecY);
      ctx.lineTo(padL + plotW, mecY);
      ctx.stroke();
      ctx.restore();

      // Subtle vertical dose-interval grid lines in multi-dose
      const interval = REGIMEN_MODE_META[regimenMode].intervalHours;
      if (interval) {
        ctx.save();
        ctx.strokeStyle = outlineColor;
        ctx.setLineDash([3, 4]);
        ctx.lineWidth = 1;
        for (let tMark = interval; tMark < maxHours; tMark += interval) {
          const gx = padL + (tMark / maxHours) * plotW;
          ctx.beginPath();
          ctx.moveTo(gx, padT);
          ctx.lineTo(gx, padT + plotH);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Axes
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, padT + plotH);
      ctx.lineTo(padL + plotW, padT + plotH);
      ctx.stroke();

      const mapPts = (vals: number[]) =>
        vals.map((c, i) => ({
          x: padL + (i / steps) * plotW,
          y: padT + plotH * (1 - Math.max(0, Math.min(maxY, c)) / maxY),
        }));

      // Ghost baseline curve if organ/CYP modulation is active
      if (showBaselineGhost && baselineVals.length > 0) {
        const ghostPts = mapPts(baselineVals);
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = baselineGhostStroke;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ghostPts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
        ctx.stroke();
        ctx.restore();
      }

      // Secondary comparator curve
      if (secondaryDrug && secondaryVals.length > 0) {
        const secPts = mapPts(secondaryVals);
        ctx.save();
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = secondaryStroke;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        secPts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
        ctx.stroke();
        ctx.restore();
      }

      // Primary curve + gradient fill
      const pts = mapPts(primaryVals);
      const grad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
      grad.addColorStop(0, isDark ? 'rgba(34, 211, 238, 0.28)' : 'rgba(2, 132, 199, 0.22)');
      grad.addColorStop(1, 'rgba(2, 132, 199, 0)');

      ctx.beginPath();
      ctx.moveTo(padL, padT + plotH);
      for (const pt of pts) ctx.lineTo(pt.x, pt.y);
      ctx.lineTo(padL + plotW, padT + plotH);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.beginPath();
      pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.strokeStyle = primaryStroke;
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Current simulation cursor
      const curT = Math.max(0, Math.min(maxHours, pkTimeHours));
      const curC = Math.max(
        0,
        Math.min(
          maxY,
          computeConcentrationAtTime(
            drug,
            curT,
            doseFactor,
            regimenMode,
            patientProfile,
            cypModulator
          )
        )
      );
      const curX = padL + (curT / maxHours) * plotW;
      const curY = padT + plotH * (1 - curC / maxY);

      ctx.beginPath();
      ctx.moveTo(curX, padT);
      ctx.lineTo(curX, padT + plotH);
      ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.35)' : 'rgba(15, 23, 42, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(curX, curY, 7, 0, Math.PI * 2);
      ctx.fillStyle = curC > 1.15 ? COLORS.CrimsonAlert : primaryStroke;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(curX, curY, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();

      // Hover crosshair if probing
      if (hoverProbe) {
        const hx = padL + (hoverProbe.t / maxHours) * plotW;
        const hy = padT + plotH * (1 - Math.min(maxY, hoverProbe.c) / maxY);
        ctx.save();
        ctx.setLineDash([2, 3]);
        ctx.strokeStyle = isDark ? 'rgba(34, 211, 238, 0.45)' : 'rgba(2, 132, 199, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(hx, padT);
        ctx.lineTo(hx, padT + plotH);
        ctx.moveTo(padL, hy);
        ctx.lineTo(padL + plotW, hy);
        ctx.stroke();
        ctx.restore();
      }

      // Labels
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isDark ? '#F87171' : '#DC2626';
      ctx.fillText('MTC', 6, mtcY);

      ctx.fillStyle = isDark ? '#10B981' : '#059669';
      ctx.fillText('CME', 6, mecY);

      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.fillStyle = labelColor;
      ctx.textBaseline = 'top';
      const ticks =
        maxHours === 24
          ? [0, 6, 12, 18, 24]
          : maxHours === 48
          ? [0, 12, 24, 36, 48]
          : [0, 24, 48, 72];
      for (const hr of ticks) {
        const lx = padL + (hr / maxHours) * plotW - (hr === maxHours ? 18 : 6);
        ctx.fillText(`${hr}h`, lx, padT + plotH + 7);
      }

      ctx.restore();
    };

    render();
    const ro = new ResizeObserver(render);
    ro.observe(container);
    return () => ro.disconnect();
  }, [
    drug,
    secondaryDrug,
    pkTimeHours,
    doseFactor,
    regimenMode,
    patientProfile,
    cypModulator,
    isDark,
    maxHours,
    hoverProbe,
  ]);

  const computeTimeFromPointer = (clientX: number): number | null => {
    if (!containerRef.current) return null;
    const rect = containerRef.current.getBoundingClientRect();
    const padL = 42;
    const padR = 16;
    const plotW = Math.max(10, rect.width - padL - padR);
    const relX = clientX - rect.left - padL;
    return Math.max(0, Math.min(maxHours, (relX / plotW) * maxHours));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!onTimeScrub) return;
    const t = computeTimeFromPointer(e.clientX);
    if (t !== null) onTimeScrub(t);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const t = computeTimeFromPointer(e.clientX);
    if (t === null) return;
    const c = computeConcentrationAtTime(
      drug,
      t,
      doseFactor,
      regimenMode,
      patientProfile,
      cypModulator
    );
    setHoverProbe({ t, c });
  };

  return (
    <div ref={containerRef} className={`relative w-full h-full ${className}`}>
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setHoverProbe(null)}
        className={`w-full h-full block ${onTimeScrub ? 'cursor-crosshair' : ''}`}
      />
      {hoverProbe && (
        <div className="pointer-events-none absolute top-2 right-2 px-2 py-1 rounded-md border border-outline bg-surface/95 text-[11px] font-mono-num text-ink">
          t={hoverProbe.t.toFixed(1)}h · Cp={Math.round(hoverProbe.c * 100)}%
        </div>
      )}
    </div>
  );
};
