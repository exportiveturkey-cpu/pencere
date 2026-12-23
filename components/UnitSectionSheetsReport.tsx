import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Unit,
  ProfileSystem,
  Language,
  WindowNode,
  isDoorUnit,
} from '../types';
import Visualizer, { getViewBoxWithDimensions } from './Visualizer';
import { SlidingTrackDiagram } from './SlidingTrackDiagram';
import {
  FallbackTechnicalSvg,
  inferPartCategory,
  resolveProfileImageCandidates,
} from './ProfilePartThumb';
import { resolveProfileHexColor } from '../services/ralColorService';
import { printElementViaIframe, downloadElementAsHtml } from '../services/printService';
import {
  Printer,
  Download,
  RotateCw,
  FlipHorizontal2,
  FlipVertical2,
  RotateCcw,
  SlidersHorizontal,
  Layers,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface ProfileOrient {
  rotate: 0 | 90 | 180 | 270;
  flipX: boolean;
  flipY: boolean;
}

const DEFAULT_ORIENT: ProfileOrient = { rotate: 0, flipX: false, flipY: false };
const ORIENT_STORAGE_KEY = 'alumetric_section_profile_orientation';
const CUSTOM_IMAGES_STORAGE_KEY = 'alumetric_custom_profile_images';

interface LeafRect {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  openingType: string;
}

interface CutSegment {
  id: string;
  start: number;
  end: number;
  span: number;
  isOpen: boolean;
  openingType: string;
  glassNet: number;
}

interface UnitSectionModel {
  unit: Unit;
  sys: ProfileSystem;
  isSliding: boolean;
  isDoor: boolean;
  leafCount: number;
  perspective: 'interior' | 'exterior';
  profileHex?: string;
  colorLabel: string;
  frameCode: string;
  sashCode: string;
  mullionCode: string;
  beadCode: string;
  beadLabel: string;
  frameWidth: number;
  bottomFrameWidth: number;
  sashWidth: number;
  frameDepth: number;
  glassThicknessMm: number;
  glassLabel: string;
  cutXRatio: number; // 0..1 across unit width (for A-A vertical line)
  cutYRatio: number; // 0..1 across unit height (for B-B horizontal line)
  verticalSegments: CutSegment[]; // top -> bottom along A-A
  horizontalSegments: CutSegment[]; // left -> right along B-B
  hasAnyOpenVertical: boolean;
  hasAnyOpenHorizontal: boolean;
  usedProfileCodes: { code: string; role: string; category: 'frame' | 'sash' | 'mullion' | 'bead' }[];
  viewBox: string;
}

const fmtMm = (v: number, lang: Language): string => {
  const rounded = Math.round(v);
  if (lang === 'tr') return String(rounded);
  return String(rounded);
};

const findSystemForSection = (unit: Unit, systems: ProfileSystem[]): ProfileSystem => {
  const uSys = (unit.system || '').trim().toLowerCase();
  if (uSys) {
    const exact = systems.find(
      s => s.id.toLowerCase() === uSys || s.name.toLowerCase() === uSys
    );
    if (exact) return exact;
  }
  const code = (unit.selectedFrameProfile || '').toUpperCase();
  if (code.startsWith('58T')) {
    const s = systems.find(x => x.id.includes('58t') || x.name.toUpperCase().includes('58T'));
    if (s) return s;
  }
  if (code.startsWith('70T')) {
    const s = systems.find(x => x.id.includes('70t') || x.name.toUpperCase().includes('70T'));
    if (s) return s;
  }
  if (code.startsWith('51LS')) {
    const s = systems.find(x => x.id.includes('51ls') || x.name.toUpperCase().includes('51LS'));
    if (s) return s;
  }
  if (code.startsWith('64T')) {
    const s = systems.find(x => x.id.includes('64t') || x.name.toUpperCase().includes('64T'));
    if (s) return s;
  }
  return systems[0];
};

const collectLeaves = (
  node: WindowNode | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  fw: number,
  out: LeafRect[]
) => {
  if (!node) return;
  if (node.type === 'container' && node.children?.length === 2 && node.splitRatio) {
    const isVert = node.direction === 'vertical';
    const [r0, r1] = node.splitRatio;
    const totalRatio = r0 + r1 || 1;
    const norm0 = r0 / totalRatio;
    if (isVert) {
      const avail = Math.max(0, w - fw);
      const w0 = avail * norm0;
      const w1 = avail - w0;
      collectLeaves(node.children[0], x, y, w0, h, fw, out);
      collectLeaves(node.children[1], x + w0 + fw, y, w1, h, fw, out);
    } else {
      const avail = Math.max(0, h - fw);
      const h0 = avail * norm0;
      const h1 = avail - h0;
      collectLeaves(node.children[0], x, y, w, h0, fw, out);
      collectLeaves(node.children[1], x, y + h0 + fw, w, h1, fw, out);
    }
    return;
  }
  if (node.type !== 'void') {
    out.push({
      id: node.id,
      x,
      y,
      w,
      h,
      openingType: node.openingType || 'fixed',
    });
  }
};

const isOpening = (openingType?: string) => Boolean(openingType && openingType !== 'fixed');

function inferBeadLabel(beadCode: string, lang: Language): string {
  const s = (beadCode || '').toUpperCase();
  if (!s || s === '-') return lang === 'tr' ? 'Düz Cam Çıtası' : 'Flat Glazing Bead';
  if (s.includes('08-104')) return lang === 'tr' ? 'Düz Cam Çıtası (24mm)' : 'Flat Glazing Bead (24mm)';
  if (s.includes('08-108')) return lang === 'tr' ? 'Düz Cam Çıtası' : 'Flat Glazing Bead';
  if (s.includes('08-102')) return lang === 'tr' ? 'Oval Cam Çıtası' : 'Rounded Glazing Bead';
  return lang === 'tr' ? `Cam Çıtası (${beadCode})` : `Glazing Bead (${beadCode})`;
}

function buildSectionModel(
  unit: Unit,
  sys: ProfileSystem,
  lang: Language
): UnitSectionModel {
  const fw = Math.max(36, Math.round(sys?.frameWidth || 58));
  const bottomFw = unit.hasThreshold ? Math.max(20, Math.round(fw * 0.48)) : fw;
  const sashOverlap = sys?.correctionConfig?.sashOverlap ?? 8;
  const glassClearance = sys?.correctionConfig?.glassClearance ?? 5;
  const sashVisible = Math.max(38, Math.min(72, Math.round(sys?.type === 'sliding' ? 54 : 52)));
  const frameDepth = Math.round(sys?.frameDepth || 60);

  const isSliding =
    sys?.type === 'sliding' || JSON.stringify(unit.rootNode || {}).includes('"sliding"');
  const door = isDoorUnit(unit);

  const leaves: LeafRect[] = [];
  collectLeaves(unit.rootNode, 0, 0, unit.width, unit.height, fw, leaves);
  if (leaves.length === 0) {
    leaves.push({ id: 'root', x: 0, y: 0, w: unit.width, h: unit.height, openingType: 'fixed' });
  }

  // Pick A-A vertical cut X (prefer opening leaf, otherwise widest leaf)
  const sortedForAA = [...leaves].sort((a, b) => {
    const ao = isOpening(a.openingType) ? 1 : 0;
    const bo = isOpening(b.openingType) ? 1 : 0;
    if (ao !== bo) return bo - ao;
    return b.w - a.w;
  });
  const aaLeaf = sortedForAA[0];
  const cutX = Math.max(fw + 10, Math.min(unit.width - fw - 10, aaLeaf.x + aaLeaf.w / 2));

  // Intersect leaves along vertical line X = cutX
  let vLeaves = leaves
    .filter(l => l.x <= cutX + 1 && l.x + l.w >= cutX - 1)
    .sort((a, b) => a.y - b.y);
  if (vLeaves.length === 0) vLeaves = [aaLeaf];

  // Merge duplicates and cap at 3 segments for crisp legibility on landscape A4
  const verticalSegments: CutSegment[] = vLeaves.slice(0, 3).map((l, idx, arr) => {
    const open = isOpening(l.openingType);
    const isTop = idx === 0;
    const isBot = idx === arr.length - 1;
    const topDed = isTop ? fw : Math.round(fw / 2);
    const botDed = isBot ? bottomFw : Math.round(fw / 2);
    const clearH = Math.max(0, l.h - (isTop ? fw : 0) - (isBot ? bottomFw : 0));
    const glassNet = open
      ? Math.max(0, l.h - topDed - botDed + sashOverlap * 2 - sashVisible * 2 - glassClearance * 2)
      : Math.max(0, clearH - glassClearance * 2);
    return {
      id: l.id,
      start: l.y,
      end: l.y + l.h,
      span: Math.round(l.h),
      isOpen: open,
      openingType: l.openingType,
      glassNet: Math.round(glassNet),
    };
  });

  // Pick B-B horizontal cut Y (prefer row intersecting most leaves, breaking ties by opening leaves)
  const candidateYs = Array.from(new Set(leaves.map(l => Math.round(l.y + l.h / 2))));
  let bestY = candidateYs[0] ?? unit.height / 2;
  let bestScore = -1;
  candidateYs.forEach(cy => {
    const hit = leaves.filter(l => l.y <= cy + 1 && l.y + l.h >= cy - 1);
    const openCount = hit.filter(l => isOpening(l.openingType)).length;
    const score = hit.length * 10 + openCount * 3;
    if (score > bestScore) {
      bestScore = score;
      bestY = cy;
    }
  });
  const cutY = Math.max(fw + 10, Math.min(unit.height - fw - 10, bestY));

  let hLeaves = leaves
    .filter(l => l.y <= cutY + 1 && l.y + l.h >= cutY - 1)
    .sort((a, b) => a.x - b.x);
  if (hLeaves.length === 0) hLeaves = [leaves[0]];

  const horizontalSegments: CutSegment[] = hLeaves.slice(0, 4).map((l, idx, arr) => {
    const open = isOpening(l.openingType);
    const isLeft = idx === 0;
    const isRight = idx === arr.length - 1;
    const leftDed = isLeft ? fw : Math.round(fw / 2);
    const rightDed = isRight ? fw : Math.round(fw / 2);
    const clearW = Math.max(0, l.w - (isLeft ? fw : 0) - (isRight ? fw : 0));
    const glassNet = open
      ? Math.max(0, l.w - leftDed - rightDed + sashOverlap * 2 - sashVisible * 2 - glassClearance * 2)
      : Math.max(0, clearW - glassClearance * 2);
    return {
      id: l.id,
      start: l.x,
      end: l.x + l.w,
      span: Math.round(l.w),
      isOpen: open,
      openingType: l.openingType,
      glassNet: Math.round(glassNet),
    };
  });

  const hasAnyOpenVertical = verticalSegments.some(s => s.isOpen);
  const hasAnyOpenHorizontal = horizontalSegments.some(s => s.isOpen);

  // Resolve real profile codes
  const frameCode = (unit.selectedFrameProfile || sys?.profileCodes?.frame || 'KASA').trim();
  const sashCode = (unit.selectedSashProfile || sys?.profileCodes?.sash || 'KANAT').trim();
  const mullionCode = (
    unit.selectedMullionProfile ||
    sys?.profileCodes?.mullion ||
    frameCode
  ).trim();
  const auxBead = (unit.selectedAuxiliaryProfiles || []).find(
    c => c.startsWith('08-') || /cita|çıta|bead/i.test(c)
  );
  const beadCode = (auxBead || sys?.profileCodes?.glazingBead || '').trim();
  const beadLabel = inferBeadLabel(beadCode, lang);

  const usedProfileCodes: UnitSectionModel['usedProfileCodes'] = [];
  const pushCode = (code: string, role: string, category: 'frame' | 'sash' | 'mullion' | 'bead') => {
    if (!code || code === '-') return;
    if (!usedProfileCodes.some(x => x.code === code)) {
      usedProfileCodes.push({ code, role, category });
    }
  };
  pushCode(frameCode, lang === 'tr' ? 'Kasa' : 'Frame', 'frame');
  if (hasAnyOpenVertical || hasAnyOpenHorizontal) {
    pushCode(sashCode, lang === 'tr' ? 'Kanat' : 'Sash', 'sash');
  }
  if (verticalSegments.length > 1 || horizontalSegments.length > 1) {
    pushCode(mullionCode, lang === 'tr' ? 'Orta Kayıt' : 'Mullion', 'mullion');
  }
  if (beadCode) {
    pushCode(beadCode, lang === 'tr' ? 'Cam Çıtası' : 'Glazing Bead', 'bead');
  }

  const glassThicknessMm = Math.max(4, Number(unit.glassThickness) || 24);
  const glassLabel = unit.glassType
    ? `${unit.glassType} (${glassThicknessMm} mm)`
    : `${glassThicknessMm} mm`;

  const colorLabel = (unit.specificColor || unit.color || 'RAL').trim();

  return {
    unit,
    sys,
    isSliding,
    isDoor: door,
    leafCount: Math.max(2, leaves.length),
    perspective: unit.viewPerspective || 'interior',
    profileHex: resolveProfileHexColor(unit.specificColor, unit.color),
    colorLabel,
    frameCode,
    sashCode,
    mullionCode,
    beadCode,
    beadLabel,
    frameWidth: fw,
    bottomFrameWidth: bottomFw,
    sashWidth: sashVisible,
    frameDepth,
    glassThicknessMm,
    glassLabel,
    cutXRatio: Math.max(0.12, Math.min(0.88, cutX / Math.max(1, unit.width))),
    cutYRatio: Math.max(0.12, Math.min(0.88, cutY / Math.max(1, unit.height))),
    verticalSegments,
    horizontalSegments,
    hasAnyOpenVertical,
    hasAnyOpenHorizontal,
    usedProfileCodes,
    viewBox: getViewBoxWithDimensions(unit.width, unit.height),
  };
}

interface ProfileCutNodeProps {
  code: string;
  roleLabel: string;
  category: 'frame' | 'sash' | 'mullion' | 'bead';
  system?: ProfileSystem;
  customImagesMap?: Record<string, string>;
  baseRotate?: number;
  baseFlipX?: boolean;
  baseFlipY?: boolean;
  userOrient?: ProfileOrient;
  widthPx: number;
  heightPx: number;
  badgePosition?: 'top' | 'bottom' | 'left' | 'right' | 'none';
  accentClass?: string;
}

const ProfileCutNode: React.FC<ProfileCutNodeProps> = ({
  code,
  roleLabel,
  category,
  system,
  customImagesMap,
  baseRotate = 0,
  baseFlipX = false,
  baseFlipY = false,
  userOrient = DEFAULT_ORIENT,
  widthPx,
  heightPx,
  badgePosition = 'bottom',
  accentClass = 'border-slate-700 bg-white',
}) => {
  const candidates = useMemo(
    () => resolveProfileImageCandidates(code, system, customImagesMap),
    [code, system, customImagesMap]
  );
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [candidates.join('|')]);

  const activeSrc = idx < candidates.length ? candidates[idx] : '';
  const totalRotate = (baseRotate + userOrient.rotate) % 360;
  const scaleX = (baseFlipX ? -1 : 1) * (userOrient.flipX ? -1 : 1);
  const scaleY = (baseFlipY ? -1 : 1) * (userOrient.flipY ? -1 : 1);

  const transformStyle = `rotate(${totalRotate}deg) scale(${scaleX}, ${scaleY})`;

  const badgeEl =
    badgePosition !== 'none' && code ? (
      <div
        className={`text-[7.5px] font-mono font-bold leading-none text-slate-900 bg-slate-100 border border-slate-400 rounded-[2px] px-1 py-0.5 whitespace-nowrap ${
          badgePosition === 'top'
            ? 'mb-0.5'
            : badgePosition === 'bottom'
            ? 'mt-0.5'
            : badgePosition === 'left'
            ? 'mr-1'
            : 'ml-1'
        }`}
        title={`${roleLabel}: ${code}`}
      >
        {code}
      </div>
    ) : null;

  const isRow = badgePosition === 'left' || badgePosition === 'right';

  return (
    <div
      className={`flex items-center justify-center shrink-0 ${
        isRow ? 'flex-row' : 'flex-col'
      }`}
    >
      {(badgePosition === 'top' || badgePosition === 'left') && badgeEl}
      <div
        className={`relative border rounded-[2px] flex items-center justify-center overflow-hidden ${accentClass}`}
        style={{ width: widthPx, height: heightPx }}
        title={`${roleLabel}: ${code}`}
      >
        {activeSrc ? (
          <img
            src={activeSrc}
            alt={code}
            className="w-[92%] h-[92%] object-contain"
            style={{
              transform: transformStyle,
              mixBlendMode: 'multiply',
            }}
            onError={() => setIdx(prev => prev + 1)}
          />
        ) : (
          <div style={{ transform: transformStyle }} className="w-[82%] h-[82%] flex items-center justify-center">
            <FallbackTechnicalSvg
              category={inferPartCategory(code, roleLabel, category)}
              className="w-full h-full"
            />
          </div>
        )}
      </div>
      {(badgePosition === 'bottom' || badgePosition === 'right') && badgeEl}
    </div>
  );
};

interface InsulatedGlassBridgeProps {
  orientation: 'horizontal' | 'vertical';
  thicknessMm: number;
  lengthPx: number;
  breadthPx: number;
}

const InsulatedGlassBridge: React.FC<InsulatedGlassBridgeProps> = ({
  orientation,
  thicknessMm,
  lengthPx,
  breadthPx,
}) => {
  const gradId = useId();

  if (orientation === 'horizontal') {
    const w = Math.max(44, lengthPx);
    const h = Math.max(26, breadthPx);
    const midY = h / 2;
    const paneOff = Math.max(6, Math.min(10, h * 0.24));
    return (
      <div
        className="relative flex items-center justify-center shrink-0"
        style={{ width: w, height: h }}
      >
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full block">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#dbeafe" />
              <stop offset="50%" stopColor="#f0f9ff" />
              <stop offset="100%" stopColor="#bae6fd" />
            </linearGradient>
          </defs>
          {/* Glass cavity fill */}
          <rect
            x={1}
            y={midY - paneOff}
            width={w - 2}
            height={paneOff * 2}
            fill={`url(#${gradId})`}
            stroke="none"
          />
          {/* Outer & Inner glass panes */}
          <line x1={0} y1={midY - paneOff} x2={w} y2={midY - paneOff} stroke="#0f172a" strokeWidth={1.6} />
          <line x1={0} y1={midY - paneOff + 3} x2={w} y2={midY - paneOff + 3} stroke="#38bdf8" strokeWidth={0.9} />
          <line x1={0} y1={midY + paneOff} x2={w} y2={midY + paneOff} stroke="#0f172a" strokeWidth={1.6} />
          <line x1={0} y1={midY + paneOff - 3} x2={w} y2={midY + paneOff - 3} stroke="#38bdf8" strokeWidth={0.9} />
          {/* Left spacer & right spacer ticks */}
          <rect x={0} y={midY - paneOff + 3} width={4} height={paneOff * 2 - 6} fill="#475569" />
          <rect x={w - 4} y={midY - paneOff + 3} width={4} height={paneOff * 2 - 6} fill="#475569" />
          {/* Center break-lines (zig-zag compression mark) */}
          <path
            d={`M ${w / 2 - 4} ${midY - paneOff - 5} L ${w / 2 - 4} ${midY - 3} L ${w / 2 - 8} ${midY} L ${w / 2} ${midY + 3} L ${w / 2 - 4} ${midY + paneOff + 5}`}
            fill="none"
            stroke="#64748b"
            strokeWidth={0.9}
          />
          <path
            d={`M ${w / 2 + 4} ${midY - paneOff - 5} L ${w / 2 + 4} ${midY - 3} L ${w / 2} ${midY} L ${w / 2 + 8} ${midY + 3} L ${w / 2 + 4} ${midY + paneOff + 5}`}
            fill="none"
            stroke="#64748b"
            strokeWidth={0.9}
          />
        </svg>
        <div className="absolute bg-white border border-slate-700 rounded-[2px] px-1 py-[1px] text-[7.5px] font-mono font-black text-slate-900 leading-none shadow-sm">
          {thicknessMm} mm
        </div>
      </div>
    );
  }

  // Vertical glass bridge for A-A section
  const w = Math.max(26, breadthPx);
  const h = Math.max(46, lengthPx);
  const midX = w / 2;
  const paneOff = Math.max(6, Math.min(10, w * 0.24));
  return (
    <div
      className="relative flex items-center justify-center shrink-0"
      style={{ width: w, height: h }}
    >
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full block">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#dbeafe" />
            <stop offset="50%" stopColor="#f0f9ff" />
            <stop offset="100%" stopColor="#bae6fd" />
          </linearGradient>
        </defs>
        <rect
          x={midX - paneOff}
          y={1}
          width={paneOff * 2}
          height={h - 2}
          fill={`url(#${gradId})`}
        />
        <line x1={midX - paneOff} y1={0} x2={midX - paneOff} y2={h} stroke="#0f172a" strokeWidth={1.6} />
        <line x1={midX - paneOff + 3} y1={0} x2={midX - paneOff + 3} y2={h} stroke="#38bdf8" strokeWidth={0.9} />
        <line x1={midX + paneOff} y1={0} x2={midX + paneOff} y2={h} stroke="#0f172a" strokeWidth={1.6} />
        <line x1={midX + paneOff - 3} y1={0} x2={midX + paneOff - 3} y2={h} stroke="#38bdf8" strokeWidth={0.9} />
        <rect x={midX - paneOff + 3} y={0} width={paneOff * 2 - 6} height={4} fill="#475569" />
        <rect x={midX - paneOff + 3} y={h - 4} width={paneOff * 2 - 6} height={4} fill="#475569" />
        {/* Horizontal break lines */}
        <path
          d={`M ${midX - paneOff - 5} ${h / 2 - 4} L ${midX - 3} ${h / 2 - 4} L ${midX} ${h / 2 - 8} L ${midX + 3} ${h / 2} L ${midX + paneOff + 5} ${h / 2 - 4}`}
          fill="none"
          stroke="#64748b"
          strokeWidth={0.9}
        />
        <path
          d={`M ${midX - paneOff - 5} ${h / 2 + 4} L ${midX - 3} ${h / 2 + 4} L ${midX} ${h / 2} L ${midX + 3} ${h / 2 + 8} L ${midX + paneOff + 5} ${h / 2 + 4}`}
          fill="none"
          stroke="#64748b"
          strokeWidth={0.9}
        />
      </svg>
      <div className="absolute bg-white border border-slate-700 rounded-[2px] px-1 py-[1px] text-[7px] font-mono font-black text-slate-900 leading-none shadow-sm whitespace-nowrap">
        {thicknessMm} mm
      </div>
    </div>
  );
};

interface SectionSheetProps {
  model: UnitSectionModel;
  pageIdx: number;
  totalPages: number;
  lang: Language;
  projectLabel: string;
  operatorName: string;
  dateStr: string;
  timeStr: string;
  orientMap: Record<string, ProfileOrient>;
  customImagesMap: Record<string, string>;
}

const SingleUnitSectionSheet: React.FC<SectionSheetProps> = ({
  model,
  pageIdx,
  totalPages,
  lang,
  projectLabel,
  operatorName,
  dateStr,
  timeStr,
  orientMap,
  customImagesMap,
}) => {
  const isTr = lang === 'tr';
  const { unit, sys } = model;
  const isLast = pageIdx === totalPages - 1;

  const mergedCustomImages = useMemo(
    () => ({ ...customImagesMap, ...(unit.customProfileImages || {}) }),
    [customImagesMap, unit.customProfileImages]
  );

  const getOrient = (code: string): ProfileOrient => orientMap[code] || DEFAULT_ORIENT;

  // Calculate SVG overlay coordinates for A-A & B-B cut lines inside Visualizer's viewBox
  const padX = Math.max(75, Math.round(unit.width * 0.14));
  const padY = Math.max(75, Math.round(unit.height * 0.12));
  const cutX = unit.width * model.cutXRatio;
  const cutY = unit.height * model.cutYRatio;
  const lineExt = Math.max(36, Math.round(Math.min(unit.width, unit.height) * 0.06));
  const labelFontSize = Math.max(42, Math.round(Math.max(unit.width, unit.height) * 0.045));
  const dashSize = Math.max(22, Math.round(Math.max(unit.width, unit.height) * 0.025));

  // Sizing for B-B horizontal assembly
  const bayCount = model.horizontalSegments.length;
  const hGlassLen = bayCount === 1 ? 190 : bayCount === 2 ? 128 : bayCount === 3 ? 90 : 66;
  const vSegCount = model.verticalSegments.length;
  const vGlassLen = vSegCount === 1 ? 132 : vSegCount === 2 ? 78 : 50;

  return (
    <article
      className="bg-white text-slate-900 rounded-2xl shadow-xl border border-slate-300 print:border-none print:shadow-none print:rounded-none print:m-0 font-sans mx-auto flex flex-col justify-between"
      style={{
        width: '100%',
        maxWidth: '285mm',
        minHeight: '190mm',
        padding: '5mm 6mm',
        boxSizing: 'border-box',
        pageBreakAfter: isLast ? 'auto' : 'always',
        breakAfter: isLast ? 'auto' : 'page',
      }}
    >
      {/* Top LogiKal Title Block */}
      <header className="flex items-start justify-between border-b-2 border-slate-900 pb-1.5 mb-2 gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="bg-slate-900 text-white px-2.5 py-1 rounded text-center shrink-0">
            <div className="text-[8px] font-bold uppercase tracking-wider text-slate-300 leading-none">
              {isTr ? 'POZ' : 'POS'}
            </div>
            <div className="text-sm font-black font-mono leading-tight">{unit.name}</div>
          </div>

          <div className="text-[9.5px] leading-snug min-w-0">
            <div className="font-black text-slate-900 text-[11px] flex items-center gap-2 flex-wrap">
              <span>{sys?.name}</span>
              <span className="text-slate-400">|</span>
              <span className="font-semibold text-slate-700">{model.beadLabel}</span>
            </div>
            <div className="flex items-center flex-wrap gap-x-3 gap-y-0.5 text-slate-700 mt-0.5">
              <span>
                <strong className="text-slate-900">{isTr ? 'Adet:' : 'Qty:'}</strong>{' '}
                {unit.quantity || 1}
              </span>
              <span>
                <strong className="text-slate-900">{isTr ? 'Kasa:' : 'Frame:'}</strong>{' '}
                <span className="font-mono font-bold text-slate-900">
                  {unit.width}×{unit.height} mm
                </span>
              </span>
              <span className="inline-flex items-center gap-1">
                <strong className="text-slate-900">{isTr ? 'Yüzey:' : 'Finish:'}</strong>
                {model.profileHex && (
                  <span
                    className="inline-block w-2.5 h-2.5 rounded-full border border-slate-500"
                    style={{ backgroundColor: model.profileHex }}
                  />
                )}
                <span>{model.colorLabel}</span>
              </span>
              <span>
                <strong className="text-slate-900">{isTr ? 'Cam:' : 'Glass:'}</strong>{' '}
                {model.glassLabel}
              </span>
            </div>
          </div>
        </div>

        <div className="text-right text-[9px] leading-snug text-slate-700 shrink-0">
          <div className="font-black text-slate-900 text-[10px]">
            {isTr ? 'Montajlı Kesit Paftası' : 'Assembled Section Sheet'}{' '}
            <span className="text-slate-500 font-semibold">
              ({model.perspective === 'interior'
                ? isTr ? 'İçten Görünüş' : 'Interior View'
                : isTr ? 'Dıştan Görünüş' : 'Exterior View'})
            </span>
          </div>
          <div className="font-bold text-slate-900 truncate max-w-[260px]">{projectLabel}</div>
          <div className="font-mono text-slate-600">
            {dateStr} {timeStr}
            {operatorName.trim() ? ` · ${operatorName.trim()}` : ''}
          </div>
        </div>
      </header>

      {/* Upper Area: Left = Elevation with A-A / B-B Cut Lines | Right = A-A Vertical Section */}
      <div className="grid grid-cols-12 gap-3 items-stretch flex-1 min-h-0">
        {/* Top-Left: RAL Elevation + A-A / B-B overlay */}
        <section className="col-span-7 border border-slate-400 rounded p-2 flex flex-col justify-between bg-slate-50/40">
          <div className="flex items-center justify-between text-[9px] font-bold text-slate-700 border-b border-slate-200 pb-1 mb-1">
            <span>
              {model.perspective === 'interior'
                ? isTr ? 'İçten Görünüş (Kesit Eksenli)' : 'Interior Elevation (With Cut Axes)'
                : isTr ? 'Dıştan Görünüş (Kesit Eksenli)' : 'Exterior Elevation (With Cut Axes)'}
            </span>
            <span className="font-mono text-rose-700 font-black">A-A / B-B</span>
          </div>

          <div className="flex-1 flex items-center justify-center min-h-[210px] max-h-[295px] overflow-hidden">
            <svg
              viewBox={model.viewBox}
              className="w-full h-full"
              style={{ maxHeight: '285px' }}
              preserveAspectRatio="xMidYMid meet"
            >
              <Visualizer
                node={unit.rootNode}
                width={unit.width}
                height={unit.height}
                system={sys}
                selectedNodeId={null}
                onSelectNode={() => {}}
                theme="light"
                shape={unit.shape}
                archHeight={unit.archHeight}
                hasThreshold={unit.hasThreshold}
                lang={lang}
                viewPerspective={model.perspective}
                showDimensions={true}
                showNetGlassDimensions={true}
                unitType={unit.unitType}
                isDoor={model.isDoor}
                profileColorHex={model.profileHex}
              />

              {/* A-A Vertical Section Cut Line */}
              <g>
                <line
                  x1={cutX}
                  y1={-lineExt}
                  x2={cutX}
                  y2={unit.height + lineExt}
                  stroke="#dc2626"
                  strokeWidth={Math.max(4, unit.width * 0.004)}
                  strokeDasharray={`${dashSize} ${Math.round(dashSize * 0.45)} ${Math.round(dashSize * 0.18)} ${Math.round(dashSize * 0.45)}`}
                />
                {/* Top A flag */}
                <path
                  d={`M ${cutX} ${-lineExt} L ${cutX + labelFontSize * 0.65} ${-lineExt - labelFontSize * 0.28} L ${cutX + labelFontSize * 0.65} ${-lineExt + labelFontSize * 0.28} Z`}
                  fill="#dc2626"
                />
                <text
                  x={cutX - labelFontSize * 0.45}
                  y={-lineExt + labelFontSize * 0.12}
                  textAnchor="end"
                  fontSize={labelFontSize}
                  fontWeight={900}
                  fill="#b91c1c"
                  fontFamily="ui-monospace, monospace"
                >
                  A
                </text>
                {/* Bottom A flag */}
                <path
                  d={`M ${cutX} ${unit.height + lineExt} L ${cutX + labelFontSize * 0.65} ${unit.height + lineExt - labelFontSize * 0.28} L ${cutX + labelFontSize * 0.65} ${unit.height + lineExt + labelFontSize * 0.28} Z`}
                  fill="#dc2626"
                />
                <text
                  x={cutX - labelFontSize * 0.45}
                  y={unit.height + lineExt + labelFontSize * 0.28}
                  textAnchor="end"
                  fontSize={labelFontSize}
                  fontWeight={900}
                  fill="#b91c1c"
                  fontFamily="ui-monospace, monospace"
                >
                  A
                </text>
              </g>

              {/* B-B Horizontal Section Cut Line */}
              <g>
                <line
                  x1={-Math.min(padX * 0.72, lineExt * 1.1)}
                  y1={cutY}
                  x2={unit.width + Math.min(padX * 0.72, lineExt * 1.1)}
                  y2={cutY}
                  stroke="#0284c7"
                  strokeWidth={Math.max(4, unit.width * 0.004)}
                  strokeDasharray={`${dashSize} ${Math.round(dashSize * 0.45)} ${Math.round(dashSize * 0.18)} ${Math.round(dashSize * 0.45)}`}
                />
                {/* Left B flag */}
                <path
                  d={`M ${-lineExt} ${cutY} L ${-lineExt - labelFontSize * 0.28} ${cutY - labelFontSize * 0.65} L ${-lineExt + labelFontSize * 0.28} ${cutY - labelFontSize * 0.65} Z`}
                  fill="#0284c7"
                />
                <text
                  x={-lineExt - labelFontSize * 0.05}
                  y={cutY + labelFontSize * 0.95}
                  textAnchor="middle"
                  fontSize={labelFontSize}
                  fontWeight={900}
                  fill="#0369a1"
                  fontFamily="ui-monospace, monospace"
                >
                  B
                </text>
                {/* Right B flag */}
                <path
                  d={`M ${unit.width + lineExt} ${cutY} L ${unit.width + lineExt - labelFontSize * 0.28} ${cutY - labelFontSize * 0.65} L ${unit.width + lineExt + labelFontSize * 0.28} ${cutY - labelFontSize * 0.65} Z`}
                  fill="#0284c7"
                />
                <text
                  x={unit.width + lineExt + labelFontSize * 0.05}
                  y={cutY + labelFontSize * 0.95}
                  textAnchor="middle"
                  fontSize={labelFontSize}
                  fontWeight={900}
                  fill="#0369a1"
                  fontFamily="ui-monospace, monospace"
                >
                  B
                </text>
              </g>

              {/* Keep viewBox clean of clipped flags */}
              <rect
                x={-padX}
                y={-padY}
                width={unit.width + padX * 2}
                height={unit.height + padY * 2}
                fill="none"
                stroke="none"
              />
            </svg>
          </div>

          {/* Sliding Rail Schematic underneath elevation when sliding */}
          {model.isSliding && (
            <div className="mt-1.5 pt-1 border-t border-slate-200 max-w-[300px] mx-auto w-full">
              <SlidingTrackDiagram
                leafCount={model.leafCount}
                hasFlyScreen={Boolean(unit.hasFlyScreen)}
                lang={lang}
              />
            </div>
          )}

          {/* Compact technical legend strip */}
          <div className="mt-1.5 pt-1 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[8px] text-slate-600">
            <div className="flex flex-wrap items-center gap-2">
              {model.usedProfileCodes.map(p => (
                <span key={p.code} className="inline-flex items-center gap-1">
                  <span className="font-bold text-slate-800">{p.role}:</span>
                  <span className="font-mono bg-white border border-slate-300 rounded px-1">
                    {p.code}
                  </span>
                </span>
              ))}
            </div>
            {unit.hasThreshold && (
              <span className="font-bold text-amber-800 bg-amber-50 border border-amber-300 rounded px-1">
                {isTr ? 'Eşikli' : 'With Threshold'}
              </span>
            )}
          </div>
        </section>

        {/* Top-Right: A-A Vertical Section */}
        <section className="col-span-5 border border-slate-400 rounded p-2 flex flex-col justify-between bg-white">
          <div className="flex items-center justify-between text-[9px] font-bold border-b border-slate-200 pb-1 mb-1">
            <span className="text-rose-700 font-black font-mono">
              A - A {isTr ? 'Dikey Kesit' : 'Vertical Section'}
            </span>
            <span className="text-slate-500 text-[8px] font-mono">
              {isTr ? `Derinlik: ~${model.frameDepth} mm` : `Depth: ~${model.frameDepth} mm`}
            </span>
          </div>

          <div className="flex-1 flex items-center justify-center gap-3 py-1">
            {/* DIŞ / İÇ labels beside profile stack */}
            <div className="flex flex-col justify-between h-full py-4 text-[7.5px] font-black text-slate-500 uppercase tracking-wider shrink-0">
              <div className="-rotate-90 origin-center whitespace-nowrap">
                {isTr ? 'DIŞ' : 'EXT'}
              </div>
              <div className="-rotate-90 origin-center whitespace-nowrap text-slate-800">
                {isTr ? 'İÇ' : 'INT'}
              </div>
            </div>

            {/* Vertical assembly stack */}
            <div className="flex flex-col items-center justify-center shrink-0">
              {/* Top Frame */}
              <ProfileCutNode
                code={model.frameCode}
                roleLabel={isTr ? 'Üst Kasa' : 'Top Frame'}
                category="frame"
                system={sys}
                customImagesMap={mergedCustomImages}
                baseRotate={0}
                userOrient={getOrient(model.frameCode)}
                widthPx={56}
                heightPx={40}
                badgePosition="left"
              />

              {/* Segments from top to bottom */}
              {model.verticalSegments.map((seg, sIdx) => (
                <React.Fragment key={`aa-seg-${seg.id}`}>
                  {/* Optional top sash */}
                  {seg.isOpen && (
                    <ProfileCutNode
                      code={model.sashCode}
                      roleLabel={isTr ? 'Üst Kanat' : 'Top Sash'}
                      category="sash"
                      system={sys}
                      customImagesMap={mergedCustomImages}
                      baseRotate={0}
                      userOrient={getOrient(model.sashCode)}
                      widthPx={52}
                      heightPx={34}
                      badgePosition="left"
                      accentClass="border-slate-500 bg-white"
                    />
                  )}

                  {/* Glazing bead marker (top) */}
                  {model.beadCode && (
                    <ProfileCutNode
                      code={model.beadCode}
                      roleLabel={isTr ? 'Cam Çıtası' : 'Glazing Bead'}
                      category="bead"
                      system={sys}
                      customImagesMap={mergedCustomImages}
                      baseRotate={0}
                      userOrient={getOrient(model.beadCode)}
                      widthPx={20}
                      heightPx={16}
                      badgePosition="left"
                      accentClass="border-slate-400 bg-slate-50"
                    />
                  )}

                  {/* Vertical compressed insulated glass */}
                  <InsulatedGlassBridge
                    orientation="vertical"
                    thicknessMm={model.glassThicknessMm}
                    lengthPx={vGlassLen}
                    breadthPx={40}
                  />

                  {/* Optional bottom sash */}
                  {seg.isOpen && (
                    <ProfileCutNode
                      code={model.sashCode}
                      roleLabel={isTr ? 'Alt Kanat' : 'Bottom Sash'}
                      category="sash"
                      system={sys}
                      customImagesMap={mergedCustomImages}
                      baseRotate={180}
                      userOrient={getOrient(model.sashCode)}
                      widthPx={52}
                      heightPx={34}
                      badgePosition="left"
                      accentClass="border-slate-500 bg-white"
                    />
                  )}

                  {/* Transom mullion if another vertical segment follows */}
                  {sIdx < model.verticalSegments.length - 1 && (
                    <ProfileCutNode
                      code={model.mullionCode}
                      roleLabel={isTr ? 'Yatay Kayıt' : 'Transom'}
                      category="mullion"
                      system={sys}
                      customImagesMap={mergedCustomImages}
                      baseRotate={90}
                      userOrient={getOrient(model.mullionCode)}
                      widthPx={54}
                      heightPx={36}
                      badgePosition="left"
                      accentClass="border-slate-700 bg-slate-50"
                    />
                  )}
                </React.Fragment>
              ))}

              {/* Bottom Frame (or Threshold) */}
              <div className="flex items-center">
                <ProfileCutNode
                  code={model.frameCode}
                  roleLabel={unit.hasThreshold ? (isTr ? 'Eşik / Alt Kasa' : 'Threshold / Bottom Frame') : (isTr ? 'Alt Kasa' : 'Bottom Frame')}
                  category="frame"
                  system={sys}
                  customImagesMap={mergedCustomImages}
                  baseRotate={180}
                  userOrient={getOrient(model.frameCode)}
                  widthPx={56}
                  heightPx={unit.hasThreshold ? 28 : 40}
                  badgePosition="left"
                  accentClass={unit.hasThreshold ? 'border-amber-700 bg-amber-50' : 'border-slate-700 bg-white'}
                />
              </div>
            </div>

            {/* Right-side chained vertical dimension ticks */}
            <div className="flex items-stretch gap-2 h-full py-2 shrink-0 select-none">
              {/* Tier 1: Component heights */}
              <div className="flex flex-col justify-between items-center border-l border-slate-700 pl-1 text-[7.5px] font-mono text-slate-800">
                <div className="border-t border-slate-700 pt-0.5 leading-none font-bold">
                  {model.frameWidth}
                </div>
                {model.verticalSegments.map((seg, i) => (
                  <React.Fragment key={`dim-v-${seg.id}`}>
                    {seg.isOpen && (
                      <div className="text-[6.8px] text-slate-600 leading-none">{model.sashWidth}</div>
                    )}
                    <div className="bg-rose-50 border border-rose-300 text-rose-900 font-black px-1 py-0.5 rounded-[2px] leading-none">
                      {fmtMm(seg.glassNet, lang)}
                    </div>
                    {seg.isOpen && (
                      <div className="text-[6.8px] text-slate-600 leading-none">{model.sashWidth}</div>
                    )}
                    {i < model.verticalSegments.length - 1 && (
                      <div className="text-[6.8px] font-bold text-slate-700 border-y border-slate-400 py-0.5 leading-none">
                        {model.frameWidth}
                      </div>
                    )}
                  </React.Fragment>
                ))}
                <div className="border-b border-slate-700 pb-0.5 leading-none font-bold">
                  {model.bottomFrameWidth}
                </div>
              </div>

              {/* Tier 2: Total Unit Height */}
              <div className="flex flex-col items-center justify-center border-l-2 border-slate-900 pl-1 relative">
                <div className="w-2 border-t border-slate-900 absolute top-0 -left-1" />
                <div className="w-2 border-b border-slate-900 absolute bottom-0 -left-1" />
                <div className="-rotate-90 font-mono font-black text-[9.5px] text-slate-900 bg-white px-1 whitespace-nowrap">
                  {unit.height} mm
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Full-Width Band: B-B Horizontal / Plan Section */}
      <section className="mt-2.5 border border-slate-400 rounded p-2 bg-white break-inside-avoid">
        <div className="flex items-center justify-between text-[9px] font-bold border-b border-slate-200 pb-1 mb-1.5">
          <span className="text-sky-700 font-black font-mono">
            B - B {isTr ? 'Yatay / Plan Kesit' : 'Horizontal / Plan Section'}
          </span>
          <div className="flex items-center gap-3 text-[8px] font-mono text-slate-600">
            <span>
              {isTr ? 'Üst: Göz/Bölme Genişlikleri · Alt: Profil & Net Cam Ölçüleri' : 'Top: Bay Widths · Bottom: Profile & Net Glass'}
            </span>
          </div>
        </div>

        {/* Top Dimension Chain: Total Width + Bay Widths */}
        <div className="flex flex-col items-center gap-1 mb-1.5">
          {/* Total width bar */}
          <div className="flex items-center justify-center w-full max-w-[92%]">
            <div className="flex-1 border-t border-slate-900 h-1.5 border-l border-l-slate-900" />
            <span className="px-2 text-[9px] font-mono font-black text-slate-900 leading-none">
              {isTr ? `Toplam: ${unit.width} mm` : `Total: ${unit.width} mm`}
            </span>
            <div className="flex-1 border-t border-slate-900 h-1.5 border-r border-r-slate-900" />
          </div>

          {/* Bay widths */}
          {model.horizontalSegments.length > 1 && (
            <div className="flex items-center justify-center gap-1 w-full max-w-[88%]">
              {model.horizontalSegments.map(seg => (
                <div
                  key={`top-bay-${seg.id}`}
                  className="flex-1 border-t border-sky-600 flex justify-center"
                >
                  <span className="text-[7.5px] font-mono font-bold text-sky-900 bg-sky-50 px-1 -mt-1.5 leading-none border border-sky-200 rounded-[2px]">
                    {seg.span}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Assembled Horizontal Profile Row */}
        <div className="flex items-center justify-center gap-0.5 py-1 overflow-x-auto">
          <div className="text-[7px] font-black text-slate-500 uppercase tracking-wider mr-2 shrink-0 leading-tight text-center">
            <div>{isTr ? 'DIŞ' : 'EXT'}</div>
            <div className="text-slate-300">|</div>
            <div className="text-slate-900">{isTr ? 'İÇ' : 'INT'}</div>
          </div>

          {/* Left Outer Frame */}
          <ProfileCutNode
            code={model.frameCode}
            roleLabel={isTr ? 'Sol Kasa' : 'Left Frame'}
            category="frame"
            system={sys}
            customImagesMap={mergedCustomImages}
            baseRotate={270}
            userOrient={getOrient(model.frameCode)}
            widthPx={42}
            heightPx={54}
            badgePosition="bottom"
          />

          {/* Horizontal Bays */}
          {model.horizontalSegments.map((seg, bIdx) => (
            <React.Fragment key={`bb-bay-${seg.id}`}>
              {/* Left Sash if opening */}
              {seg.isOpen && (
                <ProfileCutNode
                  code={model.sashCode}
                  roleLabel={isTr ? 'Sol Kanat' : 'Left Sash'}
                  category="sash"
                  system={sys}
                  customImagesMap={mergedCustomImages}
                  baseRotate={270}
                  userOrient={getOrient(model.sashCode)}
                  widthPx={34}
                  heightPx={50}
                  badgePosition="bottom"
                  accentClass="border-slate-500 bg-white"
                />
              )}

              {/* Glazing bead (compact) */}
              {model.beadCode && (
                <ProfileCutNode
                  code={model.beadCode}
                  roleLabel={isTr ? 'Cam Çıtası' : 'Glazing Bead'}
                  category="bead"
                  system={sys}
                  customImagesMap={mergedCustomImages}
                  baseRotate={270}
                  userOrient={getOrient(model.beadCode)}
                  widthPx={14}
                  heightPx={24}
                  badgePosition="none"
                  accentClass="border-slate-400 bg-slate-50"
                />
              )}

              {/* Insulated Glass Bridge */}
              <InsulatedGlassBridge
                orientation="horizontal"
                thicknessMm={model.glassThicknessMm}
                lengthPx={hGlassLen}
                breadthPx={40}
              />

              {/* Right Sash if opening */}
              {seg.isOpen && (
                <ProfileCutNode
                  code={model.sashCode}
                  roleLabel={isTr ? 'Sağ Kanat' : 'Right Sash'}
                  category="sash"
                  system={sys}
                  customImagesMap={mergedCustomImages}
                  baseRotate={90}
                  userOrient={getOrient(model.sashCode)}
                  widthPx={34}
                  heightPx={50}
                  badgePosition="bottom"
                  accentClass="border-slate-500 bg-white"
                />
              )}

              {/* Intermediate Mullion / Interlock */}
              {bIdx < model.horizontalSegments.length - 1 && (
                <ProfileCutNode
                  code={model.mullionCode}
                  roleLabel={model.isSliding ? (isTr ? 'Kenet / Orta' : 'Interlock / Mullion') : (isTr ? 'Orta Kayıt' : 'Mullion')}
                  category="mullion"
                  system={sys}
                  customImagesMap={mergedCustomImages}
                  baseRotate={0}
                  userOrient={getOrient(model.mullionCode)}
                  widthPx={40}
                  heightPx={54}
                  badgePosition="bottom"
                  accentClass="border-slate-700 bg-slate-50"
                />
              )}
            </React.Fragment>
          ))}

          {/* Right Outer Frame */}
          <ProfileCutNode
            code={model.frameCode}
            roleLabel={isTr ? 'Sağ Kasa' : 'Right Frame'}
            category="frame"
            system={sys}
            customImagesMap={mergedCustomImages}
            baseRotate={90}
            userOrient={getOrient(model.frameCode)}
            widthPx={42}
            heightPx={54}
            badgePosition="bottom"
          />
        </div>

        {/* Bottom Dimension Chain: Profile widths & Net Glass widths */}
        <div className="flex items-center justify-center flex-wrap gap-1.5 mt-1 pt-1 border-t border-slate-200 text-[7.5px] font-mono">
          <span className="px-1.5 py-0.5 bg-slate-100 border border-slate-300 rounded-[2px] font-bold text-slate-800">
            {isTr ? 'Kasa' : 'Frame'}: {model.frameWidth}
          </span>
          {model.horizontalSegments.map((seg, idx) => (
            <React.Fragment key={`bot-dim-${seg.id}`}>
              {seg.isOpen && (
                <span className="px-1 py-0.5 bg-slate-50 border border-slate-300 rounded-[2px] text-slate-700">
                  {isTr ? 'Kanat' : 'Sash'}: {model.sashWidth}
                </span>
              )}
              <span className="px-1.5 py-0.5 bg-sky-50 border border-sky-300 rounded-[2px] font-black text-sky-900">
                {isTr ? `Cam ${idx + 1}` : `Glass ${idx + 1}`}: {fmtMm(seg.glassNet, lang)} mm
              </span>
              {seg.isOpen && (
                <span className="px-1 py-0.5 bg-slate-50 border border-slate-300 rounded-[2px] text-slate-700">
                  {isTr ? 'Kanat' : 'Sash'}: {model.sashWidth}
                </span>
              )}
              {idx < model.horizontalSegments.length - 1 && (
                <span className="px-1 py-0.5 bg-slate-200 border border-slate-400 rounded-[2px] font-bold text-slate-900">
                  {isTr ? 'Kayıt' : 'Mullion'}: {model.frameWidth}
                </span>
              )}
            </React.Fragment>
          ))}
          <span className="px-1.5 py-0.5 bg-slate-100 border border-slate-300 rounded-[2px] font-bold text-slate-800">
            {isTr ? 'Kasa' : 'Frame'}: {model.frameWidth}
          </span>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-1.5 pt-1 border-t border-slate-300 flex items-center justify-between text-[7.5px] text-slate-500">
        <span>
          {isTr
            ? 'Şematik montajlı kesit paftası — Profil kesit yönleri araç çubuğundan poz/profil bazlı ayarlanabilir.'
            : 'Schematic assembled section sheet — Profile orientations can be adjusted from the toolbar.'}
        </span>
        <span className="font-mono font-bold text-slate-800">
          {isTr ? 'Sayfa' : 'Page'} {pageIdx + 1} / {totalPages}
        </span>
      </footer>
    </article>
  );
};

interface UnitSectionSheetsReportProps {
  units: Unit[];
  systems: ProfileSystem[];
  lang: Language;
  projectName?: string;
  projectNumber?: string;
}

export const UnitSectionSheetsReport: React.FC<UnitSectionSheetsReportProps> = ({
  units,
  systems,
  lang,
  projectName = 'Proje',
  projectNumber,
}) => {
  const isTr = lang === 'tr';
  const printAreaRef = useRef<HTMLDivElement>(null);
  const [selectedUnitId, setSelectedUnitId] = useState<string>('ALL');
  const [showOrientPanel, setShowOrientPanel] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  const [operatorName, setOperatorName] = useState<string>(() => {
    try {
      return localStorage.getItem('alumetric_saw_operator') || '';
    } catch {
      return '';
    }
  });

  const [orientMap, setOrientMap] = useState<Record<string, ProfileOrient>>(() => {
    try {
      const raw = localStorage.getItem(ORIENT_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const customImagesMap = useMemo<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_IMAGES_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }, []);

  const updateOrient = (code: string, updater: (prev: ProfileOrient) => ProfileOrient) => {
    setOrientMap(prev => {
      const current = prev[code] || DEFAULT_ORIENT;
      const next = { ...prev, [code]: updater(current) };
      try {
        localStorage.setItem(ORIENT_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const resetOrient = (code: string) => {
    setOrientMap(prev => {
      const next = { ...prev };
      delete next[code];
      try {
        localStorage.setItem(ORIENT_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const allModels = useMemo(() => {
    return (units || [])
      .filter(u => u && Number.isFinite(u.width) && Number.isFinite(u.height) && u.width > 0 && u.height > 0)
      .map(u => buildSectionModel(u, findSystemForSection(u, systems), lang));
  }, [units, systems, lang]);

  const displayedModels = useMemo(() => {
    if (selectedUnitId === 'ALL') return allModels;
    return allModels.filter(m => m.unit.id === selectedUnitId);
  }, [allModels, selectedUnitId]);

  // Unique profile codes shown across active sheets for orientation tuning
  const uniqueProfiles = useMemo(() => {
    const map = new Map<string, { code: string; role: string; category: 'frame' | 'sash' | 'mullion' | 'bead'; system: ProfileSystem }>();
    displayedModels.forEach(m => {
      m.usedProfileCodes.forEach(p => {
        if (!map.has(p.code)) {
          map.set(p.code, { ...p, system: m.sys });
        }
      });
    });
    return Array.from(map.values());
  }, [displayedModels]);

  const { dateStr, timeStr } = useMemo(() => {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return { dateStr: `${day}.${month}.${year}`, timeStr: `${hh}:${mm}` };
  }, []);

  if (!units || units.length === 0) {
    return (
      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-10 text-center text-slate-400">
        <Layers size={40} className="mx-auto mb-3 text-slate-500 opacity-60" />
        <p className="font-semibold text-white">
          {isTr ? 'Henüz kesit paftası oluşturulacak poz bulunmuyor.' : 'No units available for section sheets yet.'}
        </p>
        <p className="text-xs text-slate-400 mt-1">
          {isTr
            ? 'Projeye poz eklediğinizde her poz için yatay A4 montajlı kesit paftası (A-A / B-B) otomatik hazırlanır.'
            : 'Add units to automatically generate landscape A4 assembled section sheets (A-A / B-B).'}
        </p>
      </div>
    );
  }

  const projectLabel = projectNumber ? `${projectNumber} - ${projectName}` : projectName;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl p-4 sm:p-5 shadow-xl space-y-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center text-teal-300 shadow-inner">
              <Layers size={20} />
            </div>
            <div>
              <h2 className="text-base font-black text-white">
                {isTr ? 'Poz Bazlı Montajlı Kesit Paftaları (A4 Yatay)' : 'Per-Unit Assembled Section Sheets (A4 Landscape)'}
              </h2>
              <p className="text-xs text-slate-400">
                {isTr
                  ? 'Her poz için A-A dikey ve B-B yatay kesit çizgili RAL ön görünüş, profil kesitleri, cam kalınlığı ve zincirleme ölçüler.'
                  : 'Per-unit landscape sheets with A-A/B-B cut axes, assembled profile cross-sections, glass thickness, and chained dimensions.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Unit filter */}
            <div className="flex items-center gap-2 bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-300">
              <span className="text-slate-400 font-bold">{isTr ? 'Poz:' : 'Pos:'}</span>
              <select
                value={selectedUnitId}
                onChange={e => setSelectedUnitId(e.target.value)}
                className="bg-transparent text-white font-mono font-bold focus:outline-none cursor-pointer"
              >
                <option value="ALL" className="bg-slate-900 text-white">
                  {isTr ? `Tüm Pozlar (${allModels.length})` : `All Positions (${allModels.length})`}
                </option>
                {allModels.map(m => (
                  <option key={m.unit.id} value={m.unit.id} className="bg-slate-900 text-white">
                    {m.unit.name} ({m.unit.width}×{m.unit.height})
                  </option>
                ))}
              </select>
            </div>

            {/* Profile orientation toggle */}
            <button
              type="button"
              onClick={() => setShowOrientPanel(prev => !prev)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                showOrientPanel
                  ? 'bg-teal-600/30 border-teal-400/50 text-teal-200'
                  : 'bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-700'
              }`}
            >
              <SlidersHorizontal size={14} />
              {isTr ? 'Profil Yönlerini Ayarla' : 'Adjust Profile Orientation'}
              {showOrientPanel ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>

            {/* Operator Name */}
            <div className="flex items-center gap-2 bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-300">
              <span className="text-slate-400 font-bold">{isTr ? 'Sorumlu:' : 'Responsible:'}</span>
              <input
                type="text"
                value={operatorName}
                onChange={e => {
                  const val = e.target.value;
                  setOperatorName(val);
                  try { localStorage.setItem('alumetric_saw_operator', val); } catch {}
                }}
                placeholder={isTr ? 'Ad Soyad' : 'Name'}
                className="bg-transparent text-white font-medium focus:outline-none w-24"
              />
            </div>

            {/* Download HTML (Landscape) */}
            <button
              type="button"
              disabled={isExporting}
              onClick={async () => {
                if (!printAreaRef.current) return;
                setIsExporting(true);
                try {
                  const safeName = (projectName || 'proje').replace(/[^a-zA-Z0-9ğüşıöçĞÜŞİÖÇ_-]+/g, '_');
                  await downloadElementAsHtml(
                    printAreaRef.current,
                    `${safeName}_kesit_paftalari.html`,
                    `${projectName} — ${isTr ? 'Montajlı Kesit Paftaları' : 'Assembled Section Sheets'}`,
                    isTr ? 'Yazdır / PDF Kaydet' : 'Print / Save PDF',
                    'landscape'
                  );
                } finally {
                  setIsExporting(false);
                }
              }}
              className="flex items-center gap-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-60 active:scale-95 text-slate-100 font-bold rounded-xl text-xs transition-all border border-slate-600 cursor-pointer"
            >
              <Download size={15} />
              {isTr ? (isExporting ? 'Hazırlanıyor...' : 'Çıktı Dosyası İndir') : (isExporting ? 'Preparing...' : 'Download Sheet')}
            </button>

            {/* Print / Save PDF (Landscape) */}
            <button
              type="button"
              onClick={() => {
                if (printAreaRef.current) {
                  printElementViaIframe(
                    printAreaRef.current,
                    `${projectName} — ${isTr ? 'Montajlı Kesit Paftaları' : 'Assembled Section Sheets'}`,
                    'landscape'
                  );
                } else {
                  window.print();
                }
              }}
              className="flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-500 active:scale-95 text-white font-bold rounded-xl text-xs shadow-lg shadow-teal-500/20 transition-all border border-teal-400/30 cursor-pointer"
            >
              <Printer size={16} />
              {isTr ? 'PDF Kaydet / Yazdır' : 'Save PDF / Print'}
            </button>
          </div>
        </div>

        {/* Collapsible Per-Profile Orientation Bar */}
        {showOrientPanel && uniqueProfiles.length > 0 && (
          <div className="pt-3 border-t border-slate-700/70">
            <div className="text-[11px] text-slate-400 mb-2">
              {isTr
                ? 'Profil kesit görselleri kendi çizim yönüne göre 90° döndürülebilir veya aynalanabilir; değişiklikler tarayıcıya kaydedilir.'
                : 'Rotate or mirror profile cross-section images to match your drawing convention; changes persist automatically.'}
            </div>
            <div className="flex flex-wrap gap-2.5">
              {uniqueProfiles.map(p => {
                const cur = orientMap[p.code] || DEFAULT_ORIENT;
                const isCustom = cur.rotate !== 0 || cur.flipX || cur.flipY;
                return (
                  <div
                    key={p.code}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-xs ${
                      isCustom
                        ? 'bg-teal-950/60 border-teal-500/50'
                        : 'bg-slate-800/70 border-slate-700'
                    }`}
                  >
                    <ProfileCutNode
                      code={p.code}
                      roleLabel={p.role}
                      category={p.category}
                      system={p.system}
                      customImagesMap={customImagesMap}
                      userOrient={cur}
                      widthPx={34}
                      heightPx={34}
                      badgePosition="none"
                      accentClass="border-slate-500 bg-white"
                    />
                    <div className="min-w-0">
                      <div className="font-mono font-bold text-white leading-tight">{p.code}</div>
                      <div className="text-[10px] text-slate-400 leading-tight">{p.role}</div>
                      <div className="flex items-center gap-1 mt-1">
                        <button
                          type="button"
                          onClick={() =>
                            updateOrient(p.code, prev => ({
                              ...prev,
                              rotate: ((prev.rotate + 90) % 360) as 0 | 90 | 180 | 270,
                            }))
                          }
                          title={isTr ? '90° Döndür' : 'Rotate 90°'}
                          className="p-1 rounded bg-slate-700 hover:bg-slate-600 text-slate-100 cursor-pointer"
                        >
                          <RotateCw size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateOrient(p.code, prev => ({ ...prev, flipX: !prev.flipX }))
                          }
                          title={isTr ? 'Yatay Aynala' : 'Flip Horizontal'}
                          className={`p-1 rounded cursor-pointer ${
                            cur.flipX
                              ? 'bg-teal-600 text-white'
                              : 'bg-slate-700 hover:bg-slate-600 text-slate-100'
                          }`}
                        >
                          <FlipHorizontal2 size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateOrient(p.code, prev => ({ ...prev, flipY: !prev.flipY }))
                          }
                          title={isTr ? 'Dikey Aynala' : 'Flip Vertical'}
                          className={`p-1 rounded cursor-pointer ${
                            cur.flipY
                              ? 'bg-teal-600 text-white'
                              : 'bg-slate-700 hover:bg-slate-600 text-slate-100'
                          }`}
                        >
                          <FlipVertical2 size={12} />
                        </button>
                        {isCustom && (
                          <button
                            type="button"
                            onClick={() => resetOrient(p.code)}
                            title={isTr ? 'Sıfırla' : 'Reset'}
                            className="p-1 rounded bg-slate-700 hover:bg-rose-600 text-slate-200 cursor-pointer"
                          >
                            <RotateCcw size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Landscape A4 Sheets */}
      <div ref={printAreaRef} className="space-y-8 print:space-y-0 overflow-x-auto pb-2">
        {displayedModels.map((model, idx) => (
          <SingleUnitSectionSheet
            key={model.unit.id}
            model={model}
            pageIdx={idx}
            totalPages={displayedModels.length}
            lang={lang}
            projectLabel={projectLabel}
            operatorName={operatorName}
            dateStr={dateStr}
            timeStr={timeStr}
            orientMap={orientMap}
            customImagesMap={customImagesMap}
          />
        ))}
      </div>
    </div>
  );
};

export default UnitSectionSheetsReport;
