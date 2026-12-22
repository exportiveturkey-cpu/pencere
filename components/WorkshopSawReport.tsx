import React, { useMemo, useRef, useState } from 'react';
import { Unit, ProfileSystem, Language, ProfileBarConfig } from '../types';
import { calculateProjectOptimization, CutPieceDetail, OptimizedBar } from '../services/optimizationService';
import { KURTOGLU_70T_CATALOG, KURTOGLU_51LS_CATALOG, KURTOGLU_KTR64T_CATALOG, KURTOGLU_58T_CATALOG, ASAS_RWT64_CATALOG, ASAS_RWT75_CATALOG } from '../constants';
import { ProfilePartThumb } from './ProfilePartThumb';
import { SawFenceDiagram, ClampOrientation, DEFAULT_CLAMP_ORIENTATION } from './SawFenceDiagram';
import { printElementViaIframe, downloadElementAsHtml } from '../services/printService';
import { Printer, Filter, Scissors, Download } from 'lucide-react';

interface WorkshopSawReportProps {
  units: Unit[];
  systems: ProfileSystem[];
  lang: Language;
  projectName?: string;
  customBarLengthMm?: number;
  profileBarLengths?: Record<string, number | ProfileBarConfig>;
}

const ALL_CATALOGS = [
  ...KURTOGLU_58T_CATALOG,
  ...KURTOGLU_KTR64T_CATALOG,
  ...KURTOGLU_70T_CATALOG,
  ...KURTOGLU_51LS_CATALOG,
  ...ASAS_RWT64_CATALOG,
  ...ASAS_RWT75_CATALOG,
];

const translateProfileName = (label: string, code: string, lang: Language) => {
  const catMatch = ALL_CATALOGS.find(c => c.code === code);
  if (catMatch) return lang === 'tr' ? catMatch.nameTr : catMatch.nameEn;
  const low = label.toLowerCase();
  if (lang === 'tr') {
    if (low.includes('kemerli')) return 'Kasa Profili, Bükümlü';
    if (low.includes('frame')) return 'Kasa Profili';
    if (low.includes('sash')) return 'Kanat Profili';
    if (low.includes('mullion')) return 'Dikey Orta Kayıt';
    if (low.includes('transom')) return 'Yatay Orta Kayıt';
    if (low.includes('bead')) return 'Cam Çıtası';
  }
  return label;
};

const fmtNum = (val: number, decimals = 1) =>
  val.toLocaleString('tr-TR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

export const WorkshopSawReport: React.FC<WorkshopSawReportProps> = ({
  units,
  systems,
  lang,
  projectName = 'Proje',
  customBarLengthMm,
  profileBarLengths
}) => {
  const printAreaRef = useRef<HTMLDivElement>(null);
  const [selectedProfileKey, setSelectedProfileKey] = useState<string>('all');
  const [operatorName, setOperatorName] = useState<string>(() => {
    try {
      return localStorage.getItem('alumetric_saw_operator') || '';
    } catch {
      return '';
    }
  });
  const [sawKerfMm, setSawKerfMm] = useState<number>(8);
  const [trimCutMm, setTrimCutMm] = useState<number>(100);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [clampOrientations, setClampOrientations] = useState<Record<string, ClampOrientation>>(() => {
    try {
      const saved = localStorage.getItem('alumetric_saw_clamp_orientation');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const getClampOrientation = (code: string): ClampOrientation =>
    clampOrientations[code] || DEFAULT_CLAMP_ORIENTATION;

  const updateClampOrientation = (code: string, next: ClampOrientation) => {
    setClampOrientations(prev => {
      const updated = { ...prev, [code]: next };
      try {
        localStorage.setItem('alumetric_saw_clamp_orientation', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const mergedCustomImages = useMemo(() => {
    const merged: Record<string, string> = {};
    try {
      const saved = localStorage.getItem('alumetric_custom_profile_images');
      if (saved) Object.assign(merged, JSON.parse(saved));
    } catch {}
    units.forEach(u => {
      if (u.customProfileImages) Object.assign(merged, u.customProfileImages);
    });
    return merged;
  }, [units]);

  const optimization = useMemo(
    () => calculateProjectOptimization(units, systems, customBarLengthMm, profileBarLengths),
    [units, systems, customBarLengthMm, profileBarLengths]
  );

  const { dateStr, timeStr } = useMemo(() => {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const mins = String(d.getMinutes()).padStart(2, '0');
    return { dateStr: `${day}.${month}.${year}`, timeStr: `${hours}:${mins}` };
  }, []);

  const displayedProfiles = useMemo(() => {
    if (selectedProfileKey === 'all') return optimization;
    return optimization.filter(o => `${o.systemId}-${o.profileCode}${o.isArched ? '-ARCH' : ''}` === selectedProfileKey);
  }, [optimization, selectedProfileKey]);

  const summaryRows = useMemo(() => {
    return displayedProfiles.map(opt => {
      const totalStockMm = opt.bars.reduce((s, b) => s + b.barLength, 0);
      const totalCutMm = opt.bars.reduce((s, b) => s + b.cuts.reduce((cs, c) => cs + c, 0), 0);
      const wasteMm = Math.max(0, totalStockMm - totalCutMm);
      const wastePct = totalStockMm > 0 ? (wasteMm / totalStockMm) * 100 : 0;
      const sys = systems.find(s => s.id === opt.systemId);
      return { opt, sys, totalStockMm, totalCutMm, wasteMm, wastePct };
    });
  }, [displayedProfiles, systems]);

  const grandSummary = useMemo(() => {
    const totalBars = summaryRows.reduce((s, r) => s + r.opt.totalBars, 0);
    const totalStock = summaryRows.reduce((s, r) => s + r.totalStockMm, 0);
    const totalWaste = summaryRows.reduce((s, r) => s + r.wasteMm, 0);
    const pct = totalStock > 0 ? (totalWaste / totalStock) * 100 : 0;
    return { totalBars, totalStock, totalWaste, pct };
  }, [summaryRows]);

  if (!units || units.length === 0 || optimization.length === 0) {
    return (
      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-10 text-center text-slate-400">
        <Scissors size={40} className="mx-auto mb-3 text-slate-500 opacity-60" />
        <p className="font-semibold text-white">
          {lang === 'tr' ? 'Henüz optimize edilecek kesim verisi bulunmuyor.' : 'No cutting optimization data available yet.'}
        </p>
        <p className="text-xs text-slate-400 mt-1">
          {lang === 'tr'
            ? 'Projeye poz ekleyip profil seçimi yaptığınızda atölye kesim planı otomatik üretilir.'
            : 'Add units and choose profiles to automatically generate the workshop cutting plan.'}
        </p>
      </div>
    );
  }

  const totalPages = displayedProfiles.length + 1; // +1 for summary page

  return (
    <div className="space-y-6">
      {/* On-screen Toolbar (Hidden during Print) */}
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl p-4 sm:p-5 shadow-xl flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400 shadow-inner">
            <Scissors size={20} />
          </div>
          <div>
            <h2 className="text-base font-black text-white flex items-center gap-2">
              {lang === 'tr' ? 'Kesim Optimizasyonu (Atölye Testere Planı)' : 'Cutting Optimization (Workshop Saw Plan)'}
            </h2>
            <p className="text-xs text-slate-400">
              {lang === 'tr'
                ? 'Makinaya dayama şemalı, 45°/90° açılı çubuk çizimli, parça sıra numaralı ve özet sayfalı A4 çıktı.'
                : 'A4 cutting plan with machine fence diagrams, 45°/90° angled bar drawings, sequence numbers, and summary sheet.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Profile Filter */}
          <div className="flex items-center gap-2 bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-300">
            <Filter size={14} className="text-slate-400" />
            <select
              value={selectedProfileKey}
              onChange={(e) => setSelectedProfileKey(e.target.value)}
              className="bg-transparent text-white font-medium focus:outline-none cursor-pointer"
            >
              <option value="all" className="bg-slate-900 text-white">
                {lang === 'tr' ? `Tüm Profiller (${optimization.length})` : `All Profiles (${optimization.length})`}
              </option>
              {optimization.map(opt => {
                const key = `${opt.systemId}-${opt.profileCode}${opt.isArched ? '-ARCH' : ''}`;
                return (
                  <option key={key} value={key} className="bg-slate-900 text-white">
                    {opt.profileCode}{opt.isArched ? ' (Bükümlü)' : ''} — {opt.totalBars} {lang === 'tr' ? 'Boy' : 'Bars'}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Saw Kerf */}
          <div className="flex items-center gap-1.5 bg-slate-800/80 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-300">
            <span className="text-slate-400 font-bold">{lang === 'tr' ? 'Pay:' : 'Kerf:'}</span>
            <input
              type="number"
              min={0}
              max={20}
              step={0.5}
              value={sawKerfMm}
              onChange={(e) => setSawKerfMm(Math.max(0, Number(e.target.value) || 0))}
              className="bg-transparent text-white font-mono font-bold w-10 text-center focus:outline-none"
            />
            <span className="text-slate-500">mm</span>
          </div>

          {/* Trim Cut */}
          <div className="flex items-center gap-1.5 bg-slate-800/80 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-300">
            <span className="text-slate-400 font-bold">{lang === 'tr' ? 'Baş/Son:' : 'Trim:'}</span>
            <input
              type="number"
              min={0}
              max={300}
              step={10}
              value={trimCutMm}
              onChange={(e) => setTrimCutMm(Math.max(0, Number(e.target.value) || 0))}
              className="bg-transparent text-white font-mono font-bold w-12 text-center focus:outline-none"
            />
            <span className="text-slate-500">mm</span>
          </div>

          {/* Responsible Person Input */}
          <div className="flex items-center gap-2 bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-300">
            <span className="text-slate-400 font-bold">{lang === 'tr' ? 'Sorumlu:' : 'Operator:'}</span>
            <input
              type="text"
              value={operatorName}
              onChange={(e) => {
                const val = e.target.value;
                setOperatorName(val);
                try { localStorage.setItem('alumetric_saw_operator', val); } catch {}
              }}
              placeholder={lang === 'tr' ? 'Ad Soyad' : 'Name'}
              className="bg-transparent text-white font-medium focus:outline-none w-28"
            />
          </div>

          {/* Download HTML Button */}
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
                  `${safeName}_kesim_optimizasyonu.html`,
                  `${projectName} — ${lang === 'tr' ? 'Kesim Optimizasyonu' : 'Cutting Optimization'}`,
                  lang === 'tr' ? 'Yazdır / PDF Kaydet' : 'Print / Save PDF'
                );
              } finally {
                setIsExporting(false);
              }
            }}
            className="flex items-center gap-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-60 active:scale-95 text-slate-100 font-bold rounded-xl text-xs transition-all border border-slate-600 cursor-pointer"
          >
            <Download size={15} />
            {lang === 'tr' ? (isExporting ? 'Hazırlanıyor...' : 'Çıktı Dosyası İndir') : (isExporting ? 'Preparing...' : 'Download Sheet')}
          </button>

          {/* Print Button */}
          <button
            type="button"
            onClick={() => {
              if (printAreaRef.current) {
                printElementViaIframe(
                  printAreaRef.current,
                  `${projectName} — ${lang === 'tr' ? 'Kesim Optimizasyonu' : 'Cutting Optimization'}`
                );
              } else {
                window.print();
              }
            }}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-bold rounded-xl text-xs shadow-lg shadow-emerald-500/20 transition-all border border-emerald-400/30 cursor-pointer"
          >
            <Printer size={16} />
            {lang === 'tr' ? 'PDF Kaydet / Yazdır' : 'Save PDF / Print'}
          </button>
        </div>
      </div>

      {/* LogiKal-style Pages */}
      <div ref={printAreaRef} className="space-y-8 print:space-y-0 print:m-0 print:p-0">
        {summaryRows.map(({ opt, sys, wasteMm, wastePct }, pageIdx) => {
          const desc = translateProfileName(opt.profileLabel, opt.profileCode, lang);
          const isFrame = opt.profileLabel.toLowerCase().includes('frame') || opt.profileLabel.toLowerCase().includes('kasa');
          const isSash = opt.profileLabel.toLowerCase().includes('sash') || opt.profileLabel.toLowerCase().includes('kanat');
          const isBead = opt.profileLabel.toLowerCase().includes('bead') || opt.profileLabel.toLowerCase().includes('çıta');
          const estHeight = isFrame ? 58.4 : isSash ? 76.0 : isBead ? 26.7 : 80.6;
          const estWidth = isFrame ? (sys?.frameWidth || 58.4) : isSash ? 66.4 : isBead ? 19.1 : 58.4;

          const angleSet = new Set<string>();
          opt.bars.forEach(b => {
            (b.cutPieces || []).forEach(p => {
              angleSet.add(`${p.angleLeft}°`);
              angleSet.add(`${p.angleRight}°`);
            });
          });
          const angleHint =
            angleSet.size > 0
              ? Array.from(angleSet).sort().join('/')
              : undefined;

          const profileClamp = getClampOrientation(opt.profileCode);

          return (
            <article
              key={`${opt.systemId}-${opt.profileCode}-${opt.isArched ? 'arch' : 'str'}-${pageIdx}`}
              className="bg-white text-slate-900 p-5 sm:p-7 rounded-2xl shadow-xl border border-slate-300 print:border-none print:shadow-none print:rounded-none print:p-3 print:m-0 print:break-after-page break-after-page font-sans text-[12px]"
            >
              {/* Page Header */}
              <div className="flex justify-between items-start border-b-2 border-slate-900 pb-2.5 mb-3">
                <div>
                  <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                    {lang === 'tr' ? 'Kesim Optimizasyonu' : 'Cutting Optimization'}
                  </h1>
                  <div className="text-xs text-slate-700 mt-0.5">
                    <span className="font-bold">{lang === 'tr' ? 'Sorumlu Kişi:' : 'Responsible:'}</span>{' '}
                    {operatorName.trim() || (lang === 'tr' ? 'Belirtilmedi' : 'Not Specified')}
                  </div>
                </div>
                <div className="text-right text-xs space-y-0.5">
                  <div><span className="font-bold">{lang === 'tr' ? 'Tarih:' : 'Date:'}</span> {dateStr} / {timeStr}</div>
                  <div><span className="font-bold">{lang === 'tr' ? 'Proje:' : 'Project:'}</span> {projectName}</div>
                  <div className="text-[11px] text-slate-600">{opt.systemName}</div>
                </div>
              </div>

              {/* Profile Header Card (LogiKal box with cross-section & machine fence placement diagram) */}
              <div className="border border-slate-800 rounded-sm overflow-hidden mb-3">
                <div className="flex flex-wrap items-center justify-between gap-4 p-2.5 bg-slate-50 border-b border-slate-400">
                  <div className="flex flex-wrap items-center gap-4 flex-1 min-w-[260px]">
                    <ProfilePartThumb
                      code={opt.profileCode}
                      label={desc}
                      system={sys}
                      customImagesMap={mergedCustomImages}
                      size="lg"
                    />
                    <div className="min-w-[160px]">
                      <div className="text-sm font-black font-mono text-slate-900">
                        {opt.profileCode}
                        {opt.isArched && (
                          <span className="ml-2 text-[10px] font-sans font-bold px-1.5 py-0.5 bg-amber-100 text-amber-800 border border-amber-300 rounded">
                            {lang === 'tr' ? 'Bükümlü' : 'Arched'}
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-bold text-slate-800 mt-0.5">
                        {opt.totalBars} {lang === 'tr' ? 'Adt.' : 'Bars'} @ {Math.round(opt.barLength).toLocaleString('tr-TR')} mm
                      </div>
                    </div>
                    <div className="flex-1 min-w-[180px] text-[11px] space-y-0.5">
                      <div className="font-bold text-slate-900">{desc}</div>
                      <div><span className="text-slate-600">{lang === 'tr' ? 'Renk:' : 'Color:'}</span> {opt.profileColor || 'RAL'}</div>
                      <div>
                        <span className="text-slate-600">{lang === 'tr' ? 'Genişlik:' : 'Width:'}</span> {fmtNum(estWidth, 1)} mm /{' '}
                        <span className="text-slate-600">{lang === 'tr' ? 'Yükseklik:' : 'Height:'}</span> {fmtNum(estHeight, 1)} mm
                      </div>
                      <div className="font-semibold text-slate-900">
                        {lang === 'tr' ? 'Fire:' : 'Waste:'} {Math.round(wasteMm).toLocaleString('tr-TR')} mm = {fmtNum(wastePct, 1)} %
                        <span className="text-[10px] font-normal text-slate-600 ml-1">
                          ({lang === 'tr' ? 'Artan Uzunluklar Dahil' : 'Incl. Offcuts'})
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* LogiKal Machine Fence Placement Diagram (Dayama Şeması) */}
                  <SawFenceDiagram
                    code={opt.profileCode}
                    label={desc}
                    system={sys}
                    customImagesMap={mergedCustomImages}
                    orientation={profileClamp}
                    onChangeOrientation={(next) => updateClampOrientation(opt.profileCode, next)}
                    size="lg"
                    lang={lang}
                    angleHint={angleHint}
                  />
                </div>

                {/* Machine Parameters Strip */}
                <div className="flex flex-wrap justify-between items-center gap-2 px-3 py-1 text-[10px] font-bold bg-white border-b border-slate-800 text-slate-700">
                  <span>{lang === 'tr' ? 'Kulla. Artan Uzunluk: 0 mm' : 'Used Offcut: 0 mm'}</span>
                  <span>{lang === 'tr' ? `Testere Payı: ${sawKerfMm} mm` : `Saw Kerf: ${sawKerfMm} mm`}</span>
                  <span>{lang === 'tr' ? `Başlangıç bitiş miktarı: ${trimCutMm} mm` : `Start/End Trim: ${trimCutMm} mm`}</span>
                  <span className="text-slate-600 font-semibold">
                    {lang === 'tr' ? 'Taralı yüzey = Testere dayaması ve tabla' : 'Hatched = Saw fence & table'}
                  </span>
                </div>

                {/* Table Column Header */}
                <div className="grid grid-cols-12 bg-slate-200 border-b border-slate-800 text-[10px] font-black text-slate-900 px-2 py-1">
                  <div className="col-span-1">{lang === 'tr' ? 'Adet' : 'Qty'}</div>
                  <div className="col-span-2">{lang === 'tr' ? 'Oryantasyon' : 'Orientation'}</div>
                  <div className="col-span-3 text-right pr-3">{lang === 'tr' ? 'Kesim Uzunluğu' : 'Cut Length'}</div>
                  <div className="col-span-2 text-right pr-3">{lang === 'tr' ? 'Uzunluk' : 'Length'}</div>
                  <div className="col-span-2 text-center">{lang === 'tr' ? 'Kesit' : 'Angle'}</div>
                  <div className="col-span-2">{lang === 'tr' ? 'Ünite' : 'Unit'}</div>
                </div>

                {/* Bars List (Diagram + Exact Detail Rows per bar) */}
                <div className="divide-y divide-slate-800">
                  {opt.bars.map((bar, barIdx) => {
                    const pieces = bar.cutPieces && bar.cutPieces.length > 0
                      ? bar.cutPieces
                      : bar.cuts.map((len, idx) => ({
                          id: `c-${barIdx}-${idx}`,
                          length: len,
                          label: desc,
                          unitName: `P${idx + 1}`,
                          angleLeft: 45,
                          angleRight: 45,
                          pieceNumber: idx + 1,
                        } as CutPieceDetail));

                    // Group identical rows within this bar (matching LogiKal table rows)
                    const groupedRows: {
                      qty: number;
                      orientation: string;
                      length: number;
                      angleLeft: number;
                      angleRight: number;
                      unitName: string;
                    }[] = [];
                    pieces.forEach(p => {
                      const ori = p.orientation || '-';
                      const existing = groupedRows.find(
                        g =>
                          g.orientation === ori &&
                          Math.abs(g.length - p.length) < 0.2 &&
                          g.angleLeft === p.angleLeft &&
                          g.angleRight === p.angleRight &&
                          g.unitName === p.unitName
                      );
                      if (existing) existing.qty += 1;
                      else {
                        groupedRows.push({
                          qty: 1,
                          orientation: ori,
                          length: p.length,
                          angleLeft: p.angleLeft,
                          angleRight: p.angleRight,
                          unitName: p.unitName,
                        });
                      }
                    });

                    return (
                      <div key={`bar-${barIdx}`} className="p-2 break-inside-avoid">
                        {/* Visual Bar Row (LogiKal: 1 x [Dayama + Kesit] ⇨ [Bar Diagram]) */}
                        <div className="flex items-center gap-2 mb-1.5">
                          <div className="flex items-center gap-1 shrink-0 w-[104px] text-[11px] font-bold text-slate-900">
                            <span className="shrink-0 w-[22px] text-right">1 x</span>
                            <SawFenceDiagram
                              code={opt.profileCode}
                              label={desc}
                              system={sys}
                              customImagesMap={mergedCustomImages}
                              orientation={profileClamp}
                              size="sm"
                              lang={lang}
                            />
                            <span className="text-[13px] leading-none text-slate-800 shrink-0">⇨</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <SawBarSvg bar={bar} sawKerf={sawKerfMm} />
                          </div>
                        </div>

                        {/* Bar Piece Table */}
                        <div className="pl-[112px] text-[11px]">
                          {groupedRows.map((row, rIdx) => (
                            <div
                              key={rIdx}
                              className="grid grid-cols-12 py-0.5 border-t border-slate-200 items-center"
                            >
                              <div className="col-span-1 font-medium pl-1">{row.qty}</div>
                              <div className="col-span-2 text-slate-800">{row.orientation}</div>
                              <div className="col-span-3 text-right pr-3 font-mono font-bold text-slate-900">
                                {fmtNum(row.length, 1)}
                              </div>
                              <div className="col-span-2 text-right pr-3 font-mono text-slate-700">
                                {fmtNum(row.length, 1)}
                              </div>
                              <div className="col-span-2 text-center font-mono text-slate-800">
                                {row.angleLeft}° / {row.angleRight}°
                              </div>
                              <div className="col-span-2 font-semibold text-slate-900 truncate">
                                {row.unitName}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Footer */}
              <div className="pt-2 border-t border-slate-300 flex justify-between text-[10px] text-slate-500">
                <span>{lang === 'tr' ? 'Lütfen kesim öncesi açı ve ölçüleri kontrol ediniz.' : 'Verify angles and lengths before cutting.'}</span>
                <span>{lang === 'tr' ? `Sayfa ${pageIdx + 1} / ${totalPages}` : `Page ${pageIdx + 1} / ${totalPages}`}</span>
              </div>
            </article>
          );
        })}

        {/* Final Summary Page (Özet) */}
        <article className="bg-white text-slate-900 p-5 sm:p-7 rounded-2xl shadow-xl border border-slate-300 print:border-none print:shadow-none print:rounded-none print:p-3 print:m-0 font-sans text-[12px] break-inside-avoid">
          <div className="flex justify-between items-start border-b-2 border-slate-900 pb-2.5 mb-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                {lang === 'tr' ? 'Kesim Optimizasyonu — Özet' : 'Cutting Optimization — Summary'}
              </h1>
              <div className="text-xs text-slate-700 mt-0.5">
                <span className="font-bold">{lang === 'tr' ? 'Sorumlu Kişi:' : 'Responsible:'}</span>{' '}
                {operatorName.trim() || (lang === 'tr' ? 'Belirtilmedi' : 'Not Specified')}
              </div>
            </div>
            <div className="text-right text-xs space-y-0.5">
              <div><span className="font-bold">{lang === 'tr' ? 'Tarih:' : 'Date:'}</span> {dateStr} / {timeStr}</div>
              <div><span className="font-bold">{lang === 'tr' ? 'Proje:' : 'Project:'}</span> {projectName}</div>
            </div>
          </div>

          <table className="w-full border-collapse border border-slate-800 text-[11px]">
            <thead>
              <tr className="bg-slate-200 border-b border-slate-800 text-slate-900">
                <th className="py-1.5 px-2 text-left w-14 border-r border-slate-300">{lang === 'tr' ? 'Çizim' : 'Drawing'}</th>
                <th className="py-1.5 px-2 text-left w-28">{lang === 'tr' ? 'Numara' : 'Code'}</th>
                <th className="py-1.5 px-2 text-left">{lang === 'tr' ? 'Açıklama' : 'Description'}</th>
                <th className="py-1.5 px-2 text-left w-28">{lang === 'tr' ? 'Renk iç/Dış' : 'Color'}</th>
                <th className="py-1.5 px-2 text-right w-16">{lang === 'tr' ? 'Adet' : 'Bars'}</th>
                <th className="py-1.5 px-2 text-right w-24">{lang === 'tr' ? 'Uzunluk [mm]' : 'Length [mm]'}</th>
                <th className="py-1.5 px-2 text-right w-24">{lang === 'tr' ? 'Fire [mm]' : 'Waste [mm]'}</th>
                <th className="py-1.5 px-2 text-right w-16">%</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              {summaryRows.map(({ opt, sys, wasteMm, wastePct }, idx) => {
                const desc = translateProfileName(opt.profileLabel, opt.profileCode, lang);
                return (
                  <tr key={`sum-${idx}`} className="break-inside-avoid">
                    <td className="py-1.5 px-2 border-r border-slate-200">
                      <ProfilePartThumb
                        code={opt.profileCode}
                        label={desc}
                        system={sys}
                        customImagesMap={mergedCustomImages}
                        size="sm"
                      />
                    </td>
                    <td className="py-1.5 px-2 font-mono font-bold text-slate-900">{opt.profileCode}</td>
                    <td className="py-1.5 px-2 text-slate-800">
                      {desc}{opt.isArched ? (lang === 'tr' ? ', Bükümlü' : ', Arched') : ''}
                    </td>
                    <td className="py-1.5 px-2 text-slate-700">{opt.profileColor || 'RAL'}</td>
                    <td className="py-1.5 px-2 text-right font-mono font-bold">{opt.totalBars}</td>
                    <td className="py-1.5 px-2 text-right font-mono">{Math.round(opt.barLength).toLocaleString('tr-TR')}</td>
                    <td className="py-1.5 px-2 text-right font-mono">{Math.round(wasteMm).toLocaleString('tr-TR')}</td>
                    <td className="py-1.5 px-2 text-right font-mono font-bold">{fmtNum(wastePct, 1)}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100 border-t-2 border-slate-800 font-black">
                <td colSpan={4} className="py-1.5 px-2">{lang === 'tr' ? 'Genel Toplam:' : 'Grand Total:'}</td>
                <td className="py-1.5 px-2 text-right font-mono">{grandSummary.totalBars}</td>
                <td className="py-1.5 px-2 text-right font-mono">—</td>
                <td className="py-1.5 px-2 text-right font-mono">{Math.round(grandSummary.totalWaste).toLocaleString('tr-TR')}</td>
                <td className="py-1.5 px-2 text-right font-mono">{fmtNum(grandSummary.pct, 1)}</td>
              </tr>
            </tfoot>
          </table>

          <div className="pt-2 mt-4 border-t border-slate-300 flex justify-between text-[10px] text-slate-500">
            <span>{projectName}</span>
            <span>{lang === 'tr' ? `Sayfa ${totalPages} / ${totalPages}` : `Page ${totalPages} / ${totalPages}`}</span>
          </div>
        </article>
      </div>
    </div>
  );
};

// Angled 45°/90° LogiKal-style Saw Bar SVG Diagram
const SawBarSvg: React.FC<{ bar: OptimizedBar; sawKerf: number }> = ({ bar, sawKerf }) => {
  const barLen = bar.barLength;
  const cuts = bar.cutPieces && bar.cutPieces.length > 0
    ? bar.cutPieces
    : bar.cuts.map((len, idx) => ({
        id: `c-${idx}`,
        length: len,
        label: 'Kesim',
        unitName: `P${idx + 1}`,
        angleLeft: 45,
        angleRight: 45,
        pieceNumber: idx + 1,
      } as CutPieceDetail));

  const svgWidth = 860;
  const svgHeight = 64;
  const barTopY = 23;
  const barBottomY = 44;
  const barHeight = barBottomY - barTopY;
  const bevelOffset = 6;
  const scale = svgWidth / barLen;

  let currentMm = 0;

  return (
    <div className="w-full overflow-hidden">
      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        className="w-full h-auto max-h-[64px] text-slate-900 font-sans select-none"
        preserveAspectRatio="xMidYMid meet"
      >
        {/* Outer stock bar */}
        <rect x={0} y={barTopY} width={svgWidth} height={barHeight} fill="#f8fafc" stroke="#334155" strokeWidth="1" />

        {cuts.map((piece, pIdx) => {
          const pieceStartMm = currentMm;
          const pieceEndMm = currentMm + piece.length;
          currentMm = pieceEndMm + sawKerf;

          const startX = pieceStartMm * scale;
          const endX = Math.min(svgWidth, pieceEndMm * scale);
          const pieceWidth = Math.max(4, endX - startX);
          const midX = startX + pieceWidth / 2;

          const leftIs45 = piece.angleLeft === 45;
          const rightIs45 = piece.angleRight === 45;

          const effBevel = Math.min(bevelOffset, pieceWidth / 3);
          const pTopLeftX = leftIs45 ? startX + effBevel : startX;
          const pTopRightX = rightIs45 ? endX - effBevel : endX;
          const polyPoints = `${pTopLeftX},${barTopY} ${pTopRightX},${barTopY} ${endX},${barBottomY} ${startX},${barBottomY}`;

          const showDetails = pieceWidth >= 42;

          return (
            <g key={piece.id || pIdx}>
              <polygon points={polyPoints} fill="#ffffff" stroke="#0f172a" strokeWidth="1.25" />

              {/* Unit name above */}
              {pieceWidth >= 28 && (
                <text x={startX + 4} y={barTopY - 6} textAnchor="start" fontSize="9.5" fontWeight="700" fill="#0f172a">
                  {piece.unitName}
                </text>
              )}

              {/* Length + (SeqNo) inside bar */}
              <text
                x={midX}
                y={barTopY + barHeight / 2 + 3.5}
                textAnchor="middle"
                fontSize={showDetails ? '9.5' : '7.5'}
                fontWeight="700"
                fill="#0f172a"
              >
                {showDetails
                  ? `${Math.round(piece.length)} (${piece.pieceNumber || pIdx + 1})`
                  : `${Math.round(piece.length)}`}
              </text>

              {/* Angles below bar */}
              {pieceWidth >= 34 && (
                <>
                  <text x={startX + 5} y={barBottomY + 12} textAnchor="start" fontSize="8.5" fontWeight="600" fill="#334155">
                    {piece.angleLeft}
                  </text>
                  <text x={endX - 5} y={barBottomY + 12} textAnchor="end" fontSize="8.5" fontWeight="600" fill="#334155">
                    {piece.angleRight}
                  </text>
                </>
              )}
            </g>
          );
        })}

        {/* Remaining scrap */}
        {bar.remaining > 0 && currentMm * scale < svgWidth - 2 && (
          <g>
            <rect
              x={currentMm * scale}
              y={barTopY}
              width={Math.max(0, svgWidth - currentMm * scale)}
              height={barHeight}
              fill="#e2e8f0"
              stroke="#64748b"
              strokeDasharray="3 2"
              strokeWidth="0.9"
            />
            {svgWidth - currentMm * scale >= 24 && (
              <text
                x={currentMm * scale + (svgWidth - currentMm * scale) / 2}
                y={barTopY + barHeight / 2 + 3.5}
                textAnchor="middle"
                fontSize="9"
                fontWeight="700"
                fill="#334155"
              >
                {Math.round(bar.remaining)}
              </text>
            )}
          </g>
        )}
      </svg>
    </div>
  );
};
