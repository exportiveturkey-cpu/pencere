import React from 'react';
import { Language } from '../types';
import { Calculator } from 'lucide-react';

interface GlassBalconyOptionsPanelProps {
  lang: Language;
  widthMm: number;
  heightMm: number;
  systemType: 'folding' | 'sliding';
  onChangeSystemType: (val: 'folding' | 'sliding') => void;
  panelCount: number;
  onChangePanelCount: (val: number) => void;
  glassType: 'single-8' | 'single-10' | 'insulated';
  onChangeGlassType: (val: 'single-8' | 'single-10' | 'insulated') => void;
  openingSide: 'left' | 'right' | 'center';
  onChangeOpeningSide: (val: 'left' | 'right' | 'center') => void;
  currencySymbol: string;
  computedBomCost: number;
  computedSuggestedPrice: number;
  onApplyBomPrice: () => void;
  compact?: boolean;
  theme?: 'light' | 'dark';
}

export const GlassBalconyOptionsPanel: React.FC<GlassBalconyOptionsPanelProps> = ({
  lang,
  widthMm,
  heightMm,
  systemType,
  onChangeSystemType,
  panelCount,
  onChangePanelCount,
  glassType,
  onChangeGlassType,
  openingSide,
  onChangeOpeningSide,
  currencySymbol,
  computedBomCost,
  computedSuggestedPrice,
  onApplyBomPrice,
  compact = false,
  theme = 'dark',
}) => {
  const isLight = theme === 'light';
  const safePanels = Math.max(2, Math.min(12, panelCount || Math.ceil((widthMm || 3000) / 750) || 4));
  const netAreaSqm = Math.max(0, ((widthMm || 0) * (heightMm || 0)) / 1_000_000);
  const panelW = Math.round((widthMm || 0) / safePanels);
  const glassW = Math.max(0, panelW - 20);
  const glassH = Math.max(0, (heightMm || 0) - 120);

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
      ? 'bg-teal-600 text-white shadow-sm'
      : isLight
        ? 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/80';

  const frameX = 28;
  const frameY = 14;
  const frameW = 144;
  const frameH = 88;
  const gap = 1.5;
  const drawnPanels = Math.min(safePanels, 10);
  const pW = (frameW - gap * (drawnPanels - 1)) / drawnPanels;

  return (
    <div className={containerCls}>
      <div className="flex items-center justify-between gap-2">
        <span className={isLight ? 'text-[10px] font-black text-slate-800 uppercase tracking-widest' : 'text-[10px] font-black text-slate-200 uppercase tracking-widest'}>
          {lang === 'tr' ? 'Cam Balkon Parametreleri' : 'Glass Balcony Parameters'}
        </span>
        <span className={isLight ? 'text-[10px] font-mono font-bold text-teal-700' : 'text-[10px] font-mono font-bold text-teal-400'}>
          {netAreaSqm.toFixed(2)} m² Net
        </span>
      </div>

      {/* Controls */}
      <div className={`grid ${compact ? 'grid-cols-1 gap-2.5' : 'grid-cols-1 sm:grid-cols-2 gap-3'}`}>
        {/* System Type */}
        <div className="space-y-1">
          <label className={labelCls}>
            {lang === 'tr' ? 'Sistem Tipi' : 'System Type'}
          </label>
          <div className={`${segWrapCls} grid-cols-2`}>
            <button
              type="button"
              onClick={() => onChangeSystemType('folding')}
              className={`py-1.5 rounded-lg text-[10px] font-bold transition-all ${segBtn(systemType === 'folding')}`}
            >
              {lang === 'tr' ? 'Katlanır' : 'Folding'}
            </button>
            <button
              type="button"
              onClick={() => onChangeSystemType('sliding')}
              className={`py-1.5 rounded-lg text-[10px] font-bold transition-all ${segBtn(systemType === 'sliding')}`}
            >
              {lang === 'tr' ? 'Sürme' : 'Sliding'}
            </button>
          </div>
        </div>

        {/* Panel Count */}
        <div className="space-y-1">
          <label className={labelCls}>
            {lang === 'tr' ? 'Kanat Sayısı' : 'Panel Count'}
          </label>
          <div className={`flex items-center justify-between gap-2 p-1 rounded-xl border ${isLight ? 'bg-slate-200/70 border-slate-200' : 'bg-slate-900 border-slate-800'}`}>
            <button
              type="button"
              onClick={() => onChangePanelCount(Math.max(2, safePanels - 1))}
              className={`w-7 h-6 rounded-lg text-xs font-black transition-all ${isLight ? 'bg-white text-slate-700 hover:bg-slate-100' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'}`}
            >
              −
            </button>
            <span className={`text-[11px] font-mono font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
              {safePanels} {lang === 'tr' ? 'Kanat' : 'Panels'}
              <span className="text-[9px] font-normal text-slate-400 ml-1">({panelW}mm)</span>
            </span>
            <button
              type="button"
              onClick={() => onChangePanelCount(Math.min(12, safePanels + 1))}
              className={`w-7 h-6 rounded-lg text-xs font-black transition-all ${isLight ? 'bg-white text-slate-700 hover:bg-slate-100' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'}`}
            >
              +
            </button>
          </div>
        </div>

        {/* Glass Type */}
        <div className="space-y-1">
          <label className={labelCls}>
            {lang === 'tr' ? 'Cam Tipi' : 'Glass Type'}
          </label>
          <div className={`${segWrapCls} grid-cols-3`}>
            {([
              { id: 'single-8', tr: '8mm Tek', en: '8mm' },
              { id: 'single-10', tr: '10mm Tek', en: '10mm' },
              { id: 'insulated', tr: 'Isıcam', en: 'Insulated' },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeGlassType(opt.id)}
                className={`py-1.5 rounded-lg text-[10px] font-bold transition-all ${segBtn(glassType === opt.id)}`}
              >
                {lang === 'tr' ? opt.tr : opt.en}
              </button>
            ))}
          </div>
        </div>

        {/* Opening / Stack Side */}
        <div className="space-y-1">
          <label className={labelCls}>
            {lang === 'tr' ? 'Toplanma / Açılım Yönü' : 'Opening Direction'}
          </label>
          <div className={`${segWrapCls} grid-cols-3`}>
            {([
              { id: 'left', tr: 'Sola', en: 'Left' },
              { id: 'right', tr: 'Sağa', en: 'Right' },
              { id: 'center', tr: 'Çift Yön', en: 'Both' },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeOpeningSide(opt.id)}
                className={`py-1.5 rounded-lg text-[10px] font-bold transition-all ${segBtn(openingSide === opt.id)}`}
              >
                {lang === 'tr' ? opt.tr : opt.en}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Elevation Schematic */}
      <div className={isLight ? 'bg-white border border-slate-200 rounded-xl p-2' : 'bg-slate-900/70 border border-white/5 rounded-xl p-2'}>
        <svg viewBox="0 0 200 122" className="w-full max-h-[126px]">
          {/* Top & Bottom Rails */}
          <rect x={frameX - 3} y={frameY - 4} width={frameW + 6} height={6} rx={1} fill={isLight ? '#334155' : '#64748b'} />
          <rect x={frameX - 3} y={frameY + frameH - 2} width={frameW + 6} height={6} rx={1} fill={isLight ? '#334155' : '#64748b'} />
          {/* Side Jambs */}
          <rect x={frameX - 3} y={frameY - 4} width={3.5} height={frameH + 8} fill={isLight ? '#475569' : '#94a3b8'} />
          <rect x={frameX + frameW - 0.5} y={frameY - 4} width={3.5} height={frameH + 8} fill={isLight ? '#475569' : '#94a3b8'} />

          {/* Panels */}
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
                {/* Top & bottom aluminum clamp bars */}
                <rect x={x} y={frameY + 2} width={Math.max(4, pW - 0.5)} height={3} fill={isLight ? '#64748b' : '#94a3b8'} />
                <rect x={x} y={frameY + frameH - 5} width={Math.max(4, pW - 0.5)} height={3} fill={isLight ? '#64748b' : '#94a3b8'} />

                {/* Direction arrow */}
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

                {/* Folding hinge mark */}
                {systemType === 'folding' && isStackSide && (
                  <circle cx={x + pW / 2} cy={frameY + 11} r={1.8} fill="#f59e0b" />
                )}

                {/* Panel number */}
                {pW >= 14 && (
                  <text
                    x={x + pW / 2}
                    y={frameY + 22}
                    textAnchor="middle"
                    fontSize={6}
                    fontWeight={700}
                    fontFamily="monospace"
                    fill={isLight ? '#0f172a' : '#e2e8f0'}
                  >
                    C{idx + 1}
                  </text>
                )}
              </g>
            );
          })}

          {/* Width dimension */}
          <text
            x={frameX + frameW / 2}
            y={117}
            textAnchor="middle"
            fontSize={7.3}
            fontWeight={700}
            fontFamily="monospace"
            fill={isLight ? '#475569' : '#94a3b8'}
          >
            {widthMm || 0} mm · {safePanels}× ({glassW}×{glassH} mm)
          </text>

          {/* Height dimension */}
          <text
            x={14}
            y={frameY + frameH / 2}
            textAnchor="middle"
            fontSize={7.3}
            fontWeight={700}
            fontFamily="monospace"
            fill={isLight ? '#475569' : '#94a3b8'}
            transform={`rotate(-90 14 ${frameY + frameH / 2})`}
          >
            {heightMm || 0} mm
          </text>
        </svg>
      </div>

      {/* Quick BOM Price Strip */}
      <div className={`flex items-center justify-between gap-2 pt-2 border-t ${isLight ? 'border-slate-200' : 'border-white/5'}`}>
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] font-mono tabular-nums">
          <span className={isLight ? 'text-slate-600' : 'text-slate-400'}>
            BOM:{' '}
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
