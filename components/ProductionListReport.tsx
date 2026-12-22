import React, { useMemo, useRef, useState } from 'react';
import { Unit, ProfileSystem, Accessory, Language, isDoorUnit } from '../types';
import {
  KURTOGLU_58T_CATALOG,
  KURTOGLU_KTR64T_CATALOG,
  KURTOGLU_70T_CATALOG,
  KURTOGLU_51LS_CATALOG,
  ASAS_RWT64_CATALOG,
  ASAS_RWT75_CATALOG,
  GLASS_TYPES,
} from '../constants';
import { ProfilePartThumb, PartThumbCategory } from './ProfilePartThumb';
import {
  NumberedElevationSVG,
  extractUnitProductionData,
  ProductionPiece,
} from './NumberedElevationSVG';
import { printElementViaIframe, downloadElementAsHtml, downloadCsv } from '../services/printService';
import { Printer, ClipboardCheck, Filter, Eye, Download, FileSpreadsheet, Loader2 } from 'lucide-react';

interface ProductionListReportProps {
  units: Unit[];
  systems: ProfileSystem[];
  accessories: Accessory[];
  lang: Language;
  projectName?: string;
}

const ALL_CATALOGS = [
  ...KURTOGLU_58T_CATALOG,
  ...KURTOGLU_KTR64T_CATALOG,
  ...KURTOGLU_70T_CATALOG,
  ...KURTOGLU_51LS_CATALOG,
  ...ASAS_RWT64_CATALOG,
  ...ASAS_RWT75_CATALOG,
];

const getSystemForUnit = (unit: Unit, systems: ProfileSystem[]): ProfileSystem => {
  const byId = systems.find(s => s.id === unit.system);
  if (byId) return byId;
  const low = (unit.system || '').toLowerCase();
  const byName = systems.find(s => s.name.toLowerCase() === low || (low && s.name.toLowerCase().includes(low)));
  return byName || systems[0];
};

const getCatalogName = (code: string, fallback: string, lang: Language) => {
  const hit = ALL_CATALOGS.find(c => c.code === code);
  if (hit) return lang === 'tr' ? hit.nameTr : hit.nameEn;
  return fallback;
};

const mapAccTypeToCategory = (type: string): PartThumbCategory => {
  switch (type) {
    case 'handle': return 'handle';
    case 'hinge': return 'hinge';
    case 'lock': return 'lock';
    case 'corner': return 'corner';
    case 'gasket': return 'gasket';
    case 'automation': return 'automation';
    case 'doorCloser': return 'doorCloser';
    case 'lockStriker': return 'lockStriker';
    case 'kickplate': return 'kickplate';
    default: return 'other';
  }
};

const MiniCutAngleSvg: React.FC<{ angleLeft: number; angleRight: number; isArched?: boolean }> = ({
  angleLeft,
  angleRight,
  isArched,
}) => {
  if (isArched) {
    return (
      <svg viewBox="0 0 64 20" className="w-14 h-5 mx-auto" fill="none" stroke="#0f172a" strokeWidth="1.5">
        <path d="M 4 16 Q 32 -2 60 16" strokeWidth="2.4" fill="none" />
        <path d="M 7 18 Q 32 3 57 18" strokeWidth="1" stroke="#64748b" fill="none" />
      </svg>
    );
  }
  const lTop = angleLeft === 45 ? 10 : 3;
  const rTop = angleRight === 45 ? 54 : 61;
  return (
    <svg viewBox="0 0 64 20" className="w-14 h-5 mx-auto">
      <polygon
        points={`${lTop},3 ${rTop},3 61,17 3,17`}
        fill="#e2e8f0"
        stroke="#0f172a"
        strokeWidth="1.4"
      />
      <text x="12" y="13" fontSize="6.5" fontWeight="800" fill="#0f172a" fontFamily="monospace">
        {angleLeft}°
      </text>
      <text x="52" y="13" fontSize="6.5" fontWeight="800" fill="#0f172a" textAnchor="end" fontFamily="monospace">
        {angleRight}°
      </text>
    </svg>
  );
};

const MiniGlassThumb: React.FC<{ isOpening: boolean; shape: string }> = ({ isOpening, shape }) => (
  <div className="w-10 h-10 bg-white border border-slate-300 rounded flex items-center justify-center shrink-0 p-1">
    <svg viewBox="0 0 32 32" className="w-8 h-8">
      {shape === 'arch' ? (
        <path d="M 5 28 L 5 14 A 11 11 0 0 1 27 14 L 27 28 Z" fill="#e0f2fe" stroke="#0369a1" strokeWidth="1.6" />
      ) : shape === 'triangle' ? (
        <polygon points="4,28 16,5 28,28" fill="#e0f2fe" stroke="#0369a1" strokeWidth="1.6" />
      ) : (
        <rect x="4" y="4" width="24" height="24" fill="#e0f2fe" stroke="#0369a1" strokeWidth="1.6" />
      )}
      <line x1="8" y1="20" x2="18" y2="9" stroke="#38bdf8" strokeWidth="1.2" />
      <line x1="12" y1="23" x2="22" y2="12" stroke="#38bdf8" strokeWidth="1" />
      {isOpening && (
        <rect x="2" y="2" width="28" height="28" fill="none" stroke="#1e3a8a" strokeWidth="0.9" strokeDasharray="3,2" />
      )}
    </svg>
  </div>
);

export const ProductionListReport: React.FC<ProductionListReportProps> = ({
  units,
  systems,
  accessories,
  lang,
  projectName = 'Proje',
}) => {
  const [selectedUnitId, setSelectedUnitId] = useState<string>('all');
  const [viewPerspective, setViewPerspective] = useState<'interior' | 'exterior'>('interior');
  const [includeQcPage, setIncludeQcPage] = useState<boolean>(true);
  const [isExportingHtml, setIsExportingHtml] = useState<boolean>(false);
  const printAreaRef = useRef<HTMLDivElement>(null);
  const [responsiblePerson, setResponsiblePerson] = useState<string>(() => {
    try {
      return localStorage.getItem('alumetric_saw_operator') || '';
    } catch {
      return '';
    }
  });

  const safeFileBase = useMemo(() => {
    const clean = (projectName || 'Proje').replace(/[^a-zA-Z0-9çğıöşüÇĞİÖŞÜ_-]+/g, '_').replace(/^_+|_+$/g, '');
    return `Imalat_Listesi_${clean || 'Proje'}`;
  }, [projectName]);

  const handlePrint = () => {
    if (!printAreaRef.current) {
      window.print();
      return;
    }
    printElementViaIframe(printAreaRef.current, `${projectName} — İmalat Listesi`);
  };

  const handleDownloadHtml = async () => {
    if (!printAreaRef.current || isExportingHtml) return;
    setIsExportingHtml(true);
    try {
      await downloadElementAsHtml(
        printAreaRef.current,
        `${safeFileBase}.html`,
        `${projectName} — İmalat Listesi`,
        lang === 'tr' ? 'Yazdır / PDF Kaydet' : 'Print / Save PDF'
      );
    } finally {
      setIsExportingHtml(false);
    }
  };

  const handleDownloadCsv = () => {
    const headers =
      lang === 'tr'
        ? ['Poz', 'Bölüm', 'No', 'Yön', 'Adet', 'Kod', 'Açıklama', 'Sol Açı', 'Sağ Açı', 'Ölçü / En [mm]', 'Boy [mm]', 'Renk']
        : ['Unit', 'Section', 'No', 'Pos', 'Qty', 'Code', 'Description', 'Left Angle', 'Right Angle', 'Len / W [mm]', 'H [mm]', 'Color'];
    const rows: (string | number)[][] = [];

    displayedUnits.forEach(unit => {
      const sys = getSystemForUnit(unit, systems);
      const d = extractUnitProductionData(unit, sys);
      const qty = unit.quantity || 1;
      const color = unit.specificColor || unit.color || 'RAL';

      d.pieces.forEach(p => {
        const sec =
          p.group === 'frame' ? (lang === 'tr' ? 'Kasa' : 'Frame') :
          p.group === 'mullion' ? (lang === 'tr' ? 'Orta Kayıt' : 'Mullion') :
          p.group === 'sash' ? (lang === 'tr' ? 'Kanat' : 'Sash') :
          (lang === 'tr' ? 'Cam Çıtası' : 'Glazing Bead');
        const noLabel = p.group === 'bead' ? `Ç${p.pieceNumber - 100}` : String(p.pieceNumber);
        const desc = getCatalogName(p.code, lang === 'tr' ? p.labelTr : p.labelEn, lang);
        rows.push([unit.name, sec, noLabel, p.orientation, qty, p.code, desc, `${p.angleLeft}°`, `${p.angleRight}°`, p.length, '', color]);
      });

      if (unit.includeGlass !== false) {
        d.glasses.forEach(g => {
          rows.push([unit.name, lang === 'tr' ? 'Cam' : 'Glass', g.paneCode, g.isOpening ? (lang === 'tr' ? 'Kanat' : 'Sash') : (lang === 'tr' ? 'Sabit' : 'Fixed'), qty, g.paneCode, g.type, '-', '-', g.width, g.height, '']);
        });
      }

      (unit.selectedAuxiliaryProfiles || []).forEach(code => {
        rows.push([unit.name, lang === 'tr' ? 'Yardımcı Profil' : 'Auxiliary', '-', '-', qty, code, getCatalogName(code, code, lang), '-', '-', '', '', color]);
      });
    });

    downloadCsv(`${safeFileBase}.csv`, headers, rows);
  };

  const mergedCustomImages = useMemo(() => {
    const merged: Record<string, string> = {};
    try {
      const saved = localStorage.getItem('alumetric_custom_profile_images');
      if (saved) Object.assign(merged, JSON.parse(saved));
    } catch {}
    try {
      const savedAcc = localStorage.getItem('alumetric_custom_accessory_images');
      if (savedAcc) Object.assign(merged, JSON.parse(savedAcc));
    } catch {}
    accessories.forEach(a => {
      if (a.imageUrl) merged[a.id] = a.imageUrl;
    });
    units.forEach(u => {
      if (u.customProfileImages) Object.assign(merged, u.customProfileImages);
    });
    return merged;
  }, [units, accessories]);

  const dateStr = useMemo(() => {
    const d = new Date();
    return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()} / ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }, []);

  const displayedUnits = useMemo(() => {
    if (selectedUnitId === 'all') return units;
    return units.filter(u => u.id === selectedUnitId);
  }, [units, selectedUnitId]);

  const totalPcsAll = useMemo(() => displayedUnits.reduce((s, u) => s + (u.quantity || 1), 0), [displayedUnits]);

  if (!units || units.length === 0) {
    return (
      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-10 text-center text-slate-400">
        <ClipboardCheck size={40} className="mx-auto mb-3 text-slate-500 opacity-60" />
        <p className="font-semibold text-white">
          {lang === 'tr' ? 'İmalat listesi için projede poz bulunmuyor.' : 'No units in project for production list.'}
        </p>
      </div>
    );
  }

  const fmtKg = (v: number) => v.toFixed(2).replace('.', ',');
  const fmtM2 = (v: number) => v.toFixed(2).replace('.', ',');
  const fmtM = (v: number) => v.toFixed(1).replace('.', ',');

  const renderPieceTable = (
    title: string,
    rows: ProductionPiece[],
    unit: Unit,
    system: ProfileSystem,
    isBeadTable = false
  ) => {
    if (rows.length === 0) return null;
    const unitQty = unit.quantity || 1;
    const unitColor = unit.specificColor || unit.color || 'RAL';

    return (
      <section className="mb-3.5 break-inside-avoid">
        <h4 className="text-[11px] font-black text-slate-900 uppercase tracking-wide mb-1 border-l-4 border-slate-900 pl-2">
          {title}
        </h4>
        <table className="w-full border-collapse border border-slate-800 text-[10.5px]">
          <thead>
            <tr className="bg-slate-200 text-slate-900 border-b border-slate-800">
              <th className="py-1 px-1.5 text-left w-12 border-r border-slate-300">{lang === 'tr' ? 'Çizim' : 'Draw'}</th>
              <th className="py-1 px-1.5 text-center w-12">{lang === 'tr' ? 'No' : 'No'}</th>
              <th className="py-1 px-1.5 text-center w-12">{lang === 'tr' ? 'Yön' : 'Pos'}</th>
              <th className="py-1 px-1.5 text-center w-11">{lang === 'tr' ? 'Adet' : 'Qty'}</th>
              <th className="py-1 px-1.5 text-left w-28">{lang === 'tr' ? 'Profil Kodu' : 'Code'}</th>
              <th className="py-1 px-1.5 text-left">{lang === 'tr' ? 'Açıklama' : 'Description'}</th>
              <th className="py-1 px-1.5 text-center w-20">{lang === 'tr' ? 'Kesim Açısı' : 'Angles'}</th>
              <th className="py-1 px-1.5 text-right w-20">{lang === 'tr' ? 'Ölçü [mm]' : 'Len [mm]'}</th>
              <th className="py-1 px-1.5 text-left w-24">{lang === 'tr' ? 'Renk' : 'Color'}</th>
              <th className="py-1 px-1.5 text-center w-8">✓</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-300">
            {rows.map((p, idx) => {
              const desc = getCatalogName(p.code, lang === 'tr' ? p.labelTr : p.labelEn, lang);
              const badgeLabel = isBeadTable ? `Ç${p.pieceNumber - 100}` : `${p.pieceNumber}`;
              const badgeColor =
                p.group === 'frame'
                  ? 'border-slate-900 text-slate-900'
                  : p.group === 'mullion'
                    ? 'border-emerald-700 text-emerald-800'
                    : p.group === 'sash'
                      ? 'border-blue-700 text-blue-800'
                      : 'border-teal-700 text-teal-800';
              return (
                <tr key={`${p.group}-${p.pieceNumber}-${idx}`}>
                  <td className="py-1 px-1.5 border-r border-slate-200">
                    <ProfilePartThumb
                      code={p.code}
                      label={desc}
                      category={p.group}
                      system={system}
                      customImagesMap={mergedCustomImages}
                      size="sm"
                    />
                  </td>
                  <td className="py-1 px-1.5 text-center">
                    <span className={`inline-flex items-center justify-center min-w-[22px] h-[22px] px-1 rounded-full border-2 font-black text-[10px] bg-white ${badgeColor}`}>
                      {badgeLabel}
                    </span>
                  </td>
                  <td className="py-1 px-1.5 text-center font-bold text-slate-700">{p.orientation}</td>
                  <td className="py-1 px-1.5 text-center font-bold">{unitQty}</td>
                  <td className="py-1 px-1.5 font-mono font-bold text-slate-900">
                    {p.code}
                    {p.isArched && (
                      <span className="ml-1 text-[8.5px] font-sans font-black px-1 py-0.5 bg-amber-100 text-amber-800 border border-amber-400 rounded">
                        {lang === 'tr' ? 'Bükümlü' : 'Bent'}
                      </span>
                    )}
                  </td>
                  <td className="py-1 px-1.5 text-slate-800">{desc}</td>
                  <td className="py-1 px-1.5 text-center">
                    <MiniCutAngleSvg angleLeft={p.angleLeft} angleRight={p.angleRight} isArched={p.isArched} />
                  </td>
                  <td className="py-1 px-1.5 text-right font-mono font-black text-slate-900 text-[11px]">
                    {p.length}
                  </td>
                  <td className="py-1 px-1.5 text-slate-700 truncate max-w-[96px]">{unitColor}</td>
                  <td className="py-1 px-1.5 text-center">
                    <span className="inline-block w-3.5 h-3.5 border border-slate-700 rounded-[2px] bg-white" />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    );
  };

  return (
    <div className="space-y-6">
      {/* Toolbar (hidden in print) */}
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl p-4 sm:p-5 shadow-xl flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-400">
            <ClipboardCheck size={20} />
          </div>
          <div>
            <h2 className="text-base font-black text-white">
              {lang === 'tr' ? 'İmalat Listesi (Görselli Atölye Üretim Föyü)' : 'Production List (Visual Workshop Sheets)'}
            </h2>
            <p className="text-xs text-slate-400">
              {lang === 'tr'
                ? 'Her poz için numaralı 2D teknik çizim, kesim/cam/aksesuar/fitil/sarf tabloları ve final fabrika kontrol formu.'
                : 'Per-unit numbered 2D CAD elevation, grouped visual BOM tables, and final factory QC checklist.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Unit filter */}
          <div className="flex items-center gap-2 bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-300">
            <Filter size={13} className="text-slate-400" />
            <select
              value={selectedUnitId}
              onChange={(e) => setSelectedUnitId(e.target.value)}
              className="bg-transparent text-white font-semibold focus:outline-none max-w-[170px]"
            >
              <option value="all" className="bg-slate-900">
                {lang === 'tr' ? `Tüm Pozlar (${units.length})` : `All Units (${units.length})`}
              </option>
              {units.map(u => (
                <option key={u.id} value={u.id} className="bg-slate-900">
                  {u.name} ({u.width}×{u.height})
                </option>
              ))}
            </select>
          </div>

          {/* Interior / Exterior toggle */}
          <button
            type="button"
            onClick={() => setViewPerspective(p => (p === 'interior' ? 'exterior' : 'interior'))}
            className="flex items-center gap-1.5 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors"
          >
            <Eye size={13} className="text-amber-400" />
            {viewPerspective === 'interior'
              ? (lang === 'tr' ? 'İçten Görünüm' : 'Interior View')
              : (lang === 'tr' ? 'Dıştan Görünüm' : 'Exterior View')}
          </button>

          {/* QC Page toggle */}
          <label className="flex items-center gap-1.5 bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-200 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeQcPage}
              onChange={(e) => setIncludeQcPage(e.target.checked)}
              className="accent-amber-500"
            />
            {lang === 'tr' ? 'Kontrol Sayfası' : 'QC Page'}
          </label>

          {/* Responsible input */}
          <div className="flex items-center gap-2 bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-300">
            <span className="text-slate-400 font-bold">{lang === 'tr' ? 'Sorumlu:' : 'Responsible:'}</span>
            <input
              type="text"
              value={responsiblePerson}
              onChange={(e) => {
                setResponsiblePerson(e.target.value);
                try { localStorage.setItem('alumetric_saw_operator', e.target.value); } catch {}
              }}
              placeholder={lang === 'tr' ? 'Ad Soyad' : 'Name'}
              className="bg-transparent text-white font-medium focus:outline-none w-28"
            />
          </div>

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-700 hover:bg-emerald-600 text-white font-bold rounded-xl text-xs shadow transition-all"
            title={lang === 'tr' ? 'Excel uyumlu CSV dosyası indir' : 'Download Excel-compatible CSV'}
          >
            <FileSpreadsheet size={15} />
            {lang === 'tr' ? 'Excel (CSV)' : 'Excel (CSV)'}
          </button>

          <button
            type="button"
            onClick={handleDownloadHtml}
            disabled={isExportingHtml}
            className="flex items-center gap-1.5 px-3 py-2 bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white font-bold rounded-xl text-xs shadow transition-all"
            title={lang === 'tr' ? 'Tüm çizim ve görselleri gömülü tek dosya indir (internetsiz yazdırmaya hazır)' : 'Download offline-ready printable A4 HTML'}
          >
            {isExportingHtml ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
            {lang === 'tr' ? 'Çıktı Dosyası İndir' : 'Download Printable'}
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl text-xs shadow-lg transition-all"
          >
            <Printer size={16} />
            {lang === 'tr' ? 'Yazdır / PDF Kaydet' : 'Print / Save PDF'}
          </button>
        </div>
      </div>

      {/* PRINTABLE WRAPPER */}
      <div id="imalat-listesi-printable" ref={printAreaRef} className="space-y-6 print:space-y-0">
      {/* PER-UNIT A4 SHEETS */}
      {displayedUnits.map((unit, uIdx) => {
        const system = getSystemForUnit(unit, systems);
        const data = extractUnitProductionData(unit, system);
        const unitQty = unit.quantity || 1;
        const unitColor = unit.specificColor || unit.color || 'RAL';
        const glassObj = GLASS_TYPES.find(g => g.id === unit.glassType) || GLASS_TYPES[0];
        const doorFlag = isDoorUnit(unit);

        const framePieces = data.pieces.filter(p => p.group === 'frame');
        const mullionPieces = data.pieces.filter(p => p.group === 'mullion');
        const sashPieces = data.pieces.filter(p => p.group === 'sash');
        const beadPieces = data.pieces.filter(p => p.group === 'bead');

        // Unit accessories
        const selectedAccIds = [
          unit.selectedHandle,
          unit.selectedHinge,
          unit.selectedLock,
          unit.selectedAutomation,
          unit.selectedLockStriker,
          unit.selectedDoorCloser,
          unit.selectedKickplate,
          unit.selectedOther,
        ].filter(Boolean) as string[];

        const unitHardware = selectedAccIds
          .map(id => accessories.find(a => a.id === id))
          .filter(Boolean) as Accessory[];

        // Unit gaskets
        const perimeterM = (2 * (unit.width + unit.height)) / 1000;
        const unitGasketAcc = unit.selectedGasket ? accessories.find(a => a.id === unit.selectedGasket) : undefined;
        const unitGaskets: { code: string; rawId?: string; name: string; qtyM: number }[] = unitGasketAcc
          ? [{ code: unitGasketAcc.id.slice(0, 12).toUpperCase(), rawId: unitGasketAcc.id, name: unitGasketAcc.name, qtyM: perimeterM * unitQty }]
          : [
              { code: 'FIT-IC', name: lang === 'tr' ? 'İç Cam Fitili (Tahmini)' : 'Inner Glazing Gasket (Est.)', qtyM: perimeterM * unitQty },
              { code: 'FIT-DIS', name: lang === 'tr' ? 'Dış Cam Fitili (Tahmini)' : 'Outer Glazing Gasket (Est.)', qtyM: perimeterM * unitQty },
              ...(data.sashCount > 0
                ? [{ code: 'FIT-BINI', name: lang === 'tr' ? 'Bini / Kanat Fitili (Tahmini)' : 'Sash Seal Gasket (Est.)', qtyM: perimeterM * 0.7 * data.sashCount * unitQty }]
                : []),
            ];

        // Unit consumables + selected auxiliary profiles (58T etc.)
        const unitConsumables: {
          key: string;
          code: string;
          lookupKeys?: string[];
          name: string;
          qtyText: string;
          category: PartThumbCategory;
          color?: string;
        }[] = [];

        if (unit.selectedCorner) {
          const cAcc = accessories.find(a => a.id === unit.selectedCorner);
          if (cAcc) {
            unitConsumables.push({
              key: `c-${cAcc.id}`,
              code: cAcc.id.slice(0, 12).toUpperCase(),
              lookupKeys: [cAcc.id],
              name: cAcc.name,
              qtyText: `${unitQty * 4} ${lang === 'tr' ? 'adet' : 'pcs'}`,
              category: 'corner',
            });
          }
        } else {
          unitConsumables.push({
            key: 'est-fc',
            code: 'KT-KASA',
            name: lang === 'tr' ? 'Kasa Köşe Takozu (Tahmini)' : 'Frame Corner Cleat (Est.)',
            qtyText: `${unitQty * 4} ${lang === 'tr' ? 'adet' : 'pcs'}`,
            category: 'corner',
          });
        }

        if (data.sashCount > 0) {
          unitConsumables.push({
            key: 'est-sc',
            code: 'KT-KANAT',
            name: lang === 'tr' ? 'Kanat Köşe Takozu (Tahmini)' : 'Sash Corner Cleat (Est.)',
            qtyText: `${data.sashCount * unitQty * 4} ${lang === 'tr' ? 'adet' : 'pcs'}`,
            category: 'corner',
          });
        }

        unitConsumables.push({
          key: 'est-dr',
          code: 'THL-01',
          name: lang === 'tr' ? 'Tahliye Kapağı (Siyah)' : 'Drainage Cap (Black)',
          qtyText: `${unitQty * 2} ${lang === 'tr' ? 'adet' : 'pcs'}`,
          category: 'drainage',
          color: lang === 'tr' ? 'SİYAH' : 'BLACK',
        });

        if (data.mullionCount > 0) {
          unitConsumables.push({
            key: 'est-mc',
            code: 'DK-BAG',
            name: lang === 'tr' ? 'Orta Kayıt Dik Bağlantı Seti' : 'Mullion Connector Set',
            qtyText: `${data.mullionCount * unitQty * 2} ${lang === 'tr' ? 'adet' : 'pcs'}`,
            category: 'corner',
          });
          unitConsumables.push({
            key: 'est-scr',
            code: 'YSB 3.9x16',
            name: lang === 'tr' ? 'DIN 7981 Bağlantı Vidası (A2)' : 'DIN 7981 Screw (A2)',
            qtyText: `${data.mullionCount * unitQty * 8} ${lang === 'tr' ? 'adet' : 'pcs'}`,
            category: 'screw',
          });
        }

        (unit.selectedAuxiliaryProfiles || []).forEach(code => {
          unitConsumables.push({
            key: `aux-${code}`,
            code,
            name: getCatalogName(code, lang === 'tr' ? 'Yardımcı Profil' : 'Auxiliary Profile', lang),
            qtyText: `${unitQty} ${lang === 'tr' ? 'poz' : 'unit'}`,
            category: 'auxiliary',
            color: unitColor,
          });
        });

        const totalUnitKg = (data.totalProfileKg + (unit.includeGlass === false ? 0 : data.totalGlassKg)) * unitQty;

        return (
          <article
            key={unit.id}
            className="bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-300 p-5 sm:p-7 print:border-none print:shadow-none print:rounded-none print:p-3 print:m-0 break-after-page font-sans text-[11px]"
          >
            {/* Sheet Header */}
            <header className="flex justify-between items-start border-b-2 border-slate-900 pb-2.5 mb-3">
              <div>
                <div className="flex items-baseline gap-2.5">
                  <h1 className="text-xl font-black tracking-tight text-slate-900">
                    {lang === 'tr' ? 'İmalat Listesi' : 'Production List'}
                  </h1>
                  <span className="px-2 py-0.5 bg-slate-900 text-white text-xs font-black rounded font-mono">
                    {unit.name}
                  </span>
                  <span className="text-[11px] font-bold text-slate-600">
                    ({doorFlag ? (lang === 'tr' ? 'Kapı' : 'Door') : (lang === 'tr' ? 'Pencere' : 'Window')})
                  </span>
                </div>
                <div className="text-[11px] text-slate-700 mt-1 flex flex-wrap gap-x-4">
                  <span><strong>{lang === 'tr' ? 'Sistem:' : 'System:'}</strong> {system.name}</span>
                  <span><strong>{lang === 'tr' ? 'Sorumlu:' : 'Responsible:'}</strong> {responsiblePerson.trim() || '—'}</span>
                </div>
              </div>
              <div className="text-right text-[10.5px] space-y-0.5 leading-snug">
                <div><strong>{lang === 'tr' ? 'Tarih:' : 'Date:'}</strong> {dateStr}</div>
                <div><strong>{lang === 'tr' ? 'Proje:' : 'Project:'}</strong> {projectName}</div>
                <div><strong>{lang === 'tr' ? 'Poz Sırası:' : 'Sheet:'}</strong> {uIdx + 1} / {displayedUnits.length}</div>
              </div>
            </header>

            {/* Hero: Numbered 2D Elevation Drawing + Metadata Box */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-3.5 break-inside-avoid">
              <div className="md:col-span-8 border border-slate-800 rounded bg-white p-2 flex flex-col items-center justify-center min-h-[240px]">
                <div className="w-full h-[230px] sm:h-[260px] flex items-center justify-center">
                  <NumberedElevationSVG
                    unit={unit}
                    system={system}
                    data={data}
                    viewPerspective={viewPerspective}
                    showCallouts
                    showDimensions
                  />
                </div>
                <div className="w-full pt-1.5 mt-1 border-t border-slate-200 flex flex-wrap justify-between items-center text-[9.5px] text-slate-600 px-1">
                  <span className="font-bold text-slate-800">
                    {viewPerspective === 'interior'
                      ? (lang === 'tr' ? 'İÇTEN GÖRÜNÜM' : 'VIEW FROM INSIDE')
                      : (lang === 'tr' ? 'DIŞTAN GÖRÜNÜM' : 'VIEW FROM OUTSIDE')}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full border-2 border-slate-900 inline-block" />{lang === 'tr' ? 'Kasa' : 'Frame'}</span>
                    <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full border-2 border-emerald-700 inline-block" />{lang === 'tr' ? 'Orta Kayıt' : 'Mullion'}</span>
                    <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full border-2 border-blue-700 inline-block" />{lang === 'tr' ? 'Kanat' : 'Sash'}</span>
                    <span className="flex items-center gap-1"><span className="w-3 h-3 border border-sky-700 bg-sky-100 inline-block" />{lang === 'tr' ? 'Cam (C1..)' : 'Glass'}</span>
                  </div>
                </div>
              </div>

              <div className="md:col-span-4 border border-slate-800 rounded bg-slate-50 p-2.5 flex flex-col justify-between text-[10.5px]">
                <div className="space-y-1.5">
                  <div className="text-[11px] font-black uppercase tracking-wide border-b border-slate-300 pb-1 text-slate-900">
                    {lang === 'tr' ? 'Poz Özeti' : 'Unit Summary'}
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">{lang === 'tr' ? 'Dış Ölçü (G×Y):' : 'Size (W×H):'}</span>
                    <span className="font-mono font-black text-slate-900">{unit.width} × {unit.height} mm</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">{lang === 'tr' ? 'Adet:' : 'Qty:'}</span>
                    <span className="font-black text-slate-900">{unitQty} {lang === 'tr' ? 'adet' : 'pcs'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">{lang === 'tr' ? 'Renk (İç/Dış):' : 'Color:'}</span>
                    <span className="font-bold text-slate-900 text-right max-w-[140px] truncate">{unitColor}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">{lang === 'tr' ? 'Birim Alan:' : 'Area/unit:'}</span>
                    <span className="font-mono font-bold">{fmtM2(data.totalAreaM2)} m²</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">{lang === 'tr' ? 'Toplam Alan:' : 'Total Area:'}</span>
                    <span className="font-mono font-bold">{fmtM2(data.totalAreaM2 * unitQty)} m²</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">{lang === 'tr' ? 'Cam:' : 'Glass:'}</span>
                    <span className="font-bold text-slate-800 text-right max-w-[140px] truncate">
                      {unit.includeGlass === false ? (lang === 'tr' ? 'Camsız' : 'No Glass') : glassObj?.name}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">{lang === 'tr' ? 'Eşik:' : 'Threshold:'}</span>
                    <span className="font-bold">{unit.hasThreshold ? (lang === 'tr' ? 'Var (Alüminyum)' : 'Yes') : (lang === 'tr' ? 'Yok' : 'No')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">{lang === 'tr' ? 'Kanat / Kayıt:' : 'Sash / Mullion:'}</span>
                    <span className="font-mono font-bold">{data.sashCount} / {data.mullionCount}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-300 pt-1">
                    <span className="text-slate-600">{lang === 'tr' ? 'Tahmini Ağırlık:' : 'Est. Weight:'}</span>
                    <span className="font-mono font-black text-slate-900">{fmtKg(totalUnitKg)} kg</span>
                  </div>
                </div>

                {/* Quick Cross-section preview row */}
                <div className="mt-2 pt-2 border-t border-slate-300">
                  <div className="text-[9.5px] font-bold text-slate-600 mb-1 uppercase">
                    {lang === 'tr' ? 'Ana Profil Kesitleri' : 'Main Profile Sections'}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex flex-col items-center">
                      <ProfilePartThumb code={data.frameCode} category="frame" system={system} customImagesMap={mergedCustomImages} size="md" />
                      <span className="text-[8px] font-mono font-bold mt-0.5 truncate max-w-[52px]">{data.frameCode}</span>
                    </div>
                    {data.sashCount > 0 && (
                      <div className="flex flex-col items-center">
                        <ProfilePartThumb code={data.sashCode} category="sash" system={system} customImagesMap={mergedCustomImages} size="md" />
                        <span className="text-[8px] font-mono font-bold mt-0.5 truncate max-w-[52px]">{data.sashCode}</span>
                      </div>
                    )}
                    {data.mullionCount > 0 && (
                      <div className="flex flex-col items-center">
                        <ProfilePartThumb code={data.mullionCode} category="mullion" system={system} customImagesMap={mergedCustomImages} size="md" />
                        <span className="text-[8px] font-mono font-bold mt-0.5 truncate max-w-[52px]">{data.mullionCode}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* 1. KASA */}
            {renderPieceTable(lang === 'tr' ? '1. Kasa Profilleri' : '1. Frame Profiles', framePieces, unit, system)}

            {/* 2. ORTA KAYIT */}
            {renderPieceTable(lang === 'tr' ? '2. Orta Kayıt Profilleri' : '2. Mullion / Transom Profiles', mullionPieces, unit, system)}

            {/* 3. KANAT */}
            {renderPieceTable(lang === 'tr' ? '3. Kanat Profilleri' : '3. Sash Profiles', sashPieces, unit, system)}

            {/* 4. CAM ÇITASI */}
            {renderPieceTable(lang === 'tr' ? '4. Cam Çıtaları' : '4. Glazing Beads', beadPieces, unit, system, true)}

            {/* 5. CAMLAR */}
            {unit.includeGlass !== false && data.glasses.length > 0 && (
              <section className="mb-3.5 break-inside-avoid">
                <h4 className="text-[11px] font-black text-slate-900 uppercase tracking-wide mb-1 border-l-4 border-sky-700 pl-2">
                  {lang === 'tr' ? '5. Camlar' : '5. Glass Panes'}
                </h4>
                <table className="w-full border-collapse border border-slate-800 text-[10.5px]">
                  <thead>
                    <tr className="bg-slate-200 text-slate-900 border-b border-slate-800">
                      <th className="py-1 px-1.5 text-left w-12 border-r border-slate-300">{lang === 'tr' ? 'Çizim' : 'Draw'}</th>
                      <th className="py-1 px-1.5 text-center w-14">{lang === 'tr' ? 'Cam No' : 'Pane'}</th>
                      <th className="py-1 px-1.5 text-center w-20">{lang === 'tr' ? 'Konum' : 'Type'}</th>
                      <th className="py-1 px-1.5 text-center w-11">{lang === 'tr' ? 'Adet' : 'Qty'}</th>
                      <th className="py-1 px-1.5 text-right w-20">{lang === 'tr' ? 'En [mm]' : 'W [mm]'}</th>
                      <th className="py-1 px-1.5 text-right w-20">{lang === 'tr' ? 'Boy [mm]' : 'H [mm]'}</th>
                      <th className="py-1 px-1.5 text-left">{lang === 'tr' ? 'Cam Tipi' : 'Glass Spec'}</th>
                      <th className="py-1 px-1.5 text-right w-16">{lang === 'tr' ? 'm²' : 'm²'}</th>
                      <th className="py-1 px-1.5 text-right w-16">{lang === 'tr' ? 'kg' : 'kg'}</th>
                      <th className="py-1 px-1.5 text-center w-8">✓</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-300">
                    {data.glasses.map((g, gi) => (
                      <tr key={`${g.paneCode}-${gi}`}>
                        <td className="py-1 px-1.5 border-r border-slate-200">
                          <MiniGlassThumb isOpening={g.isOpening} shape={g.shape} />
                        </td>
                        <td className="py-1 px-1.5 text-center font-mono font-black text-sky-900">{g.paneCode}</td>
                        <td className="py-1 px-1.5 text-center font-semibold text-slate-700">
                          {g.isOpening ? (lang === 'tr' ? 'Kanat' : 'Sash') : (lang === 'tr' ? 'Sabit' : 'Fixed')}
                        </td>
                        <td className="py-1 px-1.5 text-center font-bold">{unitQty}</td>
                        <td className="py-1 px-1.5 text-right font-mono font-black">{g.width}</td>
                        <td className="py-1 px-1.5 text-right font-mono font-black">{g.height}</td>
                        <td className="py-1 px-1.5 text-slate-800">{g.type}</td>
                        <td className="py-1 px-1.5 text-right font-mono">{fmtM2(g.area * unitQty)}</td>
                        <td className="py-1 px-1.5 text-right font-mono font-bold">{fmtKg(g.weight * unitQty)}</td>
                        <td className="py-1 px-1.5 text-center">
                          <span className="inline-block w-3.5 h-3.5 border border-slate-700 rounded-[2px] bg-white" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}

            {/* 6. AKSESUAR */}
            {unitHardware.length > 0 && (
              <section className="mb-3.5 break-inside-avoid">
                <h4 className="text-[11px] font-black text-slate-900 uppercase tracking-wide mb-1 border-l-4 border-amber-600 pl-2">
                  {lang === 'tr' ? '6. Aksesuarlar' : '6. Hardware / Accessories'}
                </h4>
                <table className="w-full border-collapse border border-slate-800 text-[10.5px]">
                  <thead>
                    <tr className="bg-slate-200 text-slate-900 border-b border-slate-800">
                      <th className="py-1 px-1.5 text-left w-12 border-r border-slate-300">{lang === 'tr' ? 'Çizim' : 'Draw'}</th>
                      <th className="py-1 px-1.5 text-center w-16">{lang === 'tr' ? 'Adet' : 'Qty'}</th>
                      <th className="py-1 px-1.5 text-left w-28">{lang === 'tr' ? 'Kod' : 'Code'}</th>
                      <th className="py-1 px-1.5 text-left">{lang === 'tr' ? 'Açıklama' : 'Description'}</th>
                      <th className="py-1 px-1.5 text-center w-8">✓</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-300">
                    {unitHardware.map(acc => (
                      <tr key={acc.id}>
                        <td className="py-1 px-1.5 border-r border-slate-200">
                          <ProfilePartThumb
                            code={acc.id.slice(0, 12).toUpperCase()}
                            lookupKeys={[acc.id]}
                            imageUrl={acc.imageUrl}
                            label={acc.name}
                            category={mapAccTypeToCategory(acc.type)}
                            customImagesMap={mergedCustomImages}
                            size="sm"
                          />
                        </td>
                        <td className="py-1 px-1.5 text-center font-bold">
                          {acc.unit === 'pce' ? `${unitQty} ${lang === 'tr' ? 'ad.' : 'pc'}` : `${fmtM(perimeterM * unitQty)} m`}
                        </td>
                        <td className="py-1 px-1.5 font-mono text-slate-700">{acc.id.slice(0, 12).toUpperCase()}</td>
                        <td className="py-1 px-1.5 font-medium text-slate-900">{acc.name}</td>
                        <td className="py-1 px-1.5 text-center">
                          <span className="inline-block w-3.5 h-3.5 border border-slate-700 rounded-[2px] bg-white" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}

            {/* 7. FITILLER & 8. SARF MALZEMELER (side-by-side on wider A4 / stacked cleanly) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3 break-inside-avoid">
              <section>
                <h4 className="text-[11px] font-black text-slate-900 uppercase tracking-wide mb-1 border-l-4 border-slate-600 pl-2">
                  {lang === 'tr' ? '7. Fitiller' : '7. Gaskets'}
                </h4>
                <table className="w-full border-collapse border border-slate-800 text-[10px]">
                  <thead>
                    <tr className="bg-slate-200 text-slate-900 border-b border-slate-800">
                      <th className="py-1 px-1 text-left w-10 border-r border-slate-300">{lang === 'tr' ? 'Çiz.' : 'Img'}</th>
                      <th className="py-1 px-1.5 text-left">{lang === 'tr' ? 'Açıklama' : 'Description'}</th>
                      <th className="py-1 px-1.5 text-right w-14">{lang === 'tr' ? 'Metre' : 'Meters'}</th>
                      <th className="py-1 px-1 text-center w-7">✓</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-300">
                    {unitGaskets.map(g => (
                      <tr key={g.code}>
                        <td className="py-1 px-1 border-r border-slate-200">
                          <ProfilePartThumb
                            code={g.code}
                            lookupKeys={g.rawId ? [g.rawId] : undefined}
                            label={g.name}
                            category="gasket"
                            customImagesMap={mergedCustomImages}
                            size="sm"
                          />
                        </td>
                        <td className="py-1 px-1.5 text-slate-800 leading-tight">
                          <div className="font-mono font-bold text-[9.5px]">{g.code}</div>
                          <div>{g.name}</div>
                        </td>
                        <td className="py-1 px-1.5 text-right font-mono font-bold">{fmtM(g.qtyM)} m</td>
                        <td className="py-1 px-1 text-center">
                          <span className="inline-block w-3 h-3 border border-slate-700 rounded-[2px] bg-white" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              <section>
                <h4 className="text-[11px] font-black text-slate-900 uppercase tracking-wide mb-1 border-l-4 border-slate-600 pl-2">
                  {lang === 'tr' ? '8. Sarf & Yardımcı Profiller' : '8. Consumables & Aux.'}
                </h4>
                <table className="w-full border-collapse border border-slate-800 text-[10px]">
                  <thead>
                    <tr className="bg-slate-200 text-slate-900 border-b border-slate-800">
                      <th className="py-1 px-1 text-left w-10 border-r border-slate-300">{lang === 'tr' ? 'Çiz.' : 'Img'}</th>
                      <th className="py-1 px-1.5 text-left">{lang === 'tr' ? 'Kod / Açıklama' : 'Code / Desc'}</th>
                      <th className="py-1 px-1.5 text-right w-16">{lang === 'tr' ? 'Miktar' : 'Qty'}</th>
                      <th className="py-1 px-1 text-center w-7">✓</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-300">
                    {unitConsumables.map(item => (
                      <tr key={item.key}>
                        <td className="py-1 px-1 border-r border-slate-200">
                          <ProfilePartThumb
                            code={item.code}
                            lookupKeys={item.lookupKeys}
                            label={item.name}
                            category={item.category}
                            system={system}
                            customImagesMap={mergedCustomImages}
                            size="sm"
                          />
                        </td>
                        <td className="py-1 px-1.5 text-slate-800 leading-tight">
                          <div className="font-mono font-bold text-[9.5px]">{item.code}</div>
                          <div>{item.name}</div>
                        </td>
                        <td className="py-1 px-1.5 text-right font-bold">{item.qtyText}</td>
                        <td className="py-1 px-1 text-center">
                          <span className="inline-block w-3 h-3 border border-slate-700 rounded-[2px] bg-white" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            </div>

            {/* Per-Unit Workshop Sign-off Strip */}
            <footer className="border-t-2 border-slate-900 pt-2 mt-2 break-inside-avoid">
              <div className="grid grid-cols-4 gap-2 text-[9.5px]">
                {[
                  lang === 'tr' ? 'Kesim / Operatör' : 'Cutting / Operator',
                  lang === 'tr' ? 'Toplama / Montaj' : 'Assembly',
                  lang === 'tr' ? 'Cam & Çıta' : 'Glazing',
                  lang === 'tr' ? 'Kalite Kontrol' : 'QC Sign-Off',
                ].map(stage => (
                  <div key={stage} className="border border-slate-400 rounded p-1.5 h-12 flex flex-col justify-between bg-slate-50/50">
                    <span className="font-bold text-slate-700">{stage}</span>
                    <span className="text-[8.5px] text-slate-400">{lang === 'tr' ? 'İmza / Tarih:' : 'Sign / Date:'}</span>
                  </div>
                ))}
              </div>
              <div className="mt-1.5 flex justify-between text-[9px] text-slate-500">
                <span>{lang === 'tr' ? 'Üretim öncesi tüm ölçü, açılım yönü ve profil kodlarını çizim üzerinden doğrulayınız.' : 'Verify all sizes, opening directions, and profile codes before cutting.'}</span>
                <span>{projectName} • {unit.name} • {dateStr}</span>
              </div>
            </footer>
          </article>
        );
      })}

      {/* FINAL PAGE: FABRİKA ÜRETİM KONTROLÜ */}
      {includeQcPage && (
        <section className="bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-300 p-6 sm:p-8 print:border-none print:shadow-none print:rounded-none print:p-3 print:m-0 break-before-page font-sans text-[11px]">
          <header className="flex justify-between items-start border-b-2 border-slate-900 pb-3 mb-4">
            <div>
              <h1 className="text-2xl font-black tracking-tight text-slate-900">
                {lang === 'tr' ? 'Fabrika Üretim Kontrolü' : 'Factory Production Control'}
              </h1>
              <p className="text-xs text-slate-600 mt-0.5">
                {lang === 'tr'
                  ? 'Sevkiyat öncesi poz bazlı imalat aşama takibi ve genel kalite onay formu'
                  : 'Final pre-shipment unit production tracking and quality assurance checklist'}
              </p>
            </div>
            <div className="text-right text-xs space-y-0.5">
              <div><strong>{lang === 'tr' ? 'Tarih:' : 'Date:'}</strong> {dateStr}</div>
              <div><strong>{lang === 'tr' ? 'Proje:' : 'Project:'}</strong> {projectName}</div>
              <div>
                <strong>{lang === 'tr' ? 'Toplam:' : 'Total:'}</strong> {displayedUnits.length} {lang === 'tr' ? 'poz' : 'types'} / {totalPcsAll} {lang === 'tr' ? 'adet' : 'pcs'}
              </div>
            </div>
          </header>

          {/* Part A: Unit-by-unit stage matrix */}
          <h3 className="text-xs font-black uppercase tracking-wide text-slate-900 mb-1.5 border-l-4 border-slate-900 pl-2">
            {lang === 'tr' ? 'A. Poz Bazlı Üretim Takip Tablosu' : 'A. Unit Production Stage Tracking'}
          </h3>
          <table className="w-full border-collapse border border-slate-800 text-[10.5px] mb-6">
            <thead>
              <tr className="bg-slate-200 text-slate-900 border-b border-slate-800">
                <th className="py-1.5 px-1.5 text-center w-14 border-r border-slate-300">{lang === 'tr' ? 'Şema' : 'View'}</th>
                <th className="py-1.5 px-2 text-left w-24">{lang === 'tr' ? 'Poz' : 'Unit'}</th>
                <th className="py-1.5 px-2 text-left">{lang === 'tr' ? 'Sistem / Renk' : 'System / Color'}</th>
                <th className="py-1.5 px-2 text-center w-24">{lang === 'tr' ? 'Ölçü [mm]' : 'Size [mm]'}</th>
                <th className="py-1.5 px-1.5 text-center w-12">{lang === 'tr' ? 'Adet' : 'Qty'}</th>
                <th className="py-1.5 px-1 text-center w-11">{lang === 'tr' ? 'Kesim' : 'Cut'}</th>
                <th className="py-1.5 px-1 text-center w-11">{lang === 'tr' ? 'CNC' : 'CNC'}</th>
                <th className="py-1.5 px-1 text-center w-12">{lang === 'tr' ? 'Köşe' : 'Crimp'}</th>
                <th className="py-1.5 px-1 text-center w-12">{lang === 'tr' ? 'Akses.' : 'Hdw'}</th>
                <th className="py-1.5 px-1 text-center w-11">{lang === 'tr' ? 'Fitil' : 'Seal'}</th>
                <th className="py-1.5 px-1 text-center w-11">{lang === 'tr' ? 'Cam' : 'Glass'}</th>
                <th className="py-1.5 px-1 text-center w-11">{lang === 'tr' ? 'Kalite' : 'QC'}</th>
                <th className="py-1.5 px-1 text-center w-11">{lang === 'tr' ? 'Sevk' : 'Ship'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              {displayedUnits.map(u => {
                const sys = getSystemForUnit(u, systems);
                return (
                  <tr key={`qc-${u.id}`} className="break-inside-avoid">
                    <td className="py-1 px-1.5 border-r border-slate-200">
                      <div className="w-11 h-11 mx-auto">
                        <NumberedElevationSVG
                          unit={u}
                          system={sys}
                          viewPerspective={viewPerspective}
                          compact
                          showCallouts={false}
                          showDimensions={false}
                        />
                      </div>
                    </td>
                    <td className="py-1.5 px-2 font-black font-mono text-slate-900">{u.name}</td>
                    <td className="py-1.5 px-2 leading-tight">
                      <div className="font-bold text-slate-900">{sys.name}</div>
                      <div className="text-[9.5px] text-slate-600">{u.specificColor || u.color}</div>
                    </td>
                    <td className="py-1.5 px-2 text-center font-mono font-bold">
                      {u.width}×{u.height}
                    </td>
                    <td className="py-1.5 px-1.5 text-center font-black">{u.quantity || 1}</td>
                    {[0, 1, 2, 3, 4, 5, 6, 7].map(ci => (
                      <td key={ci} className="py-1.5 px-1 text-center">
                        <span className="inline-block w-4 h-4 border border-slate-800 rounded-[2px] bg-white" />
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Part B: Standard QC Checklist */}
          <h3 className="text-xs font-black uppercase tracking-wide text-slate-900 mb-1.5 border-l-4 border-slate-900 pl-2">
            {lang === 'tr' ? 'B. Genel Kalite Kontrol Maddeleri' : 'B. General Quality Checklist'}
          </h3>
          <table className="w-full border-collapse border border-slate-800 text-[11px] mb-6 break-inside-avoid">
            <thead>
              <tr className="bg-slate-200 text-slate-900 border-b border-slate-800">
                <th className="py-1.5 px-2 text-center w-10">#</th>
                <th className="py-1.5 px-2 text-left">{lang === 'tr' ? 'Kontrol Noktası' : 'Inspection Item'}</th>
                <th className="py-1.5 px-2 text-center w-20">{lang === 'tr' ? 'Uygun' : 'Pass'}</th>
                <th className="py-1.5 px-2 text-center w-20">{lang === 'tr' ? 'Düzeltme' : 'Fix'}</th>
                <th className="py-1.5 px-2 text-left w-48">{lang === 'tr' ? 'Açıklama / Not' : 'Remarks'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              {(lang === 'tr'
                ? [
                    'Dış kasa ölçüleri ve köşegen (diyagonal) gönye toleransı (±1,5 mm) uygun mu?',
                    'Kasa ve kanat köşe birleşimlerinde (pres/kaynak) kademe, boşluk veya çapak var mı?',
                    'Su tahliye delikleri açılmış, iç kanallar temizlenmiş ve tahliye kapakları takılmış mı?',
                    'Orta kayıt dik bağlantıları sızdırmazlık macunu/EPDM conta ile monte edildi mi?',
                    'İç, dış ve bini fitilleri köşelerde gergin olmadan düzgün kesilip birleştirildi mi?',
                    'Kanat açılım, çift açılım, menteşe ve kilit karşılık ayarları sorunsuz çalışıyor mu?',
                    'Cam takozlama (destek takozları), cam çıtası köşe kesimleri ve cam temizliği yapıldı mı?',
                    'Profil boya/eloksal yüzeyinde çizik veya ezik kontrolü ile koruma bandı/paketleme tamam mı?',
                  ]
                : [
                    'Outer frame dimensions and diagonal squareness within ±1.5 mm tolerance?',
                    'Frame/sash corner joints clean with no gaps, steps, or burrs?',
                    'Drainage slots milled, channels cleaned, and drainage caps installed?',
                    'Mullion connectors sealed properly with gasket/silicone?',
                    'Inner, outer, and sash gaskets seated smoothly without stretching?',
                    'Sash operation, tilt-turn mechanism, hinges, and lock strikers adjusted?',
                    'Glass setting blocks placed, glazing beads tight, and glass inspected?',
                    'Surface finish checked for scratches; protective tape & packaging complete?',
                  ]
              ).map((text, idx) => (
                <tr key={idx}>
                  <td className="py-2 px-2 text-center font-bold">{idx + 1}</td>
                  <td className="py-2 px-2 text-slate-900">{text}</td>
                  <td className="py-2 px-2 text-center"><span className="inline-block w-4 h-4 border border-slate-800 rounded-[2px]" /></td>
                  <td className="py-2 px-2 text-center"><span className="inline-block w-4 h-4 border border-slate-800 rounded-[2px]" /></td>
                  <td className="py-2 px-2" />
                </tr>
              ))}
            </tbody>
          </table>

          {/* Notes box */}
          <div className="border border-slate-800 rounded p-2.5 h-20 mb-5 break-inside-avoid">
            <div className="text-[10px] font-bold uppercase text-slate-600">
              {lang === 'tr' ? 'Ek Notlar / Eksik Malzeme / Revizyon Kayıtları:' : 'Additional Notes / Missing Parts:'}
            </div>
          </div>

          {/* Part C: Sign-Off */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 break-inside-avoid">
            {[
              lang === 'tr' ? 'Üretim Sorumlusu' : 'Production Manager',
              lang === 'tr' ? 'Kalite Kontrol' : 'Quality Control',
              lang === 'tr' ? 'Depo / Sevkiyat' : 'Warehouse / Dispatch',
              lang === 'tr' ? 'Teslim Alan' : 'Received By',
            ].map(role => (
              <div key={role} className="border-2 border-slate-800 rounded p-2.5 h-24 flex flex-col justify-between bg-slate-50">
                <span className="text-[11px] font-black text-slate-900">{role}</span>
                <div className="text-[9.5px] text-slate-500 border-t border-slate-300 pt-1">
                  {lang === 'tr' ? 'Ad Soyad / İmza / Tarih' : 'Name / Sign / Date'}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
      </div>
    </div>
  );
};

export default ProductionListReport;
