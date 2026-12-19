import React from 'react';
import { Language, OvalMode, OvalSpec, OvalWingSide, TrapezoidInputMethod, TrapezoidSpec } from '../types';
import { solveTrapezoidGeometry } from '../services/trapezoidGeometry';
import { solveOvalGeometry } from '../services/ovalGeometry';
import { TrapezoidPlanSVG } from './TrapezoidPlanSVG';
import { OvalPlanSVG } from './OvalPlanSVG';
import { RectangleRoofPlanSVG } from './RectangleRoofPlanSVG';
import { AlertCircle, Calculator } from 'lucide-react';

interface TrapezoidInputPanelProps {
  lang: Language;
  productType: string;
  geometryMode: 'rectangle' | 'trapezoid' | 'oval';
  onChangeGeometryMode: (mode: 'rectangle' | 'trapezoid' | 'oval') => void;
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
  // Oval / Semi-Circular Wing controls
  ovalMode?: OvalMode;
  onChangeOvalMode?: (m: OvalMode) => void;
  ovalWingSide?: OvalWingSide;
  onChangeOvalWingSide?: (s: OvalWingSide) => void;
  ovalMainWidthMm?: number;
  onChangeOvalMainWidthMm?: (v: number) => void;
  ovalDepthMm?: number;
  onChangeOvalDepthMm?: (v: number) => void;
  ovalMainBayCount?: number;
  onChangeOvalMainBayCount?: (v: number) => void;
  ovalProjectionMm?: number;
  onChangeOvalProjectionMm?: (v: number) => void;
  ovalSliceCount?: number;
  onChangeOvalSliceCount?: (v: number) => void;
  widthMm?: number;
  depthMm?: number;
  frontHeight?: number;
  backHeight?: number;
  currencySymbol: string;
  computedBomCost?: number;
  computedSuggestedPrice?: number;
  onApplyBomPrice?: () => void;
  compact?: boolean;
  theme?: 'dark' | 'light';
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
  ovalMode = 'combo',
  onChangeOvalMode,
  ovalWingSide = 'left',
  onChangeOvalWingSide,
  ovalMainWidthMm = 6000,
  onChangeOvalMainWidthMm,
  ovalDepthMm = 4000,
  onChangeOvalDepthMm,
  ovalMainBayCount = 6,
  onChangeOvalMainBayCount,
  ovalProjectionMm = 2000,
  onChangeOvalProjectionMm,
  ovalSliceCount = 3,
  onChangeOvalSliceCount,
  widthMm,
  depthMm,
  frontHeight,
  backHeight,
  currencySymbol,
  computedBomCost,
  computedSuggestedPrice,
  onApplyBomPrice,
  compact = false,
  theme = 'dark',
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

  const ovalSpec: OvalSpec = {
    mode: ovalMode,
    wingSide: ovalWingSide,
    mainWidthMm: ovalMainWidthMm,
    depthMm: ovalDepthMm,
    mainBayCount: ovalMainBayCount,
    ovalProjectionMm,
    sliceCount: ovalSliceCount,
  };

  const sol = solveTrapezoidGeometry(spec, productType);
  const ovalSol = solveOvalGeometry(ovalSpec, productType);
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
          {geometryMode === 'oval' && ovalSol.isValid && (
            <span className="text-[10px] font-mono tabular-nums text-sky-400 font-semibold">
              {ovalSol.totalNetAreaSqm.toFixed(2)} m² Net
            </span>
          )}
        </div>
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-950 border border-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => onChangeGeometryMode('rectangle')}
            className={`py-1.5 px-2 rounded-lg text-[10px] font-bold transition-colors truncate ${
              geometryMode === 'rectangle'
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {lang === 'tr' ? 'Dikdörtgen' : 'Rectangle'}
          </button>
          <button
            type="button"
            onClick={() => onChangeGeometryMode('trapezoid')}
            className={`py-1.5 px-2 rounded-lg text-[10px] font-bold transition-colors truncate ${
              geometryMode === 'trapezoid'
                ? 'bg-sky-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {lang === 'tr' ? 'Yamuk / Açılı' : 'Trapezoid'}
          </button>
          <button
            type="button"
            onClick={() => onChangeGeometryMode('oval')}
            className={`py-1.5 px-2 rounded-lg text-[10px] font-bold transition-colors truncate ${
              geometryMode === 'oval'
                ? 'bg-sky-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {lang === 'tr' ? 'Oval / Yarım Daire' : 'Oval / Semi-Circle'}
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

            {inputMethod === 'sides-diagonal' && (() => {
              const avgSide = (leftDepth + rightDepth) / 2;
              const halfDiff = Math.abs(frontWidth - rearWidth) / 2;
              const isNearSymSides = Math.abs(leftDepth - rightDepth) <= 50 && avgSide > halfDiff + 100;
              const symHeight = isNearSymSides ? Math.sqrt(Math.max(0, avgSide * avgSide - halfDiff * halfDiff)) : 0;
              const symDiagAC = isNearSymSides ? Math.round(Math.hypot((rearWidth + frontWidth) / 2, symHeight)) : null;
              return (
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
                  {symDiagAC && Math.abs(diagonalAC - symDiagAC) > 5 && (
                    <button
                      type="button"
                      onClick={() => onChangeDiagonalAC(symDiagAC)}
                      className="text-[10px] font-bold text-sky-400 hover:text-sky-300 underline decoration-dotted underline-offset-2 text-left transition-colors"
                    >
                      {lang === 'tr'
                        ? `Simetrik yamuk için: ${symDiagAC} mm uygula`
                        : `Apply symmetric diag: ${symDiagAC} mm`}
                    </button>
                  )}
                </div>
              );
            })()}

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
          <div className={`${compact ? 'h-40' : 'h-48'} rounded-xl border overflow-hidden ${theme === 'light' ? 'bg-white border-slate-200' : 'bg-[#0b1120] border-slate-800'}`}>
            <TrapezoidPlanSVG
              spec={spec}
              productType={productType}
              lang={lang}
              theme={theme}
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

      {geometryMode === 'oval' && (
        <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-3.5 space-y-3">
          {/* Combo vs Standalone Mode & Left vs Right Wing */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
            <div className="grid grid-cols-2 gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800">
              <button
                type="button"
                onClick={() => onChangeOvalMode?.('combo')}
                className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-colors ${
                  ovalMode === 'combo'
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {lang === 'tr' ? 'Kombo (Açılır + Oval)' : 'Combo (Main + Wing)'}
              </button>
              <button
                type="button"
                onClick={() => onChangeOvalMode?.('standalone')}
                className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-colors ${
                  ovalMode === 'standalone'
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {lang === 'tr' ? 'Sadece Oval Sabit' : 'Standalone Oval'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800">
              <button
                type="button"
                onClick={() => onChangeOvalWingSide?.('left')}
                className={`px-2 py-1 rounded-md text-[10px] font-bold transition-colors ${
                  ovalWingSide === 'left'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {lang === 'tr' ? 'Sol Kanat' : 'Left Wing'}
              </button>
              <button
                type="button"
                onClick={() => onChangeOvalWingSide?.('right')}
                className={`px-2 py-1 rounded-md text-[10px] font-bold transition-colors ${
                  ovalWingSide === 'right'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {lang === 'tr' ? 'Sağ Kanat' : 'Right Wing'}
              </button>
            </div>
          </div>

          {/* Numeric Inputs */}
          <div className="grid grid-cols-2 gap-2.5">
            {ovalMode === 'combo' && (
              <>
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 block">
                    {lang === 'tr' ? 'Ana Açılır En (mm)' : 'Main Width (mm)'}
                  </label>
                  <input
                    type="number"
                    min={600}
                    value={ovalMainWidthMm}
                    onChange={(e) => onChangeOvalMainWidthMm?.(Math.max(0, Number(e.target.value)))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white font-mono tabular-nums outline-none focus:border-sky-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 block">
                    {lang === 'tr' ? 'Ana Modül / Aks Sayısı' : 'Main Bay Count'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={ovalMainBayCount}
                    onChange={(e) => onChangeOvalMainBayCount?.(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white font-mono tabular-nums outline-none focus:border-sky-500"
                  />
                </div>
              </>
            )}

            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-slate-400 block">
                {lang === 'tr' ? 'Derinlik / Çap (2×Ry mm)' : 'Depth / Baseline Span (mm)'}
              </label>
              <input
                type="number"
                min={600}
                value={ovalDepthMm}
                onChange={(e) => onChangeOvalDepthMm?.(Math.max(0, Number(e.target.value)))}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white font-mono tabular-nums outline-none focus:border-sky-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-slate-400 block">
                {lang === 'tr' ? 'Oval Yarıçap / Çıkıntı R (mm)' : 'Oval Radius / Reach R (mm)'}
              </label>
              <input
                type="number"
                min={300}
                value={ovalProjectionMm}
                onChange={(e) => onChangeOvalProjectionMm?.(Math.max(0, Number(e.target.value)))}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white font-mono tabular-nums outline-none focus:border-sky-500"
              />
            </div>

            <div className="space-y-1 col-span-2">
              <label className="text-[10px] font-semibold text-slate-400 block">
                {lang === 'tr' ? 'Oval Cam CNC Dilim Sayısı (Yatay Kayıt)' : 'Oval CNC Glass Slices (Horizontal Tiers)'}
              </label>
              <input
                type="number"
                min={1}
                max={12}
                value={ovalSliceCount}
                onChange={(e) => onChangeOvalSliceCount?.(Math.max(1, Math.min(12, Number(e.target.value) || 3)))}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white font-mono tabular-nums outline-none focus:border-sky-500"
              />
            </div>
          </div>

          {/* Live CAD Top Plan Preview */}
          <div className="rounded-xl overflow-hidden">
            <OvalPlanSVG
              spec={ovalSpec}
              productType={productType}
              frontHeight={frontHeight}
              backHeight={backHeight}
              lang={lang}
              theme={theme}
              compact={compact}
            />
          </div>

          {/* Engineering Metrics Readout */}
          {ovalSol.isValid ? (
            <div className="border-t border-slate-800/80 pt-2.5 space-y-2 text-[11px]">
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">{lang === 'tr' ? 'Oval Net Alan:' : 'Oval Net Area:'}</span>
                  <span className="text-sky-300 font-bold">{ovalSol.ovalNetAreaSqm.toFixed(2)} m²</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">{lang === 'tr' ? `${ovalSol.slices.length} Dilim CNC Cam:` : `${ovalSol.slices.length}-Slice CNC Raw:`}</span>
                  <span className="text-amber-300 font-bold">
                    {ovalSol.ovalRawGlassAreaSqm.toFixed(2)} m² (+{ovalSol.ovalWasteRatioPct}%)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">{lang === 'tr' ? 'Büküm Yay Boyu:' : 'Bent Arc Length:'}</span>
                  <span className="text-slate-100 font-bold">{ovalSol.arcLengthMm} mm</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">{lang === 'tr' ? 'Toplam Net Alan:' : 'Combined Area:'}</span>
                  <span className="text-emerald-300 font-bold">{ovalSol.totalNetAreaSqm.toFixed(2)} m²</span>
                </div>
                {ovalSol.intermediateMullionsMm.length > 0 && (
                  <div className="flex justify-between col-span-2">
                    <span className="text-slate-400 font-sans shrink-0 mr-2">
                      {lang === 'tr' ? 'Ara Bölme Kayıtları:' : 'Horizontal Mullions:'}
                    </span>
                    <span className="text-sky-300 font-semibold truncate">
                      {ovalSol.intermediateMullionsMm.join(' / ')} mm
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
              <span>{lang === 'tr' ? ovalSol.validationErrorTr : ovalSol.validationErrorEn}</span>
            </div>
          )}
        </div>
      )}

      {geometryMode === 'rectangle' && (widthMm || 0) > 0 && (depthMm || 0) > 0 && (
        <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
          <div className="rounded-xl overflow-hidden">
            <RectangleRoofPlanSVG
              widthMm={widthMm || 3000}
              depthMm={depthMm || 3000}
              frontHeightMm={frontHeight}
              backHeightMm={backHeight}
              productType={productType}
              lang={lang}
              theme={theme}
              compact={compact}
            />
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
      )}
    </div>
  );
};

export default TrapezoidInputPanel;
