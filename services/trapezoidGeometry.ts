import { TrapezoidSpec } from '../types';

export interface Point2D {
  x: number;
  y: number;
}

export interface TrapezoidBay {
  index: number;
  corners: [Point2D, Point2D, Point2D, Point2D]; // rearLeft, rearRight, frontRight, frontLeft
  leftRafterMm: number;
  rightRafterMm: number;
  rearSpanMm: number;
  frontSpanMm: number;
  netAreaSqm: number;
  rawSheetWidthMm: number;
  rawSheetLengthMm: number;
  rawSheetAreaSqm: number;
}

export interface TrapezoidHybridZone {
  motorizedRect: {
    x: number;
    y: number;
    widthMm: number;
    depthMm: number;
    areaSqm: number;
  };
  infillAreaSqm: number;
  infillPerimeterMm: number;
  infillPolygons: Point2D[][];
}

export interface TrapezoidSolution {
  isValid: boolean;
  validationErrorTr?: string;
  validationErrorEn?: string;
  points: {
    A: Point2D; // Rear-left (0, 0)
    B: Point2D; // Rear-right (rearWidth, 0)
    C: Point2D; // Front-right
    D: Point2D; // Front-left
  };
  edgesMm: {
    rearAB: number;
    rightBC: number;
    frontCD: number;
    leftDA: number;
    diagonalAC: number;
    diagonalBD: number;
  };
  anglesDeg: {
    A: number;
    B: number;
    C: number;
    D: number;
  };
  nonRightAngleCount: number;
  maxAngleDeviationDeg: number;
  netAreaSqm: number;
  boundingBoxMm: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    widthMm: number;
    depthMm: number;
  };
  boundingAreaSqm: number;
  wasteRatioPct: number;
  bayCount: number;
  allRaftersMm: number[];          // length = bayCount + 1 (includes leftDA at 0 and rightBC at end)
  intermediateRaftersMm: number[]; // length = bayCount - 1
  bays: TrapezoidBay[];
  totalRawGlassSqm: number;
  hybridZone?: TrapezoidHybridZone;
}

const dist = (p1: Point2D, p2: Point2D): number => Math.hypot(p2.x - p1.x, p2.y - p1.y);

const polygonAreaMm2 = (pts: Point2D[]): number => {
  if (pts.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    sum += pts[i].x * pts[j].y - pts[j].x * pts[i].y;
  }
  return Math.abs(sum) / 2;
};

const interiorAngleDeg = (prev: Point2D, curr: Point2D, next: Point2D): number => {
  const v1x = prev.x - curr.x;
  const v1y = prev.y - curr.y;
  const v2x = next.x - curr.x;
  const v2y = next.y - curr.y;
  const mag1 = Math.hypot(v1x, v1y);
  const mag2 = Math.hypot(v2x, v2y);
  if (mag1 < 1e-6 || mag2 < 1e-6) return 0;
  const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (mag1 * mag2)));
  return Math.round((Math.acos(cos) * 180) / Math.PI * 10) / 10;
};

const pointInQuad = (pt: Point2D, quad: [Point2D, Point2D, Point2D, Point2D]): boolean => {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const a = quad[i];
    const b = quad[(i + 1) % 4];
    const cross = (b.x - a.x) * (pt.y - a.y) - (b.y - a.y) * (pt.x - a.x);
    if (Math.abs(cross) > 1e-5) {
      const s = cross > 0 ? 1 : -1;
      if (sign === 0) sign = s;
      else if (sign !== s) return false;
    }
  }
  return true;
};

const lineSegmentIntersection = (p1: Point2D, p2: Point2D, p3: Point2D, p4: Point2D): boolean => {
  const ccw = (a: Point2D, b: Point2D, c: Point2D) =>
    (c.y - a.y) * (b.x - a.x) > (b.y - a.y) * (c.x - a.x);
  return ccw(p1, p3, p4) !== ccw(p2, p3, p4) && ccw(p1, p2, p3) !== ccw(p1, p2, p4);
};

export const solveTrapezoidGeometry = (
  spec: TrapezoidSpec,
  productType?: string
): TrapezoidSolution => {
  const rearW = Number(spec.rearWidth) || 0;
  const leftD = Number(spec.leftDepth) || 0;
  const rightD = Number(spec.rightDepth) || 0;
  const method = spec.inputMethod || 'sides-diagonal';
  const shiftMm = Number(spec.frontShiftMm) || 0;

  const emptySolution = (errTr: string, errEn: string): TrapezoidSolution => ({
    isValid: false,
    validationErrorTr: errTr,
    validationErrorEn: errEn,
    points: {
      A: { x: 0, y: 0 },
      B: { x: Math.max(rearW, 1000), y: 0 },
      C: { x: Math.max(rearW, 1000), y: Math.max(rightD, 1000) },
      D: { x: 0, y: Math.max(leftD, 1000) },
    },
    edgesMm: {
      rearAB: rearW,
      rightBC: rightD,
      frontCD: Number(spec.frontWidth) || rearW,
      leftDA: leftD,
      diagonalAC: Number(spec.diagonalAC) || 0,
      diagonalBD: 0,
    },
    anglesDeg: { A: 90, B: 90, C: 90, D: 90 },
    nonRightAngleCount: 0,
    maxAngleDeviationDeg: 0,
    netAreaSqm: 0,
    boundingBoxMm: { minX: 0, maxX: rearW, minY: 0, maxY: Math.max(leftD, rightD), widthMm: rearW, depthMm: Math.max(leftD, rightD) },
    boundingAreaSqm: 0,
    wasteRatioPct: 0,
    bayCount: spec.bayCount || 4,
    allRaftersMm: [],
    intermediateRaftersMm: [],
    bays: [],
    totalRawGlassSqm: 0,
  });

  if (rearW < 400 || leftD < 400 || rightD < 400) {
    return emptySolution(
      'Arka genişlik, sol ve sağ derinlik en az 400 mm olmalıdır.',
      'Rear width, left depth, and right depth must be at least 400 mm.'
    );
  }

  let A: Point2D = { x: 0, y: 0 };
  let B: Point2D = { x: rearW, y: 0 };
  let C: Point2D;
  let D: Point2D;

  if (method === 'steep-sides') {
    const projectedWidth = rearW + shiftMm;
    if (projectedWidth < 300) {
      return emptySolution(
        'Ön kayma (ofset) nedeniyle ön açıklık 300 mm altına düşemez.',
        'Front span cannot fall below 300 mm due to front offset.'
      );
    }
    D = { x: 0, y: leftD };
    C = { x: rearW + shiftMm, y: rightD };
  } else {
    const frontW = Number(spec.frontWidth) || 0;
    const diagAC = Number(spec.diagonalAC) || 0;

    if (frontW < 300 || diagAC < 500) {
      return emptySolution(
        'Ön kenar en az 300 mm ve köşegen AC en az 500 mm olmalıdır.',
        'Front width must be at least 300 mm and diagonal AC at least 500 mm.'
      );
    }

    // Triangle ABC: edges AB = rearW, BC = rightD, AC = diagAC
    const eps = 1;
    if (
      rearW + rightD <= diagAC + eps ||
      rearW + diagAC <= rightD + eps ||
      rightD + diagAC <= rearW + eps
    ) {
      return emptySolution(
        `Sağ üçgen (Arka ${rearW} + Sağ ${rightD} / Köşegen ${diagAC}) geometrik olarak kapanmıyor. Köşegen ölçüsünü kontrol edin.`,
        `Right triangle (Rear ${rearW}, Right ${rightD}, Diagonal ${diagAC}) fails triangle inequality. Check diagonal measurement.`
      );
    }

    // Triangle ACD: edges AC = diagAC, AD = leftD, CD = frontW
    if (
      diagAC + leftD <= frontW + eps ||
      diagAC + frontW <= leftD + eps ||
      leftD + frontW <= diagAC + eps
    ) {
      return emptySolution(
        `Sol üçgen (Sol ${leftD} + Ön ${frontW} / Köşegen ${diagAC}) geometrik olarak kapanmıyor. Ön kenar veya köşegen ölçüsünü kontrol edin.`,
        `Left triangle (Left ${leftD}, Front ${frontW}, Diagonal ${diagAC}) fails triangle inequality. Check front width or diagonal.`
      );
    }

    const cosBAC = Math.max(-1, Math.min(1, (rearW * rearW + diagAC * diagAC - rightD * rightD) / (2 * rearW * diagAC)));
    const alpha = Math.acos(cosBAC);
    C = {
      x: Math.round(diagAC * Math.cos(alpha) * 10) / 10,
      y: Math.round(diagAC * Math.sin(alpha) * 10) / 10,
    };

    const cosCAD = Math.max(-1, Math.min(1, (diagAC * diagAC + leftD * leftD - frontW * frontW) / (2 * diagAC * leftD)));
    const beta = Math.acos(cosCAD);
    const angleD = alpha + beta;

    D = {
      x: Math.round(leftD * Math.cos(angleD) * 10) / 10,
      y: Math.round(leftD * Math.sin(angleD) * 10) / 10,
    };
  }

  // Check self-intersection and forward depth
  if (C.y <= 50 || D.y <= 50) {
    return emptySolution(
      'Ön köşeler arka duvar hattının arkasında kalamaz. Köşegen ve kenar ölçülerini doğrulayın.',
      'Front corners cannot sit behind the rear wall line. Please verify edge and diagonal lengths.'
    );
  }

  if (lineSegmentIntersection(A, B, C, D) || lineSegmentIntersection(B, C, D, A)) {
    return emptySolution(
      'Girilen ölçüler kendi üzerine çapraz binen (bükük) bir dörtgen oluşturuyor.',
      'Entered measurements form a self-intersecting quadrilateral.'
    );
  }

  const rearEdge = Math.round(dist(A, B));
  const rightEdge = Math.round(dist(B, C));
  const frontEdge = Math.round(dist(C, D));
  const leftEdge = Math.round(dist(D, A));
  const diagAC = Math.round(dist(A, C));
  const diagBD = Math.round(dist(B, D));

  const angleA = interiorAngleDeg(D, A, B);
  const angleB = interiorAngleDeg(A, B, C);
  const angleC = interiorAngleDeg(B, C, D);
  const angleD = interiorAngleDeg(C, D, A);

  const angles = [angleA, angleB, angleC, angleD];
  const nonRightAngleCount = angles.filter(a => Math.abs(a - 90) > 1.0).length;
  const maxAngleDeviationDeg = Math.round(
    Math.max(...angles.map(a => Math.abs(a - 90))) * 10
  ) / 10;

  const netAreaSqm = Math.round((polygonAreaMm2([A, B, C, D]) / 1_000_000) * 100) / 100;
  if (netAreaSqm < 0.2) {
    return emptySolution(
      'Geometrik net alan geçersiz veya çok küçük.',
      'Computed net area is invalid or too small.'
    );
  }

  const xs = [A.x, B.x, C.x, D.x];
  const ys = [A.y, B.y, C.y, D.y];
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const boxWidthMm = Math.round(maxX - minX);
  const boxDepthMm = Math.round(maxY - minY);
  const boundingAreaSqm = Math.round(((boxWidthMm * boxDepthMm) / 1_000_000) * 100) / 100;

  // Bays & Stepped Rafters
  const maxEdgeSpan = Math.max(rearEdge, frontEdge);
  const bayCount = spec.bayCount && spec.bayCount >= 2 && spec.bayCount <= 16
    ? Math.round(spec.bayCount)
    : Math.max(2, Math.min(12, Math.round(maxEdgeSpan / 950)));

  const lerp = (p1: Point2D, p2: Point2D, t: number): Point2D => ({
    x: p1.x + (p2.x - p1.x) * t,
    y: p1.y + (p2.y - p1.y) * t,
  });

  const allRaftersMm: number[] = [];
  for (let i = 0; i <= bayCount; i++) {
    const t = i / bayCount;
    const rearPt = lerp(A, B, t);
    const frontPt = lerp(D, C, t);
    allRaftersMm.push(Math.round(dist(rearPt, frontPt)));
  }

  const intermediateRaftersMm = allRaftersMm.slice(1, -1);

  const bays: TrapezoidBay[] = [];
  let totalRawGlassSqm = 0;
  for (let i = 0; i < bayCount; i++) {
    const t0 = i / bayCount;
    const t1 = (i + 1) / bayCount;
    const rl = lerp(A, B, t0);
    const rr = lerp(A, B, t1);
    const fr = lerp(D, C, t1);
    const fl = lerp(D, C, t0);

    const bayNetArea = Math.round((polygonAreaMm2([rl, rr, fr, fl]) / 1_000_000) * 1000) / 1000;
    const bXs = [rl.x, rr.x, fr.x, fl.x];
    const bYs = [rl.y, rr.y, fr.y, fl.y];
    const rawW = Math.round(Math.max(...bXs) - Math.min(...bXs));
    const rawL = Math.round(Math.max(...bYs) - Math.min(...bYs));
    const rawArea = Math.round(((rawW * rawL) / 1_000_000) * 1000) / 1000;
    totalRawGlassSqm += rawArea;

    bays.push({
      index: i + 1,
      corners: [rl, rr, fr, fl],
      leftRafterMm: allRaftersMm[i],
      rightRafterMm: allRaftersMm[i + 1],
      rearSpanMm: Math.round(dist(rl, rr)),
      frontSpanMm: Math.round(dist(fl, fr)),
      netAreaSqm: bayNetArea,
      rawSheetWidthMm: rawW,
      rawSheetLengthMm: rawL,
      rawSheetAreaSqm: rawArea,
    });
  }
  totalRawGlassSqm = Math.round(totalRawGlassSqm * 100) / 100;

  const wasteRatioPct = netAreaSqm > 0
    ? Math.max(0, Math.round(((totalRawGlassSqm - netAreaSqm) / netAreaSqm) * 1000) / 10)
    : 0;

  // Hybrid inscribed motorized rectangle (especially valuable for Bioclimatic Pergola & Rolling Roof)
  const quad: [Point2D, Point2D, Point2D, Point2D] = [A, B, C, D];
  const minFrontY = Math.min(C.y, D.y);
  let bestRect = { x: 0, y: 0, widthMm: rearEdge, depthMm: Math.round(minFrontY), areaSqm: 0 };

  if (minFrontY > 200) {
    const steps = 60;
    for (let s = 1; s <= steps; s++) {
      const yTry = (minFrontY * s) / steps;
      // Left edge A->D: at any y in [0, yTry], x must be >= max(0, D.x * (y/D.y))
      const xLeftAtY = D.y > 1 ? D.x * (yTry / D.y) : 0;
      const xMinTry = Math.max(0, xLeftAtY);

      // Right edge B->C: at any y in [0, yTry], x must be <= min(B.x, B.x + (C.x - B.x) * (y/C.y))
      const xRightAtY = C.y > 1 ? B.x + (C.x - B.x) * (yTry / C.y) : B.x;
      const xMaxTry = Math.min(B.x, xRightAtY);

      if (xMaxTry - xMinTry < 400) continue;

      // Ensure bottom-left and bottom-right corners of candidate rectangle stay inside quad
      const bl: Point2D = { x: xMinTry + 0.5, y: yTry - 0.5 };
      const br: Point2D = { x: xMaxTry - 0.5, y: yTry - 0.5 };
      if (!pointInQuad(bl, quad) || !pointInQuad(br, quad)) continue;

      const wTry = xMaxTry - xMinTry;
      const areaTry = (wTry * yTry) / 1_000_000;
      if (areaTry > bestRect.areaSqm) {
        bestRect = {
          x: Math.round(xMinTry),
          y: 0,
          widthMm: Math.round(wTry),
          depthMm: Math.round(yTry),
          areaSqm: Math.round(areaTry * 100) / 100,
        };
      }
    }
  }

  const infillAreaSqm = Math.max(0, Math.round((netAreaSqm - bestRect.areaSqm) * 100) / 100);
  const rx1 = bestRect.x;
  const rx2 = bestRect.x + bestRect.widthMm;
  const ry = bestRect.depthMm;

  // Approximate fixed infill wedge/side polygons outside inscribed rectangle for visualization
  const infillPolygons: Point2D[][] = [];
  if (infillAreaSqm > 0.05) {
    // Front/slanted extension polygon between [ (rx1,ry), (rx2,ry) ] and D, C
    const frontWedge: Point2D[] = [];
    if (D.y > ry + 20 || D.x < rx1 - 20) frontWedge.push(D);
    if (C.y > ry + 20 || C.x > rx2 + 20) frontWedge.push(C);
    if (frontWedge.length > 0) {
      if (rx1 > 20) infillPolygons.push([A, { x: rx1, y: 0 }, { x: rx1, y: ry }, D]);
      if (B.x - rx2 > 20) infillPolygons.push([{ x: rx2, y: 0 }, B, C, { x: rx2, y: ry }]);
      if (C.y > ry + 20 || D.y > ry + 20) {
        infillPolygons.push([{ x: rx1, y: ry }, { x: rx2, y: ry }, C, D]);
      }
    }
  }

  const perimeterMm = rearEdge + rightEdge + frontEdge + leftEdge;
  const rectPerimMm = 2 * bestRect.widthMm + 2 * bestRect.depthMm;
  const infillPerimeterMm = infillAreaSqm > 0.05
    ? Math.max(1000, Math.round(Math.abs(perimeterMm - rectPerimMm) + frontEdge))
    : 0;

  const isMotorizedLouver =
    productType === 'bioclimatic-pergola' || productType === 'rolling-roof';

  return {
    isValid: true,
    points: { A, B, C, D },
    edgesMm: {
      rearAB: rearEdge,
      rightBC: rightEdge,
      frontCD: frontEdge,
      leftDA: leftEdge,
      diagonalAC: diagAC,
      diagonalBD: diagBD,
    },
    anglesDeg: { A: angleA, B: angleB, C: angleC, D: angleD },
    nonRightAngleCount,
    maxAngleDeviationDeg,
    netAreaSqm,
    boundingBoxMm: {
      minX: Math.round(minX),
      maxX: Math.round(maxX),
      minY: Math.round(minY),
      maxY: Math.round(maxY),
      widthMm: boxWidthMm,
      depthMm: boxDepthMm,
    },
    boundingAreaSqm,
    wasteRatioPct,
    bayCount,
    allRaftersMm,
    intermediateRaftersMm,
    bays,
    totalRawGlassSqm,
    hybridZone: isMotorizedLouver || infillAreaSqm > 0.05
      ? {
          motorizedRect: bestRect,
          infillAreaSqm,
          infillPerimeterMm,
          infillPolygons,
        }
      : undefined,
  };
};
