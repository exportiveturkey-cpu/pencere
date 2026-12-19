import React from 'react';
import { Language } from '../types';
import { Calculator } from 'lucide-react';

interface GuillotineOptionsPanelProps {
  lang: Language;
  widthMm: number;
  heightMm: number;
  panelCount: 2 | 3 | 4;
  onChangePanelCount: (val: 2 | 3 | 4) => void;
  cleaningTilt: boolean;
  onChangeCleaningTilt: (val: boolean) => void;
  glassType: 'insulated' | 'single';
  onChangeGlassType: (val: 'insulated' | 'single') => void;
  stackDirection: 'down' | 'up';
  onChangeStackDirection: (val: 'down' | 'up') => void;
  currencySymbol: string;
  computedBomCost: number;
  computedSuggestedPrice: number;
  onApplyBomPrice: () => void;
  compact?: boolean;
  theme?: 'light' | 'dark';
}

export const GuillotineOptionsPanel: React.FC<GuillotineOptionsPanelProps> = ({
  lang,
  widthMm,
  heightMm,
  panelCount,
  onChangePanelCount,
  cleaningTilt,
  onChangeCleaningTilt,
  glassType,
  onChangeGlassType,
  stackDirection,
  onChangeStackDirection,
  currencySymbol,
  computedBomCost,
  computedSuggestedPrice,
  onApplyBomPrice,
  compact = false,
  theme = 'dark',
}) => {
  const isLight = theme === 'light';
  const netAreaSqm = Math.max(0, ((widthMm || 0) * (heightMm || 0)) / 1_000_000);
  const panelHeightMm = panelCount > 0 ? Math.round((heightMm || 0) / panelCount) : 0;
  const glassW = Math.max(0, (widthMm || 0) - 90);
  const glassH = Math.max(0, panelHeightMm - 40);

  const containerCls = isLight
    ? 'bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-3'
    : 'bg-slate-950/70 border border-slate-800 rounded-2xl p-3.5 space-y-3';
  const labelCls = isLight
    ? 'text-[9px] font-bold text-slate-600 uppercase tracking-wider block'
    : 'text-[9px] font-bold text-slate-400 uppercase tracking-wider block';
  const segWrapCls = isLight
    ? 'grid gap-1 bg-slate-200/70 p-1 rounded-xl border border-slate-200'
    : 'grid gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800';
  const segBtn = (active: boolean) =>
    active
      ? 'bg-sky-600 text-white shadow-sm'
      : isLight
        ? 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/80';

  // Mini schematic SVG geometry
  const frameX = 32;
  const frameY = 12;
  const frameW = 136;
  const frameH = 92;
  const paneGap = 2;
  const paneH = (frameH - paneGap * (panelCount - 1)) / panelCount;

  return (
    <div className={containerCls}>
      <div className="flex items-center justify-between gap-2">
        <span className={isLight ? 'text-[10px] font-black text-slate-800 uppercase tracking-widest' : 'text-[10px] font-black text-slate-200 uppercase tracking-widest'}>
          {lang === 'tr' ? 'Giyotin Cam Parametreleri' : 'Guillotine Glass Parameters'}
        </span>
        <span className={isLight ? 'text-[10px] font-mono font-bold text-sky-700' : 'text-[10px] font-mono font-bold text-sky-400'}>
          {netAreaSqm.toFixed(2)} m² Net
        </span>
      </div>

      {/* Controls */}
      <div className={`grid ${compact ? 'grid-cols-1 gap-2.5' : 'grid-cols-1 sm:grid-cols-2 gap-3'}`}>
        {/* Panel Count */}
        <div className="space-y-1">
          <label className={labelCls}>
            {lang === 'tr' ? 'Kanat Sayısı' : 'Panel Count'}
          </label>
          <div className={`${segWrapCls} grid-cols-3`}>
            {([2, 3, 4] as const).map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => onChangePanelCount(cnt)}
                className={`py-1.5 rounded-lg text-[10px] font-bold transition-all ${segBtn(panelCount === cnt)}`}
              >
                {cnt} {lang === 'tr' ? 'Kanat' : 'Panels'}
              </button>
            ))}
          </div>
        </div>

        {/* Bottom Panel Cleaning Tilt */}
        <div className="space-y-1">
          <label className={labelCls}>
            {lang === 'tr' ? 'En Alt Kanat (Temizlik Amaçlı)' : 'Bottom Panel (Cleaning)'}
          </label>
          <div className={`${segWrapCls} grid-cols-2`}>
            <button
              type="button"
              onClick={() => onChangeCleaningTilt(false)}
              className={`py-1.5 rounded-lg text-[10px] font-bold transition-all ${segBtn(!cleaningTilt)}`}
            >
              {lang === 'tr' ? 'Sabit' : 'Fixed'}
            </button>
            <button
              type="button"
              onClick={() => onChangeCleaningTilt(true)}
              className={`py-1.5 rounded-lg text-[10px] font-bold transition-all ${segBtn(cleaningTilt)}`}
            >
              {lang === 'tr' ? 'İçe Açılır' : 'Tilt-In'}
            </button>
          </div>
        </div>

        {/* Glass Type */}
        <div className="space-y-1">
          <label className={labelCls}>
            {lang === 'tr' ? 'Cam Tipi' : 'Glass Type'}
          </label>
          <div className={`${segWrapCls} grid-cols-2`}>
            <button
              type="button"
              onClick={() => onChangeGlassType('insulated')}
              className={`py-1.5 rounded-lg text-[10px] font-bold transition-all ${segBtn(glassType === 'insulated')}`}
            >
              {lang === 'tr' ? 'Isıcam' : 'Insulated'}
            </button>
            <button
              type="button"
              onClick={() => onChangeGlassType('single')}
              className={`py-1.5 rounded-lg text-[10px] font-bold transition-all ${segBtn(glassType === 'single')}`}
            >
              {lang === 'tr' ? 'Tek Cam (8mm)' : 'Single (8mm)'}
            </button>
          </div>
        </div>

        {/* Stack Direction */}
        <div className="space-y-1">
          <label className={labelCls}>
            {lang === 'tr' ? 'Toplanma Yönü' : 'Stack Direction'}
          </label>
          <div className={`${segWrapCls} grid-cols-2`}>
            <button
              type="button"
              onClick={() => onChangeStackDirection('down')}
              className={`py-1.5 rounded-lg text-[10px] font-bold transition-all ${segBtn(stackDirection === 'down')}`}
            >
              {lang === 'tr' ? 'Aşağı' : 'Bottom'}
            </button>
            <button
              type="button"
              onClick={() => onChangeStackDirection('up')}
              className={`py-1.5 rounded-lg text-[10px] font-bold transition-all ${segBtn(stackDirection === 'up')}`}
            >
              {lang === 'tr' ? 'Yukarı' : 'Top'}
            </button>
          </div>
        </div>
      </div>

      {/* Live Elevation Schematic */}
      <div className={isLight ? 'bg-white border border-slate-200 rounded-xl p-2' : 'bg-slate-900/70 border border-white/5 rounded-xl p-2'}>
        <svg viewBox="0 0 200 122" className="w-full max-h-[126px]">
          {/* Outer frame */}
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
          {/* Top motor box */}
          <rect
            x={frameX - 4}
            y={frameY - 6}
            width={frameW + 8}
            height={7}
            rx={1.5}
            fill={isLight ? '#475569' : '#64748b'}
          />

          {/* Glass panels */}
          {Array.from({ length: panelCount }).map((_, idx) => {
            const y = frameY + 2 + idx * (paneH + paneGap);
            const isFixedPanel =
              stackDirection === 'down' ? idx === panelCount - 1 : idx === 0;
            const isTiltPanel = cleaningTilt && idx === panelCount - 1;
            const isTop = idx === 0;
            const fillColor = isLight
              ? isTiltPanel
                ? '#fef3c7'
                : isFixedPanel
                  ? '#e0f2fe'
                  : '#f0f9ff'
              : isTiltPanel
                ? 'rgba(245, 158, 11, 0.16)'
                : isFixedPanel
                  ? 'rgba(14, 165, 233, 0.18)'
                  : 'rgba(56, 189, 248, 0.10)';
            const strokeColor = isTiltPanel
              ? '#d97706'
              : isLight
                ? '#0284c7'
                : '#38bdf8';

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
                {/* Tilt-in cleaning diagonal lines */}
                {isTiltPanel && (
                  <path
                    d={`M ${frameX + 2} ${y + paneH - 1} L ${frameX + frameW / 2} ${y + 2} L ${frameX + frameW - 2} ${y + paneH - 1}`}
                    fill="none"
                    stroke="#d97706"
                    strokeWidth={0.9}
                    strokeDasharray="2 2"
                  />
                )}
                {/* Vertical travel arrow for motorized panels */}
                {!isFixedPanel && (
                  <g stroke={isLight ? '#0369a1' : '#7dd3fc'} strokeWidth={1.1} fill="none">
                    <line
                      x1={frameX + frameW - 14}
                      y1={y + 4}
                      x2={frameX + frameW - 14}
                      y2={y + paneH - 4}
                    />
                    {stackDirection === 'down' ? (
                      <polyline
                        points={`${frameX + frameW - 17},${y + paneH - 7} ${frameX + frameW - 14},${y + paneH - 3} ${frameX + frameW - 11},${y + paneH - 7}`}
                      />
                    ) : (
                      <polyline
                        points={`${frameX + frameW - 17},${y + 7} ${frameX + frameW - 14},${y + 3} ${frameX + frameW - 11},${y + 7}`}
                      />
                    )}
                  </g>
                )}
                {/* Panel label */}
                <text
                  x={frameX + frameW / 2}
                  y={y + paneH / 2 + 2.5}
                  textAnchor="middle"
                  fontSize={panelCount === 4 ? 6.5 : 7.2}
                  fontWeight={700}
                  fontFamily="monospace"
                  fill={
                    isTiltPanel
                      ? isLight ? '#92400e' : '#fcd34d'
                      : isLight ? '#0f172a' : '#e2e8f0'
                  }
                >
                  {isTiltPanel
                    ? lang === 'tr'
                      ? `P${idx + 1} · TEMİZLİK (İÇE AÇILIR)`
                      : `P${idx + 1} · CLEANING TILT`
                    : isFixedPanel
                      ? lang === 'tr'
                        ? `P${idx + 1} · SABİT`
                        : `P${idx + 1} · FIXED`
                      : lang === 'tr'
                        ? `P${idx + 1} · HAREKETLİ`
                        : `P${idx + 1} · MOTORIZED`}
                </text>
                {isTop && null}
              </g>
            );
          })}

          {/* Width dimension */}
          <text
            x={frameX + frameW / 2}
            y={117}
            textAnchor="middle"
            fontSize={7.5}
            fontWeight={700}
            fontFamily="monospace"
            fill={isLight ? '#475569' : '#94a3b8'}
          >
            {widthMm || 0} mm · {panelCount}× ({glassW}×{glassH} mm)
          </text>

          {/* Height dimension */}
          <text
            x={16}
            y={frameY + frameH / 2}
            textAnchor="middle"
            fontSize={7.5}
            fontWeight={700}
            fontFamily="monospace"
            fill={isLight ? '#475569' : '#94a3b8'}
            transform={`rotate(-90 16 ${frameY + frameH / 2})`}
          >
            {heightMm || 0} mm
          </text>
        </svg>
      </div>

      {/* Quick BOM Price Strip */}
      <div className={`flex items-center justify-between gap-2 pt-2 border-t ${isLight ? 'border-slate-200' : 'border-white/5'}`}>
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] font-mono tabular-nums">
          <span className={isLight ? 'text-slate-600' : 'text-slate-400'}>
            {lang === 'tr' ? 'BOM:' : 'BOM:'}{' '}
            <strong className={isLight ? 'text-slate-900' : 'text-white'}>
              {currencySymbol}{computedBomCost.toLocaleString()}
            </strong>
          </span>
          <span className={isLight ? 'text-emerald-700' : 'text-emerald-400'}>
            {lang === 'tr' ? 'Önerilen:' : 'Suggested:'}{' '}
            <strong>
              {currencySymbol}{computedSuggestedPrice.toLocaleString()}
            </strong>
          </span>
        </div>
        <button
          type="button"
          onClick={onApplyBomPrice}
          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold flex items-center gap-1 transition-all shrink-0"
        >
          <Calculator size={11} />
          <span>{lang === 'tr' ? 'Fiyata Uygula' : 'Apply'}</span>
        </button>
      </div>
    </div>
  );
};
