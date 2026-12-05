import { COLORS, type MechanismVisualProfile } from '../../data/mechanismProfiles';
import {
  clamp,
  drawAntibodyShape,
  drawBlockX,
  drawCircle,
  drawEnzymePocket,
  drawIonChannel,
  drawLigandOrb,
  drawLine,
  drawOval,
  drawPentamerRing,
  drawReceptorCup,
  drawSceneArrow,
  drawSceneLabel,
  drawTransporterGate,
  lerpOffset,
} from '../canvas/drawingPrimitives';

export function drawExclusiveNeuronScene(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  progress: number,
  outcome: number
) {
  const s1 = clamp(progress / 0.34, 0, 1);
  const s2 = clamp((progress - 0.3) / 0.42, 0, 1);
  const preCenter = { x: w * 0.42, y: h * 0.34 };
  const postY = h * 0.61;

  switch (profile.drugId) {
    case 'levodopa': {
      const lat1 = { x: w * 0.28, y: h * 0.3 };
      const aadc = { x: w * 0.41, y: h * 0.3 };
      const vmat = { x: w * 0.48, y: h * 0.43 };
      const d1 = { x: w * 0.45, y: postY };
      const d2 = { x: w * 0.67, y: postY };

      drawTransporterGate(ctx, w, h, lat1, 'LAT1 (BHE)', COLORS.ElectricCyan);
      drawEnzymePocket(ctx, w, h, aadc, 'AADC (PLP)', COLORS.AmberEnzyme);
      drawTransporterGate(ctx, w, h, vmat, 'VMAT2', COLORS.BioEmerald);
      drawReceptorCup(ctx, w, h, d1, 'Receptor D1', COLORS.NeuralIndigo, COLORS.BioEmerald, outcome, 'Gs → ↑AMPc');
      drawReceptorCup(ctx, w, h, d2, 'Receptor D2', COLORS.ElectricCyan, COLORS.BioEmerald, outcome, 'Gi → Motor');

      const ldopaPos = lerpOffset({ x: w * 0.16, y: h * 0.3 }, aadc, s1);
      if (s2 < 0.2) drawLigandOrb(ctx, w, h, ldopaPos, 'L-DOPA', COLORS.ElectricCyan, 6);
      if (s2 > 0.05) {
        drawLigandOrb(ctx, w, h, lerpOffset(aadc, vmat, clamp(s2 * 1.4, 0, 1)), 'DA', COLORS.BioEmerald, 6);
      }
      const cleftProgress = clamp((progress - 0.5) / 0.45, 0, 1);
      if (cleftProgress > 0) {
        drawLigandOrb(ctx, w, h, lerpOffset(vmat, { x: d1.x, y: d1.y - 11 }, cleftProgress), 'DA', COLORS.BioEmerald, 6.2);
        drawLigandOrb(ctx, w, h, lerpOffset(vmat, { x: d2.x, y: d2.y - 11 }, cleftProgress), 'DA', COLORS.BioEmerald, 6.2);
      }
      break;
    }

    case 'selegilina': {
      const mito = { x: w * 0.36, y: h * 0.28 };
      const maob = { x: w * 0.47, y: h * 0.33 };
      const d1 = { x: w * 0.46, y: postY };
      const d2 = { x: w * 0.67, y: postY };
      drawOval(ctx, 'rgba(245, 158, 11, 0.22)', { x: mito.x - 24, y: mito.y - 12 }, 48, 24);
      drawEnzymePocket(ctx, w, h, maob, 'MAO-B (FAD)', COLORS.AmberEnzyme, true, progress);
      drawReceptorCup(ctx, w, h, d1, 'D1', COLORS.NeuralIndigo, COLORS.BioEmerald, outcome, '↑DA Sináptica');
      drawReceptorCup(ctx, w, h, d2, 'D2', COLORS.ElectricCyan, COLORS.BioEmerald, outcome, 'Prolongada');
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.2, y: h * 0.34 }, maob, s1), 'Propargil', COLORS.CrimsonAlert, 5.5);
      if (s2 > 0.2) {
        drawSceneLabel(ctx, w, h, 'Isômero L (Metab. Anfetamínico)', { x: w * 0.2, y: h * 0.19 }, COLORS.AmberEnzyme);
        drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.48, y: h * 0.46 }, { x: d1.x, y: d1.y - 10 }, s2), 'DA', COLORS.BioEmerald, 6);
        drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.54, y: h * 0.46 }, { x: d2.x, y: d2.y - 10 }, s2), 'DA', COLORS.BioEmerald, 6);
      }
      break;
    }

    case 'rasagilina': {
      const maob = { x: w * 0.43, y: h * 0.31 };
      const d1 = { x: w * 0.46, y: postY };
      const d2 = { x: w * 0.67, y: postY };
      drawEnzymePocket(ctx, w, h, maob, 'MAO-B (Covalente)', COLORS.AmberEnzyme, true, progress);
      drawCircle(ctx, `rgba(16, 185, 129, ${(0.26 + 0.35 * outcome).toFixed(3)})`, 14, { x: w * 0.3, y: h * 0.31 });
      drawSceneLabel(ctx, w, h, 'Bcl-2 / BDNF+', { x: w * 0.22, y: h * 0.22 }, COLORS.BioEmerald);
      drawReceptorCup(ctx, w, h, d1, 'D1', COLORS.ElectricCyan, COLORS.BioEmerald, outcome, 'Sem Anfetamina');
      drawReceptorCup(ctx, w, h, d2, 'D2', COLORS.NeuralIndigo, COLORS.BioEmerald, outcome, 'Tônus Estável');
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.18, y: h * 0.31 }, maob, s1), 'Aminoindano', COLORS.ElectricCyan, 5.5);
      if (s2 > 0.15) {
        drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.48, y: h * 0.46 }, { x: d1.x, y: d1.y - 10 }, s2), 'DA', COLORS.BioEmerald, 6);
        drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.55, y: h * 0.46 }, { x: d2.x, y: d2.y - 10 }, s2), 'DA', COLORS.BioEmerald, 6);
      }
      break;
    }

    case 'pramipexol':
    case 'ropinirol':
    case 'rotigotina':
    case 'bromocriptina':
    case 'apomorfina': {
      const rLeft = { x: w * 0.43, y: postY };
      const rMid = { x: w * 0.57, y: postY };
      const rRight = { x: w * 0.72, y: postY };
      const labelSet: [string, string, string] =
        profile.drugId === 'pramipexol'
          ? ['D3 (Alta Afin.)', 'D2 (Gi)', 'Sem AADC Pré']
          : profile.drugId === 'ropinirol'
          ? ['D2 (Gi)', 'D3 Estriatal', 'Não-Ergot']
          : profile.drugId === 'rotigotina'
          ? ['D1 (Gs)', 'D2/D3 (24h)', 'D4/D5 Tônico']
          : profile.drugId === 'bromocriptina'
          ? ['D2 Estriado', 'D2 Hipófise', '↓ Prolactina']
          : ['D1 Resgate', 'D2 (5-15m)', 'Fim do OFF'];

      drawSceneLabel(ctx, w, h, 'Pré-sinapse degenerada (Bypass)', { x: w * 0.28, y: h * 0.26 }, '#94A3B8');
      drawReceptorCup(ctx, w, h, rLeft, labelSet[0], COLORS.ElectricCyan, COLORS.BioEmerald, s2, 'Ativo');
      drawReceptorCup(ctx, w, h, rMid, labelSet[1], COLORS.NeuralIndigo, COLORS.BioEmerald, s2, labelSet[2]);
      if (profile.drugId === 'rotigotina') {
        drawReceptorCup(ctx, w, h, rRight, 'D5/D4', COLORS.AmberEnzyme, COLORS.BioEmerald, outcome, '24h Contínuo');
        drawLine(ctx, 'rgba(16, 185, 129, 0.6)', { x: w * 0.22, y: h * 0.43 }, { x: rMid.x, y: rMid.y - 14 }, 3);
      }
      const startPt = { x: w * 0.24, y: h * 0.44 };
      drawLigandOrb(ctx, w, h, lerpOffset(startPt, { x: rLeft.x, y: rLeft.y - 10 }, progress), profile.drugId.slice(0, 5).toUpperCase(), COLORS.BioEmerald, 6.2);
      drawLigandOrb(ctx, w, h, lerpOffset(startPt, { x: rMid.x, y: rMid.y - 10 }, progress), '', COLORS.ElectricCyan, 5.8);
      break;
    }

    case 'zuranolona': {
      const synGaba = { x: w * 0.45, y: postY };
      const extGaba = { x: w * 0.7, y: postY };
      drawPentamerRing(ctx, synGaba, 19, COLORS.ElectricCyan, COLORS.BioEmerald, outcome);
      drawPentamerRing(ctx, extGaba, 19, COLORS.OncologyViolet, COLORS.BioEmerald, outcome);
      drawSceneLabel(ctx, w, h, 'GABA-A Sináptico (γ2)', { x: synGaba.x - 42, y: synGaba.y - 38 }, COLORS.ElectricCyan);
      drawSceneLabel(ctx, w, h, 'Extrassináptico (δ)', { x: extGaba.x - 36, y: extGaba.y - 38 }, COLORS.OncologyViolet);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.24, y: h * 0.46 }, synGaba, s1), 'ZUR', COLORS.AmberEnzyme, 6);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.24, y: h * 0.46 }, extGaba, s1), 'ZUR', COLORS.AmberEnzyme, 6);
      if (s2 > 0.1) {
        for (let i = 0; i <= 2; i++) {
          const cy = postY + 12 + 26 * ((s2 + i * 0.25) % 1);
          drawCircle(ctx, COLORS.ElectricCyan, 4, { x: synGaba.x + (i - 1) * 8, y: cy });
          drawCircle(ctx, COLORS.BioEmerald, 4, { x: extGaba.x + (i - 1) * 8, y: cy });
        }
        drawSceneLabel(ctx, w, h, 'Influxo Cl⁻ Fásico + Tônico (ΔVm -12mV)', { x: w * 0.34, y: h * 0.78 }, COLORS.BioEmerald);
      }
      break;
    }

    case 'clonazepam':
    case 'diazepam': {
      const gaba = { x: w * 0.55, y: postY };
      drawPentamerRing(ctx, gaba, 23, COLORS.ElectricCyan, COLORS.AmberEnzyme, outcome);
      drawSceneLabel(ctx, w, h, 'GABA-A (Bolso α/γ2 BZD)', { x: gaba.x - 48, y: gaba.y - 40 }, COLORS.ElectricCyan);
      const drugTag = profile.drugId === 'clonazepam' ? 'CLZ' : 'DZP→Nordiaz.';
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.24, y: h * 0.46 }, { x: gaba.x - 14, y: gaba.y - 14 }, s1), drugTag, COLORS.AmberEnzyme, 6);
      if (s2 > 0.1) {
        for (let i = 0; i <= 3; i++) {
          drawCircle(ctx, COLORS.ElectricCyan, 4.2, { x: gaba.x + (i - 1.5) * 7, y: postY + 14 + 22 * ((s2 + i * 0.2) % 1) });
        }
        const note = profile.drugId === 'clonazepam' ? '↑ Frequência Cl⁻ (Anti-Crise)' : 'Status Epiléptico (t½ ~100h)';
        drawSceneLabel(ctx, w, h, note, { x: gaba.x - 52, y: h * 0.78 }, COLORS.BioEmerald);
      }
      break;
    }

    case 'flumazenil': {
      const gaba = { x: w * 0.54, y: postY };
      drawPentamerRing(ctx, gaba, 22, COLORS.ElectricCyan, COLORS.BioEmerald, 1 - outcome * 0.65);
      drawSceneLabel(ctx, w, h, 'GABA-A (Sítio BZD)', { x: gaba.x - 42, y: gaba.y - 40 }, COLORS.ElectricCyan);
      const ejectedBzd = lerpOffset({ x: gaba.x + 12, y: gaba.y - 14 }, { x: gaba.x + 76, y: h * 0.42 }, s2);
      drawLigandOrb(ctx, w, h, ejectedBzd, 'BZD Expulso', COLORS.AmberEnzyme, 6);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.24, y: h * 0.46 }, { x: gaba.x - 12, y: gaba.y - 12 }, s1), 'FLUMAZENIL', COLORS.BioEmerald, 6.2);
      drawSceneLabel(ctx, w, h, 'Cl⁻ Normalizado • Despertar', { x: w * 0.38, y: h * 0.78 }, COLORS.BioEmerald);
      break;
    }

    case 'baclofeno': {
      const gabaBPre = { x: w * 0.45, y: h * 0.45 };
      const girkPost = { x: w * 0.62, y: postY };
      drawReceptorCup(ctx, w, h, gabaBPre, 'GABA-B Pré (Gi)', COLORS.NeuralIndigo, COLORS.BioEmerald, s2, '↓ Ca²⁺ / ↓ Glu');
      drawIonChannel(ctx, w, h, girkPost, 'GIRK K⁺ Pós', COLORS.BioEmerald, outcome);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.22, y: h * 0.46 }, { x: gabaBPre.x, y: gabaBPre.y - 10 }, s1), 'BAC', COLORS.BioEmerald, 6);
      if (s2 > 0.2) {
        drawLigandOrb(ctx, w, h, lerpOffset(girkPost, { x: girkPost.x, y: girkPost.y - 28 }, s2), 'K⁺ Out', COLORS.BioEmerald, 5);
      }
      break;
    }

    case 'gabapentina': {
      const lat1 = { x: w * 0.3, y: h * 0.34 };
      const cavAlpha2 = { x: w * 0.48, y: h * 0.45 };
      const gluPost = { x: w * 0.62, y: postY };
      drawTransporterGate(ctx, w, h, lat1, 'LAT1', COLORS.ElectricCyan);
      drawIonChannel(ctx, w, h, cavAlpha2, 'Cav α2δ', COLORS.AmberEnzyme, 1 - s2, s2 > 0.35);
      drawReceptorCup(ctx, w, h, gluPost, 'AMPA/NMDA (Sem Glu)', '#94A3B8', '#94A3B8', 0);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.16, y: h * 0.34 }, cavAlpha2, s1), 'GBP', COLORS.ElectricCyan, 6);
      drawSceneLabel(ctx, w, h, 'Vesículas Glutamato Retidas', { x: w * 0.3, y: h * 0.22 }, COLORS.AmberEnzyme);
      break;
    }

    case 'donepezila':
    case 'rivastigmina':
    case 'galantamina': {
      const ache = { x: w * 0.5, y: h * 0.47 };
      const m1 = { x: w * 0.44, y: postY };
      const nachr = { x: w * 0.68, y: postY };
      const enzName = profile.drugId === 'rivastigmina' ? 'AChE + BuChE' : 'AChE Sináptica';
      drawEnzymePocket(ctx, w, h, ache, enzName, COLORS.AmberEnzyme, true, progress);
      drawReceptorCup(ctx, w, h, m1, 'Musc. M1', COLORS.ElectricCyan, COLORS.BioEmerald, outcome, '↑ Sinal');
      drawIonChannel(ctx, w, h, nachr, profile.drugId === 'galantamina' ? 'α7-nAChR+' : 'nAChR', COLORS.BioEmerald, outcome);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.24, y: h * 0.47 }, ache, s1), profile.drugId.slice(0, 4).toUpperCase(), COLORS.AmberEnzyme, 6);
      if (s2 > 0.15) {
        drawLigandOrb(ctx, w, h, lerpOffset(preCenter, { x: m1.x, y: m1.y - 11 }, s2), 'ACh', COLORS.BioEmerald, 5.5);
        drawLigandOrb(ctx, w, h, lerpOffset(preCenter, { x: nachr.x, y: nachr.y - 11 }, s2), 'ACh', COLORS.BioEmerald, 5.5);
      }
      break;
    }

    case 'pralidoxima': {
      const ache = { x: w * 0.48, y: h * 0.48 };
      const m1 = { x: w * 0.66, y: postY };
      const rescued = s2 > 0.45;
      drawEnzymePocket(
        ctx,
        w,
        h,
        ache,
        rescued ? 'AChE-Ser-OH VIVA!' : 'AChE-PO(OR)₂',
        rescued ? COLORS.BioEmerald : COLORS.CrimsonAlert,
        !rescued,
        progress
      );
      drawReceptorCup(ctx, w, h, m1, 'M1 / nAChR', COLORS.ElectricCyan, COLORS.BioEmerald, outcome, 'ACh Normal');
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.22, y: h * 0.48 }, ache, s1), '2-PAM =NOH', COLORS.ElectricCyan, 6);
      drawLigandOrb(ctx, w, h, lerpOffset(ache, { x: w * 0.72, y: h * 0.34 }, s2), 'PO(OR)₂-Oxima', COLORS.AmberEnzyme, 5.8);
      break;
    }

    case 'memantina':
    case 'amantadina': {
      const nmda = { x: w * 0.56, y: postY };
      drawIonChannel(ctx, w, h, nmda, 'NMDA (GluN1/2B)', COLORS.OncologyViolet, 1 - 0.65 * s2, s2 > 0.3);
      drawLigandOrb(
        ctx,
        w,
        h,
        lerpOffset({ x: w * 0.24, y: h * 0.46 }, nmda, s1),
        profile.drugId === 'memantina' ? 'MEM (Plug)' : 'AMANT.',
        COLORS.ElectricCyan,
        6
      );
      if (profile.drugId === 'amantadina' && s2 > 0.2) {
        drawReceptorCup(ctx, w, h, { x: w * 0.74, y: postY }, 'D2 (DA↑)', COLORS.BioEmerald, COLORS.BioEmerald, outcome);
      }
      drawSceneLabel(ctx, w, h, 'Ca²⁺ Excitotóxico Contido • LTP Preservado', { x: w * 0.3, y: h * 0.78 }, COLORS.OncologyViolet);
      break;
    }

    case 'sertralina': {
      const sert = { x: w * 0.33, y: h * 0.43 };
      const ht1a = { x: w * 0.48, y: postY };
      const ht2a = { x: w * 0.68, y: postY };
      drawTransporterGate(ctx, w, h, sert, 'SERT', COLORS.ElectricCyan, s1 > 0.4);
      drawReceptorCup(ctx, w, h, ht1a, '5-HT1A', COLORS.BioEmerald, COLORS.BioEmerald, outcome, '↑ Humor');
      drawReceptorCup(ctx, w, h, ht2a, '5-HT2A', COLORS.NeuralIndigo, COLORS.BioEmerald, outcome);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.16, y: h * 0.43 }, sert, s1), 'SER', COLORS.AmberEnzyme, 6);
      if (s2 > 0.15) {
        drawLigandOrb(ctx, w, h, lerpOffset(preCenter, { x: ht1a.x, y: ht1a.y - 11 }, s2), '5-HT', COLORS.BioEmerald, 5.5);
        drawLigandOrb(ctx, w, h, lerpOffset(preCenter, { x: ht2a.x, y: ht2a.y - 11 }, s2), '5-HT', COLORS.BioEmerald, 5.5);
      }
      break;
    }

    case 'tramadol': {
      const sert = { x: w * 0.32, y: h * 0.43 };
      const net = { x: w * 0.48, y: h * 0.45 };
      const mor = { x: w * 0.62, y: postY };
      drawTransporterGate(ctx, w, h, sert, 'SERT', COLORS.ElectricCyan, s2 > 0.25);
      drawTransporterGate(ctx, w, h, net, 'NET', COLORS.AmberEnzyme, s2 > 0.25);
      drawReceptorCup(ctx, w, h, mor, 'MOR (M1 2D6)', COLORS.OncologyViolet, COLORS.BioEmerald, outcome, '↓ Dor');
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.18, y: h * 0.48 }, { x: mor.x, y: mor.y - 10 }, progress), 'M1 + Tramadol', COLORS.OncologyViolet, 6);
      break;
    }

    case 'morfina': {
      const morPre = { x: w * 0.42, y: h * 0.46 };
      const morPost = { x: w * 0.54, y: postY };
      const girk = { x: w * 0.72, y: postY };
      drawReceptorCup(ctx, w, h, morPre, 'MOR Pré (↓Ca²⁺)', COLORS.OncologyViolet, COLORS.BioEmerald, s2, '↓ Subst. P');
      drawReceptorCup(ctx, w, h, morPost, 'MOR Pós (Gi)', COLORS.OncologyViolet, COLORS.BioEmerald, outcome);
      drawIonChannel(ctx, w, h, girk, 'GIRK K⁺ Out', COLORS.BioEmerald, outcome);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.22, y: h * 0.5 }, { x: morPost.x, y: morPost.y - 10 }, s1), 'MORFINA', COLORS.OncologyViolet, 6.2);
      if (s2 > 0.2) drawLigandOrb(ctx, w, h, lerpOffset(girk, { x: girk.x, y: girk.y - 26 }, s2), 'K⁺', COLORS.BioEmerald, 5);
      break;
    }

    case 'naloxona': {
      const mor = { x: w * 0.54, y: postY };
      drawReceptorCup(ctx, w, h, mor, 'Receptor μ-MOR', COLORS.CrimsonAlert, COLORS.BioEmerald, outcome, 'Ventilação ↑');
      const kickedOpioid = lerpOffset({ x: mor.x + 10, y: mor.y - 12 }, { x: w * 0.78, y: h * 0.36 }, s2);
      drawLigandOrb(ctx, w, h, kickedOpioid, 'Opioide Expulso', COLORS.OncologyViolet, 5.8);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.22, y: h * 0.52 }, { x: mor.x, y: mor.y - 10 }, s1), 'NALOXONA', COLORS.CrimsonAlert, 6.5);
      break;
    }

    case 'carbamazepina':
    case 'fenitoina': {
      const nav = { x: w * 0.56, y: postY };
      drawIonChannel(
        ctx,
        w,
        h,
        nav,
        profile.drugId === 'carbamazepina' ? 'Nav1.1/1.2 (Inat.)' : 'Nav (Ordem 0)',
        COLORS.AmberEnzyme,
        1 - s2,
        s2 > 0.3
      );
      drawLigandOrb(
        ctx,
        w,
        h,
        lerpOffset({ x: w * 0.24, y: h * 0.5 }, nav, s1),
        profile.drugId === 'carbamazepina' ? 'CBZ' : 'FEN',
        COLORS.AmberEnzyme,
        6
      );
      drawSceneLabel(ctx, w, h, 'Influxo Na⁺ & Trem de Picos Silenciados', { x: w * 0.3, y: h * 0.78 }, COLORS.CrimsonAlert);
      break;
    }

    case 'interferona_beta': {
      const ifnar = { x: w * 0.45, y: postY };
      drawReceptorCup(ctx, w, h, ifnar, 'IFNAR1/2 (JAK-STAT)', COLORS.ElectricCyan, COLORS.BioEmerald, outcome, '↓ MMP-9 / VLA-4');
      drawLine(ctx, COLORS.BioEmerald, { x: w * 0.26, y: h * 0.5 }, { x: w * 0.84, y: h * 0.5 }, 5, 'round');
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.22, y: h * 0.44 }, { x: ifnar.x, y: ifnar.y - 10 }, s1), 'IFN-β', COLORS.ElectricCyan, 6.2);
      drawSceneLabel(ctx, w, h, 'Barreira Hematoencefálica Selada', { x: w * 0.34, y: h * 0.42 }, COLORS.BioEmerald);
      break;
    }

    case 'acetato_glatiramer': {
      const mhc = { x: w * 0.42, y: h * 0.44 };
      const treg = { x: w * 0.65, y: postY };
      drawReceptorCup(ctx, w, h, mhc, 'MHC-II (APC)', COLORS.NeuralIndigo, COLORS.BioEmerald, s2, 'Th1 → Th2/Treg');
      drawCircle(ctx, `rgba(16, 185, 129, ${(0.28 + 0.4 * outcome).toFixed(3)})`, 18, treg);
      drawSceneLabel(ctx, w, h, 'Treg + BDNF (Mielina Protegida)', { x: treg.x - 56, y: treg.y + 24 }, COLORS.BioEmerald);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.2, y: h * 0.44 }, { x: mhc.x, y: mhc.y - 10 }, s1), 'Copaxone', COLORS.BioEmerald, 6);
      break;
    }

    default: {
      const r = { x: w * 0.54, y: postY };
      drawReceptorCup(
        ctx,
        w,
        h,
        r,
        profile.targetLabel.slice(0, 18),
        profile.accentColor,
        COLORS.BioEmerald,
        outcome,
        profile.reactantLabel.slice(0, 18)
      );
      drawLigandOrb(
        ctx,
        w,
        h,
        lerpOffset({ x: w * 0.24, y: h * 0.48 }, { x: r.x, y: r.y - 10 }, s1),
        profile.drugId.slice(0, 6).toUpperCase(),
        profile.accentColor,
        6
      );
      break;
    }
  }
}

export function drawExclusiveTumorScene(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number
) {
  const s1 = clamp(progress / 0.34, 0, 1);
  const s2 = clamp((progress - 0.3) / 0.42, 0, 1);
  const cx = w * 0.56;
  const cy = h * 0.54;
  const r = minD * 0.31 * (1 - 0.16 * outcome);
  const topMembraneY = cy - r;

  switch (profile.drugId) {
    case 'zongertinibe': {
      drawReceptorCup(ctx, w, h, { x: cx - 26, y: topMembraneY }, 'HER2 (Cys805)', COLORS.ElectricCyan, COLORS.BioEmerald, s2, 'Tioéter S-C');
      drawReceptorCup(ctx, w, h, { x: cx + 34, y: topMembraneY }, 'EGFR (Poupado)', '#94A3B8', '#94A3B8', 0);
      const pocket = { x: cx - 26, y: topMembraneY + 26 };
      drawEnzymePocket(ctx, w, h, pocket, 'Bolsão ATP', COLORS.BioEmerald, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.16, y: cy }, pocket, s1), 'ZONG', COLORS.BioEmerald, 6.2);
      if (s2 > 0.25) drawSceneLabel(ctx, w, h, 'Sem MAPK/PI3K → Apoptose G1', { x: cx - 46, y: cy + r + 10 }, COLORS.BioEmerald);
      break;
    }

    case 'erlotinibe': {
      drawReceptorCup(ctx, w, h, { x: cx, y: topMembraneY }, 'EGFR (HER1)', COLORS.ElectricCyan, COLORS.AmberEnzyme, s2, 'Bloq. ATP Rev.');
      const tk = { x: cx, y: topMembraneY + 26 };
      drawEnzymePocket(ctx, w, h, tk, 'TK EGFR', COLORS.AmberEnzyme, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.18, y: cy }, tk, s1), 'ERLOT.', COLORS.ElectricCyan, 6);
      break;
    }

    case 'imatinibe': {
      const bcrAbl = { x: cx, y: cy - 12 };
      drawEnzymePocket(ctx, w, h, bcrAbl, 'BCR-ABL (t9;22)', COLORS.AmberEnzyme, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.18, y: cy - 12 }, bcrAbl, s1), 'IMATINIBE', COLORS.AmberEnzyme, 6.2);
      if (s2 > 0.25) drawSceneLabel(ctx, w, h, 'Trava DFG-Out • Clone Ph+ ↓', { x: cx - 48, y: cy + 28 }, COLORS.BioEmerald);
      break;
    }

    case 'trastuzumabe': {
      const her2 = { x: cx - 22, y: topMembraneY };
      const nk = { x: w * 0.2 + (cx - r - w * 0.2 - 18) * s2, y: cy - 18 };
      drawReceptorCup(ctx, w, h, her2, 'HER2 (Sub IV)', COLORS.OncologyViolet, COLORS.BioEmerald, s1);
      drawAntibodyShape(ctx, { x: her2.x, y: her2.y - 14 }, COLORS.ElectricCyan, 1.15);
      drawCircle(ctx, 'rgba(16, 185, 129, 0.28)', 20, nk);
      drawCircle(ctx, COLORS.BioEmerald, 20, nk, 2.4);
      drawSceneLabel(ctx, w, h, 'Célula NK (FcγRIIIa)', { x: nk.x - 36, y: nk.y - 34 }, COLORS.BioEmerald);
      if (s2 > 0.35) drawSceneArrow(ctx, nk, { x: her2.x - 6, y: her2.y - 8 }, COLORS.CrimsonAlert, s2);
      break;
    }

    case 'nivolumabe':
    case 'pembrolizumabe':
    case 'ipilimumabe': {
      const tCell = { x: w * 0.2 + 42 * s2, y: cy - 12 };
      const ligandPos = { x: cx - r, y: cy - 12 };
      const targetTag = profile.drugId === 'ipilimumabe' ? 'CTLA-4 / B7' : 'PD-1 / PD-L1';
      const mAbTag = profile.drugId.slice(0, 4).toUpperCase();
      drawCircle(ctx, 'rgba(0, 229, 255, 0.28)', 21, tCell);
      drawCircle(ctx, COLORS.ElectricCyan, 21, tCell, 2.4);
      drawSceneLabel(ctx, w, h, 'T CD8⁺', { x: tCell.x - 16, y: tCell.y - 34 }, COLORS.ElectricCyan);
      drawReceptorCup(ctx, w, h, ligandPos, targetTag, COLORS.AmberEnzyme, COLORS.BioEmerald, s2);
      drawAntibodyShape(ctx, { x: (tCell.x + ligandPos.x) * 0.5, y: cy - 22 }, COLORS.BioEmerald, 1.1);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.16, y: cy + 28 }, { x: ligandPos.x, y: cy - 20 }, s1), mAbTag, COLORS.BioEmerald, 5.8);
      if (s2 > 0.3) drawSceneArrow(ctx, tCell, { x: cx - 10, y: cy }, COLORS.BioEmerald, s2);
      break;
    }

    case 'trastuzumabe_entansina':
    case 'trastuzumabe_deruxtecana':
    case 'brentuximabe_vedotina': {
      const surfaceR = profile.drugId === 'brentuximabe_vedotina' ? 'CD30' : 'HER2';
      const payload =
        profile.drugId === 'trastuzumabe_deruxtecana'
          ? 'DXd (Topo I)'
          : profile.drugId === 'brentuximabe_vedotina'
          ? 'MMAE (Fuso)'
          : 'DM1 (Tubulina)';
      const receptor = { x: cx + 18, y: topMembraneY };
      drawReceptorCup(ctx, w, h, receptor, surfaceR, COLORS.OncologyViolet, COLORS.ElectricCyan, s1);
      drawAntibodyShape(ctx, { x: receptor.x, y: receptor.y - 12 }, COLORS.OncologyViolet, 1);
      const lyso = { x: cx + 22, y: cy - 6 };
      drawCircle(ctx, 'rgba(245, 158, 11, 0.35)', 14, lyso);
      drawSceneLabel(ctx, w, h, 'Lisossomo', { x: lyso.x + 16, y: lyso.y - 6 }, COLORS.AmberEnzyme);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: receptor.x, y: receptor.y - 10 }, lyso, s1), 'ADC', COLORS.OncologyViolet, 5.8);
      if (s2 > 0.25) {
        drawLigandOrb(ctx, w, h, lerpOffset(lyso, { x: cx, y: cy + 16 }, s2), payload, COLORS.CrimsonAlert, 6);
        if (profile.drugId === 'trastuzumabe_deruxtecana' && outcome > 0.2) {
          drawSceneArrow(ctx, { x: cx + 20, y: cy + 16 }, { x: cx + r + 26, y: cy + 20 }, COLORS.CrimsonAlert, outcome);
          drawSceneLabel(ctx, w, h, 'Efeito Bystander', { x: cx + r - 8, y: cy + 28 }, COLORS.CrimsonAlert);
        }
      }
      break;
    }

    case 'blinatumomabe':
    case 'teclistamabe':
    case 'epcoritamabe': {
      const tumorAg = profile.drugId === 'blinatumomabe' ? 'CD19' : profile.drugId === 'teclistamabe' ? 'BCMA' : 'CD20';
      const tCell = { x: w * 0.2 + 36 * s2, y: cy };
      const agPos = { x: cx - r, y: cy };
      drawCircle(ctx, 'rgba(16, 185, 129, 0.26)', 21, tCell);
      drawCircle(ctx, COLORS.BioEmerald, 21, tCell, 2.4);
      drawSceneLabel(ctx, w, h, 'T CD3+', { x: tCell.x - 16, y: tCell.y - 34 }, COLORS.BioEmerald);
      drawReceptorCup(ctx, w, h, agPos, `${tumorAg} ↔ CD3`, COLORS.ElectricCyan, COLORS.BioEmerald, s2);
      drawLine(ctx, COLORS.ElectricCyan, { x: tCell.x + 18, y: tCell.y }, agPos, 4.5, 'round');
      if (s2 > 0.3) {
        drawLigandOrb(ctx, w, h, lerpOffset(tCell, { x: cx, y: cy }, s2), 'Perforina', COLORS.CrimsonAlert, 5.5);
      }
      break;
    }

    case 'tisagenlecleucel':
    case 'axicabtagene':
    case 'lisocabtagene': {
      const carDomain =
        profile.drugId === 'tisagenlecleucel'
          ? 'CAR 4-1BB (CD19)'
          : profile.drugId === 'axicabtagene'
          ? 'CAR CD28 (Rápido)'
          : 'CAR CD4:CD8 1:1';
      const carT = { x: w * 0.2 + 44 * s2, y: cy };
      drawCircle(ctx, 'rgba(16, 185, 129, 0.30)', 23, carT);
      drawCircle(ctx, COLORS.BioEmerald, 23, carT, 2.8);
      drawSceneLabel(ctx, w, h, carDomain, { x: carT.x - 36, y: carT.y - 36 }, COLORS.BioEmerald);
      drawReceptorCup(ctx, w, h, { x: cx - r, y: cy }, 'CD19 Tumor', COLORS.ElectricCyan, COLORS.CrimsonAlert, s2);
      if (s2 > 0.25) {
        drawSceneArrow(ctx, { x: carT.x + 20, y: cy - 8 }, { x: cx - 12, y: cy - 6 }, COLORS.CrimsonAlert, s2);
        drawSceneArrow(ctx, { x: carT.x + 20, y: cy + 8 }, { x: cx - 12, y: cy + 6 }, COLORS.AmberEnzyme, s2);
        drawSceneLabel(ctx, w, h, 'Granzima B / Perforina', { x: cx - r - 12, y: cy + 24 }, COLORS.CrimsonAlert);
      }
      break;
    }

    case 'ciclofosfamida': {
      const nuc = { x: cx, y: cy + 12 };
      drawEnzymePocket(ctx, w, h, nuc, 'DNA N7-Guanina', COLORS.CrimsonAlert, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.18, y: cy }, nuc, s1), 'Mostarda PM', COLORS.CrimsonAlert, 6);
      if (s2 > 0.25) drawSceneLabel(ctx, w, h, 'Crosslink Interfitas', { x: cx - 40, y: cy + 36 }, COLORS.CrimsonAlert);
      break;
    }

    case '5_fluorouracil': {
      const tyms = { x: cx, y: cy + 10 };
      drawEnzymePocket(ctx, w, h, tyms, 'Timidilato Sintase', COLORS.OncologyViolet, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.18, y: cy }, tyms, s1), 'FdUMP + THF', COLORS.OncologyViolet, 6);
      if (s2 > 0.25) drawSceneLabel(ctx, w, h, 'Sem dTTP (Morte Sem Timina)', { x: cx - 52, y: cy + 34 }, COLORS.AmberEnzyme);
      break;
    }

    case 'metotrexato': {
      const rfc = { x: cx - r, y: cy };
      const dhfr = { x: cx, y: cy + 10 };
      drawTransporterGate(ctx, w, h, rfc, 'RFC1', COLORS.ElectricCyan);
      drawEnzymePocket(ctx, w, h, dhfr, 'DHFR (Poliglut.)', COLORS.AmberEnzyme, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.16, y: cy }, dhfr, s1), 'MTX-(Glu)n', COLORS.AmberEnzyme, 6);
      break;
    }

    case 'gcsf': {
      const gcsfr = { x: cx, y: topMembraneY };
      drawReceptorCup(ctx, w, h, gcsfr, 'G-CSFR (Dímero)', COLORS.BioEmerald, COLORS.ElectricCyan, s2, 'JAK2-STAT3');
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.18, y: topMembraneY }, { x: gcsfr.x, y: gcsfr.y - 10 }, s1), 'Filgrastim', COLORS.BioEmerald, 6);
      for (let n = 0; n <= 3; n++) {
        const a = ((n * 90 + 30) * Math.PI) / 180;
        const dist = minD * (0.14 + 0.2 * outcome);
        drawCircle(ctx, `rgba(16, 185, 129, ${(0.85 * Math.max(0.25, s2)).toFixed(3)})`, 7.5, {
          x: cx + dist * Math.cos(a),
          y: cy + dist * Math.sin(a),
        });
      }
      drawSceneLabel(ctx, w, h, 'Neutrófilos Maduros ↑', { x: cx - 42, y: cy + r + 10 }, COLORS.BioEmerald);
      break;
    }

    default: {
      const tk = { x: cx, y: topMembraneY + 18 };
      drawReceptorCup(ctx, w, h, { x: cx, y: topMembraneY }, profile.targetLabel.slice(0, 18), COLORS.ElectricCyan, COLORS.BioEmerald, s2);
      drawLigandOrb(
        ctx,
        w,
        h,
        lerpOffset({ x: w * 0.18, y: cy }, tk, s1),
        profile.drugId.slice(0, 6).toUpperCase(),
        profile.accentColor,
        6
      );
      break;
    }
  }
}

export function drawExclusiveCardioScene(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  progress: number,
  outcome: number
) {
  const s1 = clamp(progress / 0.34, 0, 1);
  const s2 = clamp((progress - 0.3) / 0.42, 0, 1);
  const left = w * 0.22;
  const top = h * 0.28;
  const cw = w * 0.66;
  const ch = h * 0.48;

  switch (profile.drugId) {
    case 'diltiazem': {
      const cav = { x: left + cw * 0.32, y: top };
      drawIonChannel(ctx, w, h, cav, 'Cav1.2 (Ca²⁺ Tipo L)', COLORS.ElectricCyan, 1 - s2, s2 > 0.3);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: left - 24, y: top - 20 }, cav, s1), 'DILT.', COLORS.ElectricCyan, 6);
      drawSceneLabel(ctx, w, h, '↓ Influxo Ca²⁺ • Condução AV Suave', { x: left + 12, y: top + ch * 0.55 }, COLORS.BioEmerald);
      break;
    }
    case 'atropina': {
      const m2 = { x: left + cw * 0.45, y: top };
      drawReceptorCup(ctx, w, h, m2, 'Muscarínico M2', COLORS.BioEmerald, COLORS.BioEmerald, outcome, 'Freio Vagal OFF');
      drawLigandOrb(ctx, w, h, lerpOffset(m2, { x: left + cw * 0.78, y: top - 28 }, s2), 'ACh Expulsa', COLORS.AmberEnzyme, 5.5);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: left - 20, y: top - 18 }, { x: m2.x, y: m2.y - 10 }, s1), 'ATROPINA', COLORS.BioEmerald, 6);
      break;
    }
    case 'fingolimode': {
      const s1p = { x: left + cw * 0.3, y: top };
      const girk = { x: left + cw * 0.65, y: top };
      drawReceptorCup(ctx, w, h, s1p, 'S1P1 (Gi)', COLORS.AmberEnzyme, COLORS.AmberEnzyme, s1);
      drawIonChannel(ctx, w, h, girk, 'GIRK K⁺', COLORS.AmberEnzyme, outcome);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: left - 20, y: top - 16 }, s1p, s1), 'FTY720-P', COLORS.AmberEnzyme, 6);
      if (s2 > 0.2) {
        drawLigandOrb(ctx, w, h, lerpOffset(girk, { x: girk.x, y: girk.y - 28 }, s2), 'K⁺ Out (↓FC)', COLORS.AmberEnzyme, 5.2);
      }
      break;
    }
    case 'glucagon': {
      const b1 = { x: left + cw * 0.28, y: top };
      const gcgr = { x: left + cw * 0.66, y: top };
      drawReceptorCup(ctx, w, h, b1, 'β1 (Bloqueado)', COLORS.CrimsonAlert, COLORS.CrimsonAlert, 0);
      drawBlockX(ctx, b1, 9, COLORS.CrimsonAlert);
      drawReceptorCup(ctx, w, h, gcgr, 'Receptor GCGR (Gs)', COLORS.BioEmerald, COLORS.BioEmerald, s2, '↑↑ AMPc / Ca²⁺');
      drawLigandOrb(ctx, w, h, lerpOffset({ x: left + cw * 0.45, y: top - 34 }, { x: gcgr.x, y: gcgr.y - 10 }, s1), 'GLUCAGON', COLORS.BioEmerald, 6.2);
      break;
    }
    case 'digoxina': {
      const atpase = { x: left + cw * 0.28, y: top };
      const ncx = { x: left + cw * 0.66, y: top };
      drawTransporterGate(ctx, w, h, atpase, 'Na⁺/K⁺-ATPase', COLORS.AmberEnzyme, s1 > 0.4);
      drawTransporterGate(ctx, w, h, ncx, 'Trocador NCX', COLORS.ElectricCyan);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: left - 18, y: top - 16 }, atpase, s1), 'DIGOXINA', COLORS.AmberEnzyme, 6);
      drawCircle(ctx, `rgba(16, 185, 129, ${(0.25 + 0.45 * outcome).toFixed(3)})`, 18, { x: left + cw * 0.5, y: top + ch * 0.55 });
      drawSceneLabel(ctx, w, h, '↑[Na⁺]i → ↓NCX → ↑Ca²⁺ Reticular', { x: left + 16, y: top + ch * 0.55 }, COLORS.AmberEnzyme);
      break;
    }
    case 'fab_antidigoxina': {
      const atpase = { x: left + cw * 0.34, y: top };
      const fab = lerpOffset({ x: left + cw * 0.85, y: top - 28 }, { x: left + cw * 0.52, y: top - 18 }, s1);
      const complex = lerpOffset({ x: atpase.x, y: atpase.y - 10 }, { x: left + cw * 0.82, y: top - 28 }, s2);
      drawTransporterGate(ctx, w, h, atpase, 'Na⁺/K⁺-ATPase', outcome > 0.3 ? COLORS.BioEmerald : COLORS.CrimsonAlert);
      drawAntibodyShape(ctx, fab, COLORS.BioEmerald, 1.1);
      drawLigandOrb(ctx, w, h, complex, 'Fab+Digoxina', COLORS.AmberEnzyme, 5.8);
      break;
    }
    case 'doxorrubicina': {
      const mito = { x: left + cw * 0.52, y: top + ch * 0.52 };
      drawOval(ctx, 'rgba(239, 68, 68, 0.28)', { x: mito.x - 30, y: mito.y - 16 }, 60, 32);
      drawSceneLabel(ctx, w, h, 'Cardiolipina + Topo IIβ', { x: mito.x - 46, y: mito.y - 30 }, COLORS.CrimsonAlert);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: left, y: top + 12 }, mito, s1), 'DOX-Fe²⁺', COLORS.CrimsonAlert, 6);
      if (s2 > 0.2) {
        for (let i = 0; i <= 4; i++) {
          const a = ((i * 72 + progress * 140) * Math.PI) / 180;
          drawCircle(ctx, COLORS.AmberEnzyme, 4, {
            x: mito.x + 28 * s2 * Math.cos(a),
            y: mito.y + 20 * s2 * Math.sin(a),
          });
        }
      }
      break;
    }
    case 'amitriptilina': {
      const nav = { x: left + cw * 0.48, y: top };
      drawIonChannel(ctx, w, h, nav, 'Nav1.5 Cardíaco', COLORS.CrimsonAlert, 1 - s2, s2 > 0.3);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: left - 20, y: top - 16 }, nav, s1), 'AMI (QRS↑)', COLORS.CrimsonAlert, 6);
      drawSceneLabel(ctx, w, h, 'Retardo Despolarização • Antídoto NaHCO₃', { x: left + 10, y: top + ch * 0.55 }, COLORS.OncologyViolet);
      break;
    }
    default: {
      drawIonChannel(ctx, w, h, { x: left + cw * 0.45, y: top }, profile.targetLabel.slice(0, 18), profile.accentColor, outcome);
      break;
    }
  }
}

export function drawExclusiveHepatocyteScene(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number
) {
  const s1 = clamp(progress / 0.34, 0, 1);
  const s2 = clamp((progress - 0.3) / 0.42, 0, 1);
  const cx = w * 0.56;
  const cy = h * 0.52;
  const r = minD * 0.3;

  switch (profile.drugId) {
    case 'entacapona':
    case 'tolcapona': {
      const comt = { x: cx - r * 0.3, y: cy - 8 };
      drawEnzymePocket(
        ctx,
        w,
        h,
        comt,
        profile.drugId === 'tolcapona' ? 'COMT Dual (BHE+Fíg.)' : 'COMT Periférica',
        COLORS.AmberEnzyme,
        true,
        progress
      );
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - r * 0.9, y: cy - 8 }, comt, s1), profile.drugId.slice(0, 5).toUpperCase(), COLORS.AmberEnzyme, 6);
      if (s2 > 0.2) drawLigandOrb(ctx, w, h, lerpOffset({ x: cx, y: cy + 16 }, { x: cx + r * 0.85, y: cy - 16 }, s2), 'L-DOPA Intacta', COLORS.BioEmerald, 6);
      break;
    }
    case 'sinvastatina': {
      const oatp = { x: cx - r * 0.72, y: cy };
      const hmg = { x: cx - 10, y: cy + 8 };
      const ldlr = { x: cx + r * 0.25, y: cy - r * 0.8 };
      drawTransporterGate(ctx, w, h, oatp, 'OATP1B1', COLORS.ElectricCyan);
      drawEnzymePocket(ctx, w, h, hmg, 'HMG-CoA Red.', COLORS.AmberEnzyme, true, progress);
      drawReceptorCup(ctx, w, h, ldlr, 'LDL-R (↑SREBP2)', COLORS.ElectricCyan, COLORS.BioEmerald, outcome, 'Depura LDL');
      drawLigandOrb(ctx, w, h, lerpOffset(oatp, hmg, s1), 'Sinv.-Ácido', COLORS.ElectricCyan, 5.8);
      break;
    }
    case 'insulina': {
      const ir = { x: cx, y: cy - r * 0.76 };
      drawReceptorCup(ctx, w, h, ir, 'Receptor IR (α/β TK)', COLORS.ElectricCyan, COLORS.BioEmerald, s2, 'PI3K → GLUT4');
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - 54, y: cy - r - 12 }, { x: ir.x, y: ir.y - 10 }, s1), 'INSULINA', COLORS.ElectricCyan, 6.2);
      if (s2 > 0.2) drawSceneLabel(ctx, w, h, 'Síntese Glicogênio ↑ • Glicose ↓', { x: cx - 48, y: cy + 26 }, COLORS.BioEmerald);
      break;
    }
    case 'tirzepatida': {
      const gipr = { x: cx - 32, y: cy - r * 0.74 };
      const glp1r = { x: cx + 32, y: cy - r * 0.74 };
      drawReceptorCup(ctx, w, h, gipr, 'GIPR', COLORS.BioEmerald, COLORS.BioEmerald, s2);
      drawReceptorCup(ctx, w, h, glp1r, 'GLP-1R', COLORS.ElectricCyan, COLORS.BioEmerald, s2);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - 60, y: cy - r - 16 }, { x: cx, y: cy - r * 0.84 }, s1), 'GIP+GLP1', COLORS.BioEmerald, 6.2);
      break;
    }
    case 'paracetamol': {
      const cyp2e1 = { x: cx - 24, y: cy - 8 };
      const gsh = { x: cx + 28, y: cy + 14 };
      drawEnzymePocket(ctx, w, h, cyp2e1, 'CYP2E1', COLORS.CrimsonAlert);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - r, y: cy - 10 }, cyp2e1, s1), 'APAP', COLORS.AmberEnzyme, 6);
      if (s2 > 0.1) {
        drawLigandOrb(ctx, w, h, lerpOffset(cyp2e1, gsh, s2), 'NAPQI Tóxico', COLORS.CrimsonAlert, 6.4);
        drawSceneLabel(ctx, w, h, 'Depleção GSH → Necrose (Dar NAC!)', { x: cx - 56, y: cy + 36 }, COLORS.CrimsonAlert);
      }
      break;
    }
    case 'nac': {
      const gshPool = { x: cx, y: cy + 6 };
      drawCircle(ctx, `rgba(16, 185, 129, ${(0.28 + 0.4 * outcome).toFixed(3)})`, 20, gshPool);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - r, y: cy }, gshPool, s1), 'NAC (Cisteína)', COLORS.ElectricCyan, 6);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx + 50, y: cy - 26 }, gshPool, s1), 'NAPQI', COLORS.CrimsonAlert, 5.5);
      if (s2 > 0.35) drawSceneLabel(ctx, w, h, 'GSH Regenerado → Ác. Mercaptúrico', { x: cx - 58, y: cy + 32 }, COLORS.BioEmerald);
      break;
    }
    case 'fomepizol':
    case 'etanol': {
      const adh = { x: cx, y: cy };
      drawEnzymePocket(ctx, w, h, adh, 'ADH (Zn²⁺)', COLORS.AmberEnzyme, profile.drugId === 'fomepizol', progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - r, y: cy }, adh, s1), profile.drugId === 'fomepizol' ? 'FOMEPIZOL' : 'ETANOL', COLORS.BioEmerald, 6);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx + 42, y: cy - 26 }, { x: cx + 68, y: cy - 36 }, s2), 'Metanol Bloq.', COLORS.CrimsonAlert, 5.2);
      break;
    }
    case 'vitamina_k': {
      const vkor = { x: cx - 26, y: cy };
      const ggcx = { x: cx + 28, y: cy };
      drawEnzymePocket(ctx, w, h, vkor, 'VKOR → KH₂', COLORS.AmberEnzyme);
      drawEnzymePocket(ctx, w, h, ggcx, 'GGCX (II,VII,IX,X)', COLORS.BioEmerald);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - r, y: cy }, ggcx, progress), 'Vit. K₁ (KH₂)', COLORS.BioEmerald, 6);
      break;
    }
    case 'idarucizumabe':
    case 'protamina':
    case 'azul_metileno':
    case 'leucovorina': {
      const center = { x: cx, y: cy };
      const tag =
        profile.drugId === 'idarucizumabe'
          ? 'Fab 1:1 + Dabigatrana'
          : profile.drugId === 'protamina'
          ? 'Arg(+) + Heparina(-)'
          : profile.drugId === 'azul_metileno'
          ? 'Leucometileno Fe³⁺→Fe²⁺'
          : '5-Formil-THF (Bypass DHFR)';
      if (profile.drugId === 'idarucizumabe') drawAntibodyShape(ctx, center, COLORS.BioEmerald, 1.2);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - r, y: cy }, center, s1), profile.drugId.slice(0, 6).toUpperCase(), COLORS.ElectricCyan, 6);
      drawSceneLabel(ctx, w, h, tag, { x: cx - 48, y: cy + 26 }, COLORS.BioEmerald);
      break;
    }
    case 'cimetidina':
    case 'claritromicina':
    case 'efavirenz':
    case 'dipirona': {
      const cypPos = { x: cx - 10, y: cy };
      const isInducer = profile.drugId === 'efavirenz';
      const isProdrug = profile.drugId === 'dipirona';
      drawEnzymePocket(
        ctx,
        w,
        h,
        cypPos,
        profile.targetLabel.slice(0, 20),
        isInducer || isProdrug ? COLORS.BioEmerald : COLORS.CrimsonAlert,
        !isInducer && !isProdrug,
        progress
      );
      drawLigandOrb(ctx, w, h, lerpOffset({ x: cx - r, y: cy }, cypPos, s1), profile.drugId.slice(0, 6).toUpperCase(), profile.accentColor, 6);
      break;
    }
    default: {
      drawEnzymePocket(ctx, w, h, { x: cx, y: cy }, profile.targetLabel.slice(0, 18), profile.accentColor);
      break;
    }
  }
}

export function drawExclusiveEnterocyteScene(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  progress: number,
  outcome: number
) {
  const s1 = clamp(progress / 0.34, 0, 1);
  const s2 = clamp((progress - 0.3) / 0.42, 0, 1);
  const left = w * 0.28;
  const top = h * 0.32;
  const ew = w * 0.54;
  const eh = h * 0.46;

  switch (profile.drugId) {
    case 'semaglutida':
    case 'liraglutida':
    case 'dulaglutida': {
      const glp1r = { x: left + ew * 0.48, y: top + 6 };
      const note =
        profile.drugId === 'semaglutida'
          ? 'GLP-1R (SNAC / Semanal)'
          : profile.drugId === 'liraglutida'
          ? 'GLP-1R (Albumina C16)'
          : 'GLP-1R (Fc-IgG4)';
      drawReceptorCup(ctx, w, h, glp1r, note, COLORS.ElectricCyan, COLORS.BioEmerald, s2, 'Gs → ↑AMPc');
      drawLigandOrb(ctx, w, h, lerpOffset({ x: left + 12, y: top - 24 }, { x: glp1r.x, y: glp1r.y - 10 }, s1), profile.drugId.slice(0, 4).toUpperCase(), COLORS.ElectricCyan, 6);
      break;
    }
    case 'gliclazida':
    case 'glimepirida': {
      const sur1 = { x: left + ew * 0.36, y: top + eh * 0.38 };
      const cav = { x: left + ew * 0.72, y: top + eh * 0.44 };
      drawIonChannel(ctx, w, h, sur1, 'SUR1 / K_ATP', COLORS.AmberEnzyme, 1 - s2, s2 > 0.25);
      drawIonChannel(ctx, w, h, cav, 'Cav (Ca²⁺→Insulina)', COLORS.BioEmerald, outcome);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: left - 18, y: top + 20 }, sur1, s1), profile.drugId.slice(0, 5).toUpperCase(), COLORS.AmberEnzyme, 6);
      break;
    }
    case 'metformina': {
      const oct1 = { x: left + ew * 0.32, y: top + 4 };
      const ampk = { x: left + ew * 0.56, y: top + eh * 0.55 };
      drawTransporterGate(ctx, w, h, oct1, 'OCT1', COLORS.BioEmerald);
      drawEnzymePocket(ctx, w, h, ampk, 'Complexo I → AMPK', COLORS.BioEmerald);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: left + 16, y: top - 22 }, ampk, progress), 'METFORMINA', COLORS.BioEmerald, 6);
      break;
    }
    case 'carbidopa':
    case 'benserazida': {
      const ddc = { x: left + ew * 0.52, y: top + eh * 0.48 };
      drawEnzymePocket(ctx, w, h, ddc, profile.drugId === 'carbidopa' ? 'DDC (PLP Hidrazona)' : 'AADC Mucosa', COLORS.AmberEnzyme, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: left, y: top + 16 }, ddc, s1), profile.drugId.slice(0, 5).toUpperCase(), COLORS.AmberEnzyme, 6);
      if (s2 > 0.2) drawLigandOrb(ctx, w, h, lerpOffset({ x: left + 20, y: top + eh - 14 }, { x: left + ew * 0.84, y: top + eh + 8 }, s2), 'L-DOPA → BHE', COLORS.BioEmerald, 5.8);
      break;
    }
    case 'ondansetrona': {
      const h5t3 = { x: left + ew * 0.55, y: top + eh };
      drawIonChannel(ctx, w, h, h5t3, '5-HT3 Vagal', COLORS.ElectricCyan, 1 - s2, s2 > 0.25);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: left + 24, y: top + eh * 0.5 }, h5t3, s1), 'ONDANS.', COLORS.ElectricCyan, 6);
      break;
    }
    case 'aspirina': {
      const cox1 = { x: left + ew * 0.52, y: top + eh * 0.48 };
      drawEnzymePocket(ctx, w, h, cox1, 'COX-1 (Ser530-OH)', COLORS.CrimsonAlert, true, progress);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: left, y: top + 16 }, cox1, s1), 'AAS (Acetila)', COLORS.CrimsonAlert, 6);
      break;
    }
    default: {
      drawReceptorCup(ctx, w, h, { x: left + ew * 0.5, y: top + 6 }, profile.targetLabel.slice(0, 18), COLORS.BioEmerald, COLORS.ElectricCyan, outcome);
      break;
    }
  }
}

export function drawExclusiveNephronScene(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  progress: number,
  outcome: number
) {
  const s1 = clamp(progress / 0.34, 0, 1);
  const s2 = clamp((progress - 0.3) / 0.42, 0, 1);
  switch (profile.drugId) {
    case 'dapagliflozina': {
      const sglt2 = { x: w * 0.5, y: h * 0.42 };
      drawTransporterGate(ctx, w, h, sglt2, 'SGLT2 Proximal', COLORS.ElectricCyan, s2 > 0.25);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.32, y: h * 0.42 }, sglt2, s1), 'DAPA', COLORS.ElectricCyan, 6);
      if (s2 > 0.2) drawLigandOrb(ctx, w, h, { x: w * 0.78, y: h * (0.76 - 0.34 * outcome) }, 'Glicose+Na⁺', COLORS.AmberEnzyme, 5.5);
      break;
    }
    case 'gentamicina':
    case 'amicacina': {
      const megalin = { x: w * 0.5, y: h * 0.42 };
      const lyso = { x: w * 0.5, y: h * 0.62 };
      drawReceptorCup(ctx, w, h, megalin, 'Receptor Megalina', COLORS.AmberEnzyme, COLORS.CrimsonAlert, s1);
      drawCircle(ctx, `rgba(239, 68, 68, ${(0.28 + 0.45 * outcome).toFixed(3)})`, 16, lyso);
      drawSceneLabel(ctx, w, h, `Lisossomo Tubular (${profile.drugId.slice(0, 4).toUpperCase()})`, { x: lyso.x - 42, y: lyso.y + 18 }, COLORS.CrimsonAlert);
      drawLigandOrb(ctx, w, h, lerpOffset(megalin, lyso, s2), profile.drugId.slice(0, 4).toUpperCase(), COLORS.AmberEnzyme, 5.8);
      break;
    }
    case 'litio': {
      const enac = { x: w * 0.78, y: h * 0.56 };
      drawIonChannel(ctx, w, h, enac, 'ENaC Coletor', COLORS.ElectricCyan, 0.7);
      drawLigandOrb(ctx, w, h, lerpOffset({ x: w * 0.62, y: h * 0.56 }, { x: enac.x + 14, y: enac.y }, progress), 'Li⁺ (↓AQP2)', COLORS.ElectricCyan, 6);
      break;
    }
    default: {
      drawTransporterGate(ctx, w, h, { x: w * 0.5, y: h * 0.42 }, profile.targetLabel.slice(0, 16), COLORS.BioEmerald);
      break;
    }
  }
}

export function drawExclusiveBronchialScene(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  w: number,
  h: number,
  progress: number
) {
  const s1 = clamp(progress / 0.34, 0, 1);
  const s2 = clamp((progress - 0.3) / 0.42, 0, 1);
  const left = w * 0.25;
  const top = h * 0.34;
  const bw = w * 0.58;
  const bh = h * 0.44;

  switch (profile.drugId) {
    case 'prednisona':
    case 'dexametasona': {
      const gr = { x: left + bw * 0.34, y: top + bh * 0.52 };
      const nfkb = { x: left + bw * 0.68, y: top + bh * 0.54 };
      drawReceptorCup(ctx, w, h, gr, 'GR Citosol', COLORS.ElectricCyan, COLORS.BioEmerald, s1);
      drawEnzymePocket(ctx, w, h, nfkb, 'NF-κB Nuclear', COLORS.CrimsonAlert, true, progress);
      const label = profile.drugId === 'prednisona' ? 'Prednisolona' : 'Dexametasona';
      drawLigandOrb(ctx, w, h, lerpOffset({ x: left + 12, y: top + 16 }, nfkb, progress), label.slice(0, 6), COLORS.BioEmerald, 6);
      break;
    }
    case 'gmcsf': {
      const gmcsfr = { x: left + bw * 0.5, y: top + 4 };
      drawReceptorCup(ctx, w, h, gmcsfr, 'GM-CSFRβ (JAK2)', COLORS.ElectricCyan, COLORS.BioEmerald, s2, 'Limpa Alvéolo');
      drawLigandOrb(ctx, w, h, lerpOffset({ x: left + 18, y: top - 22 }, { x: gmcsfr.x, y: gmcsfr.y - 10 }, s1), 'Sargramostim', COLORS.ElectricCyan, 6);
      break;
    }
    default:
      break;
  }
}
