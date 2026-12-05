import { COLORS, MechanismArchetype, type MechanismVisualProfile } from '../../data/mechanismProfiles';
import { TargetCellType } from '../../types/pharma';
import {
  clamp,
  drawAntibodyShape,
  drawCircle,
  drawEnzymePocket,
  drawIonChannel,
  drawLigandOrb,
  drawLine,
  drawOutcomeBanner,
  drawOval,
  drawReceptorCup,
  drawRoundRect,
  drawSceneLabel,
  drawTransporterGate,
  fillPath,
  hexToRgba,
  lerpOffset,
  strokePath,
} from '../canvas/drawingPrimitives';
import { drawGenerativeMechanismScene } from './generativeMechanismScene';

// 1. CÉLULA BETA PANCREÁTICA (Ilhota de Langerhans): K_ATP, Cav1.2, GLP-1R & Grânulos de Insulina
export function drawBetaPancreaticaLayout(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName = '',
  molecularFormula = ''
) {
  const s1 = clamp(progress / 0.34, 0, 1);
  const s2 = clamp((progress - 0.3) / 0.42, 0, 1);
  const cx = w * 0.56;
  const cy = h * 0.54;
  const r = minD * 0.31;

  drawCircle(ctx, hexToRgba(COLORS.BioEmerald, 0.12), r, { x: cx, y: cy });
  drawCircle(ctx, COLORS.BioEmerald, r, { x: cx, y: cy }, 3);
  drawCircle(ctx, hexToRgba(COLORS.NeuralIndigo, 0.25), r * 0.28, { x: cx - r * 0.32, y: cy + r * 0.16 });

  const isOpener = profile.archetype === MechanismArchetype.PANCREAS_BETA_KATP_OPENER;
  const exocytosisShift = isOpener ? 0 : outcome * 26;
  const granules = [
    { x: cx + r * 0.38, y: cy - r * 0.15 },
    { x: cx + r * 0.54, y: cy + r * 0.18 },
  ];
  for (const gp of granules) {
    const pos = { x: gp.x + exocytosisShift, y: gp.y };
    drawCircle(ctx, hexToRgba(COLORS.AmberEnzyme, 0.28), 11, pos);
    drawCircle(ctx, COLORS.ElectricCyan, 5.5, pos);
  }

  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(ctx, profile, drugName, TargetCellType.CELULA_BETA_PANCREATICA, w, h, minD, progress, outcome, molecularFormula);
  } else {
  switch (profile.drugId) {
    case 'gliclazida':
    case 'glimepirida': {
      const katp = { x: cx - r * 0.78, y: cy - r * 0.28 };
      const cav = { x: cx + r * 0.1, y: cy + r * 0.82 };
      drawIonChannel(ctx, w, h, katp, 'SUR1 / K_ATP', COLORS.AmberEnzyme, 1 - s2, s2 > 0.25);
      drawIonChannel(ctx, w, h, cav, 'Cav1.2 (Ca²⁺)', COLORS.BioEmerald, s2);
      drawLigandOrb(
        ctx,
        w,
        h,
        lerpOffset({ x: cx - r * 1.25, y: cy - r * 0.32 }, katp, s1),
        profile.drugId.slice(0, 5).toUpperCase(),
        COLORS.AmberEnzyme,
        6
      );
      if (s2 > 0.25) {
        drawSceneLabel(ctx, w, h, 'Insulina Liberada ↑', { x: cx + r * 0.35, y: cy - r * 0.5 }, COLORS.BioEmerald);
      }
      break;
    }
    case 'sitagliptina': {
      const dpp4 = { x: cx - r * 1.1, y: cy - r * 0.45 };
      const glp1r = { x: cx, y: cy - r * 0.88 };
      drawEnzymePocket(ctx, w, h, dpp4, 'DPP-4 Plasm.', COLORS.CrimsonAlert, true, progress);
      drawReceptorCup(ctx, w, h, glp1r, 'GLP-1R (Gs)', COLORS.ElectricCyan, COLORS.BioEmerald, s2, '↑ AMPc / EPAC2');
      drawLigandOrb(
        ctx,
        w,
        h,
        lerpOffset({ x: cx - r * 1.35, y: cy - r * 0.5 }, dpp4, s1),
        'SITA',
        COLORS.ElectricCyan,
        5.8
      );
      if (s2 > 0.15) {
        drawLigandOrb(
          ctx,
          w,
          h,
          lerpOffset({ x: dpp4.x + 20, y: dpp4.y }, glp1r, s2),
          'GLP-1 Ativo',
          COLORS.BioEmerald,
          5.6
        );
      }
      break;
    }
    case 'diazoxido': {
      const katp = { x: cx - r * 0.78, y: cy - r * 0.2 };
      drawIonChannel(ctx, w, h, katp, 'K_ATP ABERTO (K⁺ Out)', COLORS.AmberEnzyme, 0.9 * progress, false);
      drawLigandOrb(
        ctx,
        w,
        h,
        lerpOffset({ x: cx - r * 1.25, y: cy - r * 0.22 }, katp, s1),
        'DIAZÓXIDO',
        COLORS.AmberEnzyme,
        6
      );
      if (s2 > 0.2) {
        drawLigandOrb(
          ctx,
          w,
          h,
          lerpOffset(katp, { x: katp.x - 42, y: katp.y - 16 }, s2),
          'K⁺ Out (-75mV)',
          COLORS.ElectricCyan,
          5
        );
        drawSceneLabel(ctx, w, h, 'Exocitose Insulina Retida', { x: cx + r * 0.1, y: cy + r * 0.45 }, COLORS.AmberEnzyme);
      }
      break;
    }
    default: {
      drawIonChannel(ctx, w, h, { x: cx - r * 0.78, y: cy }, profile.targetLabel.slice(0, 18), COLORS.BioEmerald, outcome);
      break;
    }
  }
  }

  drawSceneLabel(ctx, w, h, 'Ilhota: Célula Beta (β) Pancreática • Insulina', { x: cx - r * 0.95, y: cy - r - 22 }, COLORS.BioEmerald);
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: cx, y: cy + r + 14 }, COLORS.BioEmerald, outcome);
}

// 2. CÉLULA ALFA PANCREÁTICA (Ilhota de Langerhans): SSTR2/5, GIRK, AMYR & Grânulos de Glucagon
export function drawAlfaPancreaticaLayout(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName = '',
  molecularFormula = ''
) {
  const s1 = clamp(progress / 0.34, 0, 1);
  const s2 = clamp((progress - 0.3) / 0.42, 0, 1);
  const cx = w * 0.56;
  const cy = h * 0.54;
  const r = minD * 0.3;

  drawCircle(ctx, hexToRgba(COLORS.OncologyViolet, 0.13), r, { x: cx, y: cy });
  drawCircle(ctx, COLORS.OncologyViolet, r, { x: cx, y: cy }, 3);
  drawCircle(ctx, hexToRgba(COLORS.NeuralIndigo, 0.26), r * 0.26, { x: cx - r * 0.3, y: cy + r * 0.16 });

  const granules = [
    { x: cx + r * 0.32, y: cy - r * 0.18 },
    { x: cx + r * 0.42, y: cy + r * 0.22 },
  ];
  for (const gp of granules) {
    drawCircle(ctx, hexToRgba(COLORS.CrimsonAlert, 0.24), 10, gp);
    drawCircle(ctx, COLORS.AmberEnzyme, 5, gp);
  }

  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(ctx, profile, drugName, TargetCellType.CELULA_ALFA_PANCREATICA, w, h, minD, progress, outcome, molecularFormula);
  } else if (profile.drugId === 'octreotida') {
    const sstr = { x: cx - r * 0.85, y: cy - r * 0.22 };
    const girk = { x: cx + r * 0.1, y: cy - r * 0.86 };
    drawReceptorCup(ctx, w, h, sstr, 'SSTR2/5 (Gi)', COLORS.OncologyViolet, COLORS.BioEmerald, s1, '↓ AMPc');
    drawIonChannel(ctx, w, h, girk, 'GIRK K⁺ Out', COLORS.ElectricCyan, s2);
    drawLigandOrb(
      ctx,
      w,
      h,
      lerpOffset({ x: cx - r * 1.25, y: cy - r * 0.3 }, sstr, s1),
      'OCTREOT.',
      COLORS.OncologyViolet,
      6
    );
    drawSceneLabel(ctx, w, h, 'Grânulos de Glucagon Retidos', { x: cx - r * 0.1, y: cy + r * 0.45 }, COLORS.BioEmerald);
  } else {
    const amyr = { x: cx - r * 0.8, y: cy - r * 0.2 };
    drawReceptorCup(ctx, w, h, amyr, 'Eixo AMYR / α-Freio', COLORS.BioEmerald, COLORS.AmberEnzyme, s1, '↓ Glucagon');
    drawLigandOrb(
      ctx,
      w,
      h,
      lerpOffset({ x: cx - r * 1.22, y: cy - r * 0.26 }, amyr, s1),
      'PRAMLINT.',
      COLORS.BioEmerald,
      6
    );
    drawSceneLabel(ctx, w, h, 'Freio Pós-Prandial de Glucagon', { x: cx - r * 0.15, y: cy + r * 0.42 }, COLORS.AmberEnzyme);
  }

  drawSceneLabel(ctx, w, h, 'Ilhota: Célula Alfa (α) Pancreática • Glucagon', { x: cx - r * 0.95, y: cy - r - 22 }, COLORS.OncologyViolet);
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: cx, y: cy + r + 14 }, COLORS.BioEmerald, outcome);
}

// 3. CÉLULA GAMA / PP PANCREÁTICA: Receptor M3 Vagal, SSTR2/5 & Grânulos de Polipeptídeo Pancreático
export function drawGamaPancreaticaLayout(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName = '',
  molecularFormula = ''
) {
  const s1 = clamp(progress / 0.34, 0, 1);
  const s2 = clamp((progress - 0.3) / 0.42, 0, 1);
  const cx = w * 0.56;
  const cy = h * 0.54;
  const rx = minD * 0.33;
  const ry = minD * 0.26;

  drawOval(ctx, hexToRgba(COLORS.AmberEnzyme, 0.12), { x: cx - rx, y: cy - ry }, rx * 2, ry * 2);
  drawOval(ctx, COLORS.AmberEnzyme, { x: cx - rx, y: cy - ry }, rx * 2, ry * 2, 3);
  drawCircle(ctx, hexToRgba(COLORS.NeuralIndigo, 0.26), minD * 0.08, { x: cx - rx * 0.35, y: cy + ry * 0.2 });

  const isSecretagogue = profile.drugId === 'betanecol';
  const ppShift = isSecretagogue ? outcome * 24 : 0;
  for (const gp of [
    { x: cx + rx * 0.36, y: cy - ry * 0.22 },
    { x: cx + rx * 0.48, y: cy + ry * 0.18 },
  ]) {
    const p = { x: gp.x + ppShift, y: gp.y };
    drawCircle(ctx, hexToRgba(COLORS.AmberEnzyme, 0.3), 9.5, p);
    drawCircle(ctx, COLORS.BioEmerald, 4.8, p);
  }

  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(ctx, profile, drugName, TargetCellType.CELULA_GAMA_PANCREATICA, w, h, minD, progress, outcome, molecularFormula);
  } else if (isSecretagogue) {
    const m3 = { x: cx - rx * 0.85, y: cy - ry * 0.25 };
    const erCa = { x: cx + rx * 0.05, y: cy + ry * 0.2 };
    drawReceptorCup(ctx, w, h, m3, 'M3 Vagal (Gq)', COLORS.BioEmerald, COLORS.AmberEnzyme, s1, 'PLCβ → IP3');
    drawEnzymePocket(ctx, w, h, erCa, 'RE Ca²⁺ → PP', COLORS.AmberEnzyme);
    drawLigandOrb(
      ctx,
      w,
      h,
      lerpOffset({ x: cx - rx * 1.25, y: cy - ry * 0.28 }, m3, s1),
      'BETANEC.',
      COLORS.BioEmerald,
      6
    );
  } else {
    const sstr = { x: cx - rx * 0.85, y: cy - ry * 0.25 };
    const cav = { x: cx + rx * 0.05, y: cy + ry * 0.82 };
    drawReceptorCup(ctx, w, h, sstr, 'SSTR2/5 (Gi)', COLORS.OncologyViolet, COLORS.BioEmerald, s1, '↓ AMPc');
    drawIonChannel(ctx, w, h, cav, 'Cav Fechado', COLORS.CrimsonAlert, 1 - s2, s2 > 0.25);
    drawLigandOrb(
      ctx,
      w,
      h,
      lerpOffset({ x: cx - rx * 1.25, y: cy - ry * 0.28 }, sstr, s1),
      'LANREOT.',
      COLORS.OncologyViolet,
      6
    );
  }

  drawSceneLabel(ctx, w, h, 'Ilhota: Célula Gama (γ / PP) • Polipeptídeo Pancreático', { x: cx - rx, y: cy - ry - 22 }, COLORS.AmberEnzyme);
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: cx, y: cy + ry + 14 }, COLORS.BioEmerald, outcome);
}

// 4. ENDOTÉLIO & MÚSCULO LISO VASCULAR: eNOS, ECA, AT1R, Cav1.2, ALDH2 & PDE5
export function drawEndotelioVascularLayout(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName = '',
  molecularFormula = ''
) {
  const s1 = clamp(progress / 0.34, 0, 1);
  const s2 = clamp((progress - 0.3) / 0.42, 0, 1);
  const left = w * 0.22;
  const right = w * 0.88;
  const lumenTop = h * 0.28;
  const vasodilationExpand = outcome * 14;
  const endoY = h * 0.48 + vasodilationExpand * 0.4;
  const smBottom = h * 0.78 + vasodilationExpand;

  drawRoundRect(ctx, hexToRgba(COLORS.CrimsonAlert, 0.08), { x: left, y: lumenTop }, right - left, endoY - lumenTop, 12);
  drawLine(ctx, COLORS.ElectricCyan, { x: left, y: endoY }, { x: right, y: endoY }, 4, 'round');
  drawRoundRect(ctx, hexToRgba(COLORS.BioEmerald, 0.12), { x: left, y: endoY + 4 }, right - left, smBottom - endoY, 14);
  drawRoundRect(
    ctx,
    outcome > 0.5 ? COLORS.BioEmerald : COLORS.OncologyViolet,
    { x: left, y: endoY + 4 },
    right - left,
    smBottom - endoY,
    14,
    2.6
  );

  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(ctx, profile, drugName, TargetCellType.ENDOTELIO_VASCULAR, w, h, minD, progress, outcome, molecularFormula);
  } else {
  switch (profile.drugId) {
    case 'losartana': {
      const at1r = { x: left + (right - left) * 0.35, y: endoY + 8 };
      drawReceptorCup(ctx, w, h, at1r, 'AT1R (Gq)', COLORS.ElectricCyan, COLORS.BioEmerald, s2, 'Vasodilatação');
      drawLigandOrb(ctx, w, h, lerpOffset({ x: left + 20, y: lumenTop + 18 }, at1r, s1), 'EXP3174', COLORS.ElectricCyan, 6);
      break;
    }
    case 'enalapril': {
      const eca = { x: left + (right - left) * 0.32, y: endoY - 4 };
      const enos = { x: left + (right - left) * 0.65, y: endoY + 18 };
      drawEnzymePocket(ctx, w, h, eca, 'ECA (Zn²⁺)', COLORS.AmberEnzyme, true, progress);
      drawEnzymePocket(ctx, w, h, enos, 'eNOS → NO•', COLORS.BioEmerald);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: left + 16, y: lumenTop + 18 }, eca, s1), 'Enalaprilato', COLORS.BioEmerald, 5.8);
      if (s2 > 0.2) {
        drawLigandOrb(ctx, w, h, lerpOffset(enos, { x: enos.x, y: smBottom - 20 }, s2), 'NO•', COLORS.ElectricCyan, 5.2);
      }
      break;
    }
    case 'anlodipino': {
      const cav = { x: left + (right - left) * 0.45, y: endoY + 10 };
      drawIonChannel(ctx, w, h, cav, 'Cav1.2 Vascular', COLORS.AmberEnzyme, 1 - s2, s2 > 0.25);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: left + 20, y: lumenTop + 18 }, cav, s1), 'ANLOD.', COLORS.AmberEnzyme, 6);
      break;
    }
    case 'sildenafila': {
      const sgc = { x: left + (right - left) * 0.32, y: endoY + 42 };
      const pde5 = { x: left + (right - left) * 0.64, y: endoY + 42 };
      drawEnzymePocket(ctx, w, h, sgc, 'sGC (GMPc↑)', COLORS.ElectricCyan);
      drawEnzymePocket(ctx, w, h, pde5, 'PDE5', COLORS.OncologyViolet, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: left + 20, y: lumenTop + 16 }, pde5, s1), 'SILDEN.', COLORS.ElectricCyan, 6);
      if (s2 > 0.2) {
        drawSceneLabel(ctx, w, h, 'GMPc → PKG → Relaxamento', { x: sgc.x, y: smBottom - 24 }, COLORS.BioEmerald);
      }
      break;
    }
    default: {
      const aldh = { x: left + (right - left) * 0.32, y: endoY + 34 };
      const sgc = { x: left + (right - left) * 0.64, y: endoY + 34 };
      drawEnzymePocket(ctx, w, h, aldh, 'ALDH2 → NO•', COLORS.CrimsonAlert);
      drawEnzymePocket(ctx, w, h, sgc, 'sGC (↑GMPc)', COLORS.BioEmerald);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: left + 18, y: lumenTop + 18 }, aldh, s1), 'NTG', COLORS.CrimsonAlert, 5.8);
      if (s2 > 0.15) {
        drawLigandOrb(ctx, w, h, lerpOffset(aldh, sgc, s2), 'NO•', COLORS.ElectricCyan, 5.5);
      }
      break;
    }
  }
  }

  drawSceneLabel(ctx, w, h, 'Endotélio Vascular & Músculo Liso Arteriolar', { x: left, y: lumenTop - 14 }, COLORS.ElectricCyan);
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: (left + right) * 0.5, y: smBottom + 14 }, COLORS.BioEmerald, outcome);
}

// 5. PLAQUETA (TROMBÓCITO): COX-1, P2Y12 & Integrina GPIIb/IIIa
export function drawPlaquetaLayout(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName = '',
  molecularFormula = ''
) {
  const s1 = clamp(progress / 0.34, 0, 1);
  const s2 = clamp((progress - 0.3) / 0.42, 0, 1);
  const cx = w * 0.56;
  const cy = h * 0.53;
  const rx = minD * 0.34;
  const ry = minD * 0.22;

  drawOval(ctx, hexToRgba(COLORS.CrimsonAlert, 0.13 * (1 - 0.3 * outcome)), { x: cx - rx, y: cy - ry }, rx * 2, ry * 2);
  drawOval(
    ctx,
    outcome > 0.5 ? COLORS.BioEmerald : COLORS.CrimsonAlert,
    { x: cx - rx, y: cy - ry },
    rx * 2,
    ry * 2,
    3.2
  );
  drawCircle(ctx, hexToRgba(COLORS.AmberEnzyme, 0.4), 8, { x: cx - rx * 0.4, y: cy });
  drawCircle(ctx, hexToRgba(COLORS.AmberEnzyme, 0.4), 7, { x: cx + rx * 0.4, y: cy + 6 });

  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(ctx, profile, drugName, TargetCellType.PLAQUETA, w, h, minD, progress, outcome, molecularFormula);
  } else {
  switch (profile.drugId) {
    case 'aspirina': {
      const cox1 = { x: cx, y: cy };
      drawEnzymePocket(ctx, w, h, cox1, 'COX-1 (Ser530)', COLORS.CrimsonAlert, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - rx * 1.15, y: cy }, cox1, s1), 'AAS (Acetila)', COLORS.CrimsonAlert, 6);
      if (s2 > 0.2) {
        drawSceneLabel(ctx, w, h, 'TXA2 Bloqueado por 7-10 dias', { x: cx - rx * 0.65, y: cy + ry + 6 }, COLORS.BioEmerald);
      }
      break;
    }
    case 'clopidogrel':
    case 'ticagrelor': {
      const p2y12 = { x: cx - rx * 0.65, y: cy - ry * 0.72 };
      const gpiib = { x: cx + rx * 0.65, y: cy - ry * 0.72 };
      const label = profile.drugId === 'clopidogrel' ? 'P2Y12 (Cys97 S-S)' : 'P2Y12 (Alostérico)';
      drawReceptorCup(ctx, w, h, p2y12, label, COLORS.AmberEnzyme, COLORS.BioEmerald, s2, 'AMPc/VASP ↑');
      drawTransporterGate(ctx, w, h, gpiib, 'GPIIb/IIIa Fechada', COLORS.BioEmerald, true);
      drawLigandOrb(
        ctx,
        w,
        h,
        lerpOffset({ x: cx - rx * 1.15, y: cy - ry * 1.1 }, p2y12, s1),
        profile.drugId.slice(0, 5).toUpperCase(),
        COLORS.AmberEnzyme,
        6
      );
      break;
    }
    default: {
      const gpiib = { x: cx, y: cy - ry * 0.9 };
      drawTransporterGate(ctx, w, h, gpiib, 'GPIIb/IIIa (Sítio RGD)', COLORS.CrimsonAlert, s2 > 0.2);
      drawLigandOrb(
        ctx,
        w,
        h,
        lerpOffset({ x: cx - rx * 1.0, y: cy - ry * 1.25 }, gpiib, s1),
        'TIROFIBANA',
        COLORS.ElectricCyan,
        6
      );
      if (s2 > 0.25) {
        drawSceneLabel(ctx, w, h, 'Fibrinogênio Deslocado', { x: cx - 48, y: cy + ry + 6 }, COLORS.BioEmerald);
      }
      break;
    }
  }
  }

  drawSceneLabel(ctx, w, h, 'Plaqueta (Trombócito) • Hemostasia Primária', { x: cx - rx, y: cy - ry - 28 }, COLORS.CrimsonAlert);
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: cx, y: cy + ry + 18 }, COLORS.BioEmerald, outcome);
}

// 6. CÉLULA IMUNE / MASTÓCITO / LINFÓCITO: H1R, CysLT1, Calcineurina/NFAT & CD20
export function drawCelulaImuneLayout(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName = '',
  molecularFormula = ''
) {
  const s1 = clamp(progress / 0.34, 0, 1);
  const s2 = clamp((progress - 0.3) / 0.42, 0, 1);
  const cx = w * 0.56;
  const cy = h * 0.54;
  const r = minD * 0.31;

  drawCircle(ctx, hexToRgba(COLORS.OncologyViolet, 0.14), r, { x: cx, y: cy });
  drawCircle(ctx, outcome > 0.5 ? COLORS.BioEmerald : COLORS.OncologyViolet, r, { x: cx, y: cy }, 3);
  drawCircle(ctx, hexToRgba(COLORS.NeuralIndigo, 0.28), r * 0.34, { x: cx, y: cy + 8 });

  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(ctx, profile, drugName, TargetCellType.CELULA_IMUNE_MASTOCITO, w, h, minD, progress, outcome, molecularFormula);
  } else {
  switch (profile.drugId) {
    case 'loratadina': {
      const h1 = { x: cx - r * 0.8, y: cy - r * 0.2 };
      drawReceptorCup(ctx, w, h, h1, 'Receptor H1 (Gq)', COLORS.ElectricCyan, COLORS.BioEmerald, s2, 'Estado Inativo');
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - r * 1.25, y: cy - r * 0.25 }, h1, s1), 'DESLORAT.', COLORS.ElectricCyan, 6);
      break;
    }
    case 'montelucaste': {
      const cys = { x: cx - r * 0.8, y: cy - r * 0.2 };
      drawReceptorCup(ctx, w, h, cys, 'CysLT1 (Gq)', COLORS.AmberEnzyme, COLORS.BioEmerald, s2, 'Bloq. LTD4');
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - r * 1.25, y: cy - r * 0.25 }, cys, s1), 'MONTEL.', COLORS.AmberEnzyme, 6);
      break;
    }
    case 'ciclosporina': {
      const cycA = { x: cx - r * 0.38, y: cy - 6 };
      const calc = { x: cx + r * 0.28, y: cy - 6 };
      drawEnzymePocket(ctx, w, h, cycA, 'Ciclofilina A', COLORS.ElectricCyan);
      drawEnzymePocket(ctx, w, h, calc, 'Calcineurina ─┤ NFAT', COLORS.OncologyViolet, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - r * 1.05, y: cy - 12 }, calc, progress), 'CsA', COLORS.OncologyViolet, 6);
      break;
    }
    default: {
      const cd20 = { x: cx - r * 0.85, y: cy - r * 0.25 };
      const nk = { x: cx + r * 0.85, y: cy - r * 0.35 };
      drawReceptorCup(ctx, w, h, cd20, 'CD20', COLORS.ElectricCyan, COLORS.CrimsonAlert, s1);
      drawAntibodyShape(ctx, { x: cd20.x - 16 * (1 - s1), y: cd20.y - 10 }, COLORS.ElectricCyan, 1.15);
      drawEnzymePocket(ctx, w, h, nk, 'C1q + NK (ADCC)', COLORS.CrimsonAlert);
      break;
    }
  }
  }

  drawSceneLabel(ctx, w, h, 'Célula Imune / Mastócito / Linfócito', { x: cx - r * 0.95, y: cy - r - 22 }, COLORS.OncologyViolet);
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: cx, y: cy + r + 14 }, COLORS.BioEmerald, outcome);
}

// 7. CÉLULA PARIETAL GÁSTRICA: Canalículo Secretor Ácido, Bomba H+/K+-ATPase & Receptor H2
export function drawParietalGastricaLayout(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName = '',
  molecularFormula = ''
) {
  const s1 = clamp(progress / 0.34, 0, 1);
  const s2 = clamp((progress - 0.3) / 0.42, 0, 1);
  const left = w * 0.24;
  const top = h * 0.3;
  const cw = w * 0.6;
  const ch = h * 0.48;

  drawRoundRect(ctx, hexToRgba(COLORS.AmberEnzyme, 0.11), { x: left, y: top }, cw, ch, 18);
  drawRoundRect(ctx, outcome > 0.5 ? COLORS.BioEmerald : COLORS.AmberEnzyme, { x: left, y: top }, cw, ch, 18, 3);

  strokePath(
    ctx,
    (c) => {
      c.moveTo(left + cw * 0.34, top);
      c.lineTo(left + cw * 0.34, top + ch * 0.46);
      c.quadraticCurveTo(left + cw * 0.5, top + ch * 0.58, left + cw * 0.66, top + ch * 0.46);
      c.lineTo(left + cw * 0.66, top);
    },
    hexToRgba(COLORS.CrimsonAlert, 1 - 0.55 * outcome),
    3,
    { cap: 'round' }
  );

  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(ctx, profile, drugName, TargetCellType.CELULA_PARIETAL_GASTRICA, w, h, minD, progress, outcome, molecularFormula);
  } else if (profile.drugId === 'omeprazol') {
    const pump = { x: left + cw * 0.5, y: top + ch * 0.52 };
    drawTransporterGate(ctx, w, h, pump, 'H⁺/K⁺-ATPase (Cys813)', COLORS.AmberEnzyme, s2 > 0.25);
    drawLigandOrb(ctx, w, h, lerpOffset({ x: left + 12, y: top + ch * 0.65 }, pump, s1), 'Sulfenamida', COLORS.CrimsonAlert, 6);
    if (s2 > 0.25) {
      drawSceneLabel(ctx, w, h, 'pH Gástrico ↑ (Sem HCl)', { x: left + cw * 0.22, y: top - 14 }, COLORS.BioEmerald);
    }
  } else {
    const h2 = { x: left + 4, y: top + ch * 0.52 };
    drawReceptorCup(ctx, w, h, h2, 'Receptor H2 (Gs)', COLORS.ElectricCyan, COLORS.BioEmerald, s2, '↓ AMPc / ↓ H⁺');
    drawLigandOrb(ctx, w, h, lerpOffset({ x: left - 34, y: h2.y }, h2, s1), 'FAMOTID.', COLORS.ElectricCyan, 6);
  }

  drawSceneLabel(ctx, w, h, 'Célula Parietal Gástrica • Canalículo HCl', { x: left, y: top - 24 }, COLORS.AmberEnzyme);
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: left + cw * 0.5, y: top + ch + 14 }, COLORS.BioEmerald, outcome);
}

// 8. MÚSCULO LISO BRÔNQUICO: Filamentos Actina/Miosina, β2-AR (Gs) & M3 (Gq)
export function drawMusculoLisoBronquicoLayout(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName = '',
  molecularFormula = ''
) {
  const s1 = clamp(progress / 0.34, 0, 1);
  const s2 = clamp((progress - 0.3) / 0.42, 0, 1);
  const cx = w * 0.56;
  const cy = h * 0.54;
  const rx = minD * 0.38 * (1 + 0.08 * outcome);
  const ry = minD * 0.2;

  const buildSpindle = (c: CanvasRenderingContext2D) => {
    c.moveTo(cx - rx, cy);
    c.quadraticCurveTo(cx, cy - ry * 1.45, cx + rx, cy);
    c.quadraticCurveTo(cx, cy + ry * 1.45, cx - rx, cy);
    c.closePath();
  };
  fillPath(ctx, buildSpindle, hexToRgba(COLORS.BioEmerald, 0.14));
  strokePath(ctx, buildSpindle, COLORS.BioEmerald, 3);
  for (let k = -1; k <= 1; k++) {
    drawLine(
      ctx,
      hexToRgba(COLORS.ElectricCyan, 0.35),
      { x: cx - rx * 0.55, y: cy + k * 11 },
      { x: cx + rx * 0.55, y: cy + k * 11 },
      2
    );
  }

  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(ctx, profile, drugName, TargetCellType.MUSCULO_LISO_BRONQUICO, w, h, minD, progress, outcome, molecularFormula);
  } else if (profile.drugId === 'salbutamol') {
    const b2 = { x: cx - rx * 0.48, y: cy - ry * 0.72 };
    const mlck = { x: cx + rx * 0.25, y: cy };
    drawReceptorCup(ctx, w, h, b2, 'β2-AR (Gs → AMPc)', COLORS.BioEmerald, COLORS.ElectricCyan, s1, '↑ PKA');
    drawEnzymePocket(ctx, w, h, mlck, 'MLCK Inativa', COLORS.ElectricCyan, true, progress);
    drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - rx * 0.85, y: cy - ry * 1.25 }, b2, s1), 'SALBUT.', COLORS.BioEmerald, 6);
  } else {
    const m3 = { x: cx - rx * 0.48, y: cy - ry * 0.72 };
    drawReceptorCup(ctx, w, h, m3, 'M3 Vagal (34h)', COLORS.OncologyViolet, COLORS.BioEmerald, s2, '↓ IP3 / Ca²⁺');
    drawLigandOrb(
      ctx,
      w,
      h,
      lerpOffset({ x: cx - rx * 0.85, y: cy - ry * 1.25 }, m3, s1),
      'TIOTRÓP.',
      COLORS.OncologyViolet,
      6
    );
  }

  drawSceneLabel(ctx, w, h, 'Músculo Liso Brônquico • Broncodilatação', { x: cx - rx * 0.9, y: cy - ry * 1.65 }, COLORS.BioEmerald);
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: cx, y: cy + ry * 1.55 }, COLORS.BioEmerald, outcome);
}

// 9. ADIPÓCITO & MÚSCULO ESQUELÉTICO: Gota Lipídica, PPAR-γ Nuclear, GLUT4 & β3-AR
export function drawAdipocitoMusculoLayout(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName = '',
  molecularFormula = ''
) {
  const s1 = clamp(progress / 0.34, 0, 1);
  const s2 = clamp((progress - 0.3) / 0.42, 0, 1);
  const cx = w * 0.56;
  const cy = h * 0.54;
  const r = minD * 0.31;

  drawCircle(ctx, hexToRgba(COLORS.AmberEnzyme, 0.13), r, { x: cx, y: cy });
  drawCircle(ctx, COLORS.BioEmerald, r, { x: cx, y: cy }, 3);
  drawCircle(ctx, hexToRgba(COLORS.AmberEnzyme, 0.24), r * 0.52, { x: cx + r * 0.12, y: cy });
  const nuc = { x: cx - r * 0.52, y: cy + r * 0.26 };
  drawCircle(ctx, hexToRgba(COLORS.NeuralIndigo, 0.36), r * 0.2, nuc);

  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(ctx, profile, drugName, TargetCellType.ADIPOCITO_MUSCULO, w, h, minD, progress, outcome, molecularFormula);
  } else if (profile.drugId === 'pioglitazona') {
    const glut4 = { x: cx + r * 0.55, y: cy - r * 0.72 };
    drawEnzymePocket(ctx, w, h, nuc, 'PPAR-γ / RXR', COLORS.AmberEnzyme);
    drawTransporterGate(ctx, w, h, glut4, 'GLUT4 ↑ (Glicose)', COLORS.BioEmerald, false);
    drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - r * 1.15, y: cy }, nuc, s1), 'PIOGL.', COLORS.AmberEnzyme, 6);
    if (s2 > 0.2) {
      drawLigandOrb(
        ctx,
        w,
        h,
        lerpOffset({ x: glut4.x + 28, y: glut4.y - 26 }, { x: cx + 12, y: cy - 12 }, s2),
        'Glicose In',
        COLORS.ElectricCyan,
        5.4
      );
    }
  } else {
    const b3 = { x: cx - r * 0.78, y: cy - r * 0.36 };
    drawReceptorCup(ctx, w, h, b3, 'β3-AR (Gs)', COLORS.ElectricCyan, COLORS.AmberEnzyme, s1, '↑ AMPc → UCP1');
    drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - r * 1.2, y: cy - r * 0.4 }, b3, s1), 'MIRABEG.', COLORS.ElectricCyan, 6);
  }

  drawSceneLabel(
    ctx,
    w,
    h,
    'Adipócito & Músculo Esquelético (PPAR-γ / GLUT4 / β3)',
    { x: cx - r, y: cy - r - 22 },
    COLORS.AmberEnzyme
  );
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: cx, y: cy + r + 14 }, COLORS.BioEmerald, outcome);
}

// 10. OSSO / OSTEOCLASTO: Matriz Óssea Hidroxiapatita, Borda Franjada, FPPS & RANKL/RANK
export function drawOssoOsteoclastoLayout(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName = '',
  molecularFormula = ''
) {
  const s1 = clamp(progress / 0.34, 0, 1);
  const s2 = clamp((progress - 0.3) / 0.42, 0, 1);
  const left = w * 0.22;
  const right = w * 0.88;
  const boneTop = h * 0.68;

  drawRoundRect(ctx, hexToRgba(COLORS.AmberEnzyme, 0.24), { x: left, y: boneTop }, right - left, h * 0.16, 10);
  drawLine(ctx, COLORS.AmberEnzyme, { x: left, y: boneTop }, { x: right, y: boneTop }, 3.5);

  const cx = (left + right) * 0.5;
  const cy = boneTop - minD * 0.16;
  const buildDome = (c: CanvasRenderingContext2D) => {
    c.moveTo(cx - minD * 0.28, boneTop);
    c.bezierCurveTo(
      cx - minD * 0.28,
      boneTop - minD * 0.34,
      cx + minD * 0.28,
      boneTop - minD * 0.34,
      cx + minD * 0.28,
      boneTop
    );
    c.closePath();
  };
  fillPath(ctx, buildDome, hexToRgba(COLORS.OncologyViolet, 0.15 * (1 - 0.35 * outcome)));
  strokePath(ctx, buildDome, outcome > 0.5 ? COLORS.BioEmerald : COLORS.OncologyViolet, 3);
  drawCircle(ctx, hexToRgba(COLORS.NeuralIndigo, 0.35), 9, { x: cx - 24, y: cy });
  drawCircle(ctx, hexToRgba(COLORS.NeuralIndigo, 0.35), 9, { x: cx + 24, y: cy });

  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(ctx, profile, drugName, TargetCellType.OSSO_OSTEOCLASTO, w, h, minD, progress, outcome, molecularFormula);
  } else if (profile.drugId === 'alendronato') {
    const fpps = { x: cx, y: cy + 4 };
    drawEnzymePocket(ctx, w, h, fpps, 'FPPS (Mevalonato)', COLORS.CrimsonAlert, true, progress);
    drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - 60, y: boneTop - 6 }, fpps, s1), 'ALENDR.', COLORS.AmberEnzyme, 6);
    if (s2 > 0.2) {
      drawSceneLabel(ctx, w, h, 'Borda Franjada Desmontada', { x: cx - 50, y: boneTop + 10 }, COLORS.BioEmerald);
    }
  } else {
    const rank = { x: cx - minD * 0.24, y: cy - 12 };
    const ranklPos = { x: left + 26, y: boneTop - 44 };
    drawReceptorCup(ctx, w, h, rank, 'RANK', COLORS.OncologyViolet, COLORS.BioEmerald, 1 - s2);
    drawAntibodyShape(ctx, lerpOffset({ x: left + 20, y: h * 0.28 }, ranklPos, s1), COLORS.ElectricCyan, 1.15);
    drawSceneLabel(ctx, w, h, 'Denosumabe Neutraliza RANKL', { x: left, y: h * 0.26 }, COLORS.ElectricCyan);
  }

  drawSceneLabel(ctx, w, h, 'Osteoclasto & Matriz Óssea (Hidroxiapatita)', { x: left, y: h * 0.18 }, COLORS.AmberEnzyme);
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: cx, y: boneTop + 26 }, COLORS.BioEmerald, outcome);
}

// 11. TIREÓCITO: Folículo Tireoidiano, Coloide, NIS (I⁻), TPO & Desiodinase DIO1/2
export function drawTireocitoLayout(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName = '',
  molecularFormula = ''
) {
  const s1 = clamp(progress / 0.34, 0, 1);
  const s2 = clamp((progress - 0.3) / 0.42, 0, 1);
  const left = w * 0.24;
  const top = h * 0.32;
  const tw = w * 0.36;
  const th = h * 0.46;

  drawRoundRect(ctx, hexToRgba(COLORS.ElectricCyan, 0.12), { x: left, y: top }, tw, th, 14);
  drawRoundRect(ctx, COLORS.ElectricCyan, { x: left, y: top }, tw, th, 14, 3);
  drawRoundRect(ctx, hexToRgba(COLORS.AmberEnzyme, 0.14), { x: left + tw + 8, y: top }, w * 0.24, th, 14);
  drawSceneLabel(ctx, w, h, 'Coloide', { x: left + tw + 18, y: top + 8 }, COLORS.AmberEnzyme);

  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(ctx, profile, drugName, TargetCellType.TIREOCITO, w, h, minD, progress, outcome, molecularFormula);
  } else if (profile.drugId === 'metimazol') {
    const nis = { x: left, y: top + th * 0.48 };
    const tpo = { x: left + tw + 2, y: top + th * 0.48 };
    drawTransporterGate(ctx, w, h, nis, 'NIS I⁻', COLORS.ElectricCyan);
    drawEnzymePocket(ctx, w, h, tpo, 'TPO (Heme)', COLORS.CrimsonAlert, true, progress);
    drawLigandOrb(ctx, w, h, lerpOffset({ x: left - 24, y: top + th * 0.48 }, tpo, s1), 'METIMAZ.', COLORS.AmberEnzyme, 6);
    if (s2 > 0.2) {
      drawSceneLabel(ctx, w, h, '↓ Organificação MIT/DIT → ↓ T3/T4', { x: left, y: top + th + 6 }, COLORS.BioEmerald);
    }
  } else {
    const dio = { x: left + tw * 0.45, y: top + th * 0.46 };
    const tr = { x: left + tw * 0.72, y: top + th * 0.68 };
    drawEnzymePocket(ctx, w, h, dio, 'DIO1/2 (T4→T3)', COLORS.BioEmerald);
    drawCircle(ctx, hexToRgba(COLORS.NeuralIndigo, 0.32), minD * 0.08, tr);
    drawSceneLabel(ctx, w, h, 'TRα/β', { x: tr.x - 12, y: tr.y - 6 }, COLORS.ElectricCyan);
    drawLigandOrb(ctx, w, h, lerpOffset({ x: left - 24, y: dio.y }, tr, progress), 'T4 → T3', COLORS.ElectricCyan, 6);
  }

  drawSceneLabel(ctx, w, h, 'Tireócito (Folículo Tireoidiano) • Síntese T3/T4', { x: left, y: top - 22 }, COLORS.ElectricCyan);
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: w * 0.56, y: top + th + 14 }, COLORS.BioEmerald, outcome);
}

// 12. PRÓSTATA & UROTÉLIO: Estroma Muscular α1A-AR & Epitélio 5α-Redutase (T -> DHT)
export function drawUrotelioProstataLayout(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName = '',
  molecularFormula = ''
) {
  const s1 = clamp(progress / 0.34, 0, 1);
  const s2 = clamp((progress - 0.3) / 0.42, 0, 1);
  const left = w * 0.25;
  const top = h * 0.32;
  const pw = w * 0.58;
  const ph = h * 0.46;

  drawRoundRect(ctx, hexToRgba(COLORS.OncologyViolet, 0.12), { x: left, y: top }, pw, ph, 18);
  drawRoundRect(ctx, outcome > 0.5 ? COLORS.BioEmerald : COLORS.OncologyViolet, { x: left, y: top }, pw, ph, 18, 3);
  const nuc = { x: left + pw * 0.62, y: top + ph * 0.54 };
  drawCircle(ctx, hexToRgba(COLORS.NeuralIndigo, 0.3), minD * 0.09, nuc);

  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(ctx, profile, drugName, TargetCellType.UROTELIO_PROSTATA, w, h, minD, progress, outcome, molecularFormula);
  } else if (profile.drugId === 'tansulosina') {
    const alpha1a = { x: left + 4, y: top + ph * 0.44 };
    drawReceptorCup(ctx, w, h, alpha1a, 'α1A-AR (Gq)', COLORS.ElectricCyan, COLORS.BioEmerald, s2, 'Relaxa Estroma');
    drawLigandOrb(ctx, w, h, lerpOffset({ x: left - 34, y: alpha1a.y }, alpha1a, s1), 'TANSUL.', COLORS.ElectricCyan, 6);
    if (s2 > 0.2) {
      drawSceneLabel(ctx, w, h, 'Uretra Prostática Aberta ↑ Fluxo', { x: left + 20, y: top + ph + 6 }, COLORS.BioEmerald);
    }
  } else {
    drawEnzymePocket(ctx, w, h, nuc, '5α-Redutase 2', COLORS.OncologyViolet, true, progress);
    drawLigandOrb(ctx, w, h, lerpOffset({ x: left + 12, y: nuc.y }, nuc, s1), 'FINAST.', COLORS.OncologyViolet, 6);
    if (s2 > 0.2) {
      drawSceneLabel(ctx, w, h, 'Testosterona ─┤ DHT (-90%)', { x: left + 20, y: top + ph + 6 }, COLORS.BioEmerald);
    }
  }

  drawSceneLabel(ctx, w, h, 'Próstata & Urotélio • Tônus α1A & Androgênico', { x: left, y: top - 22 }, COLORS.OncologyViolet);
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: left + pw * 0.5, y: top + ph + 16 }, COLORS.BioEmerald, outcome);
}

// 13. CÉLULA HIPOFISÁRIA: Lactotrofo / Gonadotrofo / Neuro-hipófise (D2, GnRH-R, V2)
export function drawHipofisariaLayout(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName = '',
  molecularFormula = ''
) {
  const s1 = clamp(progress / 0.34, 0, 1);
  const s2 = clamp((progress - 0.3) / 0.42, 0, 1);
  const cx = w * 0.56;
  const cy = h * 0.53;
  const r = minD * 0.3;
  const pitAccent = '#38BDF8';

  drawCircle(ctx, hexToRgba(pitAccent, 0.13), r, { x: cx, y: cy });
  drawCircle(ctx, outcome > 0.5 ? COLORS.BioEmerald : pitAccent, r, { x: cx, y: cy }, 3);
  drawCircle(ctx, hexToRgba(COLORS.NeuralIndigo, 0.25), r * 0.3, { x: cx + r * 0.2, y: cy - r * 0.14 });

  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(ctx, profile, drugName, TargetCellType.CELULA_HIPOFISARIA, w, h, minD, progress, outcome, molecularFormula);
  } else {
  switch (profile.drugId) {
    case 'cabergolina': {
      const d2 = { x: cx - r, y: cy - r * 0.15 };
      const granules = { x: cx + r * 0.22, y: cy + r * 0.38 };
      drawReceptorCup(ctx, w, h, d2, 'Receptor D2 (Gi)', pitAccent, COLORS.BioEmerald, s2, '↓ AMPc');
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - r * 1.48, y: d2.y }, d2, s1), 'CABERG.', pitAccent, 5.8);
      drawCircle(ctx, hexToRgba(COLORS.AmberEnzyme, clamp(1 - 0.65 * outcome, 0.25, 1)), 10, granules);
      drawSceneLabel(ctx, w, h, 'Prolactina Retida', { x: granules.x - 42, y: granules.y + 14 }, COLORS.BioEmerald);
      break;
    }
    case 'leuprolida': {
      const gnrh = { x: cx - r, y: cy };
      drawReceptorCup(ctx, w, h, gnrh, 'GnRH-R (Contínuo)', COLORS.OncologyViolet, COLORS.BioEmerald, s2, 'Down-reg.');
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - r * 1.48, y: gnrh.y }, gnrh, s1), 'LEUPR.', COLORS.OncologyViolet, 5.8);
      if (s2 > 0.2) {
        drawSceneLabel(ctx, w, h, '↓↓ LH & ↓↓ FSH (Dessensibilizado)', { x: cx - 60, y: cy + r * 0.42 }, COLORS.BioEmerald);
      }
      break;
    }
    default: {
      const v2 = { x: cx - r, y: cy };
      drawReceptorCup(ctx, w, h, v2, 'Eixo ADH / V2 (Gs)', COLORS.ElectricCyan, COLORS.BioEmerald, s1, '↑ AMPc → AQP2');
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - r * 1.48, y: v2.y }, v2, s1), 'DDAVP', COLORS.ElectricCyan, 5.8);
      break;
    }
  }
  }

  drawSceneLabel(ctx, w, h, 'Célula Hipofisária • Adeno/Neuro-Hipófise', { x: cx - r, y: cy - r - 22 }, pitAccent);
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: cx, y: cy + r + 18 }, COLORS.BioEmerald, outcome);
}

// 14. CÉLULA PARATIREOIDIANA: CaSR Dimer + Receptor Nuclear VDR + Vesículas PTH
export function drawParatireoideLayout(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName = '',
  molecularFormula = ''
) {
  const s1 = clamp(progress / 0.34, 0, 1);
  const s2 = clamp((progress - 0.3) / 0.42, 0, 1);
  const cx = w * 0.56;
  const cy = h * 0.53;
  const r = minD * 0.29;

  drawCircle(ctx, hexToRgba(COLORS.AmberEnzyme, 0.13), r, { x: cx, y: cy });
  drawCircle(ctx, outcome > 0.5 ? COLORS.BioEmerald : COLORS.AmberEnzyme, r, { x: cx, y: cy }, 3);
  drawCircle(ctx, hexToRgba(COLORS.NeuralIndigo, 0.26), r * 0.32, { x: cx + r * 0.18, y: cy - r * 0.08 });

  const pthAlpha = clamp(1 - 0.65 * outcome, 0.25, 1);
  drawCircle(ctx, hexToRgba(COLORS.CrimsonAlert, pthAlpha), 9, { x: cx + r * 0.35, y: cy + r * 0.42 });
  drawCircle(ctx, hexToRgba(COLORS.CrimsonAlert, pthAlpha), 8, { x: cx - r * 0.1, y: cy + r * 0.48 });

  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(ctx, profile, drugName, TargetCellType.CELULA_PARATIREOIDE, w, h, minD, progress, outcome, molecularFormula);
  } else if (profile.drugId === 'cinacalcete') {
    const casr = { x: cx - r, y: cy - 10 };
    drawReceptorCup(ctx, w, h, casr, 'CaSR Alostérico (+Ca²⁺)', COLORS.AmberEnzyme, COLORS.BioEmerald, s2, '↓↓ Exocitose PTH');
    drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - r * 1.48, y: casr.y }, casr, s1), 'CINACALC.', COLORS.AmberEnzyme, 5.8);
  } else {
    const vdr = { x: cx + r * 0.18, y: cy - r * 0.08 };
    drawEnzymePocket(ctx, w, h, vdr, 'VDR-RXR Nuclear', COLORS.ElectricCyan, true, progress);
    drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - r * 1.35, y: cy }, vdr, s1), 'CALCITR.', COLORS.ElectricCyan, 5.8);
  }

  drawSceneLabel(ctx, w, h, 'Célula Principal Paratireoide • Regulação de PTH', { x: cx - r, y: cy - r - 22 }, COLORS.AmberEnzyme);
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: cx, y: cy + r + 18 }, COLORS.BioEmerald, outcome);
}

// 15. CÉLULA SUPRARRENAL (CÓRTEX & MEDULA): CYP11B1, MR & Catecolaminas Cromafins
export function drawAdrenocorticalLayout(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName = '',
  molecularFormula = ''
) {
  const s1 = clamp(progress / 0.34, 0, 1);
  const s2 = clamp((progress - 0.3) / 0.42, 0, 1);
  const cx = w * 0.56;
  const cy = h * 0.53;
  const cw = w * 0.56;
  const ch = h * 0.46;
  const left = cx - cw / 2;
  const top = cy - ch / 2;

  drawRoundRect(ctx, hexToRgba(COLORS.AmberEnzyme, 0.12), { x: left, y: top }, cw, ch, 20);
  drawRoundRect(ctx, outcome > 0.5 ? COLORS.BioEmerald : COLORS.AmberEnzyme, { x: left, y: top }, cw, ch, 20, 3);
  drawOval(ctx, hexToRgba(COLORS.CrimsonAlert, 0.24), { x: left + cw * 0.52, y: top + ch * 0.22 }, cw * 0.3, ch * 0.34);
  drawOval(ctx, COLORS.CrimsonAlert, { x: left + cw * 0.52, y: top + ch * 0.22 }, cw * 0.3, ch * 0.34, 2.2);

  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(ctx, profile, drugName, TargetCellType.CELULA_ADRENOCORTICAL, w, h, minD, progress, outcome, molecularFormula);
  } else {
  switch (profile.drugId) {
    case 'metirapona': {
      const cyp11 = { x: left + cw * 0.67, y: top + ch * 0.39 };
      drawEnzymePocket(ctx, w, h, cyp11, 'CYP11B1 (11β-OH)', COLORS.CrimsonAlert, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: left - 24, y: cy }, cyp11, s1), 'METIRAP.', COLORS.AmberEnzyme, 6);
      break;
    }
    case 'fentolamina': {
      const aR = { x: left + 4, y: cy };
      drawReceptorCup(ctx, w, h, aR, 'α1/α2-AR (Crise Adrenal)', COLORS.CrimsonAlert, COLORS.BioEmerald, s2, 'Vasodilatação');
      drawLigandOrb(ctx, w, h, lerpOffset({ x: left - 34, y: cy }, aR, s1), 'FENTOL.', COLORS.CrimsonAlert, 6);
      break;
    }
    default: {
      const mr = { x: left + cw * 0.34, y: top + ch * 0.56 };
      drawEnzymePocket(ctx, w, h, mr, 'MR Nuclear (Addison)', COLORS.BioEmerald, true, s2);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: left - 24, y: mr.y }, mr, s1), 'FLUDRO.', COLORS.BioEmerald, 6);
      break;
    }
  }
  }

  drawSceneLabel(ctx, w, h, 'Célula Suprarrenal (Córtex & Medula Cromafim)', { x: left, y: top - 22 }, COLORS.AmberEnzyme);
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: cx, y: top + ch + 16 }, COLORS.BioEmerald, outcome);
}

// 16. CÉLULA ACINAR EXÓCRINA: Salivar / Pancreática / Suor (M3, Canal CFTR Cl⁻ & Zimogênio)
export function drawAcinarExocrinaLayout(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName = '',
  molecularFormula = ''
) {
  const s1 = clamp(progress / 0.34, 0, 1);
  const s2 = clamp((progress - 0.3) / 0.42, 0, 1);
  const left = w * 0.26;
  const top = h * 0.3;
  const cw = w * 0.58;
  const ch = h * 0.46;

  const buildAcinus = (c: CanvasRenderingContext2D) => {
    c.moveTo(left, top + 14);
    c.lineTo(left + cw * 0.72, top);
    c.lineTo(left + cw * 0.72, top + ch);
    c.lineTo(left, top + ch - 14);
    c.closePath();
  };
  fillPath(ctx, buildAcinus, hexToRgba(COLORS.BioEmerald, 0.12));
  strokePath(ctx, buildAcinus, outcome > 0.5 ? COLORS.BioEmerald : COLORS.ElectricCyan, 3);
  drawRoundRect(ctx, hexToRgba(COLORS.ElectricCyan, 0.18), { x: left + cw * 0.76, y: top + 8 }, cw * 0.22, ch - 16, 12);
  drawRoundRect(ctx, COLORS.ElectricCyan, { x: left + cw * 0.76, y: top + 8 }, cw * 0.22, ch - 16, 12, 2.2);

  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(ctx, profile, drugName, TargetCellType.CELULA_ACINAR_EXOCRINA, w, h, minD, progress, outcome, molecularFormula);
  } else {
  switch (profile.drugId) {
    case 'pilocarpina': {
      const m3 = { x: left + 4, y: top + ch * 0.5 };
      drawReceptorCup(ctx, w, h, m3, 'M3 Basolateral (Gq)', COLORS.BioEmerald, COLORS.ElectricCyan, s1, '↑ Ca²⁺ → Saliva');
      drawLigandOrb(ctx, w, h, lerpOffset({ x: left - 34, y: m3.y }, m3, s1), 'PILOC.', COLORS.BioEmerald, 6);
      if (s2 > 0.2) {
        drawLigandOrb(
          ctx,
          w,
          h,
          lerpOffset({ x: left + cw * 0.5, y: top + ch * 0.5 }, { x: left + cw * 0.87, y: top + ch * 0.4 }, s2),
          'AQP5/H₂O',
          COLORS.ElectricCyan,
          5.5
        );
      }
      break;
    }
    case 'ivacaftor': {
      const cftr = { x: left + cw * 0.72, y: top + ch * 0.48 };
      drawIonChannel(ctx, w, h, cftr, 'CFTR Apical (Cl⁻/HCO₃⁻)', COLORS.ElectricCyan, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: left + cw * 0.3, y: cftr.y }, cftr, s1), 'IVACAF.', COLORS.ElectricCyan, 6);
      if (s2 > 0.2) {
        drawLigandOrb(ctx, w, h, lerpOffset(cftr, { x: left + cw * 0.92, y: cftr.y }, s2), 'Cl⁻ Out', COLORS.BioEmerald, 5);
      }
      break;
    }
    default: {
      const zym = { x: left + cw * 0.55, y: top + ch * 0.48 };
      drawCircle(ctx, hexToRgba(COLORS.AmberEnzyme, 0.35), 14, zym);
      drawLigandOrb(ctx, w, h, lerpOffset(zym, { x: left + cw * 0.87, y: zym.y }, progress), 'Lipase/Amil.', COLORS.AmberEnzyme, 6);
      break;
    }
  }
  }

  drawSceneLabel(ctx, w, h, 'Célula Acinar Exócrina • Ducto Secretor', { x: left, y: top - 22 }, COLORS.BioEmerald);
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: left + cw * 0.5, y: top + ch + 16 }, COLORS.BioEmerald, outcome);
}

// 17. CÉLULA ESPLÊNICA / TIMÓCITO: Polpa do Baço (SYK/FcγR) & Timócito (FKBP12-Calcineurina)
export function drawEsplenicaTimocitoLayout(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName = '',
  molecularFormula = ''
) {
  const s1 = clamp(progress / 0.34, 0, 1);
  const s2 = clamp((progress - 0.3) / 0.42, 0, 1);
  const cx = w * 0.56;
  const cy = h * 0.53;
  const r = minD * 0.3;
  const spleenAccent = '#C084FC';

  drawCircle(ctx, hexToRgba(spleenAccent, 0.14), r, { x: cx, y: cy });
  drawCircle(ctx, outcome > 0.5 ? COLORS.BioEmerald : spleenAccent, r, { x: cx, y: cy }, 3);
  drawCircle(ctx, hexToRgba(COLORS.NeuralIndigo, 0.25), r * 0.3, { x: cx + 12, y: cy + 6 });

  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(ctx, profile, drugName, TargetCellType.CELULA_ESPLENICA_TIMOCITO, w, h, minD, progress, outcome, molecularFormula);
  } else if (profile.drugId === 'fostamatinibe') {
    const fcr = { x: cx - r, y: cy - 8 };
    const syk = { x: cx - r * 0.28, y: cy - 8 };
    drawReceptorCup(ctx, w, h, fcr, 'FcγR (Macrófago Baço)', spleenAccent, COLORS.BioEmerald, s2, 'Sem Fagocitose');
    drawEnzymePocket(ctx, w, h, syk, 'Quinase SYK', COLORS.CrimsonAlert, true, progress);
    drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - r * 1.45, y: cy }, syk, s1), 'R406', COLORS.BioEmerald, 6);
    drawSceneLabel(ctx, w, h, 'Plaqueta Poupada ✓', { x: cx + r * 0.15, y: cy - r * 0.65 }, COLORS.BioEmerald);
  } else {
    const calc = { x: cx - r * 0.18, y: cy };
    const nuc = { x: cx + 12, y: cy + 6 };
    drawEnzymePocket(ctx, w, h, calc, 'FKBP12-Calcineurina', COLORS.ElectricCyan, true, progress);
    drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - r * 1.4, y: cy }, calc, s1), 'TAC', COLORS.ElectricCyan, 6);
    if (s2 > 0.25) {
      drawSceneLabel(ctx, w, h, 'NFAT Bloq. → ↓↓ IL-2', { x: nuc.x - 42, y: nuc.y + 30 }, COLORS.BioEmerald);
    }
  }

  drawSceneLabel(ctx, w, h, 'Baço / Timo • Célula Esplênica & Linfócito T', { x: cx - r, y: cy - r - 22 }, spleenAccent);
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: cx, y: cy + r + 18 }, COLORS.BioEmerald, outcome);
}

// 18. CÉLULA GONADAL (GRANULOSA / LEYDIG): Aromatase CYP19A1, CYP17A1 & ERα/AR
export function drawGonadalLayout(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName = '',
  molecularFormula = ''
) {
  const s1 = clamp(progress / 0.34, 0, 1);
  const s2 = clamp((progress - 0.3) / 0.42, 0, 1);
  const cx = w * 0.56;
  const cy = h * 0.53;
  const r = minD * 0.3;

  drawCircle(ctx, hexToRgba(COLORS.OncologyViolet, 0.13), r, { x: cx, y: cy });
  drawCircle(ctx, outcome > 0.5 ? COLORS.BioEmerald : COLORS.OncologyViolet, r, { x: cx, y: cy }, 3);
  drawCircle(ctx, hexToRgba(COLORS.NeuralIndigo, 0.26), r * 0.32, { x: cx + r * 0.18, y: cy });

  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(ctx, profile, drugName, TargetCellType.CELULA_GONADAL, w, h, minD, progress, outcome, molecularFormula);
  } else {
  switch (profile.drugId) {
    case 'anastrozol': {
      const aro = { x: cx - r * 0.26, y: cy - 10 };
      drawEnzymePocket(ctx, w, h, aro, 'CYP19A1 Aromatase', COLORS.OncologyViolet, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - r * 1.4, y: cy - 10 }, aro, s1), 'ANASTR.', COLORS.OncologyViolet, 6);
      if (s2 > 0.25) {
        drawSceneLabel(ctx, w, h, '↓↓ Estradiol (E2 -97%)', { x: cx - 24, y: cy + 36 }, COLORS.BioEmerald);
      }
      break;
    }
    case 'abiraterona': {
      const cyp17 = { x: cx - r * 0.26, y: cy - 10 };
      drawEnzymePocket(ctx, w, h, cyp17, 'CYP17A1 (Leydig)', COLORS.AmberEnzyme, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - r * 1.4, y: cy - 10 }, cyp17, s1), 'ABIRAT.', COLORS.AmberEnzyme, 6);
      if (s2 > 0.25) {
        drawSceneLabel(ctx, w, h, 'Zero DHEA / Testosterona', { x: cx - 32, y: cy + 36 }, COLORS.BioEmerald);
      }
      break;
    }
    default: {
      const er = { x: cx + r * 0.18, y: cy };
      drawEnzymePocket(ctx, w, h, er, 'ERα (Hélice H12)', COLORS.ElectricCyan, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - r * 1.4, y: cy }, er, s1), 'ENDOXIF.', COLORS.ElectricCyan, 6);
      break;
    }
  }
  }

  drawSceneLabel(ctx, w, h, 'Célula Gonadal (Granulosa / Leydig) • Esteroides', { x: cx - r, y: cy - r - 22 }, COLORS.OncologyViolet);
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: cx, y: cy + r + 18 }, COLORS.BioEmerald, outcome);
}
