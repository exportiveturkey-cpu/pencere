import { OvalSpec } from '../types';

export interface OvalSliceSolution {
  index: number;          // 0..sliceCount-1 (top to bottom)
  yTopMm: number;         // negative = toward rear wall
  yBottomMm: number;      // positive = toward front gutter
  heightMm: number;       // vertical slice height
  chordTopMm: number;     // horizontal width at top edge
  chordBottomMm: number;  // horizontal width at bottom edge
  maxChordMm: number;     // CNC rectangular glass sheet width needed
  netAreaSqm: number;     // Exact curved glass slice net area
  rawBoxAreaSqm: number;  // Raw rectangular glass sheet bounding area
}

export interface OvalMainBaySolution {
  index: number;
  xStartMm: number;
  widthMm: number;
  areaSqm: number;
}

export interface OvalGeometrySolution {
  isValid: boolean;
  validationErrorTr?: string;
  validationErrorEn?: string;
  mode: 'combo' | 'standalone';
  wingSide: 'left' | 'right';
  isExactSemicircle: boolean;
  radiusXMm: number;              // a = ovalProjectionMm
  radiusYMm: number;              // b = depthMm / 2
  depthMm: number;
  mainWidthMm: number;
  mainBayCount: number;
  totalWidthMm: number;
  arcLengthMm: number;            // Curved perimeter aluminum beam cut/bend length
  arcLengthM: number;
  baselineMullionMm: number;      // Junction beam where oval meets main roof or wall (depthMm)
  intermediateMullionsMm: number[]; // Horizontal glass divider mullions inside oval (count = sliceCount - 1)
  slices: OvalSliceSolution[];
  mainBays: OvalMainBaySolution[];
  mainAreaSqm: number;
  ovalNetAreaSqm: number;
  ovalRawGlassAreaSqm: number;
  ovalWasteRatioPct: number;
  totalNetAreaSqm: number;
  totalRawGlassAreaSqm: number;
}

const ellipseSegmentIntegral = (y: number, a: number, b: number): number => {
  if (b <= 0) return 0;
  const u = Math.max(-1, Math.min(1, y / b));
  return 0.5 * a * b * (u * Math.sqrt(Math.max(0, 1 - u * u)) + Math.asin(u));
};

const ellipseChordAtY = (y: number, a: number, b: number): number => {
  if (b <= 0) return 0;
  const ratio = y / b;
  const rad = 1 - ratio * ratio;
  return rad > 0 ? a * Math.sqrt(rad) : 0;
};

export const solveOvalGeometry = (spec: OvalSpec, _productType?: string): OvalGeometrySolution => {
  const mode = spec.mode === 'standalone' ? 'standalone' : 'combo';
  const wingSide = spec.wingSide === 'right' ? 'right' : 'left';
  const depthMm = Number(spec.depthMm) || 0;
  const ovalProjectionMm = Number(spec.ovalProjectionMm) || 0;
  const mainWidthMm = mode === 'combo' ? (Number(spec.mainWidthMm) || 0) : 0;
  const sliceCount = Math.max(1, Math.min(12, Math.round(Number(spec.sliceCount) || 3)));
  const mainBayCount = mode === 'combo' ? Math.max(1, Math.min(20, Math.round(Number(spec.mainBayCount) || 6))) : 0;

  const invalid = (tr: string, en: string): OvalGeometrySolution => ({
    isValid: false,
    validationErrorTr: tr,
    validationErrorEn: en,
    mode,
    wingSide,
    isExactSemicircle: false,
    radiusXMm: ovalProjectionMm,
    radiusYMm: depthMm / 2,
    depthMm,
    mainWidthMm,
    mainBayCount,
    totalWidthMm: mainWidthMm + ovalProjectionMm,
    arcLengthMm: 0,
    arcLengthM: 0,
    baselineMullionMm: depthMm,
    intermediateMullionsMm: [],
    slices: [],
    mainBays: [],
    mainAreaSqm: 0,
    ovalNetAreaSqm: 0,
    ovalRawGlassAreaSqm: 0,
    ovalWasteRatioPct: 0,
    totalNetAreaSqm: 0,
    totalRawGlassAreaSqm: 0,
  });

  if (depthMm < 600 || ovalProjectionMm < 300) {
    return invalid(
      'Derinlik en az 600 mm, oval yarıçap/çıkıntı en az 300 mm olmalıdır.',
      'Depth must be at least 600 mm and oval projection at least 300 mm.'
    );
  }
  if (mode === 'combo' && mainWidthMm < 600) {
    return invalid(
      'Kombo modda ana açılır tavan genişliği en az 600 mm olmalıdır.',
      'In combo mode, main retractable roof width must be at least 600 mm.'
    );
  }

  const a = ovalProjectionMm;
  const b = depthMm / 2;
  const isExactSemicircle = Math.abs(a - b) <= 10;

  // Arc perimeter (semi-ellipse via Ramanujan II, exact pi*R when circular)
  let arcLengthMm: number;
  if (Math.abs(a - b) < 0.5) {
    arcLengthMm = Math.round(Math.PI * a);
  } else {
    const h = Math.pow((a - b) / (a + b), 2);
    const fullPerimeter = Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
    arcLengthMm = Math.round(fullPerimeter / 2);
  }

  const ovalNetMm2 = (Math.PI * a * b) / 2;
  const ovalNetAreaSqm = ovalNetMm2 / 1_000_000;

  // Divide y in [-b, +b] into sliceCount horizontal CNC bands
  const sliceHeightExact = depthMm / sliceCount;
  const slices: OvalSliceSolution[] = [];
  let ovalRawGlassAreaSqm = 0;

  for (let i = 0; i < sliceCount; i++) {
    const y0 = -b + sliceHeightExact * i;
    const y1 = -b + sliceHeightExact * (i + 1);
    const c0 = ellipseChordAtY(y0, a, b);
    const c1 = ellipseChordAtY(y1, a, b);
    const spansEquator = y0 <= 0 && y1 >= 0;
    const maxChordMm = Math.round(spansEquator ? a : Math.max(c0, c1));
    const heightMm = Math.round(sliceHeightExact);
    const sliceNetMm2 = ellipseSegmentIntegral(y1, a, b) - ellipseSegmentIntegral(y0, a, b);
    const netAreaSqm = sliceNetMm2 / 1_000_000;
    const rawBoxAreaSqm = (maxChordMm * sliceHeightExact) / 1_000_000;
    ovalRawGlassAreaSqm += rawBoxAreaSqm;

    slices.push({
      index: i,
      yTopMm: Math.round(y0),
      yBottomMm: Math.round(y1),
      heightMm,
      chordTopMm: Math.round(c0),
      chordBottomMm: Math.round(c1),
      maxChordMm,
      netAreaSqm,
      rawBoxAreaSqm,
    });
  }

  // Intermediate horizontal mullions separating the slices
  const intermediateMullionsMm: number[] = [];
  for (let k = 1; k < sliceCount; k++) {
    const yK = -b + sliceHeightExact * k;
    intermediateMullionsMm.push(Math.round(ellipseChordAtY(yK, a, b)));
  }

  const ovalWasteRatioPct =
    ovalNetAreaSqm > 0
      ? Math.round(((ovalRawGlassAreaSqm - ovalNetAreaSqm) / ovalNetAreaSqm) * 1000) / 10
      : 0;

  // Main retractable zone bays (combo mode)
  const mainBays: OvalMainBaySolution[] = [];
  const mainAreaSqm = mode === 'combo' ? (mainWidthMm * depthMm) / 1_000_000 : 0;
  if (mode === 'combo') {
    const bayWExact = mainWidthMm / mainBayCount;
    for (let i = 0; i < mainBayCount; i++) {
      const xStartMm = Math.round(bayWExact * i);
      const xEndMm = Math.round(bayWExact * (i + 1));
      const bayW = xEndMm - xStartMm;
      mainBays.push({
        index: i,
        xStartMm,
        widthMm: bayW,
        areaSqm: (bayW * depthMm) / 1_000_000,
      });
    }
  }

  return {
    isValid: true,
    mode,
    wingSide,
    isExactSemicircle,
    radiusXMm: Math.round(a),
    radiusYMm: Math.round(b),
    depthMm: Math.round(depthMm),
    mainWidthMm: Math.round(mainWidthMm),
    mainBayCount,
    totalWidthMm: Math.round(mainWidthMm + a),
    arcLengthMm,
    arcLengthM: Math.round((arcLengthMm / 1000) * 100) / 100,
    baselineMullionMm: Math.round(depthMm),
    intermediateMullionsMm,
    slices,
    mainBays,
    mainAreaSqm,
    ovalNetAreaSqm,
    ovalRawGlassAreaSqm,
    ovalWasteRatioPct,
    totalNetAreaSqm: mainAreaSqm + ovalNetAreaSqm,
    totalRawGlassAreaSqm: mainAreaSqm + ovalRawGlassAreaSqm,
  };
};
