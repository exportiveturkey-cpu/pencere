import React, { useMemo, useRef, useState } from 'react';
import { Unit, ProfileSystem, Language, WindowNode, isDoorUnit } from '../types';
import Visualizer, { getViewBoxWithDimensions } from './Visualizer';
import { SlidingTrackDiagram } from './SlidingTrackDiagram';
import { resolveProfileHexColor } from '../services/ralColorService';
import { printElementViaIframe, downloadElementAsHtml } from '../services/printService';
import { Printer, Download, Ruler } from 'lucide-react';

interface UnitElevationCatalogPagesProps {
  units: Unit[];
  systems: ProfileSystem[];
  lang: Language;
  projectName?: string;
  projectNumber?: string;
  operatorName?: string;
  scale?: number; // e.g. 30 => Ölçek: 1 / 30
  coloredProfiles?: boolean;
  startWithPageBreak?: boolean;
}

interface CatalogUnitLayout {
  unit: Unit;
  sys: ProfileSystem;
  sashLabels: string[];
  isSliding: boolean;
  leafCount: number;
  svgWmm: number;
  svgHmm: number;
  cardWmm: number;
  cardHmm: number;
  viewBox: string;
}

const fmtMm = (v: number, lang: Language): string => {
  const rounded = Math.round(v * 10) / 10;
  if (Number.isInteger(rounded)) return String(rounded);
  const str = rounded.toFixed(1);
  return lang === 'tr' ? str.replace('.', ',') : str;
};

const findSystemForCatalog = (unit: Unit, systems: ProfileSystem[]): ProfileSystem => {
  const uSys = (unit.system || '').trim().toLowerCase();
  if (uSys) {
    const exact = systems.find(s => s.id.toLowerCase() === uSys || s.name.toLowerCase() === uSys);
    if (exact) return exact;
  }
  const code = (unit.selectedFrameProfile || '').toUpperCase();
  if (code.startsWith('58T')) {
    const s = systems.find(x => x.id.includes('58t') || x.name.toUpperCase().includes('58T'));
    if (s) return s;
  }
  if (code.startsWith('70T')) {
    const s = systems.find(x => x.id.includes('70t') || x.name.toUpperCase().includes('70T'));
    if (s) return s;
  }
  if (code.startsWith('51LS')) {
    const s = systems.find(x => x.id.includes('51ls') || x.name.toUpperCase().includes('51LS'));
    if (s) return s;
  }
  if (code.startsWith('64T')) {
    const s = systems.find(x => x.id.includes('64t') || x.name.toUpperCase().includes('64T'));
    if (s) return s;
  }
  return systems[0];
};

const extractUnitSashLabels = (unit: Unit, sys: ProfileSystem, lang: Language): string[] => {
  const config = sys?.correctionConfig || { sashOverlap: 8, glassClearance: 5, mullionCorrection: 0, frameCornerWelding: 0 };
  const fw = sys?.frameWidth || 60;
  const sizes: { w: number; h: number }[] = [];

  const traverse = (node: WindowNode | undefined, w: number, h: number) => {
    if (!node) return;
    if (node.type === 'container' && node.children?.length === 2 && node.splitRatio) {
      const isVert = node.direction === 'vertical';
      const avail = isVert ? w - fw : h - fw;
      const s1 = avail * node.splitRatio[0];
      const s2 = avail * node.splitRatio[1];
      traverse(node.children[0], isVert ? s1 : w, isVert ? h : s1);
      traverse(node.children[1], isVert ? s2 : w, isVert ? h : s2);
    } else if (node.type !== 'void') {
      const isOpen = node.openingType && node.openingType !== 'fixed';
      if (isOpen) {
        const dlW = w - 2 * fw;
        const dlH = h - 2 * fw;
        const sashW = Math.max(0, dlW + 2 * config.sashOverlap);
        const sashH = Math.max(0, dlH + 2 * config.sashOverlap);
        sizes.push({ w: sashW, h: sashH });
      }
    }
  };

  traverse(unit.rootNode, unit.width, unit.height);

  // Deduplicate identical rounded sizes
  const unique: string[] = [];
  sizes.forEach(s => {
    const label = `${fmtMm(s.w, lang)}x${fmtMm(s.h, lang)}mm`;
    if (!unique.includes(label)) unique.push(label);
  });
  return unique;
};

const getSlidingLeafCount = (unit: Unit): number => {
  let count = 0;
  const walk = (n?: WindowNode) => {
    if (!n) return;
    if (n.type === 'container' && n.children) n.children.forEach(walk);
    else if (n.type !== 'void') count += 1;
  };
  walk(unit.rootNode);
  return Math.max(2, count);
};

// Usable A4 portrait canvas inside 8mm margins minus header/footer
const USABLE_PAGE_W_MM = 190;
const USABLE_PAGE_H_MM = 238;
const GAP_X_MM = 6;
const GAP_Y_MM = 7;

function buildCatalogPages(
  units: Unit[],
  systems: ProfileSystem[],
  lang: Language,
  scale: number
): CatalogUnitLayout[][][] {
  const safeScale = Math.max(10, Math.min(100, scale || 30));

  const layouts: CatalogUnitLayout[] = units
    .filter(u => u && Number.isFinite(u.width) && Number.isFinite(u.height) && u.width > 0 && u.height > 0)
    .map(unit => {
      const sys = findSystemForCatalog(unit, systems);
      const sashLabels = extractUnitSashLabels(unit, sys, lang);
      const isSliding = sys?.type === 'sliding' || JSON.stringify(unit.rootNode || {}).includes('"sliding"');
      const leafCount = getSlidingLeafCount(unit);

      // Compute exact SVG viewBox dimensions matching getViewBoxWithDimensions
      const padX = Math.max(75, Math.round(unit.width * 0.14));
      const padY = Math.max(75, Math.round(unit.height * 0.12));
      const vbW = unit.width + padX * 2.3;
      const vbH = unit.height + padY * 2.3;

      // Exact physical mm on paper at 1:scale
      let svgWmm = vbW / safeScale;
      let svgHmm = vbH / safeScale;

      // Clamp gracefully only if an oversized unit exceeds A4 usable width or height
      if (svgWmm > USABLE_PAGE_W_MM - 4) {
        const factor = (USABLE_PAGE_W_MM - 4) / svgWmm;
        svgWmm *= factor;
        svgHmm *= factor;
      }
      const maxDrawH = USABLE_PAGE_H_MM - 42;
      if (svgHmm > maxDrawH) {
        const factor = maxDrawH / svgHmm;
        svgWmm *= factor;
        svgHmm *= factor;
      }

      // Ensure minimum readable card width for header text (e.g. narrow fixed window 600mm)
      const headerMinW = 40;
      const cardWmm = Math.min(USABLE_PAGE_W_MM, Math.max(headerMinW, svgWmm));
      const headerHmm = sashLabels.length > 0 ? 22 : 18.5;
      const trackHmm = isSliding ? 15 : 0;
      const cardHmm = headerHmm + svgHmm + trackHmm + 3;

      return {
        unit,
        sys,
        sashLabels,
        isSliding,
        leafCount,
        svgWmm,
        svgHmm,
        cardWmm,
        cardHmm,
        viewBox: getViewBoxWithDimensions(unit.width, unit.height),
      };
    });

  // Deterministic shelf packing into pages -> rows -> items
  const pages: CatalogUnitLayout[][][] = [];
  let currentPage: CatalogUnitLayout[][] = [];
  let currentRow: CatalogUnitLayout[] = [];
  let rowW = 0;
  let rowH = 0;
  let pageH = 0;

  const pushRow = () => {
    if (currentRow.length === 0) return;
    if (pageH > 0 && pageH + GAP_Y_MM + rowH > USABLE_PAGE_H_MM) {
      pages.push(currentPage);
      currentPage = [];
      pageH = 0;
    }
    if (pageH > 0) pageH += GAP_Y_MM;
    currentPage.push(currentRow);
    pageH += rowH;
    currentRow = [];
    rowW = 0;
    rowH = 0;
  };

  layouts.forEach(item => {
    const neededW = currentRow.length === 0 ? item.cardWmm : rowW + GAP_X_MM + item.cardWmm;
    if (currentRow.length > 0 && neededW > USABLE_PAGE_W_MM) {
      pushRow();
    }
    if (currentRow.length > 0) rowW += GAP_X_MM;
    currentRow.push(item);
    rowW += item.cardWmm;
    if (item.cardHmm > rowH) rowH = item.cardHmm;
  });

  pushRow();
  if (currentPage.length > 0) {
    pages.push(currentPage);
  }

  return pages;
}

export const UnitElevationCatalogPages: React.FC<UnitElevationCatalogPagesProps> = ({
  units,
  systems,
  lang,
  projectName = 'Proje',
  projectNumber,
  operatorName = '',
  scale = 30,
  coloredProfiles = false,
  startWithPageBreak = false,
}) => {
  const isTr = lang === 'tr';
  const pages = useMemo(
    () => buildCatalogPages(units, systems, lang, scale),
    [units, systems, lang, scale]
  );

  const totalUnitQty = useMemo(
    () => units.reduce((sum, u) => sum + (u.quantity || 1), 0),
    [units]
  );

  const { dateStr, timeStr } = useMemo(() => {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return { dateStr: `${day}.${month}.${year}`, timeStr: `${hh}:${mm}` };
  }, []);

  if (pages.length === 0) return null;

  const projectLabel = projectNumber ? `${projectNumber} - ${projectName}` : projectName;

  return (
    <div className={`space-y-8 print:space-y-0 ${startWithPageBreak ? 'break-before-page print:break-before-page' : ''}`}>
      {pages.map((rows, pageIdx) => {
        const isLastPage = pageIdx === pages.length - 1;
        return (
          <article
            key={`catalog-page-${pageIdx}`}
            className="bg-white text-slate-900 rounded-2xl shadow-xl border border-slate-300 print:border-none print:shadow-none print:rounded-none print:m-0 font-sans mx-auto"
            style={{
              width: '100%',
              maxWidth: '210mm',
              padding: '8mm',
              boxSizing: 'border-box',
              pageBreakAfter: isLastPage ? 'auto' : 'always',
              breakAfter: isLastPage ? 'auto' : 'page',
            }}
          >
            {/* LogiKal Header */}
            <header className="flex justify-between items-start border-b border-slate-900 pb-2.5 mb-4">
              <div>
                <h2 className="text-lg font-black text-slate-900 leading-tight">
                  {isTr ? 'Ünite çizimi İç' : 'Unit Elevation Drawings (Interior)'}
                </h2>
                <div className="text-base font-bold text-slate-900 leading-tight mt-0.5">
                  {isTr ? `Ölçek: 1 / ${scale}` : `Scale: 1 / ${scale}`}
                </div>
                <div className="text-[11px] text-slate-700 mt-1">
                  <span className="font-semibold">{isTr ? 'Sorumlu Kişi:' : 'Responsible:'}</span>{' '}
                  {operatorName.trim() || (isTr ? 'Belirtilmedi' : 'Not Specified')}
                </div>
              </div>

              <div className="text-right text-[11px] leading-snug text-slate-800 space-y-0.5">
                <div>
                  <span className="font-semibold text-slate-500 mr-2">{isTr ? 'Sayfa:' : 'Page:'}</span>
                  <span className="font-mono font-bold">{pageIdx + 1} / {pages.length}</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-500 mr-2">{isTr ? 'Tarih:' : 'Date:'}</span>
                  <span className="font-mono">{dateStr}</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-500 mr-2">{isTr ? 'Saat:' : 'Time:'}</span>
                  <span className="font-mono">{timeStr}</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-500 mr-2">{isTr ? 'Proje:' : 'Project:'}</span>
                  <span className="font-black text-slate-900">{projectLabel}</span>
                </div>
              </div>
            </header>

            {/* Shelf-packed true-scale rows */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: `${GAP_Y_MM}mm` }}>
              {rows.map((row, rowIdx) => (
                <div
                  key={`row-${pageIdx}-${rowIdx}`}
                  className="break-inside-avoid"
                  style={{
                    display: 'flex',
                    flexWrap: 'nowrap',
                    alignItems: 'flex-start',
                    gap: `${GAP_X_MM}mm`,
                  }}
                >
                  {row.map(item => {
                    const { unit, sys, sashLabels, isSliding, leafCount, svgWmm, svgHmm, cardWmm, viewBox } = item;
                    const profileHex = coloredProfiles
                      ? resolveProfileHexColor(unit.specificColor, unit.color)
                      : undefined;

                    return (
                      <div
                        key={unit.id}
                        className="break-inside-avoid"
                        style={{
                          width: `${cardWmm}mm`,
                          flexShrink: 0,
                          boxSizing: 'border-box',
                        }}
                      >
                        {/* Unit Metadata Header (LogiKal format) */}
                        <div className="text-[9.5px] leading-[1.28] text-slate-900 mb-1">
                          <div className="font-black truncate">
                            {isTr ? 'Poz:' : 'Pos:'} {unit.name},{' '}
                            <span className="font-semibold text-slate-700">
                              {isTr ? 'DOĞRAMALAR' : 'JOINERY'}
                            </span>
                          </div>
                          <div className="font-bold">
                            {isTr ? 'Adt:' : 'Qty:'} {unit.quantity || 1}
                          </div>
                          <div className="text-slate-700 truncate" title={sys?.name}>
                            {sys?.name}
                          </div>
                          <div className="font-mono font-bold text-slate-900">
                            {isTr ? 'Kasa:' : 'Frame:'} {unit.width}x{unit.height}mm
                          </div>
                          {sashLabels.length > 0 && (
                            <div className="font-mono text-slate-800">
                              {isTr ? 'Kanat:' : 'Sash:'} {sashLabels.join(' / ')}
                            </div>
                          )}
                        </div>

                        {/* Exact Scaled 2D CAD Elevation */}
                        <div
                          style={{
                            width: `${svgWmm}mm`,
                            height: `${svgHmm}mm`,
                            maxWidth: '100%',
                          }}
                        >
                          <svg
                            viewBox={viewBox}
                            style={{ width: '100%', height: '100%', display: 'block' }}
                            preserveAspectRatio="xMidYMid meet"
                          >
                            <Visualizer
                              node={unit.rootNode}
                              width={unit.width}
                              height={unit.height}
                              system={sys}
                              selectedNodeId={null}
                              onSelectNode={() => {}}
                              theme="light"
                              shape={unit.shape}
                              archHeight={unit.archHeight}
                              hasThreshold={unit.hasThreshold}
                              lang={lang}
                              viewPerspective="interior"
                              showDimensions={true}
                              unitType={unit.unitType}
                              isDoor={isDoorUnit(unit)}
                              profileColorHex={profileHex}
                            />
                          </svg>
                        </div>

                        {/* Compact Sliding Track / Fly Screen Schematic */}
                        {isSliding && (
                          <div className="mt-1" style={{ width: `${Math.min(cardWmm, Math.max(42, svgWmm * 0.92))}mm` }}>
                            <SlidingTrackDiagram
                              leafCount={leafCount}
                              hasFlyScreen={Boolean(unit.hasFlyScreen)}
                              lang={lang}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            {/* Grand Total Units on Last Page */}
            {isLastPage && (
              <div className="mt-6 pt-3 border-t border-slate-400 text-xs font-black text-slate-900">
                {isTr ? `Ünite Adedi: ${totalUnitQty}` : `Total Units: ${totalUnitQty}`}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
};

interface UnitElevationCatalogReportProps {
  units: Unit[];
  systems: ProfileSystem[];
  lang: Language;
  projectName?: string;
  projectNumber?: string;
}

export const UnitElevationCatalogReport: React.FC<UnitElevationCatalogReportProps> = ({
  units,
  systems,
  lang,
  projectName = 'Proje',
  projectNumber,
}) => {
  const isTr = lang === 'tr';
  const printAreaRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number>(30);
  const [coloredProfiles, setColoredProfiles] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [operatorName, setOperatorName] = useState<string>(() => {
    try {
      return localStorage.getItem('alumetric_saw_operator') || '';
    } catch {
      return '';
    }
  });

  if (!units || units.length === 0) {
    return (
      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-10 text-center text-slate-400">
        <Ruler size={40} className="mx-auto mb-3 text-slate-500 opacity-60" />
        <p className="font-semibold text-white">
          {isTr ? 'Henüz çizim özetine eklenecek poz bulunmuyor.' : 'No units available for the elevation catalog yet.'}
        </p>
        <p className="text-xs text-slate-400 mt-1">
          {isTr
            ? 'Projeye poz eklediğinizde 1/30 ölçekli ünite çizimi katalog sayfaları otomatik oluşturulur.'
            : 'Add units to automatically generate 1/30 scaled elevation catalog sheets.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl p-4 sm:p-5 shadow-xl flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-500/20 border border-violet-400/30 flex items-center justify-center text-violet-300 shadow-inner">
            <Ruler size={20} />
          </div>
          <div>
            <h2 className="text-base font-black text-white">
              {isTr ? 'Ünite Çizimi İç (Ölçekli Katalog — 1/30)' : 'Interior Unit Elevations (Scaled Catalog — 1/30)'}
            </h2>
            <p className="text-xs text-slate-400">
              {isTr
                ? 'Tüm pozlar gerçek A4 ölçeğinde yan yana dizilir; Kasa ve Kanat net ölçüleri ile toplam ünite adedini içerir.'
                : 'All positions arranged side-by-side at true A4 scale with frame/sash net dimensions and total unit count.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Scale Selector */}
          <div className="flex items-center gap-2 bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-300">
            <span className="text-slate-400 font-bold">{isTr ? 'Ölçek:' : 'Scale:'}</span>
            <select
              value={scale}
              onChange={e => setScale(Number(e.target.value) || 30)}
              className="bg-transparent text-white font-mono font-bold focus:outline-none cursor-pointer"
            >
              {[20, 25, 30, 40, 50].map(s => (
                <option key={s} value={s} className="bg-slate-900 text-white">
                  1 / {s}
                </option>
              ))}
            </select>
          </div>

          {/* Color Mode Toggle */}
          <label className="flex items-center gap-2 bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={coloredProfiles}
              onChange={e => setColoredProfiles(e.target.checked)}
              className="w-3.5 h-3.5 rounded border-slate-600 text-violet-500 cursor-pointer"
            />
            <span className="font-bold">{isTr ? 'RAL Renkli' : 'RAL Color'}</span>
          </label>

          {/* Operator Name */}
          <div className="flex items-center gap-2 bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-300">
            <span className="text-slate-400 font-bold">{isTr ? 'Sorumlu:' : 'Responsible:'}</span>
            <input
              type="text"
              value={operatorName}
              onChange={e => {
                const val = e.target.value;
                setOperatorName(val);
                try { localStorage.setItem('alumetric_saw_operator', val); } catch {}
              }}
              placeholder={isTr ? 'Ad Soyad' : 'Name'}
              className="bg-transparent text-white font-medium focus:outline-none w-28"
            />
          </div>

          {/* Download HTML */}
          <button
            type="button"
            disabled={isExporting}
            onClick={async () => {
              if (!printAreaRef.current) return;
              setIsExporting(true);
              try {
                const safeName = (projectName || 'proje').replace(/[^a-zA-Z0-9ğüşıöçĞÜŞİÖÇ_-]+/g, '_');
                await downloadElementAsHtml(
                  printAreaRef.current,
                  `${safeName}_unite_cizimi_1_${scale}.html`,
                  `${projectName} — ${isTr ? `Ünite Çizimi İç (1/${scale})` : `Unit Elevations (1/${scale})`}`,
                  isTr ? 'Yazdır / PDF Kaydet' : 'Print / Save PDF'
                );
              } finally {
                setIsExporting(false);
              }
            }}
            className="flex items-center gap-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-60 active:scale-95 text-slate-100 font-bold rounded-xl text-xs transition-all border border-slate-600 cursor-pointer"
          >
            <Download size={15} />
            {isTr ? (isExporting ? 'Hazırlanıyor...' : 'Çıktı Dosyası İndir') : (isExporting ? 'Preparing...' : 'Download Sheet')}
          </button>

          {/* Print / PDF */}
          <button
            type="button"
            onClick={() => {
              if (printAreaRef.current) {
                printElementViaIframe(
                  printAreaRef.current,
                  `${projectName} — ${isTr ? `Ünite Çizimi İç (1/${scale})` : `Unit Elevations (1/${scale})`}`
                );
              } else {
                window.print();
              }
            }}
            className="flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 active:scale-95 text-white font-bold rounded-xl text-xs shadow-lg shadow-violet-500/20 transition-all border border-violet-400/30 cursor-pointer"
          >
            <Printer size={16} />
            {isTr ? 'PDF Kaydet / Yazdır' : 'Save PDF / Print'}
          </button>
        </div>
      </div>

      {/* Printable Scaled A4 Pages */}
      <div ref={printAreaRef}>
        <UnitElevationCatalogPages
          units={units}
          systems={systems}
          lang={lang}
          projectName={projectName}
          projectNumber={projectNumber}
          operatorName={operatorName}
          scale={scale}
          coloredProfiles={coloredProfiles}
        />
      </div>
    </div>
  );
};

export default UnitElevationCatalogReport;
