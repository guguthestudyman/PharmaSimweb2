import { COLORS, type MechanismVisualProfile } from '../../data/mechanismProfiles';
import { TargetCellType } from '../../types/pharma';
import {
  clamp,
  drawCircle,
  drawEnzymePocket,
  drawIonChannel,
  drawLigandOrb,
  drawLine,
  drawOutcomeBanner,
  drawOval,
  drawRoundRect,
  drawSceneLabel,
  drawTransporterGate,
  fillPath,
  hexToRgba,
  lerpOffset,
  strokePath,
} from '../canvas/drawingPrimitives';
import { drawGenerativeMechanismScene } from './generativeMechanismScene';
import { BacteriaSubtype, FungusSubtype, ProtozoaSubtype } from './microbeTypes';

function drawMicroLabel(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  text: string,
  pos: { x: number; y: number },
  color: string
) {
  ctx.save();
  ctx.font = '700 10.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = color;
  ctx.textBaseline = 'top';
  ctx.fillText(text, clamp(pos.x, 8, Math.max(8, w - 160)), clamp(pos.y, 20, h - 18));
  ctx.restore();
}

export function drawMicrobeMechanismOverlay(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  cellType: TargetCellType = TargetCellType.BACTERIA,
  drugName = '',
  molecularFormula = ''
) {
  if (profile.generativeSpec) {
    drawGenerativeMechanismScene(
      ctx,
      profile,
      drugName || profile.title,
      cellType,
      w,
      h,
      minD,
      progress,
      outcome,
      molecularFormula
    );
    return;
  }

  const s1 = clamp(progress / 0.34, 0, 1);
  const s2 = clamp((progress - 0.3) / 0.42, 0, 1);
  const cx = w * 0.56;
  const cy = h * 0.52;

  switch (profile.drugId) {
    case 'pretomanid':
    case 'delamanid': {
      const ddn = { x: cx + minD * 0.14, y: cy - minD * 0.04 };
      const cytC = { x: cx - minD * 0.12, y: cy + minD * 0.12 };
      const orbName = profile.drugId === 'delamanid' ? 'DLM' : 'PA-824';
      const targetName = profile.drugId === 'delamanid' ? 'Metoximicolato' : 'Citocromo c';
      drawEnzymePocket(ctx, w, h, ddn, 'Ddn (F420H₂)', COLORS.AmberEnzyme);
      drawEnzymePocket(ctx, w, h, cytC, targetName, COLORS.CrimsonAlert, true, progress);
      drawLigandOrb(
        ctx,
        w,
        h,
        lerpOffset({ x: cx - minD * 0.32, y: cy - minD * 0.12 }, ddn, s1),
        orbName,
        COLORS.BioEmerald,
        5.8
      );
      if (s2 > 0.15) {
        for (let i = 0; i < 5; i++) {
          const a = ((i * 72 + progress * 120) * Math.PI) / 180;
          drawCircle(ctx, COLORS.CrimsonAlert, 4.5, {
            x: ddn.x + 28 * s2 * Math.cos(a),
            y: ddn.y + 24 * s2 * Math.sin(a),
          });
        }
        drawLigandOrb(ctx, w, h, lerpOffset(ddn, cytC, s2), 'NO• Letal', COLORS.CrimsonAlert, 5.5);
      }
      break;
    }

    case 'bedaquilina': {
      const atpRotor = { x: w * 0.24 + w * 0.64 * 0.72, y: h * 0.29 + h * 0.44 - 22 };
      drawEnzymePocket(ctx, w, h, atpRotor, 'F₀F₁ ATP Sint. (c)', COLORS.ElectricCyan, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - minD * 0.3, y: cy }, atpRotor, s1), 'BDQ', COLORS.BioEmerald, 6);
      if (s2 > 0.2) {
        drawSceneLabel(ctx, w, h, 'H⁺ Bloqueado • ATP ↓ 99%', { x: atpRotor.x - 54, y: atpRotor.y - 30 }, COLORS.CrimsonAlert);
      }
      break;
    }

    case 'linezolida': {
      const sub50 = { x: cx + minD * 0.12, y: cy - 6 };
      drawEnzymePocket(ctx, w, h, sub50, '50S Sítio P (23S)', COLORS.AmberEnzyme, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - minD * 0.28, y: cy }, sub50, s1), 'LZD', COLORS.AmberEnzyme, 6);
      if (s2 > 0.2) {
        drawSceneLabel(ctx, w, h, 'Sem Complexo 70S-fMet', { x: sub50.x - 48, y: sub50.y + 24 }, COLORS.CrimsonAlert);
      }
      break;
    }

    case 'isoniazida':
    case 'etionamida':
    case 'tioacetazona': {
      const actPos = { x: cx - minD * 0.14, y: cy - minD * 0.04 };
      const targetPos = { x: cx + minD * 0.16, y: cy - minD * 0.1 };
      const actLabel = profile.drugId === 'isoniazida' ? 'KatG' : 'EthA';
      const enzLabel = profile.drugId === 'tioacetazona' ? 'MmaA2' : 'InhA-NAD';
      drawEnzymePocket(ctx, w, h, actPos, actLabel, COLORS.AmberEnzyme);
      drawEnzymePocket(ctx, w, h, targetPos, enzLabel, COLORS.BioEmerald, true, progress);
      drawLigandOrb(
        ctx,
        w,
        h,
        lerpOffset({ x: cx - minD * 0.32, y: cy }, actPos, s1),
        profile.drugId.slice(0, 3).toUpperCase(),
        COLORS.ElectricCyan,
        5.6
      );
      if (s2 > 0.15) {
        drawLigandOrb(ctx, w, h, lerpOffset(actPos, targetPos, s2), 'Aduto', COLORS.AmberEnzyme, 5.6);
      }
      break;
    }

    case 'pirazinamida':
    case 'morfazinamida': {
      const pnca = { x: cx + minD * 0.14, y: cy };
      drawEnzymePocket(ctx, w, h, pnca, 'PncA → POA⁻', COLORS.CrimsonAlert);
      drawLigandOrb(
        ctx,
        w,
        h,
        lerpOffset({ x: cx - minD * 0.28, y: cy }, pnca, s1),
        profile.drugId.slice(0, 3).toUpperCase(),
        COLORS.AmberEnzyme,
        5.6
      );
      if (s2 > 0.2) {
        drawSceneLabel(ctx, w, h, 'H⁺ Acidose • RpsA Travada', { x: cx - 46, y: cy + 26 }, COLORS.CrimsonAlert);
      }
      break;
    }

    case 'etambutol': {
      const emb = { x: cx, y: cy - minD * 0.2 };
      drawEnzymePocket(ctx, w, h, emb, 'EmbA/B/C Arab.', COLORS.ElectricCyan, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - minD * 0.28, y: cy - minD * 0.2 }, emb, s1), 'EMB', COLORS.BioEmerald, 5.8);
      break;
    }

    case 'rifampicina':
    case 'rifabutina':
    case 'rifapentina': {
      const rnap = { x: cx - minD * 0.08, y: cy };
      const tag =
        profile.drugId === 'rifabutina'
          ? 'rpoB (Baixo CYP)'
          : profile.drugId === 'rifapentina'
          ? 'rpoB (Longa t½)'
          : 'rpoB RNAP';
      drawEnzymePocket(ctx, w, h, rnap, tag, COLORS.AmberEnzyme, true, progress);
      drawLigandOrb(
        ctx,
        w,
        h,
        lerpOffset({ x: cx - minD * 0.3, y: cy }, rnap, s1),
        profile.drugId.slice(0, 4).toUpperCase(),
        COLORS.AmberEnzyme,
        5.8
      );
      drawSceneLabel(ctx, w, h, 'mRNA Bloqueado (2-3 nt)', { x: rnap.x - 36, y: rnap.y + 22 }, COLORS.CrimsonAlert);
      break;
    }

    case 'amoxicilina':
    case 'ceftriaxona':
    case 'meropenem': {
      const porin = { x: cx - minD * 0.16, y: cy - minD * 0.22 };
      const pbp = { x: cx - minD * 0.24, y: cy };
      const pbpTag =
        profile.drugId === 'ceftriaxona'
          ? 'PBP1a/2/3 (SNC)'
          : profile.drugId === 'meropenem'
          ? 'PBP2/3 Anti-ESBL'
          : 'PBP-Ser-OH';
      if (profile.drugId === 'meropenem') {
        drawTransporterGate(ctx, w, h, porin, 'OmpF', COLORS.ElectricCyan);
      }
      drawEnzymePocket(ctx, w, h, pbp, pbpTag, COLORS.BioEmerald, true, progress);
      drawLigandOrb(
        ctx,
        w,
        h,
        lerpOffset({ x: cx - minD * 0.4, y: cy - 16 }, pbp, s1),
        profile.drugId.slice(0, 4).toUpperCase(),
        COLORS.ElectricCyan,
        5.8
      );
      break;
    }

    case 'ofloxacino':
    case 'levofloxacino':
    case 'moxifloxacino':
    case 'gatifloxacino':
    case 'ciprofloxacino': {
      const gyrA = { x: cx - minD * 0.08, y: cy - 6 };
      const topo = { x: cx + minD * 0.16, y: cy + 8 };
      drawEnzymePocket(ctx, w, h, gyrA, 'GyrA-DNA', COLORS.OncologyViolet, true, progress);
      if (profile.drugId !== 'ofloxacino') {
        drawEnzymePocket(ctx, w, h, topo, 'Topo IV', COLORS.CrimsonAlert, true, progress);
      }
      drawLigandOrb(
        ctx,
        w,
        h,
        lerpOffset({ x: cx - minD * 0.3, y: cy }, gyrA, s1),
        profile.drugId.slice(0, 4).toUpperCase(),
        COLORS.ElectricCyan,
        5.8
      );
      break;
    }

    case 'estreptomicina':
    case 'kanamicina':
    case 'doxiciclina':
    case 'azitromicina':
    case 'capreomicina':
    case 'viomicina': {
      const is30S = ['estreptomicina', 'kanamicina', 'doxiciclina'].includes(profile.drugId);
      const subPos = { x: cx + minD * 0.16, y: cy };
      const subTag =
        profile.drugId === 'estreptomicina'
          ? '30S S12 (Erro)'
          : profile.drugId === 'kanamicina'
          ? '30S 16S rRNA'
          : profile.drugId === 'doxiciclina'
          ? '30S Sítio A (tRNA)'
          : profile.drugId === 'azitromicina'
          ? '50S Túnel A2058'
          : profile.drugId === 'capreomicina'
          ? 'Ponte 70S (TlyA)'
          : '70S Transloc. EF-G';
      drawEnzymePocket(ctx, w, h, subPos, subTag, is30S ? COLORS.BioEmerald : COLORS.OncologyViolet, true, progress);
      drawLigandOrb(
        ctx,
        w,
        h,
        lerpOffset({ x: cx - minD * 0.24, y: cy }, subPos, s1),
        profile.drugId.slice(0, 4).toUpperCase(),
        COLORS.AmberEnzyme,
        5.8
      );
      break;
    }

    case 'cicloserina':
    case 'terizidona': {
      const alr = { x: cx + minD * 0.14, y: cy - 8 };
      drawEnzymePocket(
        ctx,
        w,
        h,
        alr,
        profile.drugId === 'terizidona' ? 'Ddl (Dual Cyc)' : 'Alr & Ddl',
        COLORS.AmberEnzyme,
        true,
        progress
      );
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - minD * 0.24, y: cy }, alr, s1), 'D-Ala Mimic', COLORS.AmberEnzyme, 5.5);
      break;
    }

    case 'pas': {
      const dhfr = { x: cx + minD * 0.14, y: cy };
      drawEnzymePocket(ctx, w, h, dhfr, 'DHPS / DHFR', COLORS.OncologyViolet, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - minD * 0.24, y: cy }, dhfr, s1), 'PAS (PABA)', COLORS.AmberEnzyme, 5.5);
      break;
    }

    case 'clofazimina': {
      const ndh = { x: cx + minD * 0.18, y: cy };
      drawEnzymePocket(ctx, w, h, ndh, 'NDH-2 Redox', COLORS.CrimsonAlert);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - minD * 0.22, y: cy }, ndh, s1), 'CLF → ROS', COLORS.CrimsonAlert, 6);
      break;
    }

    case 'fluconazol':
    case 'cetoconazol': {
      const cyp51 = { x: cx + minD * 0.08, y: cy };
      const tag = profile.drugId === 'cetoconazol' ? 'Fe-CYP51 (Hifa)' : 'Fe²⁺ CYP51';
      drawEnzymePocket(ctx, w, h, cyp51, tag, COLORS.AmberEnzyme, true, progress);
      drawLigandOrb(
        ctx,
        w,
        h,
        lerpOffset({ x: cx - minD * 0.28, y: cy }, cyp51, s1),
        profile.drugId.slice(0, 4).toUpperCase(),
        COLORS.ElectricCyan,
        6
      );
      break;
    }

    case 'anfotericina_b': {
      const porePos = { x: cx - minD * 0.22, y: cy };
      drawIonChannel(ctx, w, h, porePos, 'Poro Ergosterol', COLORS.CrimsonAlert, outcome);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - minD * 0.42, y: cy }, porePos, s1), 'AmB 8x', COLORS.CrimsonAlert, 5.8);
      if (s2 > 0.15) {
        drawLigandOrb(ctx, w, h, lerpOffset(porePos, { x: porePos.x - 36, y: porePos.y - 16 }, s2), 'K⁺ Out', COLORS.AmberEnzyme, 5);
      }
      break;
    }

    case 'caspofungina': {
      const fks1 = { x: cx, y: cy - minD * 0.22 };
      drawEnzymePocket(ctx, w, h, fks1, 'Fks1 β-Glucana', COLORS.BioEmerald, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - minD * 0.28, y: fks1.y }, fks1, s1), 'CASPO.', COLORS.BioEmerald, 5.8);
      break;
    }

    case 'aciclovir':
    case 'valaciclovir': {
      const tk = { x: cx - 24, y: cy - 16 };
      const pol = { x: cx + 22, y: cy };
      drawEnzymePocket(ctx, w, h, tk, profile.drugId === 'valaciclovir' ? 'PEPT1 → TK' : 'TK Viral', COLORS.ElectricCyan);
      drawEnzymePocket(ctx, w, h, pol, 'DNA Pol (ACV-TP)', COLORS.CrimsonAlert, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset(tk, pol, Math.max(s2, s1 * 0.4)), 'ACV-TP', COLORS.ElectricCyan, 5.8);
      break;
    }

    case 'oseltamivir': {
      const na = { x: cx, y: cy + minD * 0.24 };
      drawEnzymePocket(ctx, w, h, na, 'Neuraminidase', COLORS.AmberEnzyme, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - 46, y: na.y }, na, s1), 'Oseltam.', COLORS.BioEmerald, 5.8);
      drawSceneLabel(ctx, w, h, 'Retido no Ác. Siálico', { x: cx - 42, y: na.y + 18 }, COLORS.AmberEnzyme);
      break;
    }

    case 'dolutegravir': {
      const mg = { x: cx, y: cy };
      drawEnzymePocket(ctx, w, h, mg, 'Integrase (2x Mg²⁺)', COLORS.OncologyViolet, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - 48, y: cy }, mg, s1), 'DTG (Quela Mg)', COLORS.BioEmerald, 6);
      break;
    }

    case 'primaquina': {
      const mito = { x: cx + 32, y: cy + 14 };
      drawEnzymePocket(ctx, w, h, mito, '5-OH → H₂O₂', COLORS.CrimsonAlert);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - 44, y: cy }, mito, s1), 'PQ (CYP2D6)', COLORS.AmberEnzyme, 6);
      break;
    }

    case 'albendazol': {
      const tub = { x: w * 0.42, y: h * 0.44 };
      drawEnzymePocket(ctx, w, h, tub, 'β-Tubulina (ATP ↓)', COLORS.AmberEnzyme, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.22, y: h * 0.44 }, tub, s1), 'ABZ-SO', COLORS.BioEmerald, 5.8);
      break;
    }

    case 'subsalicilato_bismuto': {
      const urease = { x: cx, y: cy - 8 };
      drawEnzymePocket(ctx, w, h, urease, 'Urease H. pylori (Bi³⁺)', COLORS.AmberEnzyme, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - minD * 0.3, y: cy - 12 }, urease, s1), 'Bi³⁺', COLORS.AmberEnzyme, 6);
      break;
    }

    case 'vancomicina': {
      const dala = { x: cx - minD * 0.16, y: cy - 6 };
      drawEnzymePocket(ctx, w, h, dala, 'D-Ala-D-Ala (5H)', COLORS.OncologyViolet, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - minD * 0.36, y: cy }, dala, s1), 'VANCO', COLORS.OncologyViolet, 6);
      break;
    }

    case 'fidaxomicina': {
      const rnap = { x: cx, y: cy };
      drawEnzymePocket(ctx, w, h, rnap, 'RNAP C. difficile', COLORS.BioEmerald, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - minD * 0.32, y: cy }, rnap, s1), 'FIDAXO', COLORS.BioEmerald, 6);
      break;
    }

    case 'penicilina_g': {
      const pbp = { x: cx, y: cy };
      drawEnzymePocket(ctx, w, h, pbp, 'PBP Treponema', COLORS.ElectricCyan, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - minD * 0.3, y: cy }, pbp, s1), 'PEN-G', COLORS.ElectricCyan, 5.8);
      break;
    }

    case 'piperacilina_tazobactam': {
      const bLac = { x: cx - minD * 0.14, y: cy - 10 };
      const pbp3 = { x: cx + minD * 0.16, y: cy + 4 };
      drawEnzymePocket(ctx, w, h, bLac, 'Tazo ─┤ β-Lactamase', COLORS.AmberEnzyme, true, progress);
      drawEnzymePocket(ctx, w, h, pbp3, 'PBP3 P. aerug.', COLORS.CrimsonAlert, true, s2);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - minD * 0.34, y: cy - 12 }, pbp3, progress), 'PIP+TAZ', COLORS.CrimsonAlert, 5.8);
      break;
    }

    case 'metronidazol':
    case 'nitazoxanida': {
      const pfor = { x: cx, y: cy + minD * 0.05 };
      const tag = profile.drugId === 'metronidazol' ? 'PFOR → R-NO₂•⁻' : 'PFOR (TPP)';
      drawEnzymePocket(ctx, w, h, pfor, tag, COLORS.CrimsonAlert, profile.drugId === 'nitazoxanida', progress);
      drawLigandOrb(
        ctx,
        w,
        h,
        lerpOffset({ x: cx - minD * 0.28, y: cy }, pfor, s1),
        profile.drugId.slice(0, 5).toUpperCase(),
        COLORS.AmberEnzyme,
        6
      );
      if (s2 > 0.25) {
        drawSceneLabel(ctx, w, h, 'Colapso Trofozoíto Giardia', { x: cx - 46, y: cy + minD * 0.24 }, COLORS.BioEmerald);
      }
      break;
    }

    case 'cloroquina':
    case 'artemeter': {
      const vac = { x: cx + 12, y: cy };
      const tag = profile.drugId === 'cloroquina' ? 'Hemozoína Bloq.' : 'Fe²⁺-Heme + PfATP6';
      drawEnzymePocket(ctx, w, h, vac, tag, COLORS.CrimsonAlert, true, progress);
      drawLigandOrb(
        ctx,
        w,
        h,
        lerpOffset({ x: cx - minD * 0.3, y: cy }, vac, s1),
        profile.drugId.slice(0, 5).toUpperCase(),
        COLORS.ElectricCyan,
        6
      );
      break;
    }

    case 'benznidazol':
    case 'pirimetamina': {
      const enz = { x: cx - 10, y: cy };
      const tag = profile.drugId === 'benznidazol' ? 'NTR-I (kDNA)' : 'DHFR (2000x)';
      drawEnzymePocket(ctx, w, h, enz, tag, COLORS.OncologyViolet, true, progress);
      drawLigandOrb(
        ctx,
        w,
        h,
        lerpOffset({ x: cx - minD * 0.3, y: cy }, enz, s1),
        profile.drugId.slice(0, 5).toUpperCase(),
        COLORS.AmberEnzyme,
        6
      );
      break;
    }

    case 'terbinafina': {
      const sq = { x: cx, y: cy };
      drawEnzymePocket(ctx, w, h, sq, 'Esqualeno Epox.', COLORS.AmberEnzyme, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - minD * 0.3, y: cy }, sq, s1), 'TERBIN.', COLORS.AmberEnzyme, 6);
      break;
    }

    case 'nirmatrelvir':
    case 'sofosbuvir': {
      const enz = { x: cx, y: cy };
      const tag = profile.drugId === 'nirmatrelvir' ? 'Mpro Cys145' : 'NS5B RdRp (HCV)';
      drawEnzymePocket(ctx, w, h, enz, tag, COLORS.ElectricCyan, true, progress);
      drawLigandOrb(
        ctx,
        w,
        h,
        lerpOffset({ x: cx - 46, y: cy }, enz, s1),
        profile.drugId.slice(0, 5).toUpperCase(),
        COLORS.BioEmerald,
        6
      );
      break;
    }

    case 'ivermectina': {
      const glucl = { x: w * 0.24, y: h * 0.54 };
      drawIonChannel(ctx, w, h, glucl, 'GluCl (Cl⁻ In)', COLORS.ElectricCyan, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.14, y: h * 0.36 }, glucl, s1), 'IVERMEC.', COLORS.ElectricCyan, 5.8);
      break;
    }

    case 'praziquantel': {
      const ca = { x: cx, y: cy - minD * 0.14 };
      drawIonChannel(ctx, w, h, ca, 'Ca²⁺ Tegumento', COLORS.CrimsonAlert, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - minD * 0.28, y: ca.y - 14 }, ca, s1), 'PRAZIQ.', COLORS.CrimsonAlert, 5.8);
      break;
    }

    default: {
      drawEnzymePocket(ctx, w, h, { x: cx, y: cy }, profile.targetLabel.slice(0, 18), profile.accentColor, true, progress);
      break;
    }
  }
}

export function drawBacteriaBySubtype(
  ctx: CanvasRenderingContext2D,
  subtype: BacteriaSubtype,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName = '',
  molecularFormula = ''
) {
  switch (subtype) {
    case BacteriaSubtype.GRAM_POSITIVA: {
      const cx = w * 0.56;
      const cy = h * 0.52;
      const rx = minD * 0.34 * (1 + 0.05 * outcome);
      const ry = minD * 0.3 * (1 + 0.05 * outcome);
      const gramViolet = '#A855F7';

      drawOval(ctx, hexToRgba(gramViolet, 0.16 * (1 - 0.55 * outcome)), { x: cx - rx, y: cy - ry }, rx * 2, ry * 2);
      drawOval(
        ctx,
        hexToRgba(gramViolet, 1 - 0.35 * outcome),
        { x: cx - rx, y: cy - ry },
        rx * 2,
        ry * 2,
        11,
        outcome > 0.25 ? [22, 12 * outcome] : undefined
      );

      for (let i = 0; i < 10; i++) {
        const a = (i * 36 * Math.PI) / 180;
        drawLine(
          ctx,
          hexToRgba(COLORS.AmberEnzyme, 1 - 0.5 * outcome),
          { x: cx + rx * 0.88 * Math.cos(a), y: cy + ry * 0.88 * Math.sin(a) },
          { x: cx + rx * 1.1 * Math.cos(a), y: cy + ry * 1.1 * Math.sin(a) },
          2.4,
          'round'
        );
      }

      drawOval(
        ctx,
        hexToRgba(COLORS.ElectricCyan, 1 - 0.45 * outcome),
        { x: cx - rx * 0.8, y: cy - ry * 0.8 },
        rx * 1.6,
        ry * 1.6,
        2.5
      );
      drawRoundRect(
        ctx,
        progress > 0.35 ? COLORS.BioEmerald : COLORS.CrimsonAlert,
        { x: cx - rx * 0.88, y: cy - 12 },
        16,
        24,
        4
      );
      drawOval(
        ctx,
        hexToRgba(COLORS.NeuralIndigo, 1 - 0.4 * outcome),
        { x: cx - rx * 0.35, y: cy - ry * 0.3 },
        rx * 0.7,
        ry * 0.55,
        2.5
      );
      drawCircle(ctx, COLORS.BioEmerald, 8, { x: cx + rx * 0.42, y: cy - 14 });
      drawCircle(ctx, COLORS.BioEmerald, 8, { x: cx + rx * 0.36, y: cy + 20 });

      if (outcome > 0.15) {
        for (let i = 0; i < 6; i++) {
          const a = ((i * 60 + 15) * Math.PI) / 180;
          const r0 = minD * 0.25;
          const r1 = r0 + minD * 0.18 * outcome;
          drawLine(
            ctx,
            hexToRgba(COLORS.CrimsonAlert, 0.85 * outcome),
            { x: cx + r0 * Math.cos(a), y: cy + r0 * Math.sin(a) },
            { x: cx + r1 * Math.cos(a), y: cy + r1 * Math.sin(a) },
            3,
            'round'
          );
        }
      }

      drawMicroLabel(ctx, w, h, 'Gram (+): Peptidoglicano Espesso + Ác. Teicoico', { x: cx - rx, y: cy - ry - 22 }, gramViolet);
      if (!profile.generativeSpec) {
        drawMicroLabel(ctx, w, h, `${profile.targetLabel} • ${profile.reactantLabel}`, { x: cx - rx, y: cy + ry + 6 }, COLORS.AmberEnzyme);
      }
      drawMicrobeMechanismOverlay(ctx, profile, w, h, minD, progress, outcome, TargetCellType.BACTERIA, drugName, molecularFormula);
      drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: cx, y: cy }, COLORS.BioEmerald, outcome);
      break;
    }

    case BacteriaSubtype.GRAM_NEGATIVA: {
      const bx = w * 0.24;
      const by = h * 0.29;
      const bw = w * 0.64;
      const bh = h * 0.44;
      const pinkGramNeg = '#F43F5E';

      drawRoundRect(ctx, hexToRgba(pinkGramNeg, 0.12 * (1 - 0.5 * outcome)), { x: bx, y: by }, bw, bh, bh / 2);
      drawRoundRect(
        ctx,
        hexToRgba(pinkGramNeg, 1 - 0.35 * outcome),
        { x: bx, y: by },
        bw,
        bh,
        bh / 2,
        4.5,
        outcome > 0.3 ? [24, 10 * outcome] : undefined
      );

      for (let i = 0; i <= 8; i++) {
        const lx = bx + 28 + i * ((bw - 56) / 8);
        drawLine(ctx, pinkGramNeg, { x: lx, y: by }, { x: lx, y: by - 11 }, 2, 'round');
      }

      const porinColor = progress > 0.3 ? COLORS.BioEmerald : COLORS.ElectricCyan;
      drawRoundRect(ctx, porinColor, { x: bx + bw * 0.24, y: by - 6 }, 20, 14, 4);
      drawRoundRect(ctx, porinColor, { x: bx + bw * 0.64, y: by - 6 }, 20, 14, 4);

      drawRoundRect(
        ctx,
        hexToRgba(COLORS.AmberEnzyme, 1 - 0.5 * outcome),
        { x: bx + 12, y: by + 12 },
        bw - 24,
        bh - 24,
        (bh - 24) / 2,
        2.2,
        [8, 6]
      );
      drawRoundRect(
        ctx,
        hexToRgba(COLORS.BioEmerald, 1 - 0.4 * outcome),
        { x: bx + 22, y: by + 22 },
        bw - 44,
        bh - 44,
        (bh - 44) / 2,
        2.5
      );
      drawOval(
        ctx,
        COLORS.OncologyViolet,
        { x: bx + bw * 0.22, y: by + bh * 0.34 },
        bw * 0.32,
        bh * 0.32,
        2.8,
        outcome > 0.2 ? [10, 8 * outcome] : undefined
      );
      drawCircle(ctx, hexToRgba(COLORS.AmberEnzyme, Math.min(1, 0.4 + 0.5 * progress)), 7, { x: bx + bw * 0.45, y: by + 13 });

      drawMicroLabel(ctx, w, h, 'Gram (-): Memb. Externa (LPS) + Porinas OmpF', { x: bx, y: by - 26 }, pinkGramNeg);
      if (!profile.generativeSpec) {
        drawMicroLabel(ctx, w, h, `${profile.targetLabel} • ${profile.reactantLabel}`, { x: bx, y: by + bh + 6 }, COLORS.ElectricCyan);
      }
      drawMicrobeMechanismOverlay(ctx, profile, w, h, minD, progress, outcome, TargetCellType.BACTERIA, drugName, molecularFormula);
      drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: bx + bw * 0.52, y: by + bh * 0.5 }, COLORS.BioEmerald, outcome);
      break;
    }

    case BacteriaSubtype.MICOBACTERIA: {
      const bx = w * 0.24;
      const by = h * 0.29;
      const bw = w * 0.64;
      const bh = h * 0.44;
      const mTbGreen = COLORS.BioEmerald;

      drawRoundRect(
        ctx,
        hexToRgba(mTbGreen, 0.22 * (1 - 0.6 * outcome)),
        { x: bx - 8, y: by - 8 },
        bw + 16,
        bh + 16,
        (bh + 16) / 2,
        2.2,
        [6, 6]
      );

      for (let i = 0; i <= 7; i++) {
        const fx = bx + 26 + i * ((bw - 52) / 7);
        const wave = Math.sin(progress * 3 + i * 0.9) * 3 * (1 - outcome);
        drawLine(
          ctx,
          hexToRgba(mTbGreen, 0.55 * (1 - 0.5 * outcome)),
          { x: fx, y: by },
          { x: fx + wave, y: by - 9 },
          2,
          'round'
        );
        drawLine(
          ctx,
          hexToRgba(mTbGreen, 0.55 * (1 - 0.5 * outcome)),
          { x: fx, y: by + bh },
          { x: fx - wave, y: by + bh + 9 },
          2,
          'round'
        );
      }

      drawRoundRect(ctx, hexToRgba(mTbGreen, 0.14 * (1 - 0.5 * outcome)), { x: bx, y: by }, bw, bh, bh / 2);
      drawRoundRect(
        ctx,
        hexToRgba(mTbGreen, 1 - 0.35 * outcome),
        { x: bx, y: by },
        bw,
        bh,
        bh / 2,
        7.5,
        outcome > 0.22 ? [24, 12 * outcome] : undefined
      );
      drawRoundRect(
        ctx,
        hexToRgba(COLORS.AmberEnzyme, 1 - 0.45 * outcome),
        { x: bx + 12, y: by + 12 },
        bw - 24,
        bh - 24,
        (bh - 22) / 2,
        3,
        [11, 5]
      );
      drawRoundRect(
        ctx,
        hexToRgba(COLORS.ElectricCyan, 1 - 0.35 * outcome),
        { x: bx + 22, y: by + 22 },
        bw - 44,
        bh - 44,
        (bh - 42) / 2,
        2.2
      );

      drawOval(ctx, COLORS.OncologyViolet, { x: bx + bw * 0.18, y: by + bh * 0.3 }, bw * 0.32, bh * 0.4, 2.8);

      const atpCenter = { x: bx + bw * 0.72, y: by + bh - 22 };
      drawCircle(ctx, hexToRgba(COLORS.ElectricCyan, 0.28), 11, atpCenter);
      drawCircle(ctx, outcome > 0.4 ? COLORS.CrimsonAlert : COLORS.ElectricCyan, 11, atpCenter, 2.4);

      const burstCenter = { x: bx + bw * 0.66, y: by + bh * 0.47 };
      const burstScale = clamp((progress - 0.25) / 0.75, 0, 1);
      drawCircle(ctx, hexToRgba(COLORS.CrimsonAlert, 0.25 + 0.45 * burstScale), 11 + 15 * burstScale, burstCenter);
      drawCircle(ctx, COLORS.AmberEnzyme, 7.5, burstCenter);

      drawMicroLabel(ctx, w, h, 'Mycobacterium tuberculosis (BAAR): Ác. Micólicos + Cord Factor', { x: bx, y: by - 25 }, mTbGreen);
      if (!profile.generativeSpec) {
        drawMicroLabel(ctx, w, h, `${profile.targetLabel} → ${profile.reactantLabel}`, { x: bx, y: by + bh + 11 }, COLORS.AmberEnzyme);
      }
      drawMicrobeMechanismOverlay(ctx, profile, w, h, minD, progress, outcome, TargetCellType.BACTERIA, drugName, molecularFormula);
      drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: bx + bw * 0.5, y: by + bh * 0.5 }, COLORS.BioEmerald, outcome);
      break;
    }

    case BacteriaSubtype.HELICOBACTER_PYLORI: {
      const cx = w * 0.56;
      const cy = h * 0.52;
      const rx = minD * 0.28;
      const ry = minD * 0.14;

      drawCircle(ctx, hexToRgba(COLORS.AmberEnzyme, 0.18 * (1 - 0.7 * outcome)), rx * 1.15, { x: cx, y: cy });
      const buildBody = (c: CanvasRenderingContext2D) => {
        c.moveTo(cx - rx, cy);
        c.bezierCurveTo(cx - rx * 0.35, cy - ry * 1.4, cx + rx * 0.35, cy + ry * 0.8, cx + rx, cy - ry * 0.2);
        c.bezierCurveTo(cx + rx * 0.85, cy + ry * 1.1, cx - rx * 0.25, cy + ry * 1.4, cx - rx, cy);
        c.closePath();
      };
      fillPath(ctx, buildBody, hexToRgba(COLORS.CrimsonAlert, 0.18 * (1 - 0.4 * outcome)));
      strokePath(ctx, buildBody, outcome > 0.5 ? COLORS.BioEmerald : COLORS.CrimsonAlert, 3.6, { join: 'round' });

      for (let f = -1; f <= 2; f++) {
        const sx = cx - rx;
        const sy = cy + f * 4;
        const wave = Math.sin(progress * 6 * Math.PI + f) * 8 * (1 - outcome);
        strokePath(
          ctx,
          (c) => {
            c.moveTo(sx, sy);
            c.bezierCurveTo(sx - 24, sy - 10 + wave, sx - 46, sy + 12 - wave, sx - 68, sy + f * 6);
          },
          hexToRgba(COLORS.ElectricCyan, 1 - 0.35 * outcome),
          2.2,
          { cap: 'round' }
        );
      }

      drawMicroLabel(ctx, w, h, 'Helicobacter pylori: Bacilo Espiralado + Flagelos + Urease (NH₃)', { x: w * 0.18, y: cy - ry * 2.1 }, COLORS.CrimsonAlert);
      if (!profile.generativeSpec) {
        drawMicroLabel(ctx, w, h, `${profile.targetLabel} • ${profile.reactantLabel}`, { x: w * 0.2, y: cy + ry * 1.8 }, COLORS.AmberEnzyme);
      }
      drawMicrobeMechanismOverlay(ctx, profile, w, h, minD, progress, outcome, TargetCellType.BACTERIA, drugName, molecularFormula);
      drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: cx, y: cy }, COLORS.BioEmerald, outcome);
      break;
    }

    case BacteriaSubtype.CLOSTRIDIOIDES_DIFFICILE: {
      const bx = w * 0.24;
      const by = h * 0.33;
      const bw = w * 0.6;
      const bh = h * 0.38;

      drawRoundRect(ctx, hexToRgba(COLORS.OncologyViolet, 0.14 * (1 - 0.4 * outcome)), { x: bx, y: by }, bw, bh, bh / 2);
      drawRoundRect(
        ctx,
        hexToRgba(COLORS.OncologyViolet, 1 - 0.35 * outcome),
        { x: bx, y: by },
        bw,
        bh,
        bh / 2,
        6,
        outcome > 0.25 ? [18, 9 * outcome] : undefined
      );

      const sporeCenter = { x: bx + bw - bh * 0.45, y: by + bh * 0.5 };
      drawOval(ctx, hexToRgba(COLORS.AmberEnzyme, 0.25 * (1 - 0.4 * outcome)), { x: sporeCenter.x - 18, y: sporeCenter.y - 14 }, 36, 28);
      drawOval(ctx, COLORS.AmberEnzyme, { x: sporeCenter.x - 18, y: sporeCenter.y - 14 }, 36, 28, 2.6);
      drawCircle(ctx, hexToRgba(COLORS.CrimsonAlert, 0.65 * (1 - outcome)), 6, { x: bx + bw * 0.28, y: by + bh * 0.36 });

      drawMicroLabel(ctx, w, h, 'Clostridioides difficile: Anaeróbio + Endósporo + Toxinas TcdA/B', { x: bx, y: by - 22 }, COLORS.OncologyViolet);
      if (!profile.generativeSpec) {
        drawMicroLabel(ctx, w, h, `${profile.targetLabel} • ${profile.reactantLabel}`, { x: bx, y: by + bh + 6 }, COLORS.AmberEnzyme);
      }
      drawMicrobeMechanismOverlay(ctx, profile, w, h, minD, progress, outcome, TargetCellType.BACTERIA, drugName, molecularFormula);
      drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: bx + bw * 0.5, y: by + bh * 0.5 }, COLORS.BioEmerald, outcome);
      break;
    }

    case BacteriaSubtype.TREPONEMA_PALLIDUM: {
      const startX = w * 0.22;
      const endX = w * 0.86;
      const midY = h * 0.52;
      const buildSpiral = (c: CanvasRenderingContext2D) => {
        c.moveTo(startX, midY);
        const steps = 40;
        for (let i = 1; i <= steps; i++) {
          const t = i / steps;
          const x = startX + (endX - startX) * t;
          const y = midY + Math.sin(t * 7 * Math.PI) * minD * 0.11 * (1 - 0.25 * outcome);
          c.lineTo(x, y);
        }
      };
      strokePath(ctx, buildSpiral, hexToRgba(COLORS.ElectricCyan, 1 - 0.35 * outcome), 9, {
        cap: 'round',
        join: 'round',
        dash: outcome > 0.35 ? [18, 10 * outcome] : undefined,
      });
      strokePath(ctx, buildSpiral, hexToRgba(COLORS.NeuralIndigo, 0.7), 2.4, { cap: 'round' });

      drawMicroLabel(ctx, w, h, 'Treponema pallidum: Espiroqueta Helicoidal + Endoflagelos', { x: startX, y: h * 0.24 }, COLORS.ElectricCyan);
      if (!profile.generativeSpec) {
        drawMicroLabel(ctx, w, h, `${profile.targetLabel} • ${profile.reactantLabel}`, { x: startX, y: h * 0.78 }, COLORS.BioEmerald);
      }
      drawMicrobeMechanismOverlay(ctx, profile, w, h, minD, progress, outcome, TargetCellType.BACTERIA, drugName, molecularFormula);
      drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: (startX + endX) * 0.5, y: midY }, COLORS.BioEmerald, outcome);
      break;
    }

    case BacteriaSubtype.PSEUDOMONAS_AERUGINOSA: {
      const bx = w * 0.25;
      const by = h * 0.32;
      const bw = w * 0.58;
      const bh = h * 0.38;
      drawRoundRect(ctx, hexToRgba(COLORS.BioEmerald, 0.12 * (1 - 0.5 * outcome)), { x: bx - 12, y: by - 12 }, bw + 24, bh + 24, bh * 0.7);
      drawRoundRect(ctx, 'rgba(16, 185, 129, 0.20)', { x: bx, y: by }, bw, bh, bh / 2);
      drawRoundRect(ctx, outcome > 0.5 ? COLORS.CrimsonAlert : COLORS.ElectricCyan, { x: bx, y: by }, bw, bh, bh / 2, 4);

      strokePath(
        ctx,
        (c) => {
          c.moveTo(bx + bw, by + bh * 0.5);
          c.bezierCurveTo(bx + bw + 26, by + bh * 0.2, bx + bw + 44, by + bh * 0.8, bx + bw + 66, by + bh * 0.45);
        },
        COLORS.AmberEnzyme,
        2.6,
        { cap: 'round' }
      );
      drawTransporterGate(ctx, w, h, { x: bx + bw * 0.3, y: by }, 'OprD', COLORS.ElectricCyan);
      drawTransporterGate(ctx, w, h, { x: bx + bw * 0.7, y: by + bh }, 'MexAB', COLORS.AmberEnzyme, outcome > 0.4);

      drawMicroLabel(ctx, w, h, 'Pseudomonas aeruginosa: Biofilme Alginato + Porina OprD + Flagelo', { x: bx - 8, y: by - 28 }, COLORS.ElectricCyan);
      drawMicrobeMechanismOverlay(ctx, profile, w, h, minD, progress, outcome, TargetCellType.BACTERIA, drugName, molecularFormula);
      drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: bx + bw * 0.5, y: by + bh * 0.5 }, COLORS.BioEmerald, outcome);
      break;
    }

    case BacteriaSubtype.MYCOPLASMA_ATIPICA: {
      const cx = w * 0.56;
      const cy = h * 0.52;
      const r = minD * 0.26;
      const buildPleo = (c: CanvasRenderingContext2D) => {
        c.moveTo(cx - r * 1.15, cy);
        c.bezierCurveTo(cx - r * 0.9, cy - r * 0.9, cx + r * 0.2, cy - r * 1.05, cx + r, cy - r * 0.35);
        c.bezierCurveTo(cx + r * 1.25, cy + r * 0.5, cx + r * 0.1, cy + r * 1.05, cx - r * 0.95, cy + r * 0.65);
        c.closePath();
      };
      fillPath(ctx, buildPleo, hexToRgba(COLORS.AmberEnzyme, 0.14));
      strokePath(ctx, buildPleo, COLORS.AmberEnzyme, 2.5, { dash: [10, 5] });
      drawMicroLabel(ctx, w, h, 'Atípica (Mycoplasma): SEM Parede Peptidoglicano (Esterois)', { x: w * 0.2, y: cy - r * 1.25 }, COLORS.AmberEnzyme);
      drawMicrobeMechanismOverlay(ctx, profile, w, h, minD, progress, outcome, TargetCellType.BACTERIA, drugName, molecularFormula);
      drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: cx, y: cy }, COLORS.BioEmerald, outcome);
      break;
    }
  }
}

export function drawProtozoaGiardia(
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
  const cx = w * 0.56;
  const cy = h * 0.49;
  const rx = minD * 0.24;
  const ry = minD * 0.31;

  const buildPear = (c: CanvasRenderingContext2D) => {
    c.moveTo(cx, cy - ry);
    c.bezierCurveTo(cx + rx * 1.25, cy - ry * 0.95, cx + rx * 1.1, cy + ry * 0.25, cx, cy + ry);
    c.bezierCurveTo(cx - rx * 1.1, cy + ry * 0.25, cx - rx * 1.25, cy - ry * 0.95, cx, cy - ry);
    c.closePath();
  };
  fillPath(ctx, buildPear, hexToRgba(COLORS.ElectricCyan, 0.14 * (1 - 0.45 * outcome)));
  strokePath(ctx, buildPear, outcome > 0.5 ? COLORS.CrimsonAlert : COLORS.ElectricCyan, 3.2, {
    dash: outcome > 0.3 ? [18, 9 * outcome] : undefined,
  });

  drawOval(
    ctx,
    hexToRgba(COLORS.AmberEnzyme, 0.55),
    { x: cx - rx * 0.66, y: cy - ry * 0.72 },
    rx * 1.32,
    ry * 0.62,
    2,
    [5, 4]
  );
  drawCircle(ctx, hexToRgba(COLORS.NeuralIndigo, 0.4), minD * 0.055, { x: cx - rx * 0.32, y: cy - ry * 0.4 });
  drawCircle(ctx, COLORS.NeuralIndigo, minD * 0.055, { x: cx - rx * 0.32, y: cy - ry * 0.4 }, 2);
  drawCircle(ctx, hexToRgba(COLORS.NeuralIndigo, 0.4), minD * 0.055, { x: cx + rx * 0.32, y: cy - ry * 0.4 });
  drawCircle(ctx, COLORS.NeuralIndigo, minD * 0.055, { x: cx + rx * 0.32, y: cy - ry * 0.4 }, 2);

  const sway = Math.sin(progress * 6 * Math.PI) * 7 * (1 - outcome);
  for (const side of [-1, 1]) {
    drawLine(ctx, COLORS.BioEmerald, { x: cx + side * rx * 0.7, y: cy - ry * 0.3 }, { x: cx + side * rx * 1.35, y: cy - ry * 0.5 + sway }, 2);
    drawLine(ctx, COLORS.BioEmerald, { x: cx + side * rx * 0.55, y: cy + ry * 0.3 }, { x: cx + side * rx * 1.2, y: cy + ry * 0.55 - sway }, 2);
  }
  drawLine(ctx, COLORS.BioEmerald, { x: cx - 4, y: cy + ry }, { x: cx - 12, y: cy + ry + 26 + sway }, 2);
  drawLine(ctx, COLORS.BioEmerald, { x: cx + 4, y: cy + ry }, { x: cx + 12, y: cy + ry + 26 - sway }, 2);

  drawMicroLabel(ctx, w, h, 'Giardia lamblia: 2 Núcleos + Disco Suctorial + 8 Flagelos', { x: w * 0.2, y: cy - ry - 20 }, COLORS.ElectricCyan);
  drawMicrobeMechanismOverlay(ctx, profile, w, h, minD, progress, outcome, TargetCellType.PROTOZOARIO, drugName, molecularFormula);
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: cx, y: cy + 8 }, COLORS.BioEmerald, outcome);
}

export function drawProtozoaKinetoplastOrApicoplast(
  ctx: CanvasRenderingContext2D,
  subtype: ProtozoaSubtype,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName = '',
  molecularFormula = ''
) {
  const cx = w * 0.56;
  const cy = h * 0.52;
  const rx = minD * 0.34;
  const ry = minD * 0.14;

  const buildBody = (c: CanvasRenderingContext2D) => {
    c.moveTo(cx - rx, cy + 8);
    c.bezierCurveTo(cx - rx * 0.3, cy - ry * 1.6, cx + rx * 0.4, cy - ry * 1.1, cx + rx, cy - 6);
    c.bezierCurveTo(cx + rx * 0.4, cy + ry * 1.3, cx - rx * 0.3, cy + ry * 1.4, cx - rx, cy + 8);
    c.closePath();
  };
  fillPath(ctx, buildBody, hexToRgba(COLORS.AmberEnzyme, 0.15 * (1 - 0.4 * outcome)));
  strokePath(ctx, buildBody, outcome > 0.5 ? COLORS.CrimsonAlert : COLORS.AmberEnzyme, 3);
  drawCircle(ctx, hexToRgba(COLORS.NeuralIndigo, 0.4), minD * 0.06, { x: cx, y: cy });

  if (subtype === ProtozoaSubtype.LEISHMANIA_TRYPANOSOMA) {
    drawOval(ctx, COLORS.CrimsonAlert, { x: cx - rx * 0.65, y: cy - 4 }, 14, 9);
    strokePath(
      ctx,
      (c) => {
        c.moveTo(cx - rx * 0.55, cy);
        c.bezierCurveTo(cx - rx * 0.1, cy - ry * 1.9, cx + rx * 0.4, cy - ry * 1.4, cx + rx * 1.18, cy - ry);
      },
      COLORS.ElectricCyan,
      2.2
    );
    drawMicroLabel(ctx, w, h, 'Trypanosoma / Leishmania: Cinetoplasto (kDNA) + Membrana Ondulante', { x: w * 0.18, y: cy - ry * 2.1 }, COLORS.AmberEnzyme);
  } else {
    drawCircle(ctx, COLORS.BioEmerald, 7, { x: cx - rx * 0.85, y: cy + 4 });
    drawMicroLabel(ctx, w, h, 'Toxoplasma gondii: Taquizoíto + Conoide Apical + DHFR', { x: w * 0.18, y: cy - ry * 2.1 }, COLORS.OncologyViolet);
  }

  drawMicrobeMechanismOverlay(ctx, profile, w, h, minD, progress, outcome, TargetCellType.PROTOZOARIO, drugName, molecularFormula);
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: cx, y: cy + ry * 1.5 }, COLORS.BioEmerald, outcome);
}

export function drawFungoBySubtype(
  ctx: CanvasRenderingContext2D,
  subtype: FungusSubtype,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  drugName = '',
  molecularFormula = ''
) {
  switch (subtype) {
    case FungusSubtype.LEVEDURA: {
      const cx = w * 0.5;
      const cy = h * 0.54;
      const rx = minD * 0.28;
      const ry = minD * 0.23;

      drawOval(ctx, hexToRgba(COLORS.AmberEnzyme, 0.16 * (1 - 0.45 * outcome)), { x: cx - rx, y: cy - ry }, rx * 2, ry * 2);
      drawOval(
        ctx,
        hexToRgba(COLORS.AmberEnzyme, 1 - 0.35 * outcome),
        { x: cx - rx, y: cy - ry },
        rx * 2,
        ry * 2,
        7.5,
        outcome > 0.25 ? [22, 10 * outcome] : undefined
      );

      const budX = cx + rx * 0.98;
      const budY = cy - ry * 0.48;
      const budR = minD * 0.12 * (1 - 0.2 * outcome);
      drawCircle(ctx, hexToRgba(COLORS.AmberEnzyme, 0.16), budR, { x: budX, y: budY });
      drawCircle(ctx, COLORS.AmberEnzyme, budR, { x: budX, y: budY }, 5.5);
      drawCircle(ctx, COLORS.BioEmerald, budR * 0.78, { x: budX, y: budY }, 2);

      drawOval(ctx, COLORS.BioEmerald, { x: cx - rx * 0.83, y: cy - ry * 0.83 }, rx * 1.66, ry * 1.66, 2.8, [9, 5]);
      drawCircle(ctx, hexToRgba(COLORS.NeuralIndigo, 0.35), minD * 0.09, { x: cx - 10, y: cy });
      drawCircle(ctx, COLORS.NeuralIndigo, minD * 0.09, { x: cx - 10, y: cy }, 2.5);

      const porePos = { x: cx - rx * 0.83, y: cy };
      drawCircle(ctx, COLORS.CrimsonAlert, 7 + 5 * progress, porePos);
      if (outcome > 0.1) {
        for (let k = 0; k <= 2; k++) {
          const dx = -18 * (k + 1) * outcome;
          const dy = (k - 1) * 14 * outcome;
          drawCircle(ctx, hexToRgba(COLORS.AmberEnzyme, outcome), 4.5, { x: porePos.x + dx, y: porePos.y + dy });
        }
      }

      drawMicroLabel(ctx, w, h, 'Levedura: Parede 1,3-β-Glucana + Brotamento', { x: cx - rx, y: cy - ry - 22 }, COLORS.AmberEnzyme);
      if (!profile.generativeSpec) {
        drawMicroLabel(ctx, w, h, `${profile.targetLabel} • ${profile.reactantLabel}`, { x: cx - rx, y: cy + ry + 6 }, COLORS.BioEmerald);
      }
      drawMicrobeMechanismOverlay(ctx, profile, w, h, minD, progress, outcome, TargetCellType.FUNGO, drugName, molecularFormula);
      drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: cx, y: cy }, COLORS.BioEmerald, outcome);
      break;
    }

    case FungusSubtype.FILAMENTOSO: {
      const startX = w * 0.18;
      const endX = w * 0.84;
      const midY = h * 0.56;
      const halfH = minD * 0.11;

      const buildHypha = (c: CanvasRenderingContext2D) => {
        c.moveTo(startX, midY - halfH);
        c.lineTo(endX - halfH, midY - halfH);
        c.bezierCurveTo(endX + 10, midY - halfH, endX + 10, midY + halfH, endX - halfH, midY + halfH);
        c.lineTo(startX, midY + halfH);
        c.closePath();
      };
      fillPath(ctx, buildHypha, hexToRgba(COLORS.AmberEnzyme, 0.16 * (1 - 0.5 * outcome)));
      strokePath(ctx, buildHypha, hexToRgba(COLORS.AmberEnzyme, 1 - 0.35 * outcome), 5.5, {
        join: 'round',
        dash: outcome > 0.25 ? [20, 10 * outcome] : undefined,
      });

      const buildBranch = (c: CanvasRenderingContext2D) => {
        c.moveTo(w * 0.45, midY - halfH);
        c.bezierCurveTo(w * 0.48, midY - halfH * 2.2, w * 0.56, midY - halfH * 2.6, w * 0.65, midY - halfH * 2.4);
        c.bezierCurveTo(w * 0.67, midY - halfH * 1.9, w * 0.57, midY - halfH * 1.7, w * 0.53, midY - halfH);
      };
      fillPath(ctx, buildBranch, hexToRgba(COLORS.AmberEnzyme, 0.14));
      strokePath(ctx, buildBranch, hexToRgba(COLORS.AmberEnzyme, 1 - 0.4 * outcome), 4.5, { cap: 'round' });

      drawLine(ctx, COLORS.BioEmerald, { x: startX + 10, y: midY - halfH + 8 }, { x: endX - halfH, y: midY - halfH + 8 }, 2.2, 'butt', [8, 5]);
      drawLine(ctx, COLORS.BioEmerald, { x: startX + 10, y: midY + halfH - 8 }, { x: endX - halfH, y: midY + halfH - 8 }, 2.2, 'butt', [8, 5]);

      [w * 0.34, w * 0.52, w * 0.7].forEach((sx, idx) => {
        drawLine(ctx, COLORS.AmberEnzyme, { x: sx, y: midY - halfH }, { x: sx, y: midY - 6 }, 3);
        drawLine(ctx, COLORS.AmberEnzyme, { x: sx, y: midY + 6 }, { x: sx, y: midY + halfH }, 3);
        drawCircle(ctx, hexToRgba(COLORS.NeuralIndigo, 0.75 * (1 - 0.4 * outcome)), 8, { x: sx - w * 0.08, y: midY });
        if (idx === 1) {
          drawCircle(ctx, hexToRgba(COLORS.NeuralIndigo, 0.75 * (1 - 0.4 * outcome)), 7, { x: sx + w * 0.08, y: midY - 4 });
        }
      });

      const tipPos = { x: endX - 12, y: midY };
      drawCircle(ctx, hexToRgba(COLORS.CrimsonAlert, (1 - 0.65 * outcome) * 0.75), 14 * (1 - 0.45 * outcome), tipPos);
      drawCircle(ctx, outcome > 0.5 ? COLORS.BioEmerald : COLORS.ElectricCyan, 6, tipPos);

      drawMicroLabel(ctx, w, h, 'Hifa Septada Ramificada (Quitina / Glucana / CYP51)', { x: startX, y: midY - halfH * 2.9 }, COLORS.AmberEnzyme);
      if (!profile.generativeSpec) {
        drawMicroLabel(ctx, w, h, `${profile.targetLabel} • ${profile.reactantLabel}`, { x: startX, y: midY + halfH + 10 }, COLORS.ElectricCyan);
      }
      drawMicrobeMechanismOverlay(ctx, profile, w, h, minD, progress, outcome, TargetCellType.FUNGO, drugName, molecularFormula);
      drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: (startX + endX) * 0.5, y: midY }, COLORS.BioEmerald, outcome);
      break;
    }

    case FungusSubtype.DIMORFICO_DERMATOFITO: {
      const startX = w * 0.22;
      const endX = w * 0.84;
      const midY = h * 0.53;
      const halfH = minD * 0.1;
      drawRoundRect(ctx, hexToRgba(COLORS.AmberEnzyme, 0.15), { x: startX, y: midY - halfH }, endX - startX, halfH * 2, halfH);
      drawRoundRect(ctx, COLORS.AmberEnzyme, { x: startX, y: midY - halfH }, endX - startX, halfH * 2, halfH, 3.6);
      for (let i = 0; i <= 3; i++) {
        drawCircle(ctx, hexToRgba(COLORS.CrimsonAlert, 0.25 + 0.65 * progress), 5 + 7 * outcome, { x: startX + 36 + i * 48, y: midY });
      }
      drawMicroLabel(ctx, w, h, 'Dermatófito (Trichophyton): Queratina + Acúmulo Esqualeno', { x: startX, y: midY - halfH - 22 }, COLORS.AmberEnzyme);
      drawMicrobeMechanismOverlay(ctx, profile, w, h, minD, progress, outcome, TargetCellType.FUNGO, drugName, molecularFormula);
      drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: (startX + endX) * 0.5, y: midY + halfH + 18 }, COLORS.BioEmerald, outcome);
      break;
    }
  }
}

export function drawHelmintoPlatelminto(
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
  const cx = w * 0.56;
  const cy = h * 0.53;
  const rx = minD * 0.34;
  const ry = minD * 0.2;

  drawOval(ctx, hexToRgba(COLORS.OncologyViolet, 0.16), { x: cx - rx, y: cy - ry }, rx * 2, ry * 2);
  drawOval(ctx, outcome > 0.4 ? COLORS.CrimsonAlert : COLORS.OncologyViolet, { x: cx - rx, y: cy - ry }, rx * 2, ry * 2, 3.6);
  drawCircle(ctx, COLORS.AmberEnzyme, 11, { x: cx - rx * 0.8, y: cy }, 2.8);
  drawCircle(ctx, COLORS.AmberEnzyme, 13, { x: cx - rx * 0.32, y: cy - ry * 0.25 }, 2.8);

  drawMicroLabel(ctx, w, h, 'Platelminto (Schistosoma/Taenia): Ventosas + Tegumento Ca²⁺', { x: cx - rx, y: cy - ry - 22 }, COLORS.OncologyViolet);
  drawMicrobeMechanismOverlay(ctx, profile, w, h, minD, progress, outcome, TargetCellType.HELMINTO, drugName, molecularFormula);
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: cx, y: cy + ry + 14 }, COLORS.BioEmerald, outcome);
}

export function drawRealisticHelminto(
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
  const motility = clamp(1 - outcome, 0, 1);
  const sway = Math.sin(progress * 4 * Math.PI) * 11 * motility;
  const head = { x: w * 0.2, y: h * 0.54 - sway * 0.4 };
  const mid1 = { x: w * 0.38, y: h * 0.36 + sway * 0.6 };
  const mid2 = { x: w * 0.62, y: h * 0.68 - sway * 0.6 };
  const tail = { x: w * 0.84, y: h * 0.44 + sway * 0.4 };

  const buildContour = (c: CanvasRenderingContext2D) => {
    c.moveTo(head.x - 10, head.y);
    c.bezierCurveTo(head.x + 8, head.y - 26, mid1.x - 20, mid1.y - 32, mid1.x + 18, mid1.y - 28);
    c.bezierCurveTo(w * 0.52, h * 0.32, mid2.x - 30, mid2.y - 34, mid2.x + 18, mid2.y - 26);
    c.bezierCurveTo(w * 0.74, h * 0.66, tail.x - 28, tail.y + 8, tail.x + 10, tail.y);
    c.bezierCurveTo(tail.x - 26, tail.y + 26, mid2.x + 28, mid2.y + 28, mid2.x - 10, mid2.y + 26);
    c.bezierCurveTo(w * 0.48, h * 0.68, mid1.x + 22, mid1.y + 26, mid1.x - 12, mid1.y + 22);
    c.bezierCurveTo(head.x + 12, head.y + 22, head.x - 4, head.y + 12, head.x - 10, head.y);
    c.closePath();
  };
  fillPath(ctx, buildContour, hexToRgba(COLORS.BioEmerald, 0.2 * (1 - 0.35 * outcome)));
  strokePath(ctx, buildContour, hexToRgba(COLORS.BioEmerald, 1 - 0.25 * outcome), 3.6, { join: 'round' });

  const spineSamples = 14;
  for (let i = 1; i < spineSamples; i++) {
    const t = i / spineSamples;
    const omt = 1 - t;
    const sx = omt * omt * omt * head.x + 3 * omt * omt * t * mid1.x + 3 * omt * t * t * mid2.x + t * t * t * tail.x;
    const sy = omt * omt * omt * head.y + 3 * omt * omt * t * mid1.y + 3 * omt * t * t * mid2.y + t * t * t * tail.y;
    const ringHalfH = clamp(1 - Math.abs(t - 0.45) * 1.15, 0.28, 1) * 24;
    drawLine(ctx, hexToRgba(COLORS.BioEmerald, 0.38), { x: sx - 3, y: sy - ringHalfH }, { x: sx + 3, y: sy + ringHalfH }, 1.6, 'round');
  }

  strokePath(
    ctx,
    (c) => {
      c.moveTo(head.x - 6, head.y);
      c.bezierCurveTo(mid1.x, mid1.y, mid2.x, mid2.y, tail.x - 10, tail.y + 4);
    },
    hexToRgba(COLORS.AmberEnzyme, 0.85 * (1 - 0.45 * outcome)),
    5.5,
    { cap: 'round' }
  );
  strokePath(
    ctx,
    (c) => {
      c.moveTo(head.x + 14, head.y + 9);
      c.bezierCurveTo(mid1.x, mid1.y + 12, mid2.x, mid2.y + 12, tail.x - 18, tail.y + 10);
    },
    COLORS.OncologyViolet,
    2.4,
    { dash: [6, 4] }
  );

  drawOval(ctx, COLORS.ElectricCyan, { x: head.x + 12, y: head.y - 12 }, 14, 24, 2.5);
  drawCircle(ctx, COLORS.CrimsonAlert, 4.5, { x: head.x - 8, y: head.y });

  const bundleCenters = [
    { x: w * 0.42, y: h * 0.44 + sway * 0.3 },
    { x: w * 0.58, y: h * 0.58 - sway * 0.3 },
  ];
  for (const bc of bundleCenters) {
    for (let k = -1; k <= 1; k++) {
      drawLine(
        ctx,
        outcome > 0.4 ? hexToRgba(COLORS.CrimsonAlert, 0.75) : COLORS.ElectricCyan,
        { x: bc.x - 14, y: bc.y + k * 5 - 4 },
        { x: bc.x + 14 * (1 - 0.55 * outcome), y: bc.y + k * 5 + 4 },
        2.2,
        'round'
      );
    }
  }

  drawMicroLabel(ctx, w, h, 'Cutícula Anelada • Anel Nervoso & Microtúbulos β-Tubulina', { x: w * 0.16, y: h * 0.16 }, COLORS.ElectricCyan);
  if (!profile.generativeSpec) {
    drawMicroLabel(ctx, w, h, `${profile.targetLabel} • ${profile.reactantLabel}`, { x: w * 0.18, y: h * 0.82 }, COLORS.AmberEnzyme);
  }
  drawMicrobeMechanismOverlay(ctx, profile, w, h, minD, progress, outcome, TargetCellType.HELMINTO, drugName, molecularFormula);
  drawOutcomeBanner(ctx, w, h, profile.outcomeBanner, { x: w * 0.54, y: h * 0.52 }, COLORS.BioEmerald, outcome);
}
