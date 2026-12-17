import React, { useId } from 'react';
import { Language, TrapezoidSpec } from '../types';
import { solveTrapezoidGeometry, Point2D } from '../services/trapezoidGeometry';

interface TrapezoidPlanSVGProps {
  spec: TrapezoidSpec;
  productType?: string;
  lang: Language;
  theme?: 'dark' | 'light';
  compact?: boolean;
  className?: string;
}

export const TrapezoidPlanSVG: React.FC<TrapezoidPlanSVGProps> = ({
  spec,
  productType = 'retractable-glass',
  lang,
  theme = 'dark',
  compact = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const sol = solveTrapezoidGeometry(spec, productType);
  const isLight = theme === 'light';

  if (!sol.isValid) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-xl border p-4 text-center ${
          isLight
            ? 'bg-rose-50 border-rose-200 text-rose-800'
            : 'bg-rose-950/30 border-rose-800/50 text-rose-300'
        } ${className}`}
      >
        <div className="text-[11px] font-bold uppercase tracking-wider mb-1">
          {lang === 'tr' ? 'Geçersiz Yamuk Geometrisi' : 'Invalid Trapezoid Geometry'}
        </div>
        <p className="text-[11px] leading-snug opacity-90">
          {lang === 'tr' ? sol.validationErrorTr : sol.validationErrorEn}
        </p>
      </div>
    );
  }

  const W = 320;
  const H = compact ? 210 : 240;
  const padX = compact ? 34 : 42;
  const padTop = compact ? 32 : 36;
  const padBottom = compact ? 28 : 34;

  const { A, B, C, D } = sol.points;
  const { minX, maxX, minY, maxY } = sol.boundingBoxMm;
  const spanX = Math.max(100, maxX - minX);
  const spanY = Math.max(100, maxY - minY);

  const drawW = W - padX * 2;
  const drawH = H - padTop - padBottom;
  const scale = Math.min(drawW / spanX, drawH / spanY);

  const offsetX = padX + (drawW - spanX * scale) / 2;
  const offsetY = padTop + (drawH - spanY * scale) / 2;

  const toSvg = (p: Point2D): Point2D => ({
    x: offsetX + (p.x - minX) * scale,
    y: offsetY + (p.y - minY) * scale,
  });

  const sA = toSvg(A);
  const sB = toSvg(B);
  const sC = toSvg(C);
  const sD = toSvg(D);

  const lerp = (p1: Point2D, p2: Point2D, t: number): Point2D => ({
    x: p1.x + (p2.x - p1.x) * t,
    y: p1.y + (p2.y - p1.y) * t,
  });

  const isMotorizedLouver =
    productType === 'bioclimatic-pergola' || productType === 'rolling-roof';

  const bgFill = isLight ? '#ffffff' : '#0b1120';
  const gridStroke = isLight ? '#e2e8f0' : '#1e293b';
  const outlineStroke = isLight ? '#0f172a' : '#e2e8f0';
  const polyFill = isLight ? '#eff6ff' : '#0f172a';
  const rafterStroke = isLight ? '#2563eb' : '#38bdf8';
  const wallStroke = isLight ? '#334155' : '#94a3b8';
  const dimText = isLight ? '#0f172a' : '#f1f5f9';
  const mutedText = isLight ? '#475569' : '#94a3b8';
  const angleBadgeFill = isLight ? '#ffffff' : '#020617';
  const angleStroke = isLight ? '#cbd5e1' : '#334155';
  const accentText = isLight ? '#1d4ed8' : '#38bdf8';
  const warnColor = isLight ? '#b45309' : '#fbbf24';

  const mid = (p1: Point2D, p2: Point2D): Point2D => ({
    x: (p1.x + p2.x) / 2,
    y: (p1.y + p2.y) / 2,
  });

  const mAB = mid(sA, sB);
  const mCD = mid(sC, sD);
  const mAD = mid(sA, sD);
  const mBC = mid(sB, sC);
  const mAC = mid(sA, sC);

  const bboxSvgMin = toSvg({ x: minX, y: minY });
  const bboxSvgMax = toSvg({ x: maxX, y: maxY });

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={`w-full h-full select-none ${className}`}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={lang === 'tr' ? 'Yamuk Çatı Üst Plan Çizimi' : 'Trapezoid Roof Top Plan Drawing'}
    >
      <defs>
        <pattern id={`wallHatch-${uid}`} width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="6" stroke={wallStroke} strokeWidth="1.2" strokeOpacity="0.45" />
        </pattern>
        <pattern id={`infillHatch-${uid}`} width="7" height="7" patternTransform="rotate(-45 0 0)" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="7" stroke={warnColor} strokeWidth="1.4" strokeOpacity="0.55" />
        </pattern>
      </defs>

      {/* Blueprint Backdrop */}
      <rect x="0" y="0" width={W} height={H} rx="8" fill={bgFill} />

      {/* Subtle architectural grid */}
      <g stroke={gridStroke} strokeWidth="0.5" opacity="0.55">
        {[0.25, 0.5, 0.75].map((f) => (
          <React.Fragment key={f}>
            <line x1={W * f} y1="10" x2={W * f} y2={H - 10} />
            <line x1="10" y1={H * f} x2={W - 10} y2={H * f} />
          </React.Fragment>
        ))}
      </g>

      {/* Raw Glass Bounding Envelope Dashed Frame (when trapezoidal waste > 0) */}
      {!isMotorizedLouver && sol.wasteRatioPct > 0.5 && (
        <rect
          x={bboxSvgMin.x}
          y={bboxSvgMin.y}
          width={Math.max(1, bboxSvgMax.x - bboxSvgMin.x)}
          height={Math.max(1, bboxSvgMax.y - bboxSvgMin.y)}
          fill="none"
          stroke={warnColor}
          strokeWidth="0.9"
          strokeDasharray="3,2.5"
          opacity="0.65"
        />
      )}

      {/* Rear Wall Mounting Strip */}
      <polygon
        points={`${sA.x},${sA.y - 7} ${sB.x},${sB.y - 7} ${sB.x},${sB.y} ${sA.x},${sA.y}`}
        fill={`url(#wallHatch-${uid})`}
        stroke={wallStroke}
        strokeWidth="0.8"
      />
      <text
        x={mAB.x}
        y={sA.y - 11}
        textAnchor="middle"
        fontSize="7.5"
        fontWeight="700"
        fill={mutedText}
        letterSpacing="0.06em"
      >
        {lang === 'tr' ? 'DUVAR HATTI (ARKA)' : 'WALL LINE (REAR)'}
      </text>

      {/* Main Roof Polygon */}
      <polygon
        points={`${sA.x},${sA.y} ${sB.x},${sB.y} ${sC.x},${sC.y} ${sD.x},${sD.y}`}
        fill={polyFill}
        fillOpacity={isLight ? 0.85 : 0.75}
        stroke={outlineStroke}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />

      {/* Diagonal AC Reference Line (rendered behind active zones & badges) */}
      <line
        x1={sA.x}
        y1={sA.y}
        x2={sC.x}
        y2={sC.y}
        stroke={mutedText}
        strokeWidth="0.85"
        strokeDasharray="3.5,3"
        opacity="0.6"
      />
      <text
        x={mAC.x}
        y={mAC.y - 4}
        textAnchor="middle"
        fontSize="6.8"
        fontFamily="monospace"
        fontWeight="700"
        fill={mutedText}
        opacity="0.85"
      >
        AC {sol.edgesMm.diagonalAC}
      </text>

      {/* Hybrid Bioclimatic / Rolling Roof Split OR Stepped Glass Bays */}
      {isMotorizedLouver && sol.hybridZone ? (
        <g>
          {/* Fixed Infill Hatched Overlay */}
          <polygon
            points={`${sA.x},${sA.y} ${sB.x},${sB.y} ${sC.x},${sC.y} ${sD.x},${sD.y}`}
            fill={`url(#infillHatch-${uid})`}
          />
          {/* Motorized Inscribed Rectangle Zone (rotated or axis-aligned) */}
          {(() => {
            const mr = sol.hybridZone.motorizedRect;
            const corners = mr.corners || [
              { x: mr.x, y: mr.y },
              { x: mr.x + mr.widthMm, y: mr.y },
              { x: mr.x + mr.widthMm, y: mr.y + mr.depthMm },
              { x: mr.x, y: mr.y + mr.depthMm },
            ];
            const [s0, s1, s2, s3] = corners.map(toSvg);
            const slatLines = Math.max(4, Math.min(14, Math.round(mr.depthMm / 350)));
            const cx = (s0.x + s1.x + s2.x + s3.x) / 4;
            const cy = (s0.y + s1.y + s2.y + s3.y) / 4;
            let rawDeg = (Math.atan2(s1.y - s0.y, s1.x - s0.x) * 180) / Math.PI;
            if (rawDeg > 90) rawDeg -= 180;
            if (rawDeg <= -90) rawDeg += 180;
            return (
              <g>
                <polygon
                  points={`${s0.x.toFixed(2)},${s0.y.toFixed(2)} ${s1.x.toFixed(2)},${s1.y.toFixed(2)} ${s2.x.toFixed(2)},${s2.y.toFixed(2)} ${s3.x.toFixed(2)},${s3.y.toFixed(2)}`}
                  fill={isLight ? '#dbeafe' : '#0c4a6e'}
                  fillOpacity={isLight ? 0.92 : 0.72}
                  stroke={rafterStroke}
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                {Array.from({ length: slatLines - 1 }).map((_, idx) => {
                  const t = (idx + 1) / slatLines;
                  const pL = lerp(s0, s3, t);
                  const pR = lerp(s1, s2, t);
                  return (
                    <line
                      key={idx}
                      x1={pL.x}
                      y1={pL.y}
                      x2={pR.x}
                      y2={pR.y}
                      stroke={rafterStroke}
                      strokeWidth="0.7"
                      strokeOpacity="0.6"
                    />
                  );
                })}
                <g transform={`translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${rawDeg.toFixed(1)})`}>
                  <rect
                    x="-64"
                    y="-11"
                    width="128"
                    height="20"
                    rx="3"
                    fill={isLight ? '#ffffff' : '#082f49'}
                    fillOpacity="0.96"
                    stroke={rafterStroke}
                    strokeWidth="0.6"
                  />
                  <text
                    x="0"
                    y="-1.5"
                    textAnchor="middle"
                    fontSize="7"
                    fontWeight="800"
                    fill={accentText}
                  >
                    {lang === 'tr' ? 'MOTORLU LAMEL' : 'MOTORIZED LOUVER'} ({mr.areaSqm.toFixed(2)} m²)
                  </text>
                  <text
                    x="0"
                    y="6.5"
                    textAnchor="middle"
                    fontSize="6"
                    fontFamily="monospace"
                    fontWeight="700"
                    fill={dimText}
                  >
                    {mr.widthMm} × {mr.depthMm} mm
                  </text>
                </g>
              </g>
            );
          })()}
        </g>
      ) : (
        <g>
          {/* Stepped Rafters / Glass Roof Bays */}
          {Array.from({ length: sol.bayCount - 1 }).map((_, idx) => {
            const t = (idx + 1) / sol.bayCount;
            const pRear = lerp(sA, sB, t);
            const pFront = lerp(sD, sC, t);
            const rafterLen = sol.intermediateRaftersMm[idx];
            const midR = mid(pRear, pFront);
            return (
              <g key={idx}>
                <line
                  x1={pRear.x}
                  y1={pRear.y}
                  x2={pFront.x}
                  y2={pFront.y}
                  stroke={rafterStroke}
                  strokeWidth="1.2"
                  strokeOpacity="0.85"
                />
                {!compact && sol.bayCount <= 8 && (
                  <g>
                    <rect
                      x={midR.x - 14}
                      y={midR.y - 5.5}
                      width="28"
                      height="11"
                      rx="2"
                      fill={angleBadgeFill}
                      fillOpacity="0.88"
                      stroke={rafterStroke}
                      strokeWidth="0.45"
                    />
                    <text
                      x={midR.x}
                      y={midR.y + 2.5}
                      textAnchor="middle"
                      fontSize="6.5"
                      fontFamily="monospace"
                      fontWeight="700"
                      fill={accentText}
                    >
                      {rafterLen}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </g>
      )}

      {/* Edge Length Labels */}
      <text x={mAB.x} y={mAB.y + 10} textAnchor="middle" fontSize="8" fontFamily="monospace" fontWeight="800" fill={dimText}>
        {sol.edgesMm.rearAB} mm
      </text>
      <text x={mCD.x} y={mCD.y + 13} textAnchor="middle" fontSize="8" fontFamily="monospace" fontWeight="800" fill={dimText}>
        {lang === 'tr' ? 'Ön' : 'Fr'} {sol.edgesMm.frontCD} mm
      </text>
      <text
        x={Math.min(sA.x, sD.x) - 6}
        y={mAD.y + 2}
        textAnchor="end"
        fontSize="7.8"
        fontFamily="monospace"
        fontWeight="800"
        fill={dimText}
      >
        {sol.edgesMm.leftDA}
      </text>
      <text
        x={Math.max(sB.x, sC.x) + 6}
        y={mBC.y + 2}
        textAnchor="start"
        fontSize="7.8"
        fontFamily="monospace"
        fontWeight="800"
        fill={dimText}
      >
        {sol.edgesMm.rightBC}
      </text>

      {/* Vertex Angle Badges */}
      {[
        { pt: sA, label: 'A', deg: sol.anglesDeg.A, dx: -10, dy: -4 },
        { pt: sB, label: 'B', deg: sol.anglesDeg.B, dx: 10, dy: -4 },
        { pt: sC, label: 'C', deg: sol.anglesDeg.C, dx: 10, dy: 9 },
        { pt: sD, label: 'D', deg: sol.anglesDeg.D, dx: -10, dy: 9 },
      ].map((corner) => {
        const isSkewed = Math.abs(corner.deg - 90) > 1.0;
        return (
          <g key={corner.label}>
            <circle
              cx={corner.pt.x}
              cy={corner.pt.y}
              r="2.6"
              fill={isSkewed ? warnColor : accentText}
            />
            {!compact && (
              <g transform={`translate(${corner.pt.x + corner.dx}, ${corner.pt.y + corner.dy})`}>
                <rect
                  x="-15"
                  y="-6"
                  width="30"
                  height="11"
                  rx="2.5"
                  fill={angleBadgeFill}
                  stroke={isSkewed ? warnColor : angleStroke}
                  strokeWidth="0.6"
                />
                <text
                  x="0"
                  y="2"
                  textAnchor="middle"
                  fontSize="6.5"
                  fontFamily="monospace"
                  fontWeight="700"
                  fill={isSkewed ? warnColor : dimText}
                >
                  {corner.deg}°
                </text>
              </g>
            )}
          </g>
        );
      })}

      {/* Bottom Summary Legend Bar */}
      <text
        x="10"
        y={H - 8}
        fontSize="7.1"
        fontFamily="monospace"
        fontWeight="700"
        fill={mutedText}
      >
        {lang === 'tr' ? 'NET:' : 'NET:'} {sol.netAreaSqm.toFixed(2)} m²
        {!isMotorizedLouver && sol.totalRawGlassSqm > sol.netAreaSqm
          ? `  ·  ${lang === 'tr' ? 'HAM CAM:' : 'RAW GLASS:'} ${sol.totalRawGlassSqm.toFixed(2)} m² (+${sol.wasteRatioPct}%)`
          : ''}
        {isMotorizedLouver && sol.hybridZone
          ? `  ·  ${lang === 'tr' ? 'MAVİ MOTORLU:' : 'MOTORIZED:'} ${sol.hybridZone.motorizedRect.areaSqm.toFixed(2)} m²${
              sol.hybridZone.infillAreaSqm > 0.05
                ? `  ·  ${lang === 'tr' ? 'TARALI SABİT:' : 'HATCHED FIXED:'} ${sol.hybridZone.infillAreaSqm.toFixed(2)} m²`
                : ''
            }`
          : ''}
      </text>
    </svg>
  );
};

export default TrapezoidPlanSVG;
