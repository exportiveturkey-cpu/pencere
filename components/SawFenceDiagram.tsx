import React, { useEffect, useId, useMemo, useState } from 'react';
import { ProfileSystem, Language } from '../types';
import { RotateCw, FlipHorizontal2, FlipVertical2, RotateCcw } from 'lucide-react';
import {
  FallbackTechnicalSvg,
  inferPartCategory,
  resolveProfileImageCandidates,
} from './ProfilePartThumb';

export interface ClampOrientation {
  rotate: 0 | 90 | 180 | 270;
  flipX: boolean;
  flipY: boolean;
}

export const DEFAULT_CLAMP_ORIENTATION: ClampOrientation = {
  rotate: 0,
  flipX: false,
  flipY: false,
};

interface SawFenceDiagramProps {
  code: string;
  label?: string;
  system?: ProfileSystem;
  customImagesMap?: Record<string, string>;
  orientation?: ClampOrientation;
  onChangeOrientation?: (next: ClampOrientation) => void;
  size?: 'sm' | 'lg';
  lang?: Language;
  angleHint?: string;
}

export const SawFenceDiagram: React.FC<SawFenceDiagramProps> = ({
  code,
  label,
  system,
  customImagesMap,
  orientation = DEFAULT_CLAMP_ORIENTATION,
  onChangeOrientation,
  size = 'sm',
  lang = 'tr',
  angleHint,
}) => {
  const reactId = useId();
  const patternId = `saw-fence-hatch-${reactId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const cleanCode = (code || '').trim();
  const inferred = useMemo(() => inferPartCategory(cleanCode, label), [cleanCode, label]);

  const candidates = useMemo(
    () => resolveProfileImageCandidates(cleanCode, system, customImagesMap),
    [cleanCode, system, customImagesMap]
  );

  const [candidateIdx, setCandidateIdx] = useState(0);
  useEffect(() => {
    setCandidateIdx(0);
  }, [candidates.join('|')]);

  const activeSrc = candidateIdx < candidates.length ? candidates[candidateIdx] : '';

  const isModified =
    orientation.rotate !== 0 || orientation.flipX || orientation.flipY;

  const transformCss = [
    `rotate(${orientation.rotate}deg)`,
    `scaleX(${orientation.flipX ? -1 : 1})`,
    `scaleY(${orientation.flipY ? -1 : 1})`,
  ].join(' ');

  const isLg = size === 'lg';

  // Exact pixel geometry for the container + inner L-corner where the profile sits flush
  const width = isLg ? 118 : 54;
  const height = isLg ? 92 : 44;

  // Fence thickness (vertical backstop on left, horizontal saw bed on bottom)
  const fenceThick = isLg ? 11 : 6;
  const padTop = isLg ? 10 : 4;
  const padRight = isLg ? 12 : 4;
  const padBottomLabel = isLg ? 14 : 3;

  // Inner L-corner rectangle inside the SVG coordinate system (matches pixel size 1:1)
  const innerLeft = fenceThick + 1;
  const innerBottom = height - padBottomLabel - fenceThick;
  const innerWidth = width - innerLeft - padRight;
  const innerHeight = innerBottom - padTop;

  const handleRotate = () => {
    if (!onChangeOrientation) return;
    const nextRotate = ((orientation.rotate + 90) % 360) as 0 | 90 | 180 | 270;
    onChangeOrientation({ ...orientation, rotate: nextRotate });
  };

  const handleFlipX = () => {
    if (!onChangeOrientation) return;
    onChangeOrientation({ ...orientation, flipX: !orientation.flipX });
  };

  const handleFlipY = () => {
    if (!onChangeOrientation) return;
    onChangeOrientation({ ...orientation, flipY: !orientation.flipY });
  };

  const handleReset = () => {
    if (!onChangeOrientation) return;
    onChangeOrientation({ ...DEFAULT_CLAMP_ORIENTATION });
  };

  const graphic = (
    <div
      style={{
        position: 'relative',
        width: `${width}px`,
        height: `${height}px`,
        flexShrink: 0,
        background: '#ffffff',
      }}
      title={
        isLg
          ? lang === 'tr'
            ? 'Makinaya Dayama Şeması — Taralı yüzeyler testere dayaması ve tablasıdır.'
            : 'Machine Fence Placement — Hatched edges represent saw fence and bed.'
          : `${cleanCode} — ${lang === 'tr' ? 'Dayama konumu' : 'Fence placement'}`
      }
    >
      {/* L-shaped hatched steel saw fence (left) + saw bed/table (bottom) */}
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ display: 'block', width: '100%', height: '100%' }}
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <pattern
            id={patternId}
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="6" height="6" fill="#e2e8f0" />
            <line x1="0" y1="0" x2="0" y2="6" stroke="#475569" strokeWidth="1.6" />
          </pattern>
        </defs>

        {/* Subtle reference background area */}
        <rect
          x={innerLeft}
          y={padTop}
          width={innerWidth}
          height={innerHeight}
          fill="#f8fafc"
        />

        {/* Vertical back fence (DAYAMA) */}
        <rect
          x={1}
          y={padTop - 2}
          width={fenceThick}
          height={innerBottom - padTop + fenceThick + 2}
          fill={`url(#${patternId})`}
          stroke="#1e293b"
          strokeWidth={isLg ? 1.1 : 0.8}
        />

        {/* Horizontal bottom table (TABLA) */}
        <rect
          x={1}
          y={innerBottom}
          width={width - 4}
          height={fenceThick}
          fill={`url(#${patternId})`}
          stroke="#1e293b"
          strokeWidth={isLg ? 1.1 : 0.8}
        />

        {/* Bold contact datum lines where profile rests flush */}
        <line
          x1={innerLeft - 0.5}
          y1={padTop - 2}
          x2={innerLeft - 0.5}
          y2={innerBottom}
          stroke="#0f172a"
          strokeWidth={isLg ? 2.4 : 1.7}
        />
        <line
          x1={innerLeft - 0.5}
          y1={innerBottom}
          x2={width - 4}
          y2={innerBottom}
          stroke="#0f172a"
          strokeWidth={isLg ? 2.4 : 1.7}
        />

        {/* Small datum origin dot at inner L-corner */}
        <circle
          cx={innerLeft - 0.5}
          cy={innerBottom}
          r={isLg ? 2.6 : 1.6}
          fill="#dc2626"
        />

        {/* Subtle directional clamp pressure arrows (large view only) */}
        {isLg && (
          <>
            {/* Horizontal clamp press towards back fence */}
            <path
              d={`M ${width - 8} ${padTop + innerHeight * 0.45} L ${width - 17} ${padTop + innerHeight * 0.45}`}
              stroke="#dc2626"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <polygon
              points={`${width - 19},${padTop + innerHeight * 0.45} ${width - 14},${padTop + innerHeight * 0.45 - 2.6} ${width - 14},${padTop + innerHeight * 0.45 + 2.6}`}
              fill="#dc2626"
            />
            {/* Vertical clamp press towards table */}
            <path
              d={`M ${innerLeft + innerWidth * 0.55} 2 L ${innerLeft + innerWidth * 0.55} 9`}
              stroke="#dc2626"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <polygon
              points={`${innerLeft + innerWidth * 0.55},11 ${innerLeft + innerWidth * 0.55 - 2.6},6 ${innerLeft + innerWidth * 0.55 + 2.6},6`}
              fill="#dc2626"
            />

            {/* Crisp engineering labels */}
            <text
              x={innerLeft + innerWidth / 2}
              y={height - 3}
              textAnchor="middle"
              fontSize="7.5"
              fontWeight="800"
              fill="#334155"
              letterSpacing="0.4"
            >
              {lang === 'tr' ? 'TABLA (ALT YÜZEY)' : 'SAW TABLE'}
            </text>
            <text
              x={7}
              y={padTop + innerHeight / 2}
              textAnchor="middle"
              fontSize="7"
              fontWeight="800"
              fill="#0f172a"
              transform={`rotate(-90 7 ${padTop + innerHeight / 2})`}
              letterSpacing="0.3"
            >
              {lang === 'tr' ? 'DAYAMA' : 'FENCE'}
            </text>
          </>
        )}
      </svg>

      {/* Oriented profile cross-section seated flush into the inner L-corner */}
      {(() => {
        const isQuarterTurn = orientation.rotate === 90 || orientation.rotate === 270;
        const boxW = Math.max(10, innerWidth - (isLg ? 6 : 2));
        const boxH = Math.max(10, innerHeight - (isLg ? 3 : 2));
        return (
          <div
            style={{
              position: 'absolute',
              left: `${innerLeft + (isLg ? 2 : 1)}px`,
              top: `${padTop + (isLg ? 2 : 1)}px`,
              width: `${boxW}px`,
              height: `${boxH}px`,
              display: 'flex',
              alignItems: isQuarterTurn ? 'center' : 'flex-end',
              justifyContent: isQuarterTurn ? 'center' : 'flex-start',
              overflow: 'hidden',
              pointerEvents: 'none',
            }}
          >
            {activeSrc ? (
              <img
                src={activeSrc}
                alt={cleanCode || label || 'profile'}
                loading="lazy"
                style={{
                  maxWidth: isQuarterTurn ? `${Math.max(8, boxH - 2)}px` : '100%',
                  maxHeight: isQuarterTurn ? `${Math.max(8, boxW - 2)}px` : '100%',
                  width: 'auto',
                  height: 'auto',
                  objectFit: 'contain',
                  objectPosition: isQuarterTurn ? 'center center' : 'left bottom',
                  transform: transformCss,
                  transformOrigin: 'center center',
                  mixBlendMode: 'multiply',
                }}
                onError={() => setCandidateIdx(prev => prev + 1)}
              />
            ) : (
              <div
                style={{
                  width: isLg ? '54px' : '28px',
                  height: isLg ? '54px' : '28px',
                  display: 'flex',
                  alignItems: isQuarterTurn ? 'center' : 'flex-end',
                  justifyContent: isQuarterTurn ? 'center' : 'flex-start',
                  transform: transformCss,
                  transformOrigin: 'center center',
                }}
              >
                <FallbackTechnicalSvg
                  category={inferred}
                  className={isLg ? 'w-12 h-12' : 'w-7 h-7'}
                />
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );

  if (!isLg) {
    return (
      <div className="inline-flex items-center border border-slate-300 rounded-sm bg-white p-[1px] shrink-0">
        {graphic}
      </div>
    );
  }

  // Large header card view with label + orientation buttons (hidden during print)
  return (
    <div className="border border-slate-400 bg-white rounded-sm p-2 shrink-0 flex flex-col items-center gap-1.5">
      <div className="flex items-center justify-between w-full gap-2">
        <span className="text-[9.5px] font-black uppercase tracking-wide text-slate-900">
          {lang === 'tr' ? 'Makinaya Dayama' : 'Fence Placement'}
        </span>
        {angleHint && (
          <span className="text-[9px] font-mono font-bold px-1 py-0.2 bg-slate-100 border border-slate-300 rounded text-slate-700">
            {angleHint}
          </span>
        )}
      </div>

      {graphic}

      {onChangeOrientation && (
        <div className="flex items-center gap-1 pt-0.5 print:hidden">
          <button
            type="button"
            onClick={handleRotate}
            title={lang === 'tr' ? '90° Saat Yönünde Döndür' : 'Rotate 90° CW'}
            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[9.5px] font-bold bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded text-slate-800 transition-colors cursor-pointer"
          >
            <RotateCw size={10} />
            <span>90°</span>
          </button>
          <button
            type="button"
            onClick={handleFlipX}
            title={lang === 'tr' ? 'Yatay Çevir' : 'Flip Horizontal'}
            className={`inline-flex items-center justify-center px-1.5 py-0.5 border rounded transition-colors cursor-pointer ${
              orientation.flipX
                ? 'bg-slate-800 text-white border-slate-900'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
            }`}
          >
            <FlipHorizontal2 size={11} />
          </button>
          <button
            type="button"
            onClick={handleFlipY}
            title={lang === 'tr' ? 'Dikey Çevir' : 'Flip Vertical'}
            className={`inline-flex items-center justify-center px-1.5 py-0.5 border rounded transition-colors cursor-pointer ${
              orientation.flipY
                ? 'bg-slate-800 text-white border-slate-900'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
            }`}
          >
            <FlipVertical2 size={11} />
          </button>
          {isModified && (
            <button
              type="button"
              onClick={handleReset}
              title={lang === 'tr' ? 'Sıfırla' : 'Reset'}
              className="inline-flex items-center justify-center px-1 py-0.5 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded text-amber-800 transition-colors cursor-pointer"
            >
              <RotateCcw size={10} />
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default SawFenceDiagram;
