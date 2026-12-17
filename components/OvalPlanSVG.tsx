import React from 'react';
import { Language, OvalSpec } from '../types';
import { solveOvalGeometry } from '../services/ovalGeometry';

interface OvalPlanSVGProps {
  spec: OvalSpec;
  productType?: string;
  frontHeight?: number;
  backHeight?: number;
  lang: Language;
  theme?: 'dark' | 'light';
  compact?: boolean;
  showRawGlassBoxes?: boolean;
  hideSummaryBar?: boolean;
}

export const OvalPlanSVG: React.FC<OvalPlanSVGProps> = ({
  spec,
  productType,
  frontHeight,
  backHeight,
  lang,
  theme = 'dark',
  compact = false,
  showRawGlassBoxes = true,
  hideSummaryBar = false,
}) => {
  const sol = solveOvalGeometry(spec, productType);
  const isLight = theme === 'light';

  if (!sol.isValid) {
    return (
      <div
        className={`w-full h-full flex items-center justify-center p-4 text-center text-xs font-mono ${
          isLight ? 'text-rose-700 bg-rose-50' : 'text-rose-400 bg-rose-950/20'
        }`}
      >
        {lang === 'tr' ? sol.validationErrorTr : sol.validationErrorEn}
      </div>
    );
  }

  const vbW = 540;
  const vbH = compact ? 310 : 350;
  const padL = compact ? 42 : 52;
  const padR = compact ? 48 : 82;
  const padT = compact ? 36 : 54;
  const padB = compact ? 40 : 56;

  const drawW = vbW - padL - padR;
  const drawH = vbH - padT - padB;

  const totalW = Math.max(1, sol.totalWidthMm);
  const totalD = Math.max(1, sol.depthMm);
  const scale = Math.min(drawW / totalW, drawH / totalD);

  const scaledTotalW = totalW * scale;
  const scaledD = totalD * scale;
  const startX = padL + (drawW - scaledTotalW) / 2;
  const startY = padT + (drawH - scaledD) / 2;

  const aPx = sol.radiusXMm * scale;
  const bPx = sol.radiusYMm * scale;
  const mainWPx = sol.mainWidthMm * scale;

  const isCombo = sol.mode === 'combo';
  const isLeft = sol.wingSide === 'left';

  // Horizontal layout anchors
  const rectX = isCombo ? (isLeft ? startX + aPx : startX) : startX;
  const ovalFlatX = isCombo ? (isLeft ? startX + aPx : startX + mainWPx) : (isLeft ? startX + aPx : startX);
  const ovalTipX = isLeft ? ovalFlatX - aPx : ovalFlatX + aPx;
  const cy = startY + bPx;

  const strokePrimary = isLight ? '#0f172a' : '#e2e8f0';
  const strokeBeam = isLight ? '#1e293b' : '#f8fafc';
  const strokeGrid = isLight ? '#475569' : '#64748b';
  const ovalFill = isLight ? 'rgba(56, 189, 248, 0.14)' : 'rgba(56, 189, 248, 0.18)';
  const rectFill = isLight ? 'rgba(148, 163, 184, 0.10)' : 'rgba(99, 102, 241, 0.10)';
  const rawGlassStroke = isLight ? '#d97706' : '#f59e0b';
  const dimStroke = isLight ? '#dc2626' : '#f87171';
  const dimText = isLight ? '#991b1b' : '#fca5a5';
  const textMuted = isLight ? '#475569' : '#94a3b8';

  // Semi-ellipse SVG path from top-junction (ovalFlatX, startY) to bottom-junction (ovalFlatX, startY + scaledD)
  // Arc sweep: if isLeft (bulges left, bottom-to-top or top-to-bottom counterclockwise sweep=0), if right sweep=1
  const sweepFlag = isLeft ? 0 : 1;
  const ovalPath = `M ${ovalFlatX.toFixed(2)} ${startY.toFixed(2)} A ${aPx.toFixed(2)} ${bPx.toFixed(2)} 0 0 ${sweepFlag} ${ovalFlatX.toFixed(2)} ${(startY + scaledD).toFixed(2)} Z`;
  const arcOnlyPath = `M ${ovalFlatX.toFixed(2)} ${startY.toFixed(2)} A ${aPx.toFixed(2)} ${bPx.toFixed(2)} 0 0 ${sweepFlag} ${ovalFlatX.toFixed(2)} ${(startY + scaledD).toFixed(2)}`;

  // Radius callout at ~35 deg angle into the oval
  const radAngleRad = (34 * Math.PI) / 180;
  const radTargetX = isLeft
    ? ovalFlatX - aPx * Math.cos(radAngleRad)
    : ovalFlatX + aPx * Math.cos(radAngleRad);
  const radTargetY = cy - bPx * Math.sin(radAngleRad);

  const labelFixed = lang === 'tr' ? 'SABİT KISIM' : 'FIXED WING';
  const labelRetract = lang === 'tr' ? 'AÇILIR CAM TAVAN' : 'RETRACTABLE ROOF';

  return (
    <div className={`w-full flex flex-col ${hideSummaryBar ? 'h-full justify-center' : ''}`}>
      <svg
        viewBox={`0 0 ${vbW} ${vbH}`}
        className={
          hideSummaryBar
            ? 'w-full h-full max-h-full max-w-full bg-white'
            : `w-full h-auto rounded-xl border ${
                isLight ? 'bg-white border-slate-200' : 'bg-slate-950/90 border-slate-800'
              }`
        }
        preserveAspectRatio="xMidYMid meet"
      >
        {/* Top CAD headers */}
        {!compact && (
          <>
            <text
              x={isLeft ? ovalFlatX - aPx / 2 : ovalFlatX + aPx / 2}
              y={startY - 27}
              textAnchor="middle"
              fontSize="11"
              fontWeight="800"
              fill={isLight ? '#0369a1' : '#38bdf8'}
              letterSpacing="0.06em"
            >
              {labelFixed}
            </text>
            {isCombo && (
              <text
                x={rectX + mainWPx / 2}
                y={startY - 27}
                textAnchor="middle"
                fontSize="11"
                fontWeight="800"
                fill={strokePrimary}
                letterSpacing="0.06em"
              >
                {labelRetract}
              </text>
            )}
          </>
        )}

        {/* Dashed CNC raw rectangular glass envelope per oval slice */}
        {showRawGlassBoxes &&
          sol.slices.map((slice) => {
            const sy = cy + slice.yTopMm * scale;
            const sh = (slice.yBottomMm - slice.yTopMm) * scale;
            const sw = slice.maxChordMm * scale;
            const sx = isLeft ? ovalFlatX - sw : ovalFlatX;
            return (
              <rect
                key={`raw-${slice.index}`}
                x={sx}
                y={sy}
                width={sw}
                height={sh}
                fill="none"
                stroke={rawGlassStroke}
                strokeWidth={0.9}
                strokeDasharray="3 2"
                opacity={0.75}
              />
            );
          })}

        {/* Oval Wing Fill */}
        <path d={ovalPath} fill={ovalFill} stroke="none" />

        {/* Main Retractable Zone (Combo mode) */}
        {isCombo && (
          <g>
            <rect
              x={rectX}
              y={startY}
              width={mainWPx}
              height={scaledD}
              fill={rectFill}
              stroke={strokeBeam}
              strokeWidth={1.6}
            />

            {/* Vertical bays */}
            {sol.mainBays.map((bay, idx) => {
              const bx = rectX + bay.xStartMm * scale;
              const bw = bay.widthMm * scale;
              const arrowCenterX = bx + bw / 2;
              return (
                <g key={`bay-${idx}`}>
                  {idx > 0 && (
                    <line
                      x1={bx}
                      y1={startY}
                      x2={bx}
                      y2={startY + scaledD}
                      stroke={strokeBeam}
                      strokeWidth={1.2}
                    />
                  )}
                  {/* Telescopic glass retraction direction arrow (upward toward rear wall) */}
                  <line
                    x1={arrowCenterX}
                    y1={startY + scaledD - 14}
                    x2={arrowCenterX}
                    y2={startY + 14}
                    stroke={strokeGrid}
                    strokeWidth={0.95}
                  />
                  <polyline
                    points={`${arrowCenterX - 3.5},${startY + 21} ${arrowCenterX},${startY + 13} ${arrowCenterX + 3.5},${startY + 21}`}
                    fill="none"
                    stroke={strokeGrid}
                    strokeWidth={1.1}
                  />
                </g>
              );
            })}

            {/* Horizontal telescopic tier divisions matching slice count */}
            {sol.intermediateMullionsMm.map((_, k) => {
              const ty = startY + ((k + 1) * scaledD) / sol.slices.length;
              return (
                <line
                  key={`rect-tier-${k}`}
                  x1={rectX}
                  y1={ty}
                  x2={rectX + mainWPx}
                  y2={ty}
                  stroke={strokeGrid}
                  strokeWidth={0.95}
                />
              );
            })}
          </g>
        )}

        {/* Oval Slice Horizontal Divider Mullions */}
        {sol.slices.slice(0, -1).map((slice, idx) => {
          const mullLen = sol.intermediateMullionsMm[idx] || slice.chordBottomMm;
          const my = cy + slice.yBottomMm * scale;
          const mx2 = isLeft ? ovalFlatX - mullLen * scale : ovalFlatX + mullLen * scale;
          return (
            <line
              key={`oval-mul-${idx}`}
              x1={ovalFlatX}
              y1={my}
              x2={mx2}
              y2={my}
              stroke={strokePrimary}
              strokeWidth={1.3}
            />
          );
        })}

        {/* Baseline Vertical Junction / Wall Beam */}
        <line
          x1={ovalFlatX}
          y1={startY}
          x2={ovalFlatX}
          y2={startY + scaledD}
          stroke={strokeBeam}
          strokeWidth={1.8}
        />

        {/* Curved Aluminum Arc Perimeter */}
        <path
          d={arcOnlyPath}
          fill="none"
          stroke={isLight ? '#0284c7' : '#38bdf8'}
          strokeWidth={2.2}
        />

        {/* Radius Line & Label */}
        <line
          x1={ovalFlatX}
          y1={cy}
          x2={radTargetX}
          y2={radTargetY}
          stroke={dimStroke}
          strokeWidth={1}
        />
        <text
          x={(ovalFlatX + radTargetX) / 2 + (isLeft ? -4 : 4)}
          y={(cy + radTargetY) / 2 + 9}
          textAnchor={isLeft ? 'end' : 'start'}
          fontSize="10.5"
          fontFamily="monospace"
          fontWeight="700"
          fill={dimText}
        >
          {sol.isExactSemicircle
            ? `R${sol.radiusXMm}`
            : `Rx${sol.radiusXMm}/Ry${sol.radiusYMm}`}
        </text>

        {/* Top Projection Callout for Oval Wing */}
        <g>
          <line x1={ovalTipX} y1={startY - 14} x2={ovalTipX} y2={cy} stroke={dimStroke} strokeWidth={0.75} strokeDasharray="2 2" />
          <line x1={ovalFlatX} y1={startY - 14} x2={ovalFlatX} y2={startY} stroke={dimStroke} strokeWidth={0.75} />
          <line x1={Math.min(ovalTipX, ovalFlatX)} y1={startY - 10} x2={Math.max(ovalTipX, ovalFlatX)} y2={startY - 10} stroke={dimStroke} strokeWidth={0.9} />
          <text
            x={(ovalTipX + ovalFlatX) / 2}
            y={startY - 13}
            textAnchor="middle"
            fontSize="10.5"
            fontFamily="monospace"
            fontWeight="700"
            fill={dimText}
          >
            {sol.radiusXMm}
          </text>
        </g>

        {/* Right Side Depth Dimension & Corner Heights */}
        {(() => {
          const dimX = startX + scaledTotalW + 14;
          return (
            <g>
              <line x1={startX + scaledTotalW} y1={startY} x2={dimX + 4} y2={startY} stroke={dimStroke} strokeWidth={0.75} />
              <line x1={startX + scaledTotalW} y1={startY + scaledD} x2={dimX + 4} y2={startY + scaledD} stroke={dimStroke} strokeWidth={0.75} />
              <line x1={dimX} y1={startY} x2={dimX} y2={startY + scaledD} stroke={dimStroke} strokeWidth={0.9} />
              <text
                x={dimX + 4}
                y={cy + 4}
                textAnchor="start"
                fontSize="10.5"
                fontFamily="monospace"
                fontWeight="700"
                fill={dimText}
              >
                {sol.depthMm}
              </text>
              {!compact && backHeight ? (
                <text
                  x={dimX - 6}
                  y={startY - 8}
                  textAnchor="start"
                  fontSize="11.5"
                  fontFamily="monospace"
                  fontWeight="800"
                  fill={strokePrimary}
                >
                  H:{backHeight}
                </text>
              ) : null}
              {!compact && frontHeight ? (
                <text
                  x={dimX - 6}
                  y={startY + scaledD + 16}
                  textAnchor="start"
                  fontSize="11.5"
                  fontFamily="monospace"
                  fontWeight="800"
                  fill={strokePrimary}
                >
                  H:{frontHeight}
                </text>
              ) : null}
            </g>
          );
        })()}

        {/* Bottom Width Dimension for Main Zone (or Total Projection in Standalone) */}
        {isCombo && (
          <g>
            <line x1={rectX} y1={startY + scaledD} x2={rectX} y2={startY + scaledD + 16} stroke={dimStroke} strokeWidth={0.75} />
            <line x1={rectX + mainWPx} y1={startY + scaledD} x2={rectX + mainWPx} y2={startY + scaledD + 16} stroke={dimStroke} strokeWidth={0.75} />
            <line x1={rectX} y1={startY + scaledD + 12} x2={rectX + mainWPx} y2={startY + scaledD + 12} stroke={dimStroke} strokeWidth={0.9} />
            <text
              x={rectX + mainWPx / 2}
              y={startY + scaledD + 25}
              textAnchor="middle"
              fontSize="11"
              fontFamily="monospace"
              fontWeight="700"
              fill={dimText}
            >
              {sol.mainWidthMm} ({sol.mainBayCount} {lang === 'tr' ? 'Modül' : 'Bays'})
            </text>
          </g>
        )}

        {/* Slice summary footer hint inside SVG */}
        <text
          x={padL}
          y={vbH - 9}
          textAnchor="start"
          fontSize="9.5"
          fontFamily="monospace"
          fill={textMuted}
        >
          {lang === 'tr'
            ? `${sol.slices.length} Dilim CNC Oval Cam · Yay Büküm: ${sol.arcLengthM.toFixed(2)} m · Kesikli Çizgi = Ham CNC Cam Zarfı`
            : `${sol.slices.length}-Slice CNC Oval Glass · Arc Beam: ${sol.arcLengthM.toFixed(2)} m · Dashed = Raw Glass Sheet`}
        </text>
      </svg>

      {/* Monospace Engineering Metric Readout Bar */}
      {!compact && !hideSummaryBar && (
        <div
          className={`mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] font-mono tabular-nums p-2.5 rounded-xl border ${
            isLight
              ? 'bg-slate-50 border-slate-200 text-slate-700'
              : 'bg-slate-900/70 border-slate-800 text-slate-300'
          }`}
        >
          <div>
            <span className="block text-[9px] uppercase font-sans text-slate-500 font-bold">
              {lang === 'tr' ? 'Net Oval Alan' : 'Net Oval Area'}
            </span>
            <span className={`font-bold ${isLight ? 'text-sky-700' : 'text-sky-400'}`}>
              {sol.ovalNetAreaSqm.toFixed(2)} m²
            </span>
          </div>
          <div>
            <span className="block text-[9px] uppercase font-sans text-slate-500 font-bold">
              {lang === 'tr' ? `${sol.slices.length} Dilim CNC Cam` : `${sol.slices.length}-Slice CNC Glass`}
            </span>
            <span className={`font-bold ${isLight ? 'text-amber-700' : 'text-amber-400'}`}>
              {sol.ovalRawGlassAreaSqm.toFixed(2)} m² (+%{sol.ovalWasteRatioPct})
            </span>
          </div>
          <div>
            <span className="block text-[9px] uppercase font-sans text-slate-500 font-bold">
              {lang === 'tr' ? 'Büküm Yay Boyu' : 'Bent Arc Length'}
            </span>
            <span className="font-bold">
              {sol.arcLengthMm} mm ({sol.arcLengthM.toFixed(2)} m)
            </span>
          </div>
          <div>
            <span className="block text-[9px] uppercase font-sans text-slate-500 font-bold">
              {isCombo
                ? lang === 'tr' ? 'Toplam Net Alan' : 'Combined Net Area'
                : lang === 'tr' ? 'Ara Kayıtlar' : 'Slice Mullions'}
            </span>
            <span className={`font-bold ${isLight ? 'text-emerald-700' : 'text-emerald-400'}`}>
              {isCombo
                ? `${sol.totalNetAreaSqm.toFixed(2)} m²`
                : `${sol.intermediateMullionsMm.length}× (${sol.intermediateMullionsMm[0] || 0} mm)`}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
