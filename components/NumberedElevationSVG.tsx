import React from 'react';
import { Unit, ProfileSystem, WindowNode } from '../types';
import {
  KURTOGLU_58T_CATALOG,
  KURTOGLU_KTR64T_CATALOG,
  KURTOGLU_70T_CATALOG,
  KURTOGLU_51LS_CATALOG,
  ASAS_RWT64_CATALOG,
  ASAS_RWT75_CATALOG,
  GLASS_TYPES,
} from '../constants';

const ALL_CATALOGS = [
  ...KURTOGLU_58T_CATALOG,
  ...KURTOGLU_KTR64T_CATALOG,
  ...KURTOGLU_70T_CATALOG,
  ...KURTOGLU_51LS_CATALOG,
  ...ASAS_RWT64_CATALOG,
  ...ASAS_RWT75_CATALOG,
];

export type PieceGroup = 'frame' | 'mullion' | 'sash' | 'bead';

export interface ProductionPiece {
  pieceNumber: number;
  group: PieceGroup;
  code: string;
  labelTr: string;
  labelEn: string;
  orientation: string; // Sol, Sağ, A, Ü, Dky., Yty., F
  length: number; // mm
  angleLeft: number; // 45 or 90
  angleRight: number; // 45 or 90
  weightPerMeter: number;
  isArched?: boolean;
  // Coordinates for placing the callout badge on the SVG drawing
  badgeX?: number;
  badgeY?: number;
}

export interface ProductionGlassPane {
  paneCode: string; // C1, C2, ...
  width: number;
  height: number;
  area: number; // m²
  weight: number; // kg
  type: string;
  isOpening: boolean;
  shape: string;
  cx: number;
  cy: number;
}

export interface UnitProductionData {
  pieces: ProductionPiece[];
  glasses: ProductionGlassPane[];
  frameCode: string;
  sashCode: string;
  mullionCode: string;
  beadCode: string;
  isSliding: boolean;
  totalProfileKg: number;
  totalGlassKg: number;
  totalAreaM2: number;
  sashCount: number;
  mullionCount: number;
  frameWidth: number;
}

export function extractUnitProductionData(unit: Unit, system: ProfileSystem): UnitProductionData {
  const safeW = Number.isFinite(unit.width) && unit.width > 0 ? unit.width : 1000;
  const safeH = Number.isFinite(unit.height) && unit.height > 0 ? unit.height : 1000;
  const config = system.correctionConfig || {
    sashOverlap: 8,
    glassClearance: 5,
    mullionCorrection: 0,
    frameCornerWelding: 0,
  };
  const frameWidth = system.frameWidth || 60;
  const isSliding =
    system.type === 'sliding' ||
    system.name.toLowerCase().includes('sürme') ||
    system.name.toLowerCase().includes('sliding');

  let frameCode = system.profileCodes?.frame || 'KASA';
  let frameWeight = system.profileWeights?.frame || 1.25;
  let sashCode = system.profileCodes?.sash || 'KANAT';
  let sashWeight = system.profileWeights?.sash || 1.35;
  let mullionCode = system.profileCodes?.mullion || 'ORTA KAYIT';
  let mullionWeight = system.profileWeights?.mullion || 1.45;
  const beadCode = system.profileCodes?.glazingBead || 'CAM ÇITASI';
  const beadWeight = system.profileWeights?.glazingBead || 0.28;

  const findCat = (code?: string) => (code ? ALL_CATALOGS.find(c => c.code === code) : undefined);

  if (unit.selectedFrameProfile) {
    const m = findCat(unit.selectedFrameProfile);
    frameCode = unit.selectedFrameProfile;
    if (m) frameWeight = m.weight;
  }
  if (unit.selectedSashProfile) {
    const m = findCat(unit.selectedSashProfile);
    sashCode = unit.selectedSashProfile;
    if (m) sashWeight = m.weight;
  }
  if (unit.selectedMullionProfile) {
    const m = findCat(unit.selectedMullionProfile);
    mullionCode = unit.selectedMullionProfile;
    if (m) mullionWeight = m.weight;
  }

  const pieces: ProductionPiece[] = [];
  const glasses: ProductionGlassPane[] = [];
  let seq = 1;
  let beadSeq = 1;
  let glassSeq = 1;
  let sashCount = 0;
  let mullionCount = 0;

  const frameAngle = isSliding ? 90 : 45;
  const frameW = safeW + 2 * config.frameCornerWelding;
  const frameH = safeH + 2 * config.frameCornerWelding;
  const isArch = unit.shape === 'arch';
  const archR = isArch ? (unit.archHeight && unit.archHeight > 0 ? unit.archHeight : safeW / 2) : 0;
  const sideFrameH = isArch ? Math.max(100, frameH - archR) : frameH;
  const bottomFw = unit.hasThreshold ? Math.min(15, frameWidth) : frameWidth;
  const glassTypeObj = GLASS_TYPES.find(g => g.id === unit.glassType) || GLASS_TYPES[0];

  // Frame pieces (1..4) — exact same order as optimizationService.extractCuts
  pieces.push({
    pieceNumber: seq++,
    group: 'frame',
    code: frameCode,
    labelTr: isSliding ? 'Kasa Yan Dikme' : 'Kasa Profili',
    labelEn: isSliding ? 'Frame Jamb' : 'Frame Profile',
    orientation: 'Sol',
    length: Math.round(sideFrameH),
    angleLeft: isArch ? 90 : frameAngle,
    angleRight: frameAngle,
    weightPerMeter: frameWeight,
    badgeX: frameWidth / 2,
    badgeY: isArch ? archR + (safeH - archR) * 0.5 : safeH * 0.5,
  });
  pieces.push({
    pieceNumber: seq++,
    group: 'frame',
    code: frameCode,
    labelTr: isSliding ? 'Kasa Yan Dikme' : 'Kasa Profili',
    labelEn: isSliding ? 'Frame Jamb' : 'Frame Profile',
    orientation: 'Sağ',
    length: Math.round(sideFrameH),
    angleLeft: frameAngle,
    angleRight: isArch ? 90 : frameAngle,
    weightPerMeter: frameWeight,
    badgeX: safeW - frameWidth / 2,
    badgeY: isArch ? archR + (safeH - archR) * 0.5 : safeH * 0.5,
  });
  pieces.push({
    pieceNumber: seq++,
    group: 'frame',
    code: frameCode,
    labelTr: isSliding ? 'Kasa Alt Ray' : unit.hasThreshold ? 'Alüminyum Eşik' : 'Kasa Profili',
    labelEn: isSliding ? 'Bottom Track' : unit.hasThreshold ? 'Threshold' : 'Frame Profile',
    orientation: 'A',
    length: Math.round(frameW),
    angleLeft: frameAngle,
    angleRight: frameAngle,
    weightPerMeter: frameWeight,
    badgeX: safeW * 0.5,
    badgeY: safeH - bottomFw / 2,
  });
  if (isArch) {
    const arcLen = Math.round(Math.PI * (safeW / 2));
    pieces.push({
      pieceNumber: seq++,
      group: 'frame',
      code: frameCode,
      labelTr: 'Kemerli Kasa Profili (Bükümlü)',
      labelEn: 'Arched Frame Profile (Bent)',
      orientation: 'F',
      length: arcLen,
      angleLeft: 90,
      angleRight: 90,
      weightPerMeter: frameWeight,
      isArched: true,
      badgeX: safeW * 0.5,
      badgeY: Math.max(frameWidth * 0.6, 20),
    });
  } else {
    pieces.push({
      pieceNumber: seq++,
      group: 'frame',
      code: frameCode,
      labelTr: isSliding ? 'Kasa Üst Ray' : 'Kasa Profili',
      labelEn: isSliding ? 'Top Track' : 'Frame Profile',
      orientation: 'Ü',
      length: Math.round(frameW),
      angleLeft: frameAngle,
      angleRight: frameAngle,
      weightPerMeter: frameWeight,
      badgeX: safeW * 0.5,
      badgeY: frameWidth / 2,
    });
  }

  const traverse = (node: WindowNode, x0: number, y0: number, w: number, h: number) => {
    if (node.type === 'container' && node.children?.length === 2 && node.splitRatio) {
      const isVert = node.direction === 'vertical';
      const rawLength = isVert ? h : w;
      const mullionCutLen = rawLength - 2 * frameWidth + config.mullionCorrection;
      const avail = Math.max(1, isVert ? w - frameWidth : h - frameWidth);
      const s1 = avail * node.splitRatio[0];
      const s2 = avail * node.splitRatio[1];

      if (mullionCutLen > 0) {
        mullionCount++;
        pieces.push({
          pieceNumber: seq++,
          group: 'mullion',
          code: mullionCode,
          labelTr: isVert ? 'Dikey Orta Kayıt' : 'Yatay Orta Kayıt',
          labelEn: isVert ? 'Vertical Mullion' : 'Horizontal Transom',
          orientation: isVert ? 'Dky.' : 'Yty.',
          length: Math.round(mullionCutLen),
          angleLeft: 90,
          angleRight: 90,
          weightPerMeter: mullionWeight,
          badgeX: isVert ? x0 + s1 + frameWidth / 2 : x0 + w / 2,
          badgeY: isVert ? y0 + h / 2 : y0 + s1 + frameWidth / 2,
        });
      }

      traverse(node.children[0], x0, y0, isVert ? s1 : w, isVert ? h : s1);
      traverse(
        node.children[1],
        isVert ? x0 + s1 + frameWidth : x0,
        isVert ? y0 : y0 + s1 + frameWidth,
        isVert ? s2 : w,
        isVert ? h : s2
      );
      return;
    }

    if (node.type === 'void') return;

    const isOpening = !!(node.openingType && node.openingType !== 'fixed');
    const innerX = x0 + frameWidth;
    const innerY = y0 + frameWidth;
    const innerW = Math.max(20, w - 2 * frameWidth);
    const innerH = Math.max(20, h - frameWidth - (y0 + h >= safeH - 1 ? bottomFw : frameWidth));
    const sashProfileW = 55;

    let beadW = innerW;
    let beadH = innerH;
    let glassW = innerW - 2 * config.glassClearance;
    let glassH = innerH - 2 * config.glassClearance;

    if (isOpening) {
      sashCount++;
      const sashCutW = innerW + 2 * config.sashOverlap + 2 * config.frameCornerWelding;
      const sashCutH = innerH + 2 * config.sashOverlap + 2 * config.frameCornerWelding;
      const sashMidX = innerX + innerW / 2;
      const sashMidY = innerY + innerH / 2;

      if (sashCutW > 0 && sashCutH > 0) {
        pieces.push({
          pieceNumber: seq++,
          group: 'sash',
          code: sashCode,
          labelTr: 'Kanat Profili',
          labelEn: 'Sash Profile',
          orientation: 'Sol',
          length: Math.round(sashCutH),
          angleLeft: 45,
          angleRight: 45,
          weightPerMeter: sashWeight,
          badgeX: innerX + sashProfileW * 0.5,
          badgeY: sashMidY,
        });
        pieces.push({
          pieceNumber: seq++,
          group: 'sash',
          code: sashCode,
          labelTr: 'Kanat Profili',
          labelEn: 'Sash Profile',
          orientation: 'Sağ',
          length: Math.round(sashCutH),
          angleLeft: 45,
          angleRight: 45,
          weightPerMeter: sashWeight,
          badgeX: innerX + innerW - sashProfileW * 0.5,
          badgeY: sashMidY,
        });
        pieces.push({
          pieceNumber: seq++,
          group: 'sash',
          code: sashCode,
          labelTr: 'Kanat Profili',
          labelEn: 'Sash Profile',
          orientation: 'A',
          length: Math.round(sashCutW),
          angleLeft: 45,
          angleRight: 45,
          weightPerMeter: sashWeight,
          badgeX: sashMidX,
          badgeY: innerY + innerH - sashProfileW * 0.5,
        });
        pieces.push({
          pieceNumber: seq++,
          group: 'sash',
          code: sashCode,
          labelTr: 'Kanat Profili',
          labelEn: 'Sash Profile',
          orientation: 'Ü',
          length: Math.round(sashCutW),
          angleLeft: 45,
          angleRight: 45,
          weightPerMeter: sashWeight,
          badgeX: sashMidX,
          badgeY: innerY + sashProfileW * 0.5,
        });
      }

      beadW = sashCutW - 2 * sashProfileW;
      beadH = sashCutH - 2 * sashProfileW;
      glassW = beadW - 2 * config.glassClearance;
      glassH = beadH - 2 * config.glassClearance;
    }

    if (beadW > 0 && beadH > 0 && !isSliding) {
      const bPrefix = 100; // distinct from frame/mullion/sash piece numbers (displayed as Ç1, Ç2...)
      pieces.push(
        {
          pieceNumber: bPrefix + beadSeq++,
          group: 'bead',
          code: beadCode,
          labelTr: 'Cam Çıtası',
          labelEn: 'Glazing Bead',
          orientation: 'Sol',
          length: Math.round(beadH),
          angleLeft: 45,
          angleRight: 45,
          weightPerMeter: beadWeight,
        },
        {
          pieceNumber: bPrefix + beadSeq++,
          group: 'bead',
          code: beadCode,
          labelTr: 'Cam Çıtası',
          labelEn: 'Glazing Bead',
          orientation: 'Sağ',
          length: Math.round(beadH),
          angleLeft: 45,
          angleRight: 45,
          weightPerMeter: beadWeight,
        },
        {
          pieceNumber: bPrefix + beadSeq++,
          group: 'bead',
          code: beadCode,
          labelTr: 'Cam Çıtası',
          labelEn: 'Glazing Bead',
          orientation: 'A',
          length: Math.round(beadW),
          angleLeft: 45,
          angleRight: 45,
          weightPerMeter: beadWeight,
        },
        {
          pieceNumber: bPrefix + beadSeq++,
          group: 'bead',
          code: beadCode,
          labelTr: 'Cam Çıtası',
          labelEn: 'Glazing Bead',
          orientation: 'Ü',
          length: Math.round(beadW),
          angleLeft: 45,
          angleRight: 45,
          weightPerMeter: beadWeight,
        }
      );
    }

    const rGW = Math.max(0, Math.round(glassW));
    const rGH = Math.max(0, Math.round(glassH));
    const area = (rGW * rGH) / 1000000;
    const weight = area * (glassTypeObj?.thickness || 24) * 2.5;
    glasses.push({
      paneCode: `C${glassSeq++}`,
      width: rGW,
      height: rGH,
      area,
      weight,
      type: glassTypeObj?.name || unit.glassType || 'Isıcam',
      isOpening,
      shape: unit.shape || 'rect',
      cx: innerX + innerW / 2,
      cy: innerY + innerH / 2,
    });
  };

  traverse(unit.rootNode, 0, 0, safeW, safeH);

  const totalProfileKg = pieces.reduce((sum, p) => sum + (p.length / 1000) * p.weightPerMeter, 0);
  const totalGlassKg = glasses.reduce((sum, g) => sum + g.weight, 0);
  const totalAreaM2 = (safeW * safeH) / 1000000;

  return {
    pieces,
    glasses,
    frameCode,
    sashCode,
    mullionCode,
    beadCode,
    isSliding,
    totalProfileKg,
    totalGlassKg,
    totalAreaM2,
    sashCount,
    mullionCount,
    frameWidth,
  };
}

interface NumberedElevationSVGProps {
  unit: Unit;
  system: ProfileSystem;
  data?: UnitProductionData;
  viewPerspective?: 'interior' | 'exterior';
  compact?: boolean; // thumbnail mode for QC checklist table
  showCallouts?: boolean;
  showDimensions?: boolean;
  className?: string;
}

const getYCuts = (node: WindowNode, y0: number, h: number, fw: number): number[] => {
  if (!node || node.type !== 'container' || !node.children || node.children.length !== 2 || !node.splitRatio) {
    return [];
  }
  if (node.direction === 'horizontal') {
    const avail = Math.max(1, h - fw);
    const s1 = avail * node.splitRatio[0];
    const span1 = s1 + fw / 2;
    return [
      ...getYCuts(node.children[0], y0, span1, fw),
      y0 + span1,
      ...getYCuts(node.children[1], y0 + span1, h - span1, fw),
    ];
  }
  return [
    ...getYCuts(node.children[0], y0, h, fw),
    ...getYCuts(node.children[1], y0, h, fw),
  ];
};

const getXCuts = (node: WindowNode, x0: number, w: number, fw: number): number[] => {
  if (!node || node.type !== 'container' || !node.children || node.children.length !== 2 || !node.splitRatio) {
    return [];
  }
  if (node.direction === 'vertical') {
    const avail = Math.max(1, w - fw);
    const s1 = avail * node.splitRatio[0];
    const span1 = s1 + fw / 2;
    return [
      ...getXCuts(node.children[0], x0, span1, fw),
      x0 + span1,
      ...getXCuts(node.children[1], x0 + span1, w - span1, fw),
    ];
  }
  return [
    ...getXCuts(node.children[0], x0, w, fw),
    ...getXCuts(node.children[1], x0, w, fw),
  ];
};

const buildSegments = (cuts: number[], total: number) => {
  const clean = cuts
    .filter(c => c > 10 && c < total - 10)
    .map(c => Math.round(c))
    .filter((v, i, a) => a.indexOf(v) === i)
    .sort((a, b) => a - b);
  if (clean.length === 0) return [];
  const pts = [0, ...clean, total];
  const segs: { start: number; end: number; len: number }[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    segs.push({ start: pts[i], end: pts[i + 1], len: Math.round(pts[i + 1] - pts[i]) });
  }
  return segs;
};

export const NumberedElevationSVG: React.FC<NumberedElevationSVGProps> = ({
  unit,
  system,
  data: providedData,
  viewPerspective = 'interior',
  compact = false,
  showCallouts = true,
  showDimensions = true,
  className = '',
}) => {
  const data = providedData || extractUnitProductionData(unit, system);
  const w = Number.isFinite(unit.width) && unit.width > 0 ? unit.width : 1000;
  const h = Number.isFinite(unit.height) && unit.height > 0 ? unit.height : 1000;
  const fw = data.frameWidth;
  const bottomFw = unit.hasThreshold ? Math.min(15, fw) : fw;
  const sashW = 55;
  const shape = unit.shape || 'rect';
  const archR = unit.archHeight && unit.archHeight > 0 ? unit.archHeight : w / 2;

  const baseScale = Math.max(w, h);
  const padLeft = showDimensions && !compact ? Math.max(125, Math.round(baseScale * 0.14)) : Math.max(20, Math.round(baseScale * 0.04));
  const padTop = showDimensions && !compact ? Math.max(115, Math.round(baseScale * 0.12)) : Math.max(20, Math.round(baseScale * 0.04));
  const padRight = showDimensions && !compact ? Math.max(125, Math.round(baseScale * 0.14)) : Math.max(20, Math.round(baseScale * 0.04));
  const padBottom = showDimensions && !compact ? Math.max(115, Math.round(baseScale * 0.12)) : Math.max(20, Math.round(baseScale * 0.04));

  const sw = Math.max(1.5, baseScale * 0.0022);
  const badgeR = Math.max(26, Math.round(baseScale * 0.029));
  const badgeFont = Math.round(badgeR * 1.15);
  const dimFont = Math.max(26, Math.round(baseScale * 0.032));
  const tick = Math.max(10, Math.round(baseScale * 0.011));

  const outerPath =
    shape === 'arch'
      ? `M 0,${h} L 0,${archR} A ${w / 2},${archR} 0 0 1 ${w},${archR} L ${w},${h} Z`
      : shape === 'triangle'
        ? `M 0,${h} L ${w / 2},0 L ${w},${h} Z`
        : `M 0,0 L ${w},0 L ${w},${h} L 0,${h} Z`;

  const innerPath =
    shape === 'arch'
      ? `M ${fw},${h - bottomFw} L ${fw},${archR} A ${Math.max(10, w / 2 - fw)},${Math.max(10, archR - fw)} 0 0 1 ${w - fw},${archR} L ${w - fw},${h - bottomFw} Z`
      : shape === 'triangle'
        ? `M ${fw * 1.6},${h - bottomFw} L ${w / 2},${fw * 1.6} L ${w - fw * 1.6},${h - bottomFw} Z`
        : `M ${fw},${fw} L ${w - fw},${fw} L ${w - fw},${h - bottomFw} L ${fw},${h - bottomFw} Z`;

  const clipId = `elev-clip-${unit.id}-${compact ? 'c' : 'f'}`.replace(/[^a-zA-Z0-9_-]/g, '');

  const mapX = (px: number) => (viewPerspective === 'exterior' ? w - px : px);

  const renderNode = (node: WindowNode, x0: number, y0: number, nw: number, nh: number): React.ReactNode => {
    if (node.type === 'container' && node.children?.length === 2 && node.splitRatio) {
      const isVert = node.direction === 'vertical';
      const avail = Math.max(1, isVert ? nw - fw : nh - fw);
      const s1 = avail * node.splitRatio[0];
      const s2 = avail * node.splitRatio[1];

      return (
        <g key={node.id}>
          {renderNode(node.children[0], x0, y0, isVert ? s1 : nw, isVert ? nh : s1)}
          <rect
            x={isVert ? x0 + s1 : x0}
            y={isVert ? y0 : y0 + s1}
            width={isVert ? fw : nw}
            height={isVert ? nh : fw}
            fill="#e2e8f0"
            stroke="#0f172a"
            strokeWidth={sw}
          />
          {renderNode(
            node.children[1],
            isVert ? x0 + s1 + fw : x0,
            isVert ? y0 : y0 + s1 + fw,
            isVert ? s2 : nw,
            isVert ? nh : s2
          )}
        </g>
      );
    }

    const innerX = x0 + fw;
    const innerY = y0 + fw;
    const innerW = Math.max(10, nw - 2 * fw);
    const innerH = Math.max(10, nh - fw - (y0 + nh >= h - 1 ? bottomFw : fw));

    if (node.type === 'void') {
      return (
        <g key={node.id}>
          <rect x={innerX} y={innerY} width={innerW} height={innerH} fill="#f8fafc" stroke="#64748b" strokeWidth={sw} strokeDasharray={`${sw * 4},${sw * 3}`} />
          <line x1={innerX} y1={innerY} x2={innerX + innerW} y2={innerY + innerH} stroke="#94a3b8" strokeWidth={sw * 0.8} strokeDasharray={`${sw * 4},${sw * 3}`} />
          <line x1={innerX + innerW} y1={innerY} x2={innerX} y2={innerY + innerH} stroke="#94a3b8" strokeWidth={sw * 0.8} strokeDasharray={`${sw * 4},${sw * 3}`} />
        </g>
      );
    }

    const isOpening = !!(node.openingType && node.openingType !== 'fixed');
    const gx = isOpening ? innerX + sashW : innerX;
    const gy = isOpening ? innerY + sashW : innerY;
    const gw = isOpening ? Math.max(8, innerW - 2 * sashW) : innerW;
    const gh = isOpening ? Math.max(8, innerH - 2 * sashW) : innerH;
    const oType = node.openingType || 'fixed';
    const dash = `${Math.max(12, baseScale * 0.014)},${Math.max(8, baseScale * 0.009)}`;

    return (
      <g key={node.id}>
        {isOpening && (
          <>
            <rect x={innerX} y={innerY} width={innerW} height={innerH} fill="#cbd5e1" stroke="#0f172a" strokeWidth={sw} />
            {/* 45° miter corner lines on sash */}
            <line x1={innerX} y1={innerY} x2={gx} y2={gy} stroke="#334155" strokeWidth={sw * 0.8} />
            <line x1={innerX + innerW} y1={innerY} x2={gx + gw} y2={gy} stroke="#334155" strokeWidth={sw * 0.8} />
            <line x1={innerX} y1={innerY + innerH} x2={gx} y2={gy + gh} stroke="#334155" strokeWidth={sw * 0.8} />
            <line x1={innerX + innerW} y1={innerY + innerH} x2={gx + gw} y2={gy + gh} stroke="#334155" strokeWidth={sw * 0.8} />
          </>
        )}
        {/* Glass pane */}
        <rect x={gx} y={gy} width={gw} height={gh} fill="#e0f2fe" stroke="#0f172a" strokeWidth={sw * 0.9} />

        {/* Opening lines */}
        {oType.includes('left') && !oType.includes('sliding') && (
          <>
            <line x1={gx} y1={gy} x2={gx + gw} y2={gy + gh / 2} stroke="#0f172a" strokeWidth={sw} strokeDasharray={dash} />
            <line x1={gx} y1={gy + gh} x2={gx + gw} y2={gy + gh / 2} stroke="#0f172a" strokeWidth={sw} strokeDasharray={dash} />
          </>
        )}
        {oType.includes('right') && !oType.includes('sliding') && (
          <>
            <line x1={gx + gw} y1={gy} x2={gx} y2={gy + gh / 2} stroke="#0f172a" strokeWidth={sw} strokeDasharray={dash} />
            <line x1={gx + gw} y1={gy + gh} x2={gx} y2={gy + gh / 2} stroke="#0f172a" strokeWidth={sw} strokeDasharray={dash} />
          </>
        )}
        {oType.includes('tilt') && (
          <>
            <line x1={gx} y1={gy + gh} x2={gx + gw / 2} y2={gy} stroke="#0f172a" strokeWidth={sw} strokeDasharray={dash} />
            <line x1={gx + gw} y1={gy + gh} x2={gx + gw / 2} y2={gy} stroke="#0f172a" strokeWidth={sw} strokeDasharray={dash} />
          </>
        )}
        {oType.includes('sliding') && (
          <g>
            <line x1={gx + gw * 0.2} y1={gy + gh / 2} x2={gx + gw * 0.8} y2={gy + gh / 2} stroke="#0f172a" strokeWidth={sw * 1.4} />
            <polyline
              points={`${gx + gw * 0.72},${gy + gh / 2 - gh * 0.06} ${gx + gw * 0.8},${gy + gh / 2} ${gx + gw * 0.72},${gy + gh / 2 + gh * 0.06}`}
              fill="none"
              stroke="#0f172a"
              strokeWidth={sw * 1.4}
            />
          </g>
        )}

        {/* Hinges & handle markers (simplified CAD symbols) */}
        {isOpening && !oType.includes('sliding') && !compact && (
          <>
            {oType.includes('left') && (
              <>
                <rect x={innerX - sw * 2} y={innerY + innerH * 0.14} width={sw * 6} height={Math.max(24, innerH * 0.06)} fill="#0f172a" />
                <rect x={innerX - sw * 2} y={innerY + innerH * 0.8} width={sw * 6} height={Math.max(24, innerH * 0.06)} fill="#0f172a" />
                {/* Handle */}
                <rect x={innerX + innerW - sashW * 0.65} y={innerY + innerH * 0.46} width={sashW * 0.35} height={Math.max(40, innerH * 0.08)} fill="#0f172a" rx={sw} />
              </>
            )}
            {oType.includes('right') && (
              <>
                <rect x={innerX + innerW - sw * 4} y={innerY + innerH * 0.14} width={sw * 6} height={Math.max(24, innerH * 0.06)} fill="#0f172a" />
                <rect x={innerX + innerW - sw * 4} y={innerY + innerH * 0.8} width={sw * 6} height={Math.max(24, innerH * 0.06)} fill="#0f172a" />
                {/* Handle */}
                <rect x={innerX + sashW * 0.3} y={innerY + innerH * 0.46} width={sashW * 0.35} height={Math.max(40, innerH * 0.08)} fill="#0f172a" rx={sw} />
              </>
            )}
          </>
        )}
      </g>
    );
  };

  const xSegs = buildSegments(getXCuts(unit.rootNode, 0, w, fw), w);
  const ySegs = buildSegments(getYCuts(unit.rootNode, 0, h, fw), h);

  return (
    <svg
      viewBox={`${-padLeft} ${-padTop} ${w + padLeft + padRight} ${h + padTop + padBottom}`}
      className={`w-full h-full select-none ${className}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <clipPath id={clipId}>
          <path d={innerPath} />
        </clipPath>
      </defs>

      {/* Main unit graphic (mirrored cleanly if exterior view) */}
      <g transform={viewPerspective === 'exterior' ? `translate(${w}, 0) scale(-1, 1)` : undefined}>
        {/* Outer frame */}
        <path d={outerPath} fill="#e2e8f0" stroke="#0f172a" strokeWidth={sw * 1.4} />
        {/* Inner opening */}
        <g clipPath={`url(#${clipId})`}>{renderNode(unit.rootNode, 0, 0, w, h)}</g>
        <path d={innerPath} fill="none" stroke="#0f172a" strokeWidth={sw * 1.1} />

        {/* Miter lines on outer rect corners */}
        {shape === 'rect' && !data.isSliding && (
          <g stroke="#334155" strokeWidth={sw * 0.85}>
            <line x1={0} y1={0} x2={fw} y2={fw} />
            <line x1={w} y1={0} x2={w - fw} y2={fw} />
            <line x1={0} y1={h} x2={fw} y2={h - bottomFw} />
            <line x1={w} y1={h} x2={w - fw} y2={h - bottomFw} />
          </g>
        )}

        {/* Threshold strip if present */}
        {unit.hasThreshold && (
          <rect x={0} y={h - bottomFw} width={w} height={bottomFw} fill="#94a3b8" stroke="#0f172a" strokeWidth={sw} />
        )}
      </g>

      {/* Glass pane tags (always upright) */}
      {showCallouts && !compact && data.glasses.map(g => {
        const cx = mapX(g.cx);
        const cy = g.cy;
        const boxW = Math.max(105, dimFont * 4.4);
        const boxH = Math.max(58, dimFont * 2.1);
        return (
          <g key={g.paneCode}>
            <rect
              x={cx - boxW / 2}
              y={cy - boxH / 2}
              width={boxW}
              height={boxH}
              rx={sw * 2}
              fill="rgba(255,255,255,0.92)"
              stroke="#0369a1"
              strokeWidth={sw * 1.1}
            />
            <text
              x={cx}
              y={cy - boxH * 0.1}
              textAnchor="middle"
              fill="#0c4a6e"
              fontSize={dimFont * 0.85}
              fontWeight="900"
              fontFamily="monospace"
            >
              {g.paneCode}
            </text>
            <text
              x={cx}
              y={cy + boxH * 0.3}
              textAnchor="middle"
              fill="#334155"
              fontSize={dimFont * 0.62}
              fontWeight="700"
              fontFamily="monospace"
            >
              {g.width}×{g.height}
            </text>
          </g>
        );
      })}

      {/* Numbered profile callout circles (always upright, crisp LogiKal black-on-white) */}
      {showCallouts && !compact && data.pieces
        .filter(p => p.group !== 'bead' && p.badgeX !== undefined && p.badgeY !== undefined)
        .map(p => {
          const cx = mapX(p.badgeX!);
          const cy = p.badgeY!;
          const isFrame = p.group === 'frame';
          const isMullion = p.group === 'mullion';
          const borderCol = isFrame ? '#0f172a' : isMullion ? '#047857' : '#1d4ed8';
          const textCol = isFrame ? '#0f172a' : isMullion ? '#065f46' : '#1e3a8a';
          return (
            <g key={`b-${p.pieceNumber}`}>
              <circle cx={cx} cy={cy} r={badgeR} fill="#ffffff" stroke={borderCol} strokeWidth={sw * 1.3} />
              <text
                x={cx}
                y={cy + badgeFont * 0.35}
                textAnchor="middle"
                fill={textCol}
                fontSize={badgeFont}
                fontWeight="900"
                fontFamily="system-ui, sans-serif"
              >
                {p.pieceNumber}
              </text>
            </g>
          );
        })}

      {/* Dimensions */}
      {showDimensions && !compact && (
        <g stroke="#334155" strokeWidth={sw * 0.85} fontFamily="monospace">
          {/* Top overall width */}
          <line x1={0} y1={-sw * 4} x2={0} y2={-padTop * 0.62 - tick} strokeDasharray={`${sw * 3},${sw * 2}`} opacity="0.6" />
          <line x1={w} y1={-sw * 4} x2={w} y2={-padTop * 0.62 - tick} strokeDasharray={`${sw * 3},${sw * 2}`} opacity="0.6" />
          <line x1={0} y1={-padTop * 0.56} x2={w} y2={-padTop * 0.56} />
          <line x1={-tick} y1={-padTop * 0.56 + tick} x2={tick} y2={-padTop * 0.56 - tick} strokeWidth={sw * 1.4} />
          <line x1={w - tick} y1={-padTop * 0.56 + tick} x2={w + tick} y2={-padTop * 0.56 - tick} strokeWidth={sw * 1.4} />
          <text
            x={w / 2}
            y={-padTop * 0.66}
            textAnchor="middle"
            fill="#0f172a"
            stroke="none"
            fontSize={dimFont * 1.1}
            fontWeight="900"
          >
            {Math.round(w)}
          </text>

          {/* Left overall height */}
          <line x1={-sw * 4} y1={0} x2={-padLeft * 0.62 - tick} y2={0} strokeDasharray={`${sw * 3},${sw * 2}`} opacity="0.6" />
          <line x1={-sw * 4} y1={h} x2={-padLeft * 0.62 - tick} y2={h} strokeDasharray={`${sw * 3},${sw * 2}`} opacity="0.6" />
          <line x1={-padLeft * 0.56} y1={0} x2={-padLeft * 0.56} y2={h} />
          <line x1={-padLeft * 0.56 - tick} y1={tick} x2={-padLeft * 0.56 + tick} y2={-tick} strokeWidth={sw * 1.4} />
          <line x1={-padLeft * 0.56 - tick} y1={h + tick} x2={-padLeft * 0.56 + tick} y2={h - tick} strokeWidth={sw * 1.4} />
          <text
            x={-padLeft * 0.66}
            y={h / 2}
            textAnchor="middle"
            fill="#0f172a"
            stroke="none"
            fontSize={dimFont * 1.1}
            fontWeight="900"
            transform={`rotate(-90, ${-padLeft * 0.66}, ${h / 2})`}
          >
            {Math.round(h)}
          </text>

          {/* Bottom split segments */}
          {xSegs.map((seg, i) => {
            const sX = viewPerspective === 'exterior' ? w - seg.end : seg.start;
            const eX = viewPerspective === 'exterior' ? w - seg.start : seg.end;
            return (
              <g key={`xs-${i}`}>
                <line x1={sX} y1={h + sw * 4} x2={sX} y2={h + padBottom * 0.58 + tick} strokeDasharray={`${sw * 3},${sw * 2}`} opacity="0.5" />
                <line x1={eX} y1={h + sw * 4} x2={eX} y2={h + padBottom * 0.58 + tick} strokeDasharray={`${sw * 3},${sw * 2}`} opacity="0.5" />
                <line x1={sX} y1={h + padBottom * 0.5} x2={eX} y2={h + padBottom * 0.5} />
                <line x1={sX - tick} y1={h + padBottom * 0.5 + tick} x2={sX + tick} y2={h + padBottom * 0.5 - tick} strokeWidth={sw * 1.2} />
                <line x1={eX - tick} y1={h + padBottom * 0.5 + tick} x2={eX + tick} y2={h + padBottom * 0.5 - tick} strokeWidth={sw * 1.2} />
                <text
                  x={(sX + eX) / 2}
                  y={h + padBottom * 0.8}
                  textAnchor="middle"
                  fill="#1e293b"
                  stroke="none"
                  fontSize={dimFont * 0.9}
                  fontWeight="800"
                >
                  {seg.len}
                </text>
              </g>
            );
          })}

          {/* Right split segments */}
          {ySegs.map((seg, i) => (
            <g key={`ys-${i}`}>
              <line x1={w + sw * 4} y1={seg.start} x2={w + padRight * 0.58 + tick} y2={seg.start} strokeDasharray={`${sw * 3},${sw * 2}`} opacity="0.5" />
              <line x1={w + sw * 4} y1={seg.end} x2={w + padRight * 0.58 + tick} y2={seg.end} strokeDasharray={`${sw * 3},${sw * 2}`} opacity="0.5" />
              <line x1={w + padRight * 0.5} y1={seg.start} x2={w + padRight * 0.5} y2={seg.end} />
              <line x1={w + padRight * 0.5 - tick} y1={seg.start + tick} x2={w + padRight * 0.5 + tick} y2={seg.start - tick} strokeWidth={sw * 1.2} />
              <line x1={w + padRight * 0.5 - tick} y1={seg.end + tick} x2={w + padRight * 0.5 + tick} y2={seg.end - tick} strokeWidth={sw * 1.2} />
              <text
                x={w + padRight * 0.78}
                y={(seg.start + seg.end) / 2}
                textAnchor="middle"
                fill="#1e293b"
                stroke="none"
                fontSize={dimFont * 0.9}
                fontWeight="800"
                transform={`rotate(-90, ${w + padRight * 0.78}, ${(seg.start + seg.end) / 2})`}
              >
                {seg.len}
              </text>
            </g>
          ))}
        </g>
      )}
    </svg>
  );
};

export default NumberedElevationSVG;
