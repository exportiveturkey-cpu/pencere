import React from 'react';
import { Language, TrapezoidInputMethod, TrapezoidSpec } from '../types';
import { solveTrapezoidGeometry } from '../services/trapezoidGeometry';
import { TrapezoidPlanSVG } from './TrapezoidPlanSVG';
import { AlertCircle, Calculator } from 'lucide-react';

interface TrapezoidInputPanelProps {
  lang: Language;
  productType: string;
  geometryMode: 'rectangle' | 'trapezoid';
  onChangeGeometryMode: (mode: 'rectangle' | 'trapezoid') => void;
  inputMethod: TrapezoidInputMethod;
  onChangeInputMethod: (m: TrapezoidInputMethod) => void;
  rearWidth: number;
  onChangeRearWidth: (v: number) => void;
  frontWidth: number;
  onChangeFrontWidth: (v: number) => void;
  leftDepth: number;
  onChangeLeftDepth: (v: number) => void;
  rightDepth: number;
  onChangeRightDepth: (v: number) => void;
  diagonalAC: number;
  onChangeDiagonalAC: (v: number) => void;
  frontShiftMm: number;
  onChangeFrontShiftMm: (v: number) => void;
  bayCount: number;
  onChangeBayCount: (v: number) => void;
  currencySymbol: string;
  computedBomCost?: number;
  computedSuggestedPrice?: number;
  onApplyBomPrice?: () => void;
  compact?: boolean;
}

export const TrapezoidInputPanel: React.FC<TrapezoidInputPanelProps> = ({
  lang,
  productType,
  geometryMode,
  onChangeGeometryMode,
  inputMethod,
  onChangeInputMethod,
  rearWidth,
  onChangeRearWidth,
  frontWidth,
  onChangeFrontWidth,
  leftDepth,
  onChangeLeftDepth,
  rightDepth,
  onChangeRightDepth,
  diagonalAC,
  onChangeDiagonalAC,
  frontShiftMm,
  onChangeFrontShiftMm,
  bayCount,
  onChangeBayCount,
  currencySymbol,
  computedBomCost,
  computedSuggestedPrice,
  onApplyBomPrice,
  compact = false,
}) => {
  const spec: TrapezoidSpec = {
    inputMethod,
    rearWidth,
    frontWidth,
    leftDepth,
    rightDepth,
    diagonalAC,
    frontShiftMm,
    bayCount,
  };

  const sol = solveTrapezoidGeometry(spec, productType);
  const isMotorizedLouver =
    productType === 'bioclimatic-pergola' || productType === 'rolling-roof';

  return (
    <div className="space-y-3">
      {/* Geometry Mode Toggle */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            {lang === 'tr' ? 'Zemin / Çatı Geometrisi' : 'Footprint Geometry'}
          </span>
          {geometryMode === 'trapezoid' && sol.isValid && (
            <span className="text-[10px] font-mono tabular-nums text-sky-400 font-semibold">
              {sol.netAreaSqm.toFixed(2)} m² Net
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-950 border border-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => onChangeGeometryMode('rectangle')}
            className={`py-1.5 px-2.5 rounded-lg text-[11px] font-bold transition-colors ${
              geometryMode === 'rectangle'
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {lang === 'tr' ? 'Dikdörtgen (Standart)' : 'Rectangle (Standard)'}
          </button>
          <button
            type="button"
            onClick={() => onChangeGeometryMode('trapezoid')}
            className={`py-1.5 px-2.5 rounded-lg text-[11px] font-bold transition-colors ${
              geometryMode === 'trapezoid'
                ? 'bg-sky-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {lang === 'tr' ? 'Yamuk / Açılı (Özel)' : 'Trapezoid / Angled'}
          </button>
        </div>
      </div>

      {geometryMode === 'trapezoid' && (
        <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-3.5 space-y-3">
          {/* Measurement Method Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {lang === 'tr' ? 'Saha Ölçü Yöntemi' : 'Field Input Method'}
            </span>
            <div className="grid grid-cols-2 gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => onChangeInputMethod('sides-diagonal')}
                className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-colors ${
                  inputMethod === 'sides-diagonal'
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {lang === 'tr' ? '4 Kenar + Köşegen' : '4 Sides + Diag'}
              </button>
              <button
                type="button"
                onClick={() => onChangeInputMethod('steep-sides')}
                className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-colors ${
                  inputMethod === 'steep-sides'
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {lang === 'tr' ? 'Sol/Sağ Farkı' : 'Depth Diff'}
              </button>
            </div>
          </div>

          {/* Numeric Inputs */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-slate-400 block">
                {lang === 'tr' ? 'Arka Duvar Eni (A-B mm)' : 'Rear Wall Width (A-B mm)'}
              </label>
              <input
                type="number"
                min={400}
                value={rearWidth}
                onChange={(e) => onChangeRearWidth(Math.max(0, Number(e.target.value)))}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white font-mono tabular-nums outline-none focus:border-sky-500"
              />
            </div>

            {inputMethod === 'sides-diagonal' ? (
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-400 block">
                  {lang === 'tr' ? 'Ön Alın Genişliği (C-D mm)' : 'Front Edge Width (C-D mm)'}
                </label>
                <input
                  type="number"
                  min={300}
                  value={frontWidth}
                  onChange={(e) => onChangeFrontWidth(Math.max(0, Number(e.target.value)))}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white font-mono tabular-nums outline-none focus:border-sky-500"
                />
              </div>
            ) : (
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-400 block">
                  {lang === 'tr' ? 'Sağ Ön Kayma / Ofset (mm)' : 'Right Front Offset (mm)'}
                </label>
                <input
                  type="number"
                  value={frontShiftMm}
                  onChange={(e) => onChangeFrontShiftMm(Number(e.target.value) || 0)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white font-mono tabular-nums outline-none focus:border-sky-500"
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-slate-400 block">
                {lang === 'tr' ? 'Sol Derinlik (A-D mm)' : 'Left Depth (A-D mm)'}
              </label>
              <input
                type="number"
                min={400}
                value={leftDepth}
                onChange={(e) => onChangeLeftDepth(Math.max(0, Number(e.target.value)))}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white font-mono tabular-nums outline-none focus:border-sky-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-slate-400 block">
                {lang === 'tr' ? 'Sağ Derinlik (B-C mm)' : 'Right Depth (B-C mm)'}
              </label>
              <input
                type="number"
                min={400}
                value={rightDepth}
                onChange={(e) => onChangeRightDepth(Math.max(0, Number(e.target.value)))}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white font-mono tabular-nums outline-none focus:border-sky-500"
              />
            </div>

            {inputMethod === 'sides-diagonal' && (
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-400 block">
                  {lang === 'tr' ? 'Köşegen Çapraz (A-C mm)' : 'Diagonal (A-C mm)'}
                </label>
                <input
                  type="number"
                  min={500}
                  value={diagonalAC}
                  onChange={(e) => onChangeDiagonalAC(Math.max(0, Number(e.target.value)))}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white font-mono tabular-nums outline-none focus:border-sky-500"
                />
              </div>
            )}

            <div className={`space-y-1 ${inputMethod === 'steep-sides' ? 'col-span-2' : ''}`}>
              <label className="text-[10px] font-semibold text-slate-400 block">
                {lang === 'tr' ? 'Bölme / Cam Modül Sayısı' : 'Roof Bays / Glass Modules'}
              </label>
              <input
                type="number"
                min={2}
                max={16}
                value={bayCount}
                onChange={(e) => onChangeBayCount(Math.max(2, Math.min(16, Number(e.target.value) || 2)))}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white font-mono tabular-nums outline-none focus:border-sky-500"
              />
            </div>
          </div>

          {/* Live CAD Top Plan Preview */}
          <div className={`${compact ? 'h-40' : 'h-48'} rounded-xl border border-slate-800 overflow-hidden bg-[#0b1120]`}>
            <TrapezoidPlanSVG
              spec={spec}
              productType={productType}
              lang={lang}
              theme="dark"
              compact={compact}
            />
          </div>

          {/* Engineering Metrics Readout */}
          {sol.isValid ? (
            <div className="border-t border-slate-800/80 pt-2.5 space-y-2 text-[11px]">
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">{lang === 'tr' ? 'Net Çatı Alanı:' : 'Net Area:'}</span>
                  <span className="text-slate-100 font-bold">{sol.netAreaSqm.toFixed(2)} m²</span>
                </div>
                {!isMotorizedLouver ? (
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-sans">{lang === 'tr' ? 'Ham Cam Zarfı:' : 'Raw Glass Sheet:'}</span>
                    <span className="text-amber-300 font-bold">
                      {sol.totalRawGlassSqm.toFixed(2)} m² (+{sol.wasteRatioPct}%)
                    </span>
                  </div>
                ) : (
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-sans">{lang === 'tr' ? 'Hibrit Bölünme:' : 'Hybrid Split:'}</span>
                    <span className="text-sky-300 font-bold">
                      {sol.hybridZone?.motorizedRect.areaSqm.toFixed(1)} + {sol.hybridZone?.infillAreaSqm.toFixed(1)} m²
                    </span>
                  </div>
                )}
                <div className="flex justify-between col-span-2">
                  <span className="text-slate-400 font-sans">{lang === 'tr' ? 'Köşe Açıları (A/B/C/D):' : 'Corner Angles:'}</span>
                  <span className="text-slate-200 font-semibold">
                    {sol.anglesDeg.A}° · {sol.anglesDeg.B}° · {sol.anglesDeg.C}° · {sol.anglesDeg.D}°
                  </span>
                </div>
                {!isMotorizedLouver && (
                  <div className="flex justify-between col-span-2">
                    <span className="text-slate-400 font-sans shrink-0 mr-2">
                      {lang === 'tr' ? 'Mertek Kesim Boyları:' : 'Rafter Cut Lengths:'}
                    </span>
                    <span className="text-sky-300 font-semibold truncate">
                      {sol.allRaftersMm.join(' / ')} mm
                    </span>
                  </div>
                )}
              </div>

              {onApplyBomPrice && computedBomCost !== undefined && computedSuggestedPrice !== undefined && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                  <div className="text-[11px] font-mono tabular-nums">
                    <span className="text-slate-400 font-sans">{lang === 'tr' ? 'BOM Maliyet: ' : 'BOM Cost: '}</span>
                    <span className="text-slate-200 font-bold">
                      {currencySymbol}{computedBomCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    <span className="text-slate-600 mx-1.5">·</span>
                    <span className="text-slate-400 font-sans">{lang === 'tr' ? 'Önerilen: ' : 'Suggested: '}</span>
                    <span className="text-emerald-400 font-bold">
                      {currencySymbol}{computedSuggestedPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onApplyBomPrice}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold transition-colors"
                  >
                    <Calculator size={12} />
                    <span>{lang === 'tr' ? 'Fiyata Uygula' : 'Apply Price'}</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-start gap-2 text-[11px] text-rose-300 pt-1">
              <AlertCircle size={14} className="shrink-0 mt-0.5 text-rose-400" />
              <span>{lang === 'tr' ? sol.validationErrorTr : sol.validationErrorEn}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default TrapezoidInputPanel;
