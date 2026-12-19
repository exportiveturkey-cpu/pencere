import React from 'react';
import { Language } from '../types';
import { Calculator } from 'lucide-react';

interface ZipBlindOptionsPanelProps {
  lang: Language;
  widthMm: number;
  heightMm: number;
  fabricType: 'screen' | 'blackout' | 'transparent';
  onChangeFabricType: (val: 'screen' | 'blackout' | 'transparent') => void;
  boxSize: '100' | '125' | '150';
  onChangeBoxSize: (val: '100' | '125' | '150') => void;
  mountType: 'in-jamb' | 'on-face';
  onChangeMountType: (val: 'in-jamb' | 'on-face') => void;
  controlType: 'remote' | 'switch' | 'smart';
  onChangeControlType: (val: 'remote' | 'switch' | 'smart') => void;
  currencySymbol: string;
  computedBomCost: number;
  computedSuggestedPrice: number;
  onApplyBomPrice: () => void;
  compact?: boolean;
  theme?: 'light' | 'dark';
}

export const ZipBlindOptionsPanel: React.FC<ZipBlindOptionsPanelProps> = ({
  lang,
  widthMm,
  heightMm,
  fabricType,
  onChangeFabricType,
  boxSize,
  onChangeBoxSize,
  mountType,
  onChangeMountType,
  controlType,
  onChangeControlType,
  currencySymbol,
  computedBomCost,
  computedSuggestedPrice,
  onApplyBomPrice,
  compact = false,
  theme = 'dark',
}) => {
  const isLight = theme === 'light';
  const netAreaSqm = Math.max(0, ((widthMm || 0) * (heightMm || 0)) / 1_000_000);
  const tubeMm = Math.max(0, (widthMm || 0) - 30);
  const boxH = boxSize === '150' ? 14 : boxSize === '125' ? 11.5 : 9;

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
      ? 'bg-indigo-600 text-white shadow-sm'
      : isLight
        ? 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/80';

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

  return (
    <div className={containerCls}>
      <div className="flex items-center justify-between gap-2">
        <span className={isLight ? 'text-[10px] font-black text-slate-800 uppercase tracking-widest' : 'text-[10px] font-black text-slate-200 uppercase tracking-widest'}>
          {lang === 'tr' ? 'Zip Perde Parametreleri' : 'Zip Blind Parameters'}
        </span>
        <span className={isLight ? 'text-[10px] font-mono font-bold text-indigo-700' : 'text-[10px] font-mono font-bold text-indigo-400'}>
          {netAreaSqm.toFixed(2)} m² Net
        </span>
      </div>

      {/* Controls */}
      <div className={`grid ${compact ? 'grid-cols-1 gap-2.5' : 'grid-cols-1 sm:grid-cols-2 gap-3'}`}>
        {/* Fabric Type */}
        <div className="space-y-1">
          <label className={labelCls}>
            {lang === 'tr' ? 'Kumaş Tipi' : 'Fabric Type'}
          </label>
          <div className={`${segWrapCls} grid-cols-3`}>
            {([
              { id: 'screen', tr: 'Screen', en: 'Screen' },
              { id: 'blackout', tr: 'Blackout', en: 'Blackout' },
              { id: 'transparent', tr: 'Şeffaf', en: 'Clear PVC' },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeFabricType(opt.id)}
                className={`py-1.5 rounded-lg text-[10px] font-bold transition-all ${segBtn(fabricType === opt.id)}`}
              >
                {lang === 'tr' ? opt.tr : opt.en}
              </button>
            ))}
          </div>
        </div>

        {/* Cassette Box Size */}
        <div className="space-y-1">
          <label className={labelCls}>
            {lang === 'tr' ? 'Kaset Kutusu Ölçüsü' : 'Cassette Box Size'}
          </label>
          <div className={`${segWrapCls} grid-cols-3`}>
            {(['100', '125', '150'] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => onChangeBoxSize(sz)}
                className={`py-1.5 rounded-lg text-[10px] font-bold transition-all ${segBtn(boxSize === sz)}`}
              >
                {sz} mm
              </button>
            ))}
          </div>
        </div>

        {/* Mount Type */}
        <div className="space-y-1">
          <label className={labelCls}>
            {lang === 'tr' ? 'Montaj Tipi' : 'Mounting Type'}
          </label>
          <div className={`${segWrapCls} grid-cols-2`}>
            <button
              type="button"
              onClick={() => onChangeMountType('in-jamb')}
              className={`py-1.5 rounded-lg text-[10px] font-bold transition-all ${segBtn(mountType === 'in-jamb')}`}
            >
              {lang === 'tr' ? 'Aralık İçi' : 'In-Jamb'}
            </button>
            <button
              type="button"
              onClick={() => onChangeMountType('on-face')}
              className={`py-1.5 rounded-lg text-[10px] font-bold transition-all ${segBtn(mountType === 'on-face')}`}
            >
              {lang === 'tr' ? 'Duvar / Yüzey Üstü' : 'Face Mount'}
            </button>
          </div>
        </div>

        {/* Control Type */}
        <div className="space-y-1">
          <label className={labelCls}>
            {lang === 'tr' ? 'Kontrol / Otomasyon' : 'Control Type'}
          </label>
          <div className={`${segWrapCls} grid-cols-3`}>
            {([
              { id: 'remote', tr: 'Kumanda', en: 'Remote' },
              { id: 'switch', tr: 'Buton', en: 'Switch' },
              { id: 'smart', tr: 'Akıllı Ev', en: 'Smart' },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeControlType(opt.id)}
                className={`py-1.5 rounded-lg text-[10px] font-bold transition-all ${segBtn(controlType === opt.id)}`}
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
          <defs>
            <pattern id="zipMeshPat" width="5" height="5" patternUnits="userSpaceOnUse">
              <path d="M 5 0 L 0 0 0 5" fill="none" stroke={isLight ? '#6366f1' : '#818cf8'} strokeWidth="0.35" strokeOpacity="0.45" />
            </pattern>
          </defs>

          {/* Left & Right Zipper Guide Channels */}
          <rect x={frameX - 4} y={frameY} width={6} height={frameH} rx={1} fill={isLight ? '#475569' : '#64748b'} />
          <rect x={frameX + frameW - 2} y={frameY} width={6} height={frameH} rx={1} fill={isLight ? '#475569' : '#64748b'} />

          {/* Fabric Drop */}
          <rect
            x={frameX + 2}
            y={frameY + boxH}
            width={frameW - 4}
            height={frameH - boxH - 12}
            fill={fabricFill}
            stroke={isLight ? '#4f46e5' : '#818cf8'}
            strokeWidth={0.8}
          />
          {fabricType === 'screen' && (
            <rect
              x={frameX + 2}
              y={frameY + boxH}
              width={frameW - 4}
              height={frameH - boxH - 12}
              fill="url(#zipMeshPat)"
            />
          )}

          {/* Side Zipper Seam Indicator */}
          <line x1={frameX + 4} y1={frameY + boxH} x2={frameX + 4} y2={frameH + frameY - 12} stroke="#f59e0b" strokeWidth={1.1} strokeDasharray="2 2" />
          <line x1={frameX + frameW - 4} y1={frameY + boxH} x2={frameX + frameW - 4} y2={frameH + frameY - 12} stroke="#f59e0b" strokeWidth={1.1} strokeDasharray="2 2" />

          {/* Top Cassette Box */}
          <rect
            x={frameX - 5}
            y={frameY - 2}
            width={frameW + 10}
            height={boxH + 2}
            rx={2}
            fill={isLight ? '#334155' : '#475569'}
            stroke={isLight ? '#0f172a' : '#94a3b8'}
            strokeWidth={1}
          />
          <text
            x={frameX + frameW / 2}
            y={frameY + boxH / 2 + 2}
            textAnchor="middle"
            fontSize={6.2}
            fontWeight={700}
            fontFamily="monospace"
            fill="#f8fafc"
          >
            KASET {boxSize} mm · {mountType === 'in-jamb' ? (lang === 'tr' ? 'ARALIK İÇİ' : 'IN-JAMB') : (lang === 'tr' ? 'YÜZEY ÜSTÜ' : 'FACE')}
          </text>

          {/* Bottom Weighted Bar */}
          <rect
            x={frameX + 1}
            y={frameY + frameH - 12}
            width={frameW - 2}
            height={6}
            rx={1.5}
            fill={isLight ? '#1e293b' : '#cbd5e1'}
          />

          {/* Center label */}
          <rect
            x={frameX + 20}
            y={frameY + boxH + (frameH - boxH - 12) / 2 - 8}
            width={frameW - 40}
            height={16}
            rx={3}
            fill={isLight ? 'rgba(255,255,255,0.88)' : 'rgba(15,23,42,0.82)'}
            stroke={isLight ? '#cbd5e1' : 'rgba(255,255,255,0.12)'}
            strokeWidth={0.7}
          />
          <text
            x={frameX + frameW / 2}
            y={frameY + boxH + (frameH - boxH - 12) / 2 + 2.2}
            textAnchor="middle"
            fontSize={6.6}
            fontWeight={700}
            fontFamily="monospace"
            fill={isLight ? '#1e293b' : '#e2e8f0'}
          >
            {fabricLabel}
          </text>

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
            {widthMm || 0} mm · {lang === 'tr' ? 'Tüp' : 'Tube'}: {tubeMm} mm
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
