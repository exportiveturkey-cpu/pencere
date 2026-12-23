import React, { useId } from 'react';
import { Language } from '../types';

interface SlidingTrackDiagramProps {
  leafCount: number;
  hasFlyScreen: boolean;
  onToggleFlyScreen?: (next: boolean) => void;
  lang?: Language;
}

/**
 * LogiKal-style horizontal sliding rail track & mosquito fly screen schematic
 * rendered directly below sliding window/door elevation drawings.
 */
export const SlidingTrackDiagram: React.FC<SlidingTrackDiagramProps> = ({
  leafCount,
  hasFlyScreen,
  onToggleFlyScreen,
  lang = 'tr',
}) => {
  const isTr = lang === 'tr';
  const safeLeaves = Math.max(2, Math.min(4, leafCount || 2));
  const rawId = useId();
  const meshId = `fly-mesh-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const svgW = 280;
  const padX = 8;
  const usableW = svgW - padX * 2;
  const trackH = 10;
  const gapY = 4;
  const flyY = 4;
  const rail1Y = hasFlyScreen ? flyY + trackH + gapY : 6;
  const rail2Y = rail1Y + trackH + gapY;
  const svgH = rail2Y + trackH + 14;

  // Slight interlock overlap so leaves look like real sliding tracks
  const overlap = 10;
  const baseLeafW = (usableW + overlap * (safeLeaves - 1)) / safeLeaves;

  return (
    <div className="w-full max-w-[290px] print:max-w-[280px] bg-white border border-slate-200 rounded-xl px-2 py-1.5 shadow-sm print:border-slate-300">
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">
          {isTr
            ? `Sürme Ray Şeması (${safeLeaves} Kanat)`
            : `Sliding Track Plan (${safeLeaves} Leaf)`}
        </span>
        {onToggleFlyScreen && (
          <label className="inline-flex items-center gap-1 text-[9px] font-bold text-slate-600 cursor-pointer select-none print:hidden">
            <input
              type="checkbox"
              checked={hasFlyScreen}
              onChange={e => onToggleFlyScreen(e.target.checked)}
              className="w-3 h-3 rounded border-slate-300 text-blue-600 cursor-pointer"
            />
            <span>{isTr ? 'Sineklik' : 'Screen'}</span>
          </label>
        )}
      </div>

      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="w-full h-auto block"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <pattern
            id={meshId}
            width="5"
            height="5"
            patternUnits="userSpaceOnUse"
          >
            <rect width="5" height="5" fill="#f8fafc" />
            <path
              d="M 5 0 L 0 0 0 5"
              fill="none"
              stroke="#334155"
              strokeWidth="0.65"
            />
          </pattern>
        </defs>

        {/* Subtle frame guide vertical lines */}
        <line
          x1={padX}
          y1={2}
          x2={padX}
          y2={rail2Y + trackH + 2}
          stroke="#cbd5e1"
          strokeWidth="1"
          strokeDasharray="2 2"
        />
        <line
          x1={svgW - padX}
          y1={2}
          x2={svgW - padX}
          y2={rail2Y + trackH + 2}
          stroke="#cbd5e1"
          strokeWidth="1"
          strokeDasharray="2 2"
        />

        {/* Optional Mosquito Fly Screen (Sineklik) mesh track */}
        {hasFlyScreen && (
          <g>
            <rect
              x={padX}
              y={flyY}
              width={baseLeafW}
              height={trackH}
              fill={`url(#${meshId})`}
              stroke="#1e293b"
              strokeWidth="1"
            />
            {/* Small mesh label on the right open guide */}
            <text
              x={padX + baseLeafW + 6}
              y={flyY + trackH - 1.5}
              fontSize="7.5"
              fontWeight="700"
              fill="#475569"
            >
              {isTr ? 'Sineklik' : 'Fly Screen'}
            </text>
          </g>
        )}

        {/* Staggered Sliding Leaves on Rail 1 (Outer/Back) & Rail 2 (Inner/Front) */}
        {Array.from({ length: safeLeaves }).map((_, idx) => {
          const lx = padX + idx * (baseLeafW - overlap);
          const isBackRail = idx % 2 === 0;
          const ly = isBackRail ? rail1Y : rail2Y;
          return (
            <g key={idx}>
              <rect
                x={lx}
                y={ly}
                width={baseLeafW}
                height={trackH}
                fill={isBackRail ? '#e2e8f0' : '#ffffff'}
                stroke="#0f172a"
                strokeWidth="1.2"
              />
              {/* Subtle direction arrow inside bar */}
              <path
                d={
                  isBackRail
                    ? `M ${lx + baseLeafW * 0.35} ${ly + trackH / 2} L ${lx + baseLeafW * 0.65} ${ly + trackH / 2} M ${lx + baseLeafW * 0.65 - 3.5} ${ly + trackH / 2 - 2.2} L ${lx + baseLeafW * 0.65} ${ly + trackH / 2} L ${lx + baseLeafW * 0.65 - 3.5} ${ly + trackH / 2 + 2.2}`
                    : `M ${lx + baseLeafW * 0.65} ${ly + trackH / 2} L ${lx + baseLeafW * 0.35} ${ly + trackH / 2} M ${lx + baseLeafW * 0.35 + 3.5} ${ly + trackH / 2 - 2.2} L ${lx + baseLeafW * 0.35} ${ly + trackH / 2} L ${lx + baseLeafW * 0.35 + 3.5} ${ly + trackH / 2 + 2.2}`
                }
                fill="none"
                stroke="#334155"
                strokeWidth="0.9"
                strokeLinecap="round"
              />
            </g>
          );
        })}

        {/* Bottom rail legend */}
        <text
          x={padX}
          y={svgH - 2}
          fontSize="7"
          fontWeight="700"
          fill="#64748b"
        >
          {isTr ? 'Ray 1 (Dış) / Ray 2 (İç)' : 'Track 1 (Ext.) / Track 2 (Int.)'}
        </text>
        {hasFlyScreen && (
          <text
            x={svgW - padX}
            y={svgH - 2}
            textAnchor="end"
            fontSize="7"
            fontWeight="700"
            fill="#0f172a"
          >
            {isTr ? '⊞ Sineklik Rayı' : '⊞ Screen Track'}
          </text>
        )}
      </svg>
    </div>
  );
};

export default SlidingTrackDiagram;
