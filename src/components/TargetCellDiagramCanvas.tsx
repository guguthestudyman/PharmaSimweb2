import React, { useEffect, useRef } from 'react';
import { TargetCellType } from '../types/pharma';
import { COLORS, MechanismArchetype, type MechanismVisualProfile } from '../data/mechanismProfiles';
import type { ImmunologicalOutcomeInfo } from '../data/immunologicalOutcomes';
import {
  clamp,
  drawCellLabel,
  drawCircle,
  drawImmunologicalOutcomeOverlay,
  drawLine,
  drawOutcomeBanner,
  drawRoundRect,
  fillPath,
  hexToRgba,
  strokePath,
} from './canvas/drawingPrimitives';
import {
  BacteriaSubtype,
  FungusSubtype,
  HelminthSubtype,
  ProtozoaSubtype,
  VIRUS_SUBTYPE_META,
  VirusSubtype,
} from './targetCells/microbeTypes';
import {
  drawBacteriaBySubtype,
  drawFungoBySubtype,
  drawHelmintoPlatelminto,
  drawMicrobeMechanismOverlay,
  drawProtozoaGiardia,
  drawProtozoaKinetoplastOrApicoplast,
  drawRealisticHelminto,
} from './targetCells/microorganismScenes';
import {
  drawExclusiveBronchialScene,
  drawExclusiveCardioScene,
  drawExclusiveEnterocyteScene,
  drawExclusiveHepatocyteScene,
  drawExclusiveNephronScene,
  drawExclusiveNeuronScene,
  drawExclusiveTumorScene,
} from './targetCells/humanCellScenes';
import {
  drawAcinarExocrinaLayout,
  drawAdipocitoMusculoLayout,
  drawAdrenocorticalLayout,
  drawAlfaPancreaticaLayout,
  drawBetaPancreaticaLayout,
  drawCelulaImuneLayout,
  drawEndotelioVascularLayout,
  drawEsplenicaTimocitoLayout,
  drawGamaPancreaticaLayout,
  drawGonadalLayout,
  drawHipofisariaLayout,
  drawMusculoLisoBronquicoLayout,
  drawOssoOsteoclastoLayout,
  drawParatireoideLayout,
  drawParietalGastricaLayout,
  drawPlaquetaLayout,
  drawTireocitoLayout,
  drawUrotelioProstataLayout,
} from './targetCells/expandedCellLayouts';
import { drawGenerativeMechanismScene } from './targetCells/generativeMechanismScene';

export interface TargetCellDiagramCanvasProps {
  cellType: TargetCellType;
  drugName: string;
  progress: number;
  mechanismProfile: MechanismVisualProfile;
  molecularFormula?: string;
  biochemSteps?: string[];
  bacteriaSubtype?: BacteriaSubtype;
  protozoaSubtype?: ProtozoaSubtype;
  fungusSubtype?: FungusSubtype;
  virusSubtype?: VirusSubtype;
  helminthSubtype?: HelminthSubtype;
  immuneOverlay?: {
    outcome: ImmunologicalOutcomeInfo;
    progress: number;
  } | null;
  isDark?: boolean;
  onStageSelected?: (stageIndex: number) => void;
  className?: string;
}

function drawVirusLayout(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName: string,
  molecularFormula: string
) {
  const cx = w * 0.56;
  const cy = h * 0.52;
  const r = minD * 0.27;
  drawCircle(ctx, hexToRgba(COLORS.OncologyViolet, 0.16 * (1 - 0.35 * outcome)), r * 1.15, { x: cx, y: cy });
  drawCircle(ctx, hexToRgba(COLORS.OncologyViolet, 1 - 0.3 * outcome), r * 1.15, { x: cx, y: cy }, 3);

  const spikeColor = progress > 0.5 ? COLORS.BioEmerald : COLORS.AmberEnzyme;
  for (let i = 0; i < 12; i++) {
    const a = (i * 30 * Math.PI) / 180;
    const sx = cx + r * 1.15 * Math.cos(a);
    const sy = cy + r * 1.15 * Math.sin(a);
    const ex = cx + r * 1.4 * Math.cos(a);
    const ey = cy + r * 1.4 * Math.sin(a);
    drawLine(ctx, spikeColor, { x: sx, y: sy }, { x: ex, y: ey }, 3);
    drawCircle(ctx, spikeColor, 6, { x: ex, y: ey });
  }

  const buildHex = (c: CanvasRenderingContext2D) => {
    for (let i = 0; i <= 5; i++) {
      const a = ((i * 60 - 30) * Math.PI) / 180;
      const px = cx + r * 0.78 * Math.cos(a);
      const py = cy + r * 0.78 * Math.sin(a);
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
  };
  fillPath(ctx, buildHex, hexToRgba(COLORS.ElectricCyan, 0.22));
  strokePath(ctx, buildHex, COLORS.ElectricCyan, 3);

  strokePath(
    ctx,
    (c) => {
      c.moveTo(cx - r * 0.45, cy);
      c.bezierCurveTo(
        cx - r * 0.15,
        cy - 26,
        cx + r * 0.15,
        cy + 26,
        cx + r * 0.45 * (1 - 0.35 * outcome),
        cy
      );
    },
    hexToRgba(COLORS.CrimsonAlert, 1 - 0.4 * outcome),
    4,
    {
      cap: 'round',
      dash: outcome > 0.2 ? [12, 10 * outcome] : undefined,
    }
  );

  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(ctx, profile, drugName, TargetCellType.VIRUS, w, h, minD, progress, outcome, molecularFormula);
  } else {
    drawCellLabel(ctx, w, h, profile.targetLabel, { x: cx + r * 0.45, y: cy - r * 1.35 }, spikeColor);
    drawCellLabel(ctx, w, h, profile.reactantLabel, { x: cx - r * 0.85, y: cy + r * 1.25 }, COLORS.ElectricCyan);
    drawMicrobeMechanismOverlay(ctx, profile, w, h, minD, progress, outcome);
  }
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: cx, y: cy }, COLORS.BioEmerald, outcome);
}

function drawProtozoarioLayout(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName: string,
  molecularFormula: string
) {
  const cx = w * 0.56;
  const cy = h * 0.52;
  const buildBody = (c: CanvasRenderingContext2D) => {
    c.moveTo(cx - minD * 0.34, cy);
    c.bezierCurveTo(
      cx - minD * 0.2,
      cy - minD * 0.28,
      cx + minD * 0.28,
      cy - minD * 0.25,
      cx + minD * 0.34,
      cy
    );
    c.bezierCurveTo(
      cx + minD * 0.28,
      cy + minD * 0.25,
      cx - minD * 0.2,
      cy + minD * 0.28,
      cx - minD * 0.34,
      cy
    );
    c.closePath();
  };
  fillPath(ctx, buildBody, hexToRgba(COLORS.BioEmerald, 0.16 * (1 - 0.45 * outcome)));
  strokePath(ctx, buildBody, hexToRgba(COLORS.BioEmerald, 1 - 0.3 * outcome), 3, {
    dash: outcome > 0.35 ? [18, 9 * outcome] : undefined,
  });
  drawCircle(ctx, hexToRgba(COLORS.AmberEnzyme, 0.32), minD * 0.09, { x: cx - 26, y: cy - 14 });

  const mitoCenter = { x: cx + 34, y: cy + 16 };
  drawCircle(ctx, hexToRgba(COLORS.CrimsonAlert, 0.25 + 0.55 * progress), minD * (0.08 + 0.07 * outcome), mitoCenter);
  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(ctx, profile, drugName, TargetCellType.PROTOZOARIO, w, h, minD, progress, outcome, molecularFormula);
  } else {
    drawCellLabel(ctx, w, h, profile.targetLabel, { x: cx - minD * 0.32, y: cy - minD * 0.28 }, COLORS.AmberEnzyme);
    drawCellLabel(ctx, w, h, profile.reactantLabel, { x: cx - 10, y: cy + minD * 0.22 }, COLORS.CrimsonAlert);
    drawMicrobeMechanismOverlay(ctx, profile, w, h, minD, progress, outcome);
  }
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: cx, y: cy }, COLORS.BioEmerald, outcome);
}

function drawNeuronioLayout(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName: string,
  molecularFormula: string
) {
  const preCenter = { x: w * 0.43, y: h * 0.34 };
  drawCircle(ctx, hexToRgba(COLORS.NeuralIndigo, 0.16), minD * 0.21, preCenter);
  drawCircle(ctx, COLORS.NeuralIndigo, minD * 0.21, preCenter, 3);

  const buildPost = (c: CanvasRenderingContext2D) => {
    c.moveTo(w * 0.24, h * 0.65);
    c.quadraticCurveTo(w * 0.55, h * 0.57, w * 0.86, h * 0.65);
    c.lineTo(w * 0.86, h * 0.87);
    c.lineTo(w * 0.24, h * 0.87);
    c.closePath();
  };
  fillPath(ctx, buildPost, hexToRgba(COLORS.ElectricCyan, 0.12 + 0.14 * outcome));
  strokePath(ctx, buildPost, outcome > 0.5 ? COLORS.BioEmerald : COLORS.ElectricCyan, 3);

  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(ctx, profile, drugName, TargetCellType.NEURONIO, w, h, minD, progress, outcome, molecularFormula);
  } else {
    drawExclusiveNeuronScene(ctx, profile, w, h, progress, outcome);
  }
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: w * 0.55, y: h * 0.47 }, COLORS.BioEmerald, outcome);
}

function drawCardiomiocitoLayout(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName: string,
  molecularFormula: string
) {
  const left = w * 0.22;
  const top = h * 0.28;
  const cw = w * 0.66;
  const ch = h * 0.48;
  const borderAccent = outcome > 0.5 ? COLORS.BioEmerald : profile.accentColor;

  drawRoundRect(ctx, hexToRgba(borderAccent, 0.11), { x: left, y: top }, cw, ch, 24);
  drawRoundRect(ctx, borderAccent, { x: left, y: top }, cw, ch, 24, 3);

  for (let i = 1; i <= 4; i++) {
    const zx = left + i * (cw / 5);
    drawLine(ctx, 'rgba(255, 255, 255, 0.24)', { x: zx, y: top + 16 }, { x: zx, y: top + ch - 16 }, 2.4);
  }
  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(ctx, profile, drugName, TargetCellType.CARDIOMIOCITO, w, h, minD, progress, outcome, molecularFormula);
  } else {
    drawExclusiveCardioScene(ctx, profile, w, h, progress, outcome);
  }
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: left + cw * 0.5, y: top + ch + 14 }, COLORS.BioEmerald, outcome);
}

function drawTumorLayout(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName: string,
  molecularFormula: string
) {
  const cx = w * 0.56;
  const cy = h * 0.54;
  const isProliferative = profile.archetype === MechanismArchetype.TUMOR_GCSF_PROLIFERATION;
  const r = minD * 0.31 * (isProliferative ? 1 : 1 - 0.16 * outcome);

  drawCircle(ctx, hexToRgba(COLORS.OncologyViolet, 0.13 * (1 - 0.35 * outcome)), r, { x: cx, y: cy });
  drawCircle(
    ctx,
    isProliferative ? COLORS.BioEmerald : hexToRgba(COLORS.OncologyViolet, 1 - 0.3 * outcome),
    r,
    { x: cx, y: cy },
    3,
    !isProliferative && outcome > 0.3 ? [18, 8 * outcome] : undefined
  );
  drawCircle(ctx, hexToRgba(COLORS.CrimsonAlert, 0.18), r * 0.38, { x: cx, y: cy + 12 });
  drawCircle(ctx, hexToRgba(COLORS.CrimsonAlert, 0.65), r * 0.38, { x: cx, y: cy + 12 }, 2.2);

  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(ctx, profile, drugName, TargetCellType.CELULA_TUMORAL, w, h, minD, progress, outcome, molecularFormula);
  } else {
    drawExclusiveTumorScene(ctx, profile, w, h, minD, progress, outcome);
  }
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: cx, y: cy }, COLORS.BioEmerald, outcome);
}

function drawNefronLayout(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName: string,
  molecularFormula: string
) {
  const glom = { x: w * 0.32, y: h * 0.42 };
  drawCircle(ctx, hexToRgba(COLORS.CrimsonAlert, 0.2), minD * 0.13, glom);
  drawCircle(ctx, COLORS.CrimsonAlert, minD * 0.13, glom, 3);
  strokePath(
    ctx,
    (c) => {
      c.moveTo(glom.x + minD * 0.12, glom.y);
      c.lineTo(w * 0.62, h * 0.42);
      c.lineTo(w * 0.62, h * 0.78);
      c.lineTo(w * 0.78, h * 0.78);
      c.lineTo(w * 0.78, h * 0.36);
    },
    'rgba(56, 189, 248, 0.55)',
    18,
    { cap: 'round', join: 'round' }
  );
  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(ctx, profile, drugName, TargetCellType.NEFRON, w, h, minD, progress, outcome, molecularFormula);
  } else {
    drawExclusiveNephronScene(ctx, profile, w, h, progress, outcome);
  }
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: w * 0.56, y: h * 0.56 }, COLORS.BioEmerald, outcome);
}

function drawMiniHepatocyteLayout(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName: string,
  molecularFormula: string
) {
  const cx = w * 0.56;
  const cy = h * 0.52;
  const r = minD * 0.3;
  const buildHex = (c: CanvasRenderingContext2D) => {
    for (let i = 0; i <= 5; i++) {
      const a = (i * 60 * Math.PI) / 180;
      const px = cx + r * Math.cos(a);
      const py = cy + r * Math.sin(a);
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
  };
  fillPath(ctx, buildHex, hexToRgba(COLORS.AmberEnzyme, 0.12));
  strokePath(ctx, buildHex, COLORS.AmberEnzyme, 3);
  drawCircle(ctx, hexToRgba(COLORS.NeuralIndigo, 0.25), r * 0.32, { x: cx, y: cy });

  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(ctx, profile, drugName, TargetCellType.HEPATOCITO, w, h, minD, progress, outcome, molecularFormula);
  } else {
    drawExclusiveHepatocyteScene(ctx, profile, w, h, minD, progress, outcome);
  }
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: cx, y: cy + r * 0.85 }, COLORS.BioEmerald, outcome);
}

function drawEnterocitoLayout(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName: string,
  molecularFormula: string
) {
  const left = w * 0.28;
  const top = h * 0.32;
  const ew = w * 0.54;
  const eh = h * 0.46;
  for (let i = 0; i <= 8; i++) {
    const mx = left + 16 + i * ((ew - 32) / 8);
    drawLine(ctx, COLORS.BioEmerald, { x: mx, y: top }, { x: mx, y: top - 20 }, 5.5, 'round');
  }
  drawRoundRect(ctx, hexToRgba(COLORS.BioEmerald, 0.12 + 0.1 * outcome), { x: left, y: top }, ew, eh, 14);
  drawRoundRect(ctx, COLORS.BioEmerald, { x: left, y: top }, ew, eh, 14, 3);
  drawCircle(ctx, hexToRgba(COLORS.NeuralIndigo, 0.26), minD * 0.08, { x: left + ew * 0.5, y: top + eh * 0.68 });

  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(ctx, profile, drugName, TargetCellType.ENTEROCITO, w, h, minD, progress, outcome, molecularFormula);
  } else {
    drawExclusiveEnterocyteScene(ctx, profile, w, h, progress, outcome);
  }
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: left + ew * 0.5, y: top + eh + 14 }, COLORS.BioEmerald, outcome);
}

function drawEpitelioBronquicoLayout(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName: string,
  molecularFormula: string
) {
  const left = w * 0.25;
  const top = h * 0.34;
  const bw = w * 0.58;
  const bh = h * 0.44;
  for (let i = 0; i <= 9; i++) {
    const cx = left + 14 + i * ((bw - 28) / 9);
    const sway = Math.sin(progress * 4 * Math.PI + i * 0.6) * 5;
    drawLine(
      ctx,
      outcome > 0.5 ? COLORS.BioEmerald : COLORS.ElectricCyan,
      { x: cx, y: top },
      { x: cx + sway, y: top - 24 },
      3.2,
      'round'
    );
  }
  drawRoundRect(ctx, hexToRgba(COLORS.ElectricCyan, 0.12), { x: left, y: top }, bw, bh, 16);
  drawRoundRect(
    ctx,
    outcome > 0.5 ? COLORS.BioEmerald : COLORS.ElectricCyan,
    { x: left, y: top },
    bw,
    bh,
    16,
    3
  );

  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(ctx, profile, drugName, TargetCellType.EPITELIO_BRONQUICO, w, h, minD, progress, outcome, molecularFormula);
  } else {
    drawExclusiveBronchialScene(ctx, profile, w, h, progress);
  }
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: left + bw * 0.5, y: top + bh + 14 }, COLORS.BioEmerald, outcome);
}

export const TargetCellDiagramCanvas: React.FC<TargetCellDiagramCanvasProps> = ({
  cellType,
  drugName,
  progress,
  mechanismProfile,
  molecularFormula = '',
  biochemSteps = [],
  bacteriaSubtype = BacteriaSubtype.MICOBACTERIA,
  protozoaSubtype = ProtozoaSubtype.GIARDIA_LAMBLIA,
  fungusSubtype = FungusSubtype.LEVEDURA,
  virusSubtype = VirusSubtype.INFLUENZA_CORONAVIRUS,
  helminthSubtype = HelminthSubtype.NEMATODEO,
  immuneOverlay = null,
  isDark = true,
  onStageSelected,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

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
      ctx.scale(dpr, dpr);

      // Subtle clinical grid background matching dark/light surface
      ctx.fillStyle = isDark ? '#06111D' : '#0A192B';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(0, 229, 255, 0.05)';
      ctx.lineWidth = 1;
      for (let gx = 32; gx < w; gx += 32) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 32; gy < h; gy += 32) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      const clampedProgress = clamp(progress, 0, 1);
      const outcome = clamp((clampedProgress - 0.68) / 0.32, 0, 1);
      const minD = Math.min(w, h);

      switch (cellType) {
        case TargetCellType.CELULA_BETA_PANCREATICA:
          drawBetaPancreaticaLayout(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          break;
        case TargetCellType.CELULA_ALFA_PANCREATICA:
          drawAlfaPancreaticaLayout(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          break;
        case TargetCellType.CELULA_GAMA_PANCREATICA:
          drawGamaPancreaticaLayout(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          break;
        case TargetCellType.CELULA_HIPOFISARIA:
          drawHipofisariaLayout(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          break;
        case TargetCellType.CELULA_PARATIREOIDE:
          drawParatireoideLayout(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          break;
        case TargetCellType.CELULA_ADRENOCORTICAL:
          drawAdrenocorticalLayout(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          break;
        case TargetCellType.CELULA_ACINAR_EXOCRINA:
          drawAcinarExocrinaLayout(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          break;
        case TargetCellType.CELULA_ESPLENICA_TIMOCITO:
          drawEsplenicaTimocitoLayout(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          break;
        case TargetCellType.CELULA_GONADAL:
          drawGonadalLayout(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          break;
        case TargetCellType.NEURONIO:
          drawNeuronioLayout(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          break;
        case TargetCellType.CARDIOMIOCITO:
          drawCardiomiocitoLayout(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          break;
        case TargetCellType.ENDOTELIO_VASCULAR:
          drawEndotelioVascularLayout(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          break;
        case TargetCellType.PLAQUETA:
          drawPlaquetaLayout(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          break;
        case TargetCellType.CELULA_IMUNE_MASTOCITO:
          drawCelulaImuneLayout(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          break;
        case TargetCellType.CELULA_PARIETAL_GASTRICA:
          drawParietalGastricaLayout(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          break;
        case TargetCellType.HEPATOCITO:
          drawMiniHepatocyteLayout(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          break;
        case TargetCellType.ENTEROCITO:
          drawEnterocitoLayout(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          break;
        case TargetCellType.NEFRON:
          drawNefronLayout(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          break;
        case TargetCellType.EPITELIO_BRONQUICO:
          drawEpitelioBronquicoLayout(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          break;
        case TargetCellType.MUSCULO_LISO_BRONQUICO:
          drawMusculoLisoBronquicoLayout(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          break;
        case TargetCellType.ADIPOCITO_MUSCULO:
          drawAdipocitoMusculoLayout(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          break;
        case TargetCellType.OSSO_OSTEOCLASTO:
          drawOssoOsteoclastoLayout(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          break;
        case TargetCellType.TIREOCITO:
          drawTireocitoLayout(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          break;
        case TargetCellType.UROTELIO_PROSTATA:
          drawUrotelioProstataLayout(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          break;
        case TargetCellType.CELULA_TUMORAL:
          drawTumorLayout(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          break;
        case TargetCellType.BACTERIA:
          drawBacteriaBySubtype(ctx, bacteriaSubtype, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          break;
        case TargetCellType.PROTOZOARIO:
          if (protozoaSubtype === ProtozoaSubtype.GIARDIA_LAMBLIA) {
            drawProtozoaGiardia(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          } else if (
            protozoaSubtype === ProtozoaSubtype.LEISHMANIA_TRYPANOSOMA ||
            protozoaSubtype === ProtozoaSubtype.TOXOPLASMA_GONDII
          ) {
            drawProtozoaKinetoplastOrApicoplast(
              ctx,
              protozoaSubtype,
              mechanismProfile,
              w,
              h,
              minD,
              clampedProgress,
              outcome,
              drugName,
              molecularFormula
            );
          } else {
            drawProtozoarioLayout(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          }
          break;
        case TargetCellType.FUNGO:
          drawFungoBySubtype(ctx, fungusSubtype, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          break;
        case TargetCellType.VIRUS:
          drawVirusLayout(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          drawCellLabel(
            ctx,
            w,
            h,
            `Tipo: ${VIRUS_SUBTYPE_META[virusSubtype].displayName}`,
            { x: w * 0.24, y: h * 0.16 },
            COLORS.ElectricCyan
          );
          break;
        case TargetCellType.HELMINTO:
          if (helminthSubtype === HelminthSubtype.PLATELMINTO) {
            drawHelmintoPlatelminto(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          } else {
            drawRealisticHelminto(ctx, mechanismProfile, w, h, minD, clampedProgress, outcome, drugName, molecularFormula);
          }
          break;
      }

      if (immuneOverlay && immuneOverlay.progress > 0.02) {
        drawImmunologicalOutcomeOverlay(
          ctx,
          w,
          h,
          minD,
          cellType,
          immuneOverlay.outcome,
          immuneOverlay.progress
        );
      }

      // Left-rail 3-stage trajectory
      const railX = w * 0.08;
      const step1Pos = { x: railX, y: h * 0.28 };
      const step2Pos = { x: railX, y: h * 0.5 };
      const step3Pos = { x: railX, y: h * 0.72 };
      const activeStage = clampedProgress < 0.34 ? 0 : clampedProgress < 0.68 ? 1 : 2;

      drawLine(ctx, hexToRgba(COLORS.ElectricCyan, 0.28), step1Pos, step3Pos, 3, 'butt', [8, 6]);
      drawLine(
        ctx,
        outcome > 0.7 ? COLORS.BioEmerald : mechanismProfile.accentColor,
        step1Pos,
        { x: railX, y: h * (0.28 + 0.44 * clampedProgress) },
        3.6,
        'round'
      );

      [step1Pos, step2Pos, step3Pos].forEach((pos, idx) => {
        const nodeColor = idx === 0 ? COLORS.ElectricCyan : idx === 1 ? COLORS.AmberEnzyme : COLORS.BioEmerald;
        const isReached = clampedProgress >= idx * 0.34;
        const isActive = idx === activeStage;
        drawCircle(
          ctx,
          hexToRgba(nodeColor, isActive ? 0.48 : isReached ? 0.28 : 0.12),
          isActive ? 13 : 9,
          pos
        );
        drawCircle(ctx, isReached ? nodeColor : hexToRgba(nodeColor, 0.4), 5, pos);
        drawCellLabel(
          ctx,
          w,
          h,
          idx === 2 && clampedProgress >= 0.96 ? '3 ✓' : `${idx + 1}`,
          { x: pos.x + 12, y: pos.y - 7 },
          nodeColor
        );
      });

      const hitY = h * (0.28 + 0.44 * clampedProgress);
      const particleAccent = clampedProgress >= 0.96 ? COLORS.BioEmerald : mechanismProfile.accentColor;
      drawCircle(ctx, hexToRgba(particleAccent, 0.45), minD * 0.036, { x: railX, y: hitY });
      drawCircle(ctx, '#FFFFFF', minD * 0.015, { x: railX, y: hitY });

      const headerText = molecularFormula.trim()
        ? `Fármaco: ${drugName} • ${molecularFormula}`
        : `Fármaco: ${drugName}`;
      drawCellLabel(ctx, w, h, headerText, { x: 14, y: 10 }, COLORS.ElectricCyan);

      if (biochemSteps.length > 0) {
        const currentStepText = biochemSteps[Math.min(activeStage, biochemSteps.length - 1)] ?? '';
        const compactStep =
          currentStepText.length > 62 ? `${currentStepText.slice(0, 59)}...` : currentStepText;
        const stageColor =
          activeStage === 0 ? COLORS.ElectricCyan : activeStage === 1 ? COLORS.AmberEnzyme : COLORS.BioEmerald;
        const prefix = clampedProgress >= 0.96 ? '✓ Desfecho: ' : `Etapa ${activeStage + 1}/3: `;
        drawCellLabel(ctx, w, h, `${prefix}${compactStep}`, { x: 14, y: h - 22 }, stageColor);
      }

      ctx.restore();
    };

    render();
    const ro = new ResizeObserver(render);
    ro.observe(container);
    return () => ro.disconnect();
  }, [
    cellType,
    drugName,
    progress,
    mechanismProfile,
    molecularFormula,
    biochemSteps,
    bacteriaSubtype,
    protozoaSubtype,
    fungusSubtype,
    virusSubtype,
    helminthSubtype,
    immuneOverlay,
    isDark,
  ]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!onStageSelected) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const tapX = e.clientX - rect.left;
    const tapY = e.clientY - rect.top;
    const w = rect.width;
    const h = rect.height;
    const nodeX = w * 0.08;
    const nodeYs = [h * 0.28, h * 0.5, h * 0.72];

    let bestIdx = 0;
    let bestDist = Infinity;
    nodeYs.forEach((ny, idx) => {
      const dist = Math.hypot(tapX - nodeX, tapY - ny);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    });

    if (bestDist <= Math.min(w, h) * 0.22) {
      onStageSelected(bestIdx);
    }
  };

  return (
    <div ref={containerRef} className={`relative w-full h-full select-none ${className}`}>
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        className="w-full h-full block cursor-pointer"
        aria-label={`Diagrama celular interativo para ${drugName}`}
      />
    </div>
  );
};
