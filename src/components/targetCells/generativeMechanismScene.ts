import { COLORS, type MechanismVisualProfile } from '../../data/mechanismProfiles';
import type { GenerativeMechanismSpec, TargetCellType } from '../../types/pharma';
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
  drawReceptorCup,
  drawRoundRect,
  drawTransporterGate,
  fillPath,
  hexToRgba,
  lerpOffset,
  strokePath,
  type Point,
} from '../canvas/drawingPrimitives';

function drawBoundedTag(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  text: string,
  center: Point,
  textColor: string,
  borderColor?: string,
  fontSize = 10
) {
  const clean = text.trim();
  if (!clean) return;
  ctx.save();
  ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  const clipped = clean.length > 36 ? `${clean.slice(0, 34)}…` : clean;
  const tw = ctx.measureText(clipped).width;
  const bw = tw + 12;
  const bh = fontSize + 7;
  const x = clamp(center.x - bw / 2, w * 0.15, Math.max(w * 0.15, w - bw - 8));
  const y = clamp(center.y - bh / 2, 40, Math.max(40, h - bh - 44));

  drawRoundRect(ctx, 'rgba(6, 17, 29, 0.86)', { x, y }, bw, bh, 6);
  drawRoundRect(
    ctx,
    hexToRgba(borderColor ?? textColor, 0.65),
    { x, y },
    bw,
    bh,
    6,
    1.2
  );
  ctx.fillStyle = textColor;
  ctx.textBaseline = 'middle';
  ctx.fillText(clipped, x + 6, y + bh / 2 + 0.5);
  ctx.restore();
}

function drawTopSimSubtitle(
  ctx: CanvasRenderingContext2D,
  w: number,
  spec: GenerativeMechanismSpec
) {
  ctx.save();
  const prefix = 'IA Gen · ';
  ctx.font = '700 10px "Plus Jakarta Sans", system-ui, sans-serif';
  const maxWidth = Math.max(120, w - 32);
  let label = `${prefix}${spec.simTitle}`;
  while (label.length > 20 && ctx.measureText(label).width > maxWidth - 14) {
    label = `${label.slice(0, -4)}…`;
  }
  const bw = Math.min(maxWidth, ctx.measureText(label).width + 14);
  const bh = 18;
  const x = 14;
  const y = 26;
  drawRoundRect(ctx, hexToRgba(spec.primaryColorHex, 0.16), { x, y }, bw, bh, 5);
  drawRoundRect(ctx, hexToRgba(spec.primaryColorHex, 0.55), { x, y }, bw, bh, 5, 1);
  ctx.fillStyle = spec.primaryColorHex;
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 7, y + bh / 2 + 0.5);
  ctx.restore();
}

function parseFormulaFeatures(formula: string) {
  const cMatch = formula.match(/C(\d+)/);
  const carbons = cMatch ? Number(cMatch[1]) : 12;
  const hasHalogen = /(F|Cl|Br|I)\b|[A-Z][a-z]?(F|Cl|Br|I)/.test(formula);
  const hasSulfur = /S(?![a-z])/.test(formula);
  const hasPhosphorus = /P(?![a-z])/.test(formula);
  const hasNitrogen = /N(?![a-z])/.test(formula);
  return { carbons, hasHalogen, hasSulfur, hasPhosphorus, hasNitrogen };
}

function drawLigandMorphology(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pos: Point,
  spec: GenerativeMechanismSpec,
  formula: string,
  progress: number,
  s1: number
) {
  const color = spec.primaryColorHex;
  const secondary = spec.secondaryColorHex;
  const f = parseFormulaFeatures(formula);

  if (spec.ligandForm === 'BIOLOGIC_Y') {
    drawCircle(ctx, hexToRgba(color, 0.24), 19, pos);
    drawAntibodyShape(ctx, pos, color, 1.18);
    drawCircle(ctx, secondary, 3.2, { x: pos.x - 10, y: pos.y - 10 });
    drawCircle(ctx, secondary, 3.2, { x: pos.x + 10, y: pos.y - 10 });
  } else if (spec.ligandForm === 'PEPTIDE_HELIX') {
    drawCircle(ctx, hexToRgba(color, 0.22), 16, pos);
    strokePath(
      ctx,
      (c) => {
        c.moveTo(pos.x - 14, pos.y);
        c.bezierCurveTo(pos.x - 7, pos.y - 11, pos.x, pos.y + 11, pos.x + 7, pos.y - 9);
        c.lineTo(pos.x + 14, pos.y + 4);
      },
      color,
      3.2,
      { cap: 'round' }
    );
    drawCircle(ctx, secondary, 3.8, { x: pos.x - 14, y: pos.y });
    drawCircle(ctx, '#FFFFFF', 3.4, { x: pos.x + 14, y: pos.y + 4 });
  } else if (spec.ligandForm === 'PRODRUG_ACTIVATED') {
    const activated = s1 > 0.55 || progress > 0.34;
    if (!activated) {
      drawCircle(ctx, hexToRgba(secondary, 0.18), 13, pos);
      drawCircle(ctx, secondary, 9, pos, 2, [4, 3]);
    } else {
      drawCircle(ctx, hexToRgba(color, 0.34), 16, pos);
      drawCircle(ctx, color, 9, pos);
      drawCircle(ctx, '#FFFFFF', 3.5, pos);
      // Activation flare rays
      for (let i = 0; i < 4; i++) {
        const a = ((i * 90 + progress * 180) * Math.PI) / 180;
        drawLine(
          ctx,
          secondary,
          { x: pos.x + 10 * Math.cos(a), y: pos.y + 10 * Math.sin(a) },
          { x: pos.x + 15 * Math.cos(a), y: pos.y + 15 * Math.sin(a) },
          1.8,
          'round'
        );
      }
    }
  } else {
    // SMALL_MOLECULE: crisp chemical ring skeleton inferred from formula/size
    const r = f.carbons >= 20 ? 11 : 9;
    const sides = f.carbons >= 24 ? 8 : f.carbons <= 8 ? 5 : 6;
    drawCircle(ctx, hexToRgba(color, 0.25), r + 6, pos);
    const buildRing = (c: CanvasRenderingContext2D) => {
      for (let i = 0; i <= sides; i++) {
        const a = (i * ((2 * Math.PI) / sides)) + progress * 0.6;
        const px = pos.x + r * Math.cos(a);
        const py = pos.y + r * Math.sin(a);
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.closePath();
    };
    fillPath(ctx, buildRing, hexToRgba(color, 0.38));
    strokePath(ctx, buildRing, color, 2.2, { join: 'round' });
    if (f.carbons >= 18) {
      // Fused secondary ring or macrocycle side loop
      drawCircle(ctx, secondary, 4.5, { x: pos.x + r * 0.95, y: pos.y - 3 }, 1.8);
    }
    if (f.hasHalogen || f.hasSulfur || f.hasPhosphorus) {
      drawCircle(ctx, secondary, 3.4, { x: pos.x - r * 0.9, y: pos.y - r * 0.5 });
    }
    if (f.hasNitrogen) {
      drawCircle(ctx, '#FFFFFF', 2.6, { x: pos.x, y: pos.y });
    }
  }

  drawBoundedTag(
    ctx,
    w,
    h,
    spec.ligandShortTag,
    { x: pos.x, y: pos.y - 22 },
    '#FFFFFF',
    color,
    9.5
  );
}

function drawCompartmentBackdrop(
  ctx: CanvasRenderingContext2D,
  spec: GenerativeMechanismSpec,
  targetPos: Point,
  progress: number
) {
  const c = spec.primaryColorHex;
  const s = spec.secondaryColorHex;

  switch (spec.targetCompartment) {
    case 'EXTRACELLULAR': {
      drawCircle(ctx, hexToRgba(c, 0.14), 46, targetPos, 1.8, [7, 5]);
      break;
    }
    case 'MEMBRANE': {
      // Phospholipid bilayer vertical ribbon passing through targetPos
      const x0 = targetPos.x - 10;
      const yTop = targetPos.y - 54;
      const yBot = targetPos.y + 54;
      drawRoundRect(ctx, hexToRgba(s, 0.14), { x: x0, y: yTop }, 20, 108, 9);
      drawLine(ctx, hexToRgba(s, 0.65), { x: x0, y: yTop + 6 }, { x: x0, y: yBot - 6 }, 2);
      drawLine(ctx, hexToRgba(s, 0.65), { x: x0 + 20, y: yTop + 6 }, { x: x0 + 20, y: yBot - 6 }, 2);
      break;
    }
    case 'MITOCHONDRIA': {
      drawOval(ctx, hexToRgba(s, 0.16), { x: targetPos.x - 42, y: targetPos.y - 26 }, 84, 52);
      drawOval(ctx, hexToRgba(s, 0.72), { x: targetPos.x - 42, y: targetPos.y - 26 }, 84, 52, 2);
      strokePath(
        ctx,
        (ctx2) => {
          ctx2.moveTo(targetPos.x - 30, targetPos.y);
          ctx2.quadraticCurveTo(targetPos.x - 15, targetPos.y - 16, targetPos.x, targetPos.y);
          ctx2.quadraticCurveTo(targetPos.x + 15, targetPos.y + 16, targetPos.x + 30, targetPos.y);
        },
        hexToRgba(c, 0.5),
        2
      );
      break;
    }
    case 'RIBOSOME_ER': {
      // 50S + 30S dual subunit cradle + mRNA thread
      drawOval(ctx, hexToRgba(s, 0.2), { x: targetPos.x - 34, y: targetPos.y - 32 }, 68, 30);
      drawOval(ctx, hexToRgba(c, 0.18), { x: targetPos.x - 28, y: targetPos.y + 2 }, 56, 26);
      drawLine(
        ctx,
        hexToRgba('#FFFFFF', 0.45),
        { x: targetPos.x - 46, y: targetPos.y + 1 },
        { x: targetPos.x + 46, y: targetPos.y + 1 },
        2.2,
        'round',
        [6, 4]
      );
      break;
    }
    case 'NUCLEUS': {
      drawCircle(ctx, hexToRgba(COLORS.NeuralIndigo, 0.18), 46, targetPos);
      drawCircle(ctx, hexToRgba(COLORS.NeuralIndigo, 0.75), 46, targetPos, 2.2, [9, 5]);
      // Compact double-helix motif
      strokePath(
        ctx,
        (ctx2) => {
          for (let i = 0; i <= 16; i++) {
            const t = i / 16;
            const hx = targetPos.x - 30 + t * 60;
            const hy = targetPos.y + Math.sin(t * Math.PI * 3 + progress * 2) * 8;
            if (i === 0) ctx2.moveTo(hx, hy);
            else ctx2.lineTo(hx, hy);
          }
        },
        hexToRgba(c, 0.75),
        2
      );
      break;
    }
    case 'CYTOSOL':
    default: {
      drawCircle(ctx, hexToRgba(c, 0.1), 42, targetPos);
      drawCircle(ctx, hexToRgba(c, 0.32), 42, targetPos, 1.5, [5, 5]);
      break;
    }
  }
}

export function drawGenerativeMechanismScene(
  ctx: CanvasRenderingContext2D,
  profile: MechanismVisualProfile,
  drugName: string,
  _cellType: TargetCellType,
  w: number,
  h: number,
  minD: number,
  progress: number,
  outcome: number,
  molecularFormula = ''
) {
  const spec = profile.generativeSpec;
  if (!spec) return;

  const s1 = clamp(progress / 0.34, 0, 1);
  const s2 = clamp((progress - 0.3) / 0.4, 0, 1);
  const primary = spec.primaryColorHex || profile.accentColor || COLORS.ElectricCyan;
  const secondary = spec.secondaryColorHex || profile.secondaryColor || COLORS.AmberEnzyme;

  drawTopSimSubtitle(ctx, w, spec);

  // Spatial anchor coordinates safely within cell diagram bounds
  const entryX =
    spec.targetCompartment === 'EXTRACELLULAR' || spec.targetCompartment === 'MEMBRANE'
      ? w * 0.25
      : w * 0.27;
  const entryPos: Point = { x: entryX, y: h * 0.39 };

  const targetX =
    spec.targetCompartment === 'MEMBRANE'
      ? w * 0.42
      : spec.targetCompartment === 'EXTRACELLULAR'
      ? w * 0.45
      : w * 0.49;
  const targetPos: Point = { x: targetX, y: h * 0.49 };

  const downstreamPos: Point = { x: w * 0.75, y: h * 0.56 };

  drawCompartmentBackdrop(ctx, spec, targetPos, progress);

  // If prodrug activated, show metabolic activation waypoint along entry arc
  let ligandPos = lerpOffset(entryPos, targetPos, s1);
  if (spec.ligandForm === 'PRODRUG_ACTIVATED') {
    const actNode: Point = {
      x: (entryPos.x + targetPos.x) * 0.5,
      y: Math.max(h * 0.32, entryPos.y - 16),
    };
    drawCircle(ctx, hexToRgba(secondary, 0.25 + 0.35 * s1), 10, actNode);
    drawCircle(ctx, secondary, 10, actNode, 1.8, [3, 3]);
    drawBoundedTag(ctx, w, h, 'Ativação', { x: actNode.x, y: actNode.y - 16 }, secondary, secondary, 8.5);
    if (s1 < 0.55) {
      ligandPos = lerpOffset(entryPos, actNode, s1 / 0.55);
    } else {
      ligandPos = lerpOffset(actNode, targetPos, (s1 - 0.55) / 0.45);
    }
  }

  // Draw competitive cofactor/partner particle if provided
  if (spec.cofactorOrPartner.trim()) {
    const partnerOrigin: Point = { x: targetPos.x + 28, y: targetPos.y - 44 };
    const isBlockedMode =
      spec.interactionMode === 'RECEPTOR_ANTAGONISM' ||
      spec.interactionMode === 'ENZYME_INHIBITION' ||
      spec.interactionMode === 'COVALENT_LOCK' ||
      spec.fluxDirection === 'BLOCKED';
    const partnerPos = isBlockedMode
      ? lerpOffset(partnerOrigin, { x: targetPos.x + 12, y: targetPos.y - 18 }, Math.sin(s2 * Math.PI * 0.85))
      : lerpOffset(partnerOrigin, targetPos, s2);
    drawLigandOrb(ctx, w, h, partnerPos, '', secondary, 5.2);
    drawBoundedTag(
      ctx,
      w,
      h,
      spec.cofactorOrPartner,
      { x: partnerOrigin.x + 10, y: partnerOrigin.y - 15 },
      secondary,
      secondary,
      8.8
    );
  }

  // Render the exact interaction machine at targetPos
  switch (spec.interactionMode) {
    case 'COVALENT_LOCK': {
      drawEnzymePocket(ctx, w, h, targetPos, '', primary, s2 > 0.25, progress);
      if (s2 > 0.2) {
        drawLine(
          ctx,
          COLORS.CrimsonAlert,
          { x: targetPos.x - 16, y: targetPos.y - 2 },
          { x: targetPos.x + 2, y: targetPos.y - 2 },
          3,
          'round'
        );
        drawCircle(ctx, COLORS.CrimsonAlert, 19, targetPos, 2.2, [4, 3]);
      }
      break;
    }
    case 'RECEPTOR_AGONISM': {
      drawReceptorCup(ctx, w, h, targetPos, '', secondary, primary, s2, '');
      if (s2 > 0.25) {
        drawCircle(ctx, hexToRgba(primary, 0.35 * s2), 26 + 8 * s2, targetPos, 2);
      }
      break;
    }
    case 'RECEPTOR_ANTAGONISM': {
      drawReceptorCup(ctx, w, h, targetPos, '', primary, COLORS.CrimsonAlert, 0.15, '');
      if (s2 > 0.2) {
        // Steric shield arc preventing endogenous agonist docking
        strokePath(
          ctx,
          (c) => {
            c.arc(targetPos.x, targetPos.y - 6, 20, Math.PI * 1.1, Math.PI * 1.9);
          },
          COLORS.CrimsonAlert,
          2.8,
          { cap: 'round' }
        );
      }
      break;
    }
    case 'CHANNEL_BLOCKER': {
      drawIonChannel(ctx, w, h, targetPos, '', primary, clamp(1 - s2, 0.1, 1), s2 > 0.22);
      break;
    }
    case 'CHANNEL_OPENER': {
      drawIonChannel(ctx, w, h, targetPos, '', primary, clamp(0.2 + 0.8 * s2, 0, 1), false);
      break;
    }
    case 'TRANSPORTER_INHIBITION': {
      drawTransporterGate(ctx, w, h, targetPos, '', primary, s2 > 0.25);
      break;
    }
    case 'NUCLEAR_TRANSCRIPTION': {
      drawEnzymePocket(ctx, w, h, targetPos, '', primary, spec.fluxDirection === 'CASCADE_DOWN', progress);
      if (s2 > 0.2) {
        const waveAmp = spec.fluxDirection === 'CASCADE_DOWN' ? 2 : 7 * s2;
        strokePath(
          ctx,
          (c) => {
            c.moveTo(targetPos.x - 24, targetPos.y + 18);
            c.quadraticCurveTo(targetPos.x, targetPos.y + 18 - waveAmp, targetPos.x + 26, targetPos.y + 18);
          },
          spec.fluxDirection === 'CASCADE_DOWN' ? COLORS.CrimsonAlert : COLORS.BioEmerald,
          2.4
        );
      }
      break;
    }
    case 'RIBOSOME_ARREST': {
      drawEnzymePocket(ctx, w, h, targetPos, '', primary, true, progress);
      drawBlockX(ctx, { x: targetPos.x + 18, y: targetPos.y }, 6.5, COLORS.CrimsonAlert);
      break;
    }
    case 'DNA_RNA_DISRUPTION': {
      strokePath(
        ctx,
        (c) => {
          c.moveTo(targetPos.x - 26, targetPos.y - 12);
          c.bezierCurveTo(
            targetPos.x - 8,
            targetPos.y + 14,
            targetPos.x + 8,
            targetPos.y - 14,
            targetPos.x + 26,
            targetPos.y + 10
          );
        },
        primary,
        3.2,
        { dash: s2 > 0.35 ? [8, 7] : undefined }
      );
      if (s2 > 0.3) {
        drawBlockX(ctx, targetPos, 9, COLORS.CrimsonAlert);
      }
      break;
    }
    case 'MEMBRANE_PORATION': {
      const ringCount = 5;
      for (let i = 0; i < ringCount; i++) {
        const a = (i * 2 * Math.PI) / ringCount + progress * 0.4;
        const radius = 14 + 4 * s2;
        drawCircle(ctx, primary, 5.5, {
          x: targetPos.x + radius * Math.cos(a),
          y: targetPos.y + radius * Math.sin(a),
        });
      }
      drawCircle(ctx, hexToRgba(COLORS.CrimsonAlert, 0.35 + 0.4 * s2), 9 * s2 + 3, targetPos);
      break;
    }
    case 'REDOX_ROS_BURST': {
      drawEnzymePocket(ctx, w, h, targetPos, '', primary, false, progress);
      if (s2 > 0.15) {
        for (let i = 0; i < 6; i++) {
          const a = ((i * 60 + progress * 140) * Math.PI) / 180;
          const dist = 16 + 24 * s2;
          drawCircle(ctx, COLORS.CrimsonAlert, 4.2, {
            x: targetPos.x + dist * Math.cos(a),
            y: targetPos.y + dist * Math.sin(a),
          });
        }
      }
      break;
    }
    case 'BIOLOGIC_NEUTRALIZATION': {
      drawCircle(ctx, hexToRgba(secondary, 0.25), 16, targetPos);
      drawCircle(ctx, secondary, 9, targetPos, 2.4);
      if (s2 > 0.2) {
        drawCircle(ctx, hexToRgba(COLORS.BioEmerald, 0.65 * s2), 22, targetPos, 2, [5, 4]);
      }
      break;
    }
    case 'ENZYME_INHIBITION':
    default: {
      drawEnzymePocket(ctx, w, h, targetPos, '', primary, s2 > 0.22, progress);
      break;
    }
  }

  drawBoundedTag(
    ctx,
    w,
    h,
    spec.targetShortLabel,
    { x: targetPos.x, y: targetPos.y + 32 },
    primary,
    primary,
    9.5
  );

  // Render ligand arriving/bound at molecular pocket
  drawLigandMorphology(ctx, w, h, ligandPos, spec, molecularFormula, progress, s1);

  // Downstream cascade box & directional flux orbs
  const dsW = Math.min(w * 0.24, 152);
  const dsH = 40;
  const dsX = clamp(downstreamPos.x - dsW / 2, w * 0.56, w - dsW - 10);
  const dsY = clamp(downstreamPos.y - dsH / 2, 48, h - dsH - 46);
  const dsCenter: Point = { x: dsX + dsW / 2, y: dsY + dsH / 2 };

  const dsActiveColor =
    outcome > 0.5
      ? spec.fluxDirection === 'BLOCKED' || spec.fluxDirection === 'CASCADE_DOWN'
        ? COLORS.BioEmerald
        : primary
      : secondary;

  drawRoundRect(ctx, hexToRgba(dsActiveColor, 0.14 + 0.1 * outcome), { x: dsX, y: dsY }, dsW, dsH, 10);
  drawRoundRect(ctx, hexToRgba(dsActiveColor, 0.78), { x: dsX, y: dsY }, dsW, dsH, 10, 2);

  // Draw wrapped or compact label inside downstream box
  ctx.save();
  ctx.font = '700 9.5px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#E2E8F0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const dsLabel =
    spec.downstreamNodeLabel.length > 26
      ? `${spec.downstreamNodeLabel.slice(0, 24)}…`
      : spec.downstreamNodeLabel;
  ctx.fillText(dsLabel, dsCenter.x, dsCenter.y);
  ctx.restore();

  // Connecting reaction vector & moving flux particles
  const arcStart: Point = { x: targetPos.x + 22, y: targetPos.y + 4 };
  const arcEnd: Point = { x: dsX - 6, y: dsCenter.y };
  const midArc: Point = { x: (arcStart.x + arcEnd.x) * 0.5, y: (arcStart.y + arcEnd.y) * 0.5 };

  if (spec.fluxDirection === 'BLOCKED') {
    drawLine(ctx, hexToRgba(COLORS.CrimsonAlert, 0.55), arcStart, arcEnd, 2, 'round', [5, 5]);
    if (s2 > 0.18) {
      drawBlockX(ctx, midArc, 8, COLORS.CrimsonAlert);
    }
  } else if (spec.fluxDirection === 'EFFLUX') {
    drawLine(ctx, hexToRgba(secondary, 0.7), targetPos, { x: targetPos.x - 42, y: targetPos.y + 24 }, 2.4, 'round');
    if (s2 > 0.1) {
      for (let i = 0; i < 2; i++) {
        const t = (s2 + i * 0.45) % 1;
        drawCircle(
          ctx,
          secondary,
          4.2,
          lerpOffset(targetPos, { x: targetPos.x - 44, y: targetPos.y + 26 }, t)
        );
      }
    }
    drawLine(ctx, hexToRgba(primary, 0.55), arcStart, arcEnd, 2, 'round', [4, 4]);
  } else {
    const fluxColor =
      spec.fluxDirection === 'CASCADE_DOWN' ? COLORS.AmberEnzyme : primary;
    drawLine(ctx, hexToRgba(fluxColor, 0.72), arcStart, arcEnd, 2.4, 'round');
    if (s2 > 0.08) {
      const count = spec.fluxDirection === 'CASCADE_DOWN' ? 1 : 2;
      for (let i = 0; i < count; i++) {
        const t = (s2 + i * 0.5) % 1;
        const p =
          spec.fluxDirection === 'INFLUX'
            ? lerpOffset(entryPos, dsCenter, t)
            : lerpOffset(arcStart, arcEnd, t);
        drawCircle(ctx, fluxColor, 4.4, p);
      }
    }
  }

  drawBoundedTag(
    ctx,
    w,
    h,
    spec.fluxSpeciesLabel,
    { x: midArc.x, y: midArc.y - 18 },
    spec.fluxDirection === 'BLOCKED' ? COLORS.CrimsonAlert : secondary,
    undefined,
    8.8
  );

  // Subtle watermark tag reminding exclusivity to this drug
  if (outcome > 0.3) {
    ctx.save();
    ctx.font = '600 9px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = hexToRgba(COLORS.BioEmerald, 0.78 * outcome);
    ctx.textAlign = 'right';
    ctx.fillText(
      `Simulação exclusiva · ${drugName.slice(0, 20)}`,
      w - 14,
      Math.min(h - 32, minD * 0.92)
    );
    ctx.restore();
  }
}
