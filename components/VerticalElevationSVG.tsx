import React, { useId } from 'react';
import { Language, ShadingItem } from '../types';

interface VerticalElevationSVGProps {
  item: ShadingItem;
  lang: Language;
  theme?: 'light' | 'dark';
  compact?: boolean;
}

export const VerticalElevationSVG: React.FC<VerticalElevationSVGProps> = ({
  item,
  lang,
  theme = 'light',
  compact = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const isLight = theme === 'light';
  const widthMm = item.width || 0;
  const heightMm = item.height || 0;
  const maxClass = compact ? 'w-full h-full max-h-full max-w-full' : 'w-full h-full max-h-[210px]';

  if (item.productType === 'guillotine') {
    const panelCount = item.guillotinePanelCount || 3;
    const cleaningTilt = !!item.guillotineCleaningTilt;
    const stackDirection = item.guillotineStackDirection || 'down';
    const panelHeightMm = panelCount > 0 ? Math.round(heightMm / panelCount) : 0;
    const glassW = Math.max(0, widthMm - 90);
    const glassH = Math.max(0, panelHeightMm - 40);
    const frameX = 32;
    const frameY = 12;
    const frameW = 136;
    const frameH = 92;
    const paneGap = 2;
    const paneH = (frameH - paneGap * (panelCount - 1)) / panelCount;

    return (
      <svg viewBox="0 0 200 124" className={maxClass} preserveAspectRatio="xMidYMid meet">
        <rect
          x={frameX - 4}
          y={frameY - 5}
          width={frameW + 8}
          height={frameH + 9}
          rx={3}
          fill="none"
          stroke={isLight ? '#334155' : '#94a3b8'}
          strokeWidth={2.5}
        />
        <rect
          x={frameX - 4}
          y={frameY - 6}
          width={frameW + 8}
          height={7}
          rx={1.5}
          fill={isLight ? '#475569' : '#64748b'}
        />
        {Array.from({ length: panelCount }).map((_, idx) => {
          const y = frameY + 2 + idx * (paneH + paneGap);
          const isFixedPanel = stackDirection === 'down' ? idx === panelCount - 1 : idx === 0;
          const isTiltPanel = cleaningTilt && idx === panelCount - 1;
          const fillColor = isLight
            ? isTiltPanel ? '#fef3c7' : isFixedPanel ? '#e0f2fe' : '#f0f9ff'
            : isTiltPanel ? 'rgba(245, 158, 11, 0.16)' : isFixedPanel ? 'rgba(14, 165, 233, 0.18)' : 'rgba(56, 189, 248, 0.10)';
          const strokeColor = isTiltPanel ? '#d97706' : isLight ? '#0284c7' : '#38bdf8';

          return (
            <g key={idx}>
              <rect
                x={frameX + 1}
                y={y}
                width={frameW - 2}
                height={paneH}
                rx={1.5}
                fill={fillColor}
                stroke={strokeColor}
                strokeWidth={isTiltPanel ? 1.4 : 1}
                strokeDasharray={isTiltPanel ? '3 2' : undefined}
              />
              {isTiltPanel && (
                <path
                  d={`M ${frameX + 2} ${y + paneH - 1} L ${frameX + frameW / 2} ${y + 2} L ${frameX + frameW - 2} ${y + paneH - 1}`}
                  fill="none"
                  stroke="#d97706"
                  strokeWidth={0.9}
                  strokeDasharray="2 2"
                />
              )}
              {!isFixedPanel && (
                <g stroke={isLight ? '#0369a1' : '#7dd3fc'} strokeWidth={1.1} fill="none">
                  <line x1={frameX + frameW - 14} y1={y + 4} x2={frameX + frameW - 14} y2={y + paneH - 4} />
                  {stackDirection === 'down' ? (
                    <polyline points={`${frameX + frameW - 17},${y + paneH - 7} ${frameX + frameW - 14},${y + paneH - 3} ${frameX + frameW - 11},${y + paneH - 7}`} />
                  ) : (
                    <polyline points={`${frameX + frameW - 17},${y + 7} ${frameX + frameW - 14},${y + 3} ${frameX + frameW - 11},${y + 7}`} />
                  )}
                </g>
              )}
              <text
                x={frameX + frameW / 2}
                y={y + paneH / 2 + 2.5}
                textAnchor="middle"
                fontSize={panelCount === 4 ? 6.3 : 7}
                fontWeight={700}
                fontFamily="monospace"
                fill={isTiltPanel ? (isLight ? '#92400e' : '#fcd34d') : (isLight ? '#0f172a' : '#e2e8f0')}
              >
                {isTiltPanel
                  ? lang === 'tr' ? `P${idx + 1} · TEMİZLİK (İÇE AÇILIR)` : `P${idx + 1} · CLEANING TILT`
                  : isFixedPanel
                    ? lang === 'tr' ? `P${idx + 1} · SABİT` : `P${idx + 1} · FIXED`
                    : lang === 'tr' ? `P${idx + 1} · HAREKETLİ` : `P${idx + 1} · MOTORIZED`}
              </text>
            </g>
          );
        })}
        <text x={frameX + frameW / 2} y={118} textAnchor="middle" fontSize={7.3} fontWeight={700} fontFamily="monospace" fill={isLight ? '#475569' : '#94a3b8'}>
          {widthMm} mm · {panelCount}× ({glassW}×{glassH} mm)
        </text>
        <text x={15} y={frameY + frameH / 2} textAnchor="middle" fontSize={7.3} fontWeight={700} fontFamily="monospace" fill={isLight ? '#475569' : '#94a3b8'} transform={`rotate(-90 15 ${frameY + frameH / 2})`}>
          {heightMm} mm
        </text>
      </svg>
    );
  }

  if (item.productType === 'zip-blind') {
    const fabricType = item.zipFabricType || 'screen';
    const boxSize = item.zipBoxSize || '125';
    const mountType = item.zipMountType || 'in-jamb';
    const tubeMm = Math.max(0, widthMm - 30);
    const boxH = boxSize === '150' ? 14 : boxSize === '125' ? 11.5 : 9;
    const frameX = 32;
    const frameY = 12;
    const frameW = 136;
    const frameH = 92;

    const fabricFill =
      fabricType === 'blackout'
        ? isLight ? '#334155' : 'rgba(30, 41, 59, 0.92)'
        : fabricType === 'transparent'
          ? isLight ? 'rgba(186, 230, 253, 0.35)' : 'rgba(125, 211, 252, 0.14)'
          : isLight ? 'rgba(99, 102, 241, 0.22)' : 'rgba(129, 140, 248, 0.18)';

    const fabricLabel =
      fabricType === 'blackout'
        ? lang === 'tr' ? 'BLACKOUT (KARARTMA)' : 'BLACKOUT FABRIC'
        : fabricType === 'transparent'
          ? lang === 'tr' ? 'ŞEFFAF MİKA (PVC)' : 'CLEAR PVC'
          : lang === 'tr' ? 'SCREEN (%5 GÜNEŞ KIRICI)' : 'SCREEN (5% OPENNESS)';

    const patId = `zipMesh-${uid}`;

    return (
      <svg viewBox="0 0 200 124" className={maxClass} preserveAspectRatio="xMidYMid meet">
        <defs>
          <pattern id={patId} width="5" height="5" patternUnits="userSpaceOnUse">
            <path d="M 5 0 L 0 0 0 5" fill="none" stroke={isLight ? '#6366f1' : '#818cf8'} strokeWidth="0.35" strokeOpacity="0.45" />
          </pattern>
        </defs>
        <rect x={frameX - 4} y={frameY} width={6} height={frameH} rx={1} fill={isLight ? '#475569' : '#64748b'} />
        <rect x={frameX + frameW - 2} y={frameY} width={6} height={frameH} rx={1} fill={isLight ? '#475569' : '#64748b'} />
        <rect x={frameX + 2} y={frameY + boxH} width={frameW - 4} height={frameH - boxH - 12} fill={fabricFill} stroke={isLight ? '#4f46e5' : '#818cf8'} strokeWidth={0.8} />
        {fabricType === 'screen' && (
          <rect x={frameX + 2} y={frameY + boxH} width={frameW - 4} height={frameH - boxH - 12} fill={`url(#${patId})`} />
        )}
        <line x1={frameX + 4} y1={frameY + boxH} x2={frameX + 4} y2={frameH + frameY - 12} stroke="#f59e0b" strokeWidth={1.1} strokeDasharray="2 2" />
        <line x1={frameX + frameW - 4} y1={frameY + boxH} x2={frameX + frameW - 4} y2={frameH + frameY - 12} stroke="#f59e0b" strokeWidth={1.1} strokeDasharray="2 2" />
        <rect x={frameX - 5} y={frameY - 2} width={frameW + 10} height={boxH + 2} rx={2} fill={isLight ? '#334155' : '#475569'} stroke={isLight ? '#0f172a' : '#94a3b8'} strokeWidth={1} />
        <text x={frameX + frameW / 2} y={frameY + boxH / 2 + 2} textAnchor="middle" fontSize={6.2} fontWeight={700} fontFamily="monospace" fill="#f8fafc">
          KASET {boxSize} mm · {mountType === 'in-jamb' ? (lang === 'tr' ? 'ARALIK İÇİ' : 'IN-JAMB') : (lang === 'tr' ? 'YÜZEY ÜSTÜ' : 'FACE')}
        </text>
        <rect x={frameX + 1} y={frameY + frameH - 12} width={frameW - 2} height={6} rx={1.5} fill={isLight ? '#1e293b' : '#cbd5e1'} />
        <rect
          x={frameX + 18}
          y={frameY + boxH + (frameH - boxH - 12) / 2 - 8}
          width={frameW - 36}
          height={16}
          rx={3}
          fill={isLight ? 'rgba(255,255,255,0.92)' : 'rgba(15,23,42,0.85)'}
          stroke={isLight ? '#cbd5e1' : 'rgba(255,255,255,0.12)'}
          strokeWidth={0.7}
        />
        <text x={frameX + frameW / 2} y={frameY + boxH + (frameH - boxH - 12) / 2 + 2.2} textAnchor="middle" fontSize={6.4} fontWeight={700} fontFamily="monospace" fill={isLight ? '#1e293b' : '#e2e8f0'}>
          {fabricLabel}
        </text>
        <text x={frameX + frameW / 2} y={118} textAnchor="middle" fontSize={7.3} fontWeight={700} fontFamily="monospace" fill={isLight ? '#475569' : '#94a3b8'}>
          {widthMm} mm · {lang === 'tr' ? 'Tüp' : 'Tube'}: {tubeMm} mm
        </text>
        <text x={15} y={frameY + frameH / 2} textAnchor="middle" fontSize={7.3} fontWeight={700} fontFamily="monospace" fill={isLight ? '#475569' : '#94a3b8'} transform={`rotate(-90 15 ${frameY + frameH / 2})`}>
          {heightMm} mm
        </text>
      </svg>
    );
  }

  // glass-balcony
  const systemType = item.balconySystemType || 'folding';
  const openingSide = item.balconyOpeningSide || 'left';
  const safePanels = Math.max(2, Math.min(12, item.balconyPanelCount || Math.ceil((widthMm || 3000) / 750) || 4));
  const panelW = Math.round(widthMm / safePanels);
  const glassW = Math.max(0, panelW - 20);
  const glassH = Math.max(0, heightMm - 120);
  const frameX = 28;
  const frameY = 14;
  const frameW = 144;
  const frameH = 88;
  const gap = 1.5;
  const drawnPanels = Math.min(safePanels, 10);
  const pW = (frameW - gap * (drawnPanels - 1)) / drawnPanels;

  return (
    <svg viewBox="0 0 200 124" className={maxClass} preserveAspectRatio="xMidYMid meet">
      <rect x={frameX - 3} y={frameY - 4} width={frameW + 6} height={6} rx={1} fill={isLight ? '#334155' : '#64748b'} />
      <rect x={frameX - 3} y={frameY + frameH - 2} width={frameW + 6} height={6} rx={1} fill={isLight ? '#334155' : '#64748b'} />
      <rect x={frameX - 3} y={frameY - 4} width={3.5} height={frameH + 8} fill={isLight ? '#475569' : '#94a3b8'} />
      <rect x={frameX + frameW - 0.5} y={frameY - 4} width={3.5} height={frameH + 8} fill={isLight ? '#475569' : '#94a3b8'} />
      {Array.from({ length: drawnPanels }).map((_, idx) => {
        const x = frameX + 1 + idx * (pW + gap);
        const isStackSide =
          openingSide === 'left' ? idx === 0
          : openingSide === 'right' ? idx === drawnPanels - 1
          : idx === 0 || idx === drawnPanels - 1;
        const arrowLeft = openingSide === 'left' || (openingSide === 'center' && idx < drawnPanels / 2);

        return (
          <g key={idx}>
            <rect
              x={x}
              y={frameY + 2}
              width={Math.max(4, pW - 0.5)}
              height={frameH - 4}
              rx={1}
              fill={
                isStackSide
                  ? isLight ? '#ccfbf1' : 'rgba(20, 184, 166, 0.22)'
                  : isLight ? '#f0fdfa' : 'rgba(45, 212, 191, 0.09)'
              }
              stroke={isLight ? '#0d9488' : '#2dd4bf'}
              strokeWidth={isStackSide ? 1.3 : 0.8}
            />
            <rect x={x} y={frameY + 2} width={Math.max(4, pW - 0.5)} height={3} fill={isLight ? '#64748b' : '#94a3b8'} />
            <rect x={x} y={frameY + frameH - 5} width={Math.max(4, pW - 0.5)} height={3} fill={isLight ? '#64748b' : '#94a3b8'} />
            {pW > 12 && (
              <g stroke={isLight ? '#0f766e' : '#5eead4'} strokeWidth={0.9} fill="none">
                <line x1={x + 4} y1={frameY + frameH / 2} x2={x + pW - 4} y2={frameY + frameH / 2} />
                {arrowLeft ? (
                  <polyline points={`${x + 7},${frameY + frameH / 2 - 2.5} ${x + 4},${frameY + frameH / 2} ${x + 7},${frameY + frameH / 2 + 2.5}`} />
                ) : (
                  <polyline points={`${x + pW - 7},${frameY + frameH / 2 - 2.5} ${x + pW - 4},${frameY + frameH / 2} ${x + pW - 7},${frameY + frameH / 2 + 2.5}`} />
                )}
              </g>
            )}
            {systemType === 'folding' && isStackSide && (
              <circle cx={x + pW / 2} cy={frameY + 11} r={1.8} fill="#f59e0b" />
            )}
            {pW >= 14 && (
              <text x={x + pW / 2} y={frameY + 22} textAnchor="middle" fontSize={6} fontWeight={700} fontFamily="monospace" fill={isLight ? '#0f172a' : '#e2e8f0'}>
                C{idx + 1}
              </text>
            )}
          </g>
        );
      })}
      <text x={frameX + frameW / 2} y={118} textAnchor="middle" fontSize={7.2} fontWeight={700} fontFamily="monospace" fill={isLight ? '#475569' : '#94a3b8'}>
        {widthMm} mm · {safePanels}× ({glassW}×{glassH} mm)
      </text>
      <text x={14} y={frameY + frameH / 2} textAnchor="middle" fontSize={7.2} fontWeight={700} fontFamily="monospace" fill={isLight ? '#475569' : '#94a3b8'} transform={`rotate(-90 14 ${frameY + frameH / 2})`}>
        {heightMm} mm
      </text>
    </svg>
  );
};
