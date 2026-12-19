import React, { useId } from 'react';
import { Language } from '../types';

interface RectangleRoofPlanSVGProps {
  widthMm: number;
  depthMm: number;
  frontHeightMm?: number;
  backHeightMm?: number;
  productType?: string;
  lang: Language;
  theme?: 'dark' | 'light';
  compact?: boolean;
  className?: string;
  hideSummaryBar?: boolean;
}

export const RectangleRoofPlanSVG: React.FC<RectangleRoofPlanSVGProps> = ({
  widthMm,
  depthMm,
  frontHeightMm,
  backHeightMm,
  productType = 'bioclimatic-pergola',
  lang,
  theme = 'dark',
  compact = false,
  className = '',
  hideSummaryBar = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const isLight = theme === 'light';

  const safeW = Math.max(300, widthMm || 3000);
  const safeD = Math.max(300, depthMm || 3000);
  const netAreaSqm = (safeW * safeD) / 1_000_000;

  const isLouver = productType === 'bioclimatic-pergola' || productType === 'rolling-roof';
  const isGlassRoof = productType === 'retractable-glass';
  const isAwning = productType === 'awning';

  const bayCount = isGlassRoof
    ? Math.max(2, Math.min(10, Math.round(safeW / 1000)))
    : Math.max(2, Math.min(8, Math.round(safeW / 1200)));
  const bayW = Math.round(safeW / bayCount);

  const louverCount = Math.max(6, Math.min(20, Math.round(safeD / 220)));

  const fh = frontHeightMm ?? 2500;
  const bh = backHeightMm ?? fh;
  const heightDiff = Math.abs(bh - fh);
  const slopeDeg = heightDiff > 0 ? ((Math.atan2(heightDiff, safeD) * 180) / Math.PI) : 0;

  const W = 320;
  const H = compact ? 210 : 240;
  const padX = compact ? 42 : 46;
  const padTop = compact ? 36 : 42;
  const padBottom = hideSummaryBar ? 24 : compact ? 30 : 34;

  const drawW = W - padX * 2;
  const drawH = H - padTop - padBottom;
  const scale = Math.min(drawW / safeW, drawH / safeD);

  const rectW = Math.max(88, safeW * scale);
  const rectH = Math.max(58, safeD * scale);
  const x0 = (W - rectW) / 2;
  const y0 = padTop + (drawH - rectH) / 2;
  const x1 = x0 + rectW;
  const y1 = y0 + rectH;

  const bgFill = isLight ? '#ffffff' : '#0b1120';
  const gridStroke = isLight ? '#e2e8f0' : '#1e293b';
  const outlineStroke = isLight ? '#0f172a' : '#e2e8f0';
  const polyFill = isAwning
    ? (isLight ? '#fff7ed' : 'rgba(249, 115, 22, 0.12)')
    : isGlassRoof
      ? (isLight ? '#f0f9ff' : 'rgba(56, 189, 248, 0.10)')
      : (isLight ? '#eff6ff' : 'rgba(59, 130, 246, 0.14)');
  const accentStroke = isAwning
    ? (isLight ? '#ea580c' : '#fb923c')
    : (isLight ? '#2563eb' : '#38bdf8');
  const wallStroke = isLight ? '#334155' : '#94a3b8';
  const dimText = isLight ? '#0f172a' : '#f1f5f9';
  const mutedText = isLight ? '#475569' : '#94a3b8';
  const badgeFill = isLight ? 'rgba(255,255,255,0.95)' : 'rgba(2,6,23,0.90)';
  const accentText = isAwning
    ? (isLight ? '#c2410c' : '#fdba74')
    : (isLight ? '#1d4ed8' : '#38bdf8');

  const centerBadgeTitle = isLouver
    ? (lang === 'tr' ? `MOTORLU LAMEL (${netAreaSqm.toFixed(2)} m²)` : `MOTORIZED LOUVER (${netAreaSqm.toFixed(2)} m²)`)
    : isGlassRoof
      ? (lang === 'tr' ? `HAREKETLİ CAM (${netAreaSqm.toFixed(2)} m²)` : `RETRACTABLE GLASS (${netAreaSqm.toFixed(2)} m²)`)
      : isAwning
        ? (lang === 'tr' ? `AÇILIR TENTE (${netAreaSqm.toFixed(2)} m²)` : `RETRACTABLE AWNING (${netAreaSqm.toFixed(2)} m²)`)
        : (lang === 'tr' ? `NET ÇATI (${netAreaSqm.toFixed(2)} m²)` : `NET ROOF (${netAreaSqm.toFixed(2)} m²)`);

  const centerBadgeSub = isLouver
    ? `${safeW} × ${safeD} mm`
    : isGlassRoof
      ? `${bayCount} ${lang === 'tr' ? 'Modül' : 'Bays'} · ~${bayW} mm`
      : `${safeW} × ${safeD} mm`;

  const hasMidPost = !isAwning && safeW > 5000;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={`w-full h-full select-none ${className}`}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={lang === 'tr' ? 'Dikdörtgen Üst Plan Çizimi' : 'Rectangular Top Plan Drawing'}
    >
      <defs>
        <pattern id={`rectWallHatch-${uid}`} width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="6" stroke={wallStroke} strokeWidth="1.2" strokeOpacity="0.45" />
        </pattern>
        <pattern id={`rectAwningStripe-${uid}`} width="16" height="16" patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width="8" height="16" fill={isLight ? '#fdba74' : '#ea580c'} fillOpacity={isLight ? 0.25 : 0.16} />
        </pattern>
      </defs>

      {/* Background */}
      <rect x={0} y={0} width={W} height={H} rx={10} fill={bgFill} />

      {/* Subtle blueprint grid */}
      {[1, 2, 3, 4].map((i) => (
        <line key={`vg-${i}`} x1={(W / 5) * i} y1={0} x2={(W / 5) * i} y2={H} stroke={gridStroke} strokeWidth={0.5} />
      ))}
      {[1, 2, 3].map((i) => (
        <line key={`hg-${i}`} x1={0} y1={(H / 4) * i} x2={W} y2={(H / 4) * i} stroke={gridStroke} strokeWidth={0.5} />
      ))}

      {/* Rear wall hatch bar */}
      <rect x={x0 - 4} y={y0 - 9} width={rectW + 8} height={7} fill={`url(#rectWallHatch-${uid})`} stroke={wallStroke} strokeWidth={0.8} />
      <text x={W / 2} y={y0 - 13} textAnchor="middle" fontSize={7} fontWeight={700} fontFamily="sans-serif" fill={mutedText} letterSpacing={0.6}>
        {lang === 'tr' ? 'DUVAR HATTI (ARKA)' : 'REAR WALL LINE'}
      </text>

      {/* Main Roof Body */}
      <rect x={x0} y={y0} width={rectW} height={rectH} fill={polyFill} stroke={accentStroke} strokeWidth={2} />

      {/* Internal System Detailing */}
      {isLouver && (
        <g>
          {Array.from({ length: louverCount - 1 }).map((_, idx) => {
            const ly = y0 + ((idx + 1) * rectH) / louverCount;
            return (
              <line
                key={`lvr-${idx}`}
                x1={x0 + 1}
                y1={ly}
                x2={x1 - 1}
                y2={ly}
                stroke={accentStroke}
                strokeWidth={0.6}
                strokeOpacity={isLight ? 0.45 : 0.38}
              />
            );
          })}
        </g>
      )}

      {isGlassRoof && (
        <g>
          {Array.from({ length: bayCount - 1 }).map((_, idx) => {
            const bx = x0 + ((idx + 1) * rectW) / bayCount;
            return (
              <line
                key={`bay-${idx}`}
                x1={bx}
                y1={y0 + 1}
                x2={bx}
                y2={y1 - 1}
                stroke={accentStroke}
                strokeWidth={1.3}
                strokeOpacity={0.8}
              />
            );
          })}
          {/* Horizontal sliding glass divider seams */}
          {[0.33, 0.66].map((t, sIdx) => {
            const sy = y0 + rectH * t;
            return (
              <line
                key={`seam-${sIdx}`}
                x1={x0 + 1}
                y1={sy}
                x2={x1 - 1}
                y2={sy}
                stroke={accentStroke}
                strokeWidth={0.7}
                strokeDasharray="3 3"
                strokeOpacity={0.55}
              />
            );
          })}
          {/* Subtle travel arrows per bay */}
          {Array.from({ length: Math.min(bayCount, 6) }).map((_, idx) => {
            const cx = x0 + ((idx + 0.5) * rectW) / bayCount;
            const ay1 = y0 + rectH * 0.22;
            const ay2 = y0 + rectH * 0.78;
            return (
              <g key={`arr-${idx}`} stroke={accentStroke} strokeOpacity={0.35} strokeWidth={0.9} fill="none">
                <line x1={cx} y1={ay1} x2={cx} y2={ay2} />
                <polyline points={`${cx - 2.5},${ay1 + 4} ${cx},${ay1} ${cx + 2.5},${ay1 + 4}`} />
              </g>
            );
          })}
        </g>
      )}

      {isAwning && (
        <g>
          <rect x={x0 + 1} y={y0 + 1} width={rectW - 2} height={rectH - 2} fill={`url(#rectAwningStripe-${uid})`} />
          {/* Folding scissor arms */}
          <polyline
            points={`${x0 + rectW * 0.14},${y0 + 3} ${x0 + rectW * 0.28},${y0 + rectH * 0.48} ${x0 + rectW * 0.12},${y1 - 3}`}
            fill="none"
            stroke={isLight ? '#475569' : '#94a3b8'}
            strokeWidth={1.6}
          />
          <polyline
            points={`${x1 - rectW * 0.14},${y0 + 3} ${x1 - rectW * 0.28},${y0 + rectH * 0.48} ${x1 - rectW * 0.12},${y1 - 3}`}
            fill="none"
            stroke={isLight ? '#475569' : '#94a3b8'}
            strokeWidth={1.6}
          />
          {/* Front weighted aluminum bar */}
          <rect x={x0 - 1} y={y1 - 4} width={rectW + 2} height={4.5} fill={outlineStroke} rx={1} />
        </g>
      )}

      {!isLouver && !isGlassRoof && !isAwning && (
        <g>
          {Array.from({ length: bayCount - 1 }).map((_, idx) => {
            const bx = x0 + ((idx + 1) * rectW) / bayCount;
            return (
              <line key={`g-${idx}`} x1={bx} y1={y0 + 1} x2={bx} y2={y1 - 1} stroke={accentStroke} strokeWidth={0.9} strokeOpacity={0.5} />
            );
          })}
        </g>
      )}

      {/* Structural outer perimeter frame */}
      <rect x={x0} y={y0} width={rectW} height={rectH} fill="none" stroke={outlineStroke} strokeWidth={2} />

      {/* Corner & Mid Posts */}
      {!isAwning && (
        <g>
          {[
            [x0, y0],
            [x1, y0],
            [x0, y1],
            [x1, y1],
            ...(hasMidPost ? [[(x0 + x1) / 2, y1]] : []),
          ].map(([px, py], i) => (
            <circle key={`post-${i}`} cx={px} cy={py} r={3.2} fill={isLight ? '#0f172a' : '#38bdf8'} stroke={bgFill} strokeWidth={1} />
          ))}
        </g>
      )}

      {/* Center Info Pill */}
      <g>
        <rect
          x={W / 2 - 74}
          y={y0 + rectH / 2 - 14}
          width={148}
          height={28}
          rx={5}
          fill={badgeFill}
          stroke={accentStroke}
          strokeWidth={0.9}
          strokeOpacity={0.75}
        />
        <text
          x={W / 2}
          y={y0 + rectH / 2 - 2}
          textAnchor="middle"
          fontSize={7.2}
          fontWeight={800}
          fontFamily="sans-serif"
          fill={accentText}
          letterSpacing={0.3}
        >
          {centerBadgeTitle}
        </text>
        <text
          x={W / 2}
          y={y0 + rectH / 2 + 8.5}
          textAnchor="middle"
          fontSize={6.8}
          fontWeight={700}
          fontFamily="monospace"
          fill={dimText}
        >
          {centerBadgeSub}
        </text>
      </g>

      {/* Width Dimension (Front) */}
      <line x1={x0} y1={y1 + 9} x2={x1} y2={y1 + 9} stroke={mutedText} strokeWidth={0.7} />
      <line x1={x0} y1={y1 + 5} x2={x0} y2={y1 + 13} stroke={mutedText} strokeWidth={0.7} />
      <line x1={x1} y1={y1 + 5} x2={x1} y2={y1 + 13} stroke={mutedText} strokeWidth={0.7} />
      <rect x={W / 2 - 28} y={y1 + 3} width={56} height={11} rx={2} fill={bgFill} />
      <text x={W / 2} y={y1 + 11.5} textAnchor="middle" fontSize={7.5} fontWeight={700} fontFamily="monospace" fill={dimText}>
        {safeW} mm
      </text>

      {/* Depth Dimension (Left) */}
      <line x1={x0 - 11} y1={y0} x2={x0 - 11} y2={y1} stroke={mutedText} strokeWidth={0.7} />
      <line x1={x0 - 15} y1={y0} x2={x0 - 7} y2={y0} stroke={mutedText} strokeWidth={0.7} />
      <line x1={x0 - 15} y1={y1} x2={x0 - 7} y2={y1} stroke={mutedText} strokeWidth={0.7} />
      <text
        x={x0 - 18}
        y={(y0 + y1) / 2}
        textAnchor="middle"
        fontSize={7.5}
        fontWeight={700}
        fontFamily="monospace"
        fill={dimText}
        transform={`rotate(-90 ${x0 - 18} ${(y0 + y1) / 2})`}
      >
        {safeD} mm
      </text>

      {/* Right Side Slope Indicator (if heights differ) */}
      {heightDiff > 0 && (
        <text
          x={x1 + 12}
          y={(y0 + y1) / 2}
          textAnchor="middle"
          fontSize={6.5}
          fontWeight={700}
          fontFamily="monospace"
          fill={mutedText}
          transform={`rotate(90 ${x1 + 12} ${(y0 + y1) / 2})`}
        >
          {fh}/{bh} mm ({slopeDeg.toFixed(1)}°)
        </text>
      )}

      {/* Bottom Summary Readout */}
      {!hideSummaryBar && (
        <text
          x={W / 2}
          y={H - 8}
          textAnchor="middle"
          fontSize={6.6}
          fontWeight={700}
          fontFamily="monospace"
          fill={mutedText}
        >
          {lang === 'tr'
            ? `NET: ${netAreaSqm.toFixed(2)} m² · ${isLouver ? `${louverCount} LAMEL` : isGlassRoof ? `${bayCount} MODÜL (~${bayW}mm)` : 'DİKDÖRTGEN PLAN'} · H: ${fh}${heightDiff > 0 ? `/${bh}` : ''} mm`
            : `NET: ${netAreaSqm.toFixed(2)} m² · ${isLouver ? `${louverCount} LOUVERS` : isGlassRoof ? `${bayCount} BAYS (~${bayW}mm)` : 'RECTANGULAR PLAN'} · H: ${fh}${heightDiff > 0 ? `/${bh}` : ''} mm`}
        </text>
      )}
    </svg>
  );
};
