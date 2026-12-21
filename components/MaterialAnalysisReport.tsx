import React, { useMemo, useState } from 'react';
import { Unit, ProfileSystem, Accessory, Language, ProfileBarConfig, WindowNode } from '../types';
import { calculateProjectOptimization, getProjectAccessorySummary, SystemOptimization } from '../services/optimizationService';
import { KURTOGLU_70T_CATALOG, KURTOGLU_51LS_CATALOG, KURTOGLU_KTR64T_CATALOG, KURTOGLU_58T_CATALOG, ASAS_RWT64_CATALOG, ASAS_RWT75_CATALOG } from '../constants';
import { ProfilePartThumb, PartThumbCategory } from './ProfilePartThumb';
import { Printer, ClipboardList } from 'lucide-react';

interface MaterialAnalysisReportProps {
  units: Unit[];
  systems: ProfileSystem[];
  accessories: Accessory[];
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

const countCornersAndMullions = (rootNode: WindowNode) => {
  let sashCount = 0;
  let mullionCount = 0;
  let glassPanes = 0;
  const walk = (n: WindowNode) => {
    if (n.type === 'container' && n.children?.length === 2) {
      mullionCount++;
      n.children.forEach(walk);
    } else if (n.type !== 'void') {
      glassPanes++;
      if (n.openingType && n.openingType !== 'fixed') sashCount++;
    }
  };
  walk(rootNode);
  return { sashCount, mullionCount, glassPanes };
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

export const MaterialAnalysisReport: React.FC<MaterialAnalysisReportProps> = ({
  units,
  systems,
  accessories,
  lang,
  projectName = 'Proje',
  customBarLengthMm,
  profileBarLengths,
}) => {
  const [responsiblePerson, setResponsiblePerson] = useState<string>(() => {
    try {
      return localStorage.getItem('alumetric_saw_operator') || '';
    } catch {
      return '';
    }
  });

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
      if (a.imageUrl) {
        merged[a.id] = a.imageUrl;
      }
    });
    units.forEach(u => {
      if (u.customProfileImages) Object.assign(merged, u.customProfileImages);
    });
    return merged;
  }, [units, accessories]);

  const optimization = useMemo(
    () => calculateProjectOptimization(units, systems, customBarLengthMm, profileBarLengths),
    [units, systems, customBarLengthMm, profileBarLengths]
  );

  const { straightProfiles, archedProfiles } = useMemo(() => {
    const straight: SystemOptimization[] = [];
    const arched: SystemOptimization[] = [];
    optimization.forEach(opt => {
      if (opt.isArched) arched.push(opt);
      else straight.push(opt);
    });
    const sortFn = (a: SystemOptimization, b: SystemOptimization) => a.profileCode.localeCompare(b.profileCode);
    return {
      straightProfiles: straight.sort(sortFn),
      archedProfiles: arched.sort(sortFn),
    };
  }, [optimization]);

  // Compute required / total kg per profile row
  const computeProfileWeights = (opt: SystemOptimization) => {
    const requiredMeters = opt.bars.reduce((s, b) => s + b.cuts.reduce((cs, c) => cs + c, 0), 0) / 1000;
    const totalMeters = opt.bars.reduce((s, b) => s + b.barLength, 0) / 1000;
    const wpm = opt.weightPerMeter && opt.weightPerMeter > 0
      ? opt.weightPerMeter
      : (ALL_CATALOGS.find(c => c.code === opt.profileCode)?.weight || 1.25);
    return {
      requiredMeters,
      totalMeters,
      requiredKg: requiredMeters * wpm,
      totalKg: totalMeters * wpm,
    };
  };

  // Aggregated accessories & gaskets from project selections
  const allAccSummary = useMemo(() => getProjectAccessorySummary(units, accessories), [units, accessories]);

  const hardwareRows = useMemo(
    () => allAccSummary.filter(a => a.type !== 'gasket' && a.type !== 'corner'),
    [allAccSummary]
  );

  const gasketRows = useMemo(
    () => allAccSummary.filter(a => a.type === 'gasket'),
    [allAccSummary]
  );

  // Selected auxiliary profiles from all units + derived consumables (corner cleats, drainage caps, corner plastics)
  const consumableRows = useMemo(() => {
    const rows: {
      key: string;
      code: string;
      label: string;
      qtyText: string;
      color: string;
      category: PartThumbCategory;
      system?: ProfileSystem;
      totalKg?: number;
      lookupKeys?: string[];
    }[] = [];

    // 1. User-selected corner cleats from accessories
    allAccSummary
      .filter(a => a.type === 'corner')
      .forEach(a => {
        rows.push({
          key: `acc-corner-${a.id}`,
          code: a.id.slice(0, 12).toUpperCase(),
          label: a.name,
          qtyText: `${Math.ceil(a.quantity)} ${lang === 'tr' ? 'adet' : 'pcs'} (${Math.ceil(a.quantity)})`,
          color: '',
          category: 'corner',
          lookupKeys: [a.id],
        });
      });

    // 2. Selected auxiliary profiles (58T etc.) aggregated across units
    const auxCounts: Record<string, { code: string; count: number; sys?: ProfileSystem }> = {};
    units.forEach(u => {
      const sys = systems.find(s => s.id === u.system);
      const uQty = u.quantity || 1;
      (u.selectedAuxiliaryProfiles || []).forEach(code => {
        if (!auxCounts[code]) auxCounts[code] = { code, count: 0, sys };
        auxCounts[code].count += uQty;
      });
    });
    Object.values(auxCounts).forEach(entry => {
      const match = ALL_CATALOGS.find(c => c.code === entry.code);
      rows.push({
        key: `aux-${entry.code}`,
        code: entry.code,
        label: match ? (lang === 'tr' ? match.nameTr : match.nameEn) : entry.code,
        qtyText: `${entry.count} ${lang === 'tr' ? 'poz' : 'unit'} (${entry.count})`,
        color: '',
        category: 'auxiliary',
        system: entry.sys,
      });
    });

    // 3. Auto-estimated standard workshop consumables (if units exist)
    let totalFrames = 0;
    let totalSashes = 0;
    let totalMullions = 0;
    units.forEach(u => {
      const q = u.quantity || 1;
      const counts = countCornersAndMullions(u.rootNode);
      totalFrames += q;
      totalSashes += counts.sashCount * q;
      totalMullions += counts.mullionCount * q;
    });

    if (totalFrames > 0) {
      rows.push({
        key: 'est-frame-corner',
        code: 'KT-KASA',
        label: lang === 'tr' ? 'Kasa Köşe Takozu (Tahmini)' : 'Frame Corner Cleat (Est.)',
        qtyText: `${totalFrames * 4} ${lang === 'tr' ? 'adet' : 'pcs'} (${totalFrames * 4})`,
        color: '',
        category: 'corner',
      });
      rows.push({
        key: 'est-drainage',
        code: 'THL-01',
        label: lang === 'tr' ? 'Tahliye Kapağı (Siyah)' : 'Drainage Cap (Black)',
        qtyText: `${totalFrames * 2} ${lang === 'tr' ? 'adet' : 'pcs'} (${totalFrames * 2})`,
        color: lang === 'tr' ? 'SİYAH' : 'BLACK',
        category: 'drainage',
      });
    }
    if (totalSashes > 0) {
      rows.push({
        key: 'est-sash-corner',
        code: 'KT-KANAT',
        label: lang === 'tr' ? 'Kanat Köşe Takozu (Tahmini)' : 'Sash Corner Cleat (Est.)',
        qtyText: `${totalSashes * 4} ${lang === 'tr' ? 'adet' : 'pcs'} (${totalSashes * 4})`,
        color: '',
        category: 'corner',
      });
    }
    if (totalMullions > 0) {
      rows.push({
        key: 'est-mullion-conn',
        code: 'DK-BAG',
        label: lang === 'tr' ? 'Orta Kayıt Dik Bağlantı Seti' : 'Mullion Connector Set',
        qtyText: `${totalMullions * 2} ${lang === 'tr' ? 'adet' : 'pcs'} (${totalMullions * 2})`,
        color: '',
        category: 'corner',
      });
      rows.push({
        key: 'est-screws',
        code: 'YSB 3.9x16',
        label: lang === 'tr' ? 'DIN 7981 Bağlantı Vidası (A2)' : 'DIN 7981 Fastener Screw (A2)',
        qtyText: `${totalMullions * 8} ${lang === 'tr' ? 'adet' : 'pcs'} (${totalMullions * 8})`,
        color: '',
        category: 'screw',
      });
    }

    return rows;
  }, [allAccSummary, units, systems, lang]);

  // If no explicit gasket accessories were chosen, compute estimated glazing & frame gasket meters
  const effectiveGaskets = useMemo(() => {
    if (gasketRows.length > 0) {
      return gasketRows.map(g => {
        const reqM = g.quantity;
        const rollLen = 230;
        const rolls = Math.max(1, Math.ceil(reqM / rollLen));
        return {
          key: g.id,
          code: g.id.slice(0, 12).toUpperCase(),
          rawId: g.id,
          label: g.name,
          reqM,
          rollLen,
          rolls,
          totalKg: reqM * 0.085,
        };
      });
    }
    // Estimate standard inner + outer glazing gasket from unit perimeters
    let totalPerimM = 0;
    let totalSashPerimM = 0;
    units.forEach(u => {
      const q = u.quantity || 1;
      const p = (2 * (u.width + u.height)) / 1000;
      totalPerimM += p * q;
      const { sashCount } = countCornersAndMullions(u.rootNode);
      if (sashCount > 0) totalSashPerimM += p * 0.7 * q;
    });
    const list: { key: string; code: string; rawId?: string; label: string; reqM: number; rollLen: number; rolls: number; totalKg: number }[] = [];
    if (totalPerimM > 0) {
      list.push({
        key: 'g-in',
        code: 'FIT-IC',
        label: lang === 'tr' ? 'İç Cam Fitili (Tahmini, 230m Rulo)' : 'Inner Glazing Gasket (Est., 230m Roll)',
        reqM: totalPerimM,
        rollLen: 230,
        rolls: Math.max(1, Math.ceil(totalPerimM / 230)),
        totalKg: totalPerimM * 0.065,
      });
      list.push({
        key: 'g-out',
        code: 'FIT-DIS',
        label: lang === 'tr' ? 'Dış Cam Fitili (Tahmini, 215m Rulo)' : 'Outer Glazing Gasket (Est., 215m Roll)',
        reqM: totalPerimM,
        rollLen: 215,
        rolls: Math.max(1, Math.ceil(totalPerimM / 215)),
        totalKg: totalPerimM * 0.081,
      });
    }
    if (totalSashPerimM > 0) {
      list.push({
        key: 'g-bini',
        code: 'FIT-BINI',
        label: lang === 'tr' ? 'Bini / Kanat Fitili (Tahmini, 480m Rulo)' : 'Sash Seal Gasket (Est., 480m Roll)',
        reqM: totalSashPerimM,
        rollLen: 480,
        rolls: Math.max(1, Math.ceil(totalSashPerimM / 480)),
        totalKg: totalSashPerimM * 0.055,
      });
    }
    return list;
  }, [gasketRows, units, lang]);

  const straightTotals = useMemo(() => {
    return straightProfiles.reduce(
      (acc, opt) => {
        const w = computeProfileWeights(opt);
        return { reqKg: acc.reqKg + w.requiredKg, totalKg: acc.totalKg + w.totalKg };
      },
      { reqKg: 0, totalKg: 0 }
    );
  }, [straightProfiles]);

  const archedTotals = useMemo(() => {
    return archedProfiles.reduce(
      (acc, opt) => {
        const w = computeProfileWeights(opt);
        return { reqKg: acc.reqKg + w.requiredKg, totalKg: acc.totalKg + w.totalKg };
      },
      { reqKg: 0, totalKg: 0 }
    );
  }, [archedProfiles]);

  const gasketTotalKg = effectiveGaskets.reduce((s, g) => s + g.totalKg, 0);
  const grandTotalKg = straightTotals.totalKg + archedTotals.totalKg + gasketTotalKg;

  const dateStr = useMemo(() => {
    const d = new Date();
    return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()} / ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }, []);

  if (!units || units.length === 0) {
    return (
      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-10 text-center text-slate-400">
        <ClipboardList size={40} className="mx-auto mb-3 text-slate-500 opacity-60" />
        <p className="font-semibold text-white">
          {lang === 'tr' ? 'Malzeme analizi için projede poz bulunmuyor.' : 'No units in project for material analysis.'}
        </p>
      </div>
    );
  }

  const fmtKg = (v: number) => v.toFixed(2).replace('.', ',');
  const fmtM = (v: number) => v.toFixed(1).replace('.', ',');

  return (
    <div className="space-y-6">
      {/* Toolbar (hidden in print) */}
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl p-4 sm:p-5 shadow-xl flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-400/30 flex items-center justify-center text-sky-400">
            <ClipboardList size={20} />
          </div>
          <div>
            <h2 className="text-base font-black text-white flex items-center gap-2">
              {lang === 'tr' ? 'Malzeme Analizi (Görselli Satınalma & Depo)' : 'Material Analysis (Visual Procurement & Warehouse)'}
            </h2>
            <p className="text-xs text-slate-400">
              {lang === 'tr'
                ? 'Tüm pozların profil, aksesuar, sarf ve fitil ihtiyaçlarını kesit/parça görselleriyle tek listede toplar.'
                : 'Aggregates all profiles, hardware, consumables, and gaskets with drawings in one A4 sheet.'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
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
              className="bg-transparent text-white font-medium focus:outline-none w-32"
            />
          </div>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-xs shadow-lg transition-all"
          >
            <Printer size={16} />
            {lang === 'tr' ? 'PDF Kaydet / Yazdır' : 'Save PDF / Print'}
          </button>
        </div>
      </div>

      {/* Printable A4 Sheet */}
      <div className="bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-300 p-6 sm:p-8 print:border-none print:shadow-none print:rounded-none print:p-3 print:m-0 font-sans text-[12px]">
        {/* Header */}
        <div className="flex justify-between items-start border-b-2 border-slate-900 pb-3 mb-4">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900">
              {lang === 'tr' ? 'Malzeme Analizi' : 'Material Analysis'}
            </h1>
            <div className="text-xs text-slate-700 mt-1">
              <span className="font-bold">{lang === 'tr' ? 'Sorumlu Kişi:' : 'Responsible:'}</span>{' '}
              {responsiblePerson.trim() || (lang === 'tr' ? 'Belirtilmedi' : 'Not specified')}
            </div>
          </div>
          <div className="text-right text-xs space-y-0.5">
            <div><span className="font-bold">{lang === 'tr' ? 'Tarih:' : 'Date:'}</span> {dateStr}</div>
            <div><span className="font-bold">{lang === 'tr' ? 'Proje:' : 'Project:'}</span> {projectName}</div>
            <div><span className="font-bold">{lang === 'tr' ? 'Poz Sayısı:' : 'Units:'}</span> {units.length}</div>
          </div>
        </div>

        {/* 1. PROFILLER */}
        {straightProfiles.length > 0 && (
          <section className="mb-6">
            <h3 className="text-xs font-black text-slate-900 mb-1.5 uppercase tracking-wide">
              {lang === 'tr' ? 'Profiller' : 'Profiles'}
            </h3>
            <table className="w-full border-collapse border border-slate-800 text-[11px]">
              <thead>
                <tr className="bg-slate-200 text-slate-900 border-b border-slate-800">
                  <th className="py-1.5 px-2 text-left w-14 border-r border-slate-300">{lang === 'tr' ? 'Çizim' : 'Drawing'}</th>
                  <th className="py-1.5 px-2 text-left w-28">{lang === 'tr' ? 'Adet / Birim' : 'Qty / Unit'}</th>
                  <th className="py-1.5 px-2 text-left w-28">{lang === 'tr' ? 'Numara' : 'Code'}</th>
                  <th className="py-1.5 px-2 text-left">{lang === 'tr' ? 'Açıklama' : 'Description'}</th>
                  <th className="py-1.5 px-2 text-left w-28">{lang === 'tr' ? 'Renk iç/Dış' : 'Color'}</th>
                  <th className="py-1.5 px-2 text-right w-24">{lang === 'tr' ? 'Gereken [kg]' : 'Req. [kg]'}</th>
                  <th className="py-1.5 px-2 text-right w-24">{lang === 'tr' ? 'Toplam [kg]' : 'Total [kg]'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300">
                {straightProfiles.map((opt, i) => {
                  const sys = systems.find(s => s.id === opt.systemId);
                  const w = computeProfileWeights(opt);
                  const barM = (opt.barLength / 1000).toFixed(0);
                  const desc = translateProfileName(opt.profileLabel, opt.profileCode, lang);
                  return (
                    <tr key={`${opt.systemId}-${opt.profileCode}-${i}`} className="break-inside-avoid">
                      <td className="py-1.5 px-2 border-r border-slate-200">
                        <ProfilePartThumb
                          code={opt.profileCode}
                          label={desc}
                          system={sys}
                          customImagesMap={mergedCustomImages}
                          size="md"
                        />
                      </td>
                      <td className="py-1.5 px-2 font-medium leading-tight">
                        <div className="font-bold">{opt.totalBars} x {barM} m</div>
                        <div className="text-[10px] text-slate-600">({fmtM(w.requiredMeters)} m)</div>
                      </td>
                      <td className="py-1.5 px-2 font-mono font-bold text-slate-900">{opt.profileCode}</td>
                      <td className="py-1.5 px-2 text-slate-800">{desc}</td>
                      <td className="py-1.5 px-2 text-slate-700">{opt.profileColor || 'RAL'}</td>
                      <td className="py-1.5 px-2 text-right font-mono">{fmtKg(w.requiredKg)}</td>
                      <td className="py-1.5 px-2 text-right font-mono font-bold">{fmtKg(w.totalKg)}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-100 border-t-2 border-slate-800 font-black">
                  <td colSpan={5} className="py-1.5 px-2">{lang === 'tr' ? 'Toplam:' : 'Total:'}</td>
                  <td className="py-1.5 px-2 text-right font-mono">{fmtKg(straightTotals.reqKg)} kg</td>
                  <td className="py-1.5 px-2 text-right font-mono">{fmtKg(straightTotals.totalKg)} kg</td>
                </tr>
              </tfoot>
            </table>
          </section>
        )}

        {/* 2. KEMERLİ PROFILLER */}
        {archedProfiles.length > 0 && (
          <section className="mb-6 break-inside-avoid">
            <h3 className="text-xs font-black text-slate-900 mb-1.5 uppercase tracking-wide">
              {lang === 'tr' ? 'Kemerli Profiller' : 'Arched Profiles'}
            </h3>
            <table className="w-full border-collapse border border-slate-800 text-[11px]">
              <thead>
                <tr className="bg-slate-200 text-slate-900 border-b border-slate-800">
                  <th className="py-1.5 px-2 text-left w-14 border-r border-slate-300">{lang === 'tr' ? 'Çizim' : 'Drawing'}</th>
                  <th className="py-1.5 px-2 text-left w-28">{lang === 'tr' ? 'Adet / Birim' : 'Qty / Unit'}</th>
                  <th className="py-1.5 px-2 text-left w-28">{lang === 'tr' ? 'Numara' : 'Code'}</th>
                  <th className="py-1.5 px-2 text-left">{lang === 'tr' ? 'Açıklama' : 'Description'}</th>
                  <th className="py-1.5 px-2 text-left w-28">{lang === 'tr' ? 'Renk iç/Dış' : 'Color'}</th>
                  <th className="py-1.5 px-2 text-right w-24">{lang === 'tr' ? 'Gereken [kg]' : 'Req. [kg]'}</th>
                  <th className="py-1.5 px-2 text-right w-24">{lang === 'tr' ? 'Toplam [kg]' : 'Total [kg]'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300">
                {archedProfiles.map((opt, i) => {
                  const sys = systems.find(s => s.id === opt.systemId);
                  const w = computeProfileWeights(opt);
                  return (
                    <tr key={`arch-${opt.profileCode}-${i}`}>
                      <td className="py-1.5 px-2 border-r border-slate-200">
                        <ProfilePartThumb
                          code={opt.profileCode}
                          label={opt.profileLabel}
                          system={sys}
                          customImagesMap={mergedCustomImages}
                          size="md"
                        />
                      </td>
                      <td className="py-1.5 px-2 font-medium leading-tight">
                        <div className="font-bold">{opt.totalBars} x {(opt.barLength / 1000).toFixed(0)} m</div>
                        <div className="text-[10px] text-slate-600">({fmtM(w.requiredMeters)} m)</div>
                      </td>
                      <td className="py-1.5 px-2 font-mono font-bold">{opt.profileCode}</td>
                      <td className="py-1.5 px-2">{translateProfileName(opt.profileLabel, opt.profileCode, lang)}</td>
                      <td className="py-1.5 px-2 text-slate-700">{opt.profileColor || 'RAL'}</td>
                      <td className="py-1.5 px-2 text-right font-mono">{fmtKg(w.requiredKg)}</td>
                      <td className="py-1.5 px-2 text-right font-mono font-bold">{fmtKg(w.totalKg)}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-100 border-t-2 border-slate-800 font-black">
                  <td colSpan={5} className="py-1.5 px-2">{lang === 'tr' ? 'Toplam:' : 'Total:'}</td>
                  <td className="py-1.5 px-2 text-right font-mono">{fmtKg(archedTotals.reqKg)} kg</td>
                  <td className="py-1.5 px-2 text-right font-mono">{fmtKg(archedTotals.totalKg)} kg</td>
                </tr>
              </tfoot>
            </table>
          </section>
        )}

        {/* 3. AKSESUAR */}
        {hardwareRows.length > 0 && (
          <section className="mb-6">
            <h3 className="text-xs font-black text-slate-900 mb-1.5 uppercase tracking-wide">
              {lang === 'tr' ? 'Aksesuar' : 'Hardware / Accessories'}
            </h3>
            <table className="w-full border-collapse border border-slate-800 text-[11px]">
              <thead>
                <tr className="bg-slate-200 text-slate-900 border-b border-slate-800">
                  <th className="py-1.5 px-2 text-left w-14 border-r border-slate-300">{lang === 'tr' ? 'Çizim' : 'Drawing'}</th>
                  <th className="py-1.5 px-2 text-left w-28">{lang === 'tr' ? 'Adet / Birim' : 'Qty / Unit'}</th>
                  <th className="py-1.5 px-2 text-left w-28">{lang === 'tr' ? 'Numara' : 'Code'}</th>
                  <th className="py-1.5 px-2 text-left">{lang === 'tr' ? 'Açıklama' : 'Description'}</th>
                  <th className="py-1.5 px-2 text-left w-28">{lang === 'tr' ? 'Renk' : 'Color'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300">
                {hardwareRows.map(acc => (
                  <tr key={acc.id} className="break-inside-avoid">
                    <td className="py-1.5 px-2 border-r border-slate-200">
                      <ProfilePartThumb
                        code={acc.id.slice(0, 12).toUpperCase()}
                        lookupKeys={[acc.id]}
                        label={acc.name}
                        category={mapAccTypeToCategory(acc.type)}
                        customImagesMap={mergedCustomImages}
                        size="md"
                      />
                    </td>
                    <td className="py-1.5 px-2 font-bold">
                      {acc.unit === 'pce'
                        ? `${Math.ceil(acc.quantity)} ${lang === 'tr' ? 'adet' : 'pcs'} (${Math.ceil(acc.quantity)})`
                        : `${fmtM(acc.quantity)} m (${fmtM(acc.quantity)})`}
                    </td>
                    <td className="py-1.5 px-2 font-mono text-slate-700">{acc.id.slice(0, 12).toUpperCase()}</td>
                    <td className="py-1.5 px-2 font-medium text-slate-900">{acc.name}</td>
                    <td className="py-1.5 px-2 text-slate-600">—</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {/* 4. SARF MALZEMELER */}
        {consumableRows.length > 0 && (
          <section className="mb-6">
            <h3 className="text-xs font-black text-slate-900 mb-1.5 uppercase tracking-wide">
              {lang === 'tr' ? 'Sarf Malzemeler & Seçili Yardımcı Profiller' : 'Consumables & Selected Auxiliary Profiles'}
            </h3>
            <table className="w-full border-collapse border border-slate-800 text-[11px]">
              <thead>
                <tr className="bg-slate-200 text-slate-900 border-b border-slate-800">
                  <th className="py-1.5 px-2 text-left w-14 border-r border-slate-300">{lang === 'tr' ? 'Çizim' : 'Drawing'}</th>
                  <th className="py-1.5 px-2 text-left w-28">{lang === 'tr' ? 'Adet / Birim' : 'Qty / Unit'}</th>
                  <th className="py-1.5 px-2 text-left w-28">{lang === 'tr' ? 'Numara' : 'Code'}</th>
                  <th className="py-1.5 px-2 text-left">{lang === 'tr' ? 'Açıklama' : 'Description'}</th>
                  <th className="py-1.5 px-2 text-left w-28">{lang === 'tr' ? 'Renk' : 'Color'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300">
                {consumableRows.map(row => (
                  <tr key={row.key} className="break-inside-avoid">
                    <td className="py-1.5 px-2 border-r border-slate-200">
                      <ProfilePartThumb
                        code={row.code}
                        lookupKeys={row.lookupKeys}
                        label={row.label}
                        category={row.category}
                        system={row.system}
                        customImagesMap={mergedCustomImages}
                        size="md"
                      />
                    </td>
                    <td className="py-1.5 px-2 font-bold">{row.qtyText}</td>
                    <td className="py-1.5 px-2 font-mono font-bold text-slate-800">{row.code}</td>
                    <td className="py-1.5 px-2 text-slate-900">{row.label}</td>
                    <td className="py-1.5 px-2 text-slate-700">{row.color}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {/* 5. FITILLER */}
        {effectiveGaskets.length > 0 && (
          <section className="mb-6 break-inside-avoid">
            <h3 className="text-xs font-black text-slate-900 mb-1.5 uppercase tracking-wide">
              {lang === 'tr' ? 'Fitiller' : 'Gaskets / Weatherseals'}
            </h3>
            <table className="w-full border-collapse border border-slate-800 text-[11px]">
              <thead>
                <tr className="bg-slate-200 text-slate-900 border-b border-slate-800">
                  <th className="py-1.5 px-2 text-left w-14 border-r border-slate-300">{lang === 'tr' ? 'Çizim' : 'Drawing'}</th>
                  <th className="py-1.5 px-2 text-left w-36">{lang === 'tr' ? 'Adet / Birim' : 'Qty / Unit'}</th>
                  <th className="py-1.5 px-2 text-left w-28">{lang === 'tr' ? 'Numara' : 'Code'}</th>
                  <th className="py-1.5 px-2 text-left">{lang === 'tr' ? 'Açıklama' : 'Description'}</th>
                  <th className="py-1.5 px-2 text-right w-24">{lang === 'tr' ? 'Toplam [kg]' : 'Total [kg]'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300">
                {effectiveGaskets.map(g => (
                  <tr key={g.key}>
                    <td className="py-1.5 px-2 border-r border-slate-200">
                      <ProfilePartThumb
                        code={g.code}
                        lookupKeys={g.rawId ? [g.rawId] : undefined}
                        label={g.label}
                        category="gasket"
                        customImagesMap={mergedCustomImages}
                        size="md"
                      />
                    </td>
                    <td className="py-1.5 px-2 leading-tight">
                      <div className="font-bold">{g.rolls} PU @ {g.rollLen} m</div>
                      <div className="text-[10px] text-slate-600">({fmtM(g.reqM)} m)</div>
                    </td>
                    <td className="py-1.5 px-2 font-mono font-bold text-slate-800">{g.code}</td>
                    <td className="py-1.5 px-2 text-slate-900">{g.label}</td>
                    <td className="py-1.5 px-2 text-right font-mono font-bold">{fmtKg(g.totalKg)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-100 border-t-2 border-slate-800 font-black">
                  <td colSpan={4} className="py-1.5 px-2">{lang === 'tr' ? 'Toplam:' : 'Total:'}</td>
                  <td className="py-1.5 px-2 text-right font-mono">{fmtKg(gasketTotalKg)} kg</td>
                </tr>
              </tfoot>
            </table>
          </section>
        )}

        {/* Grand Total Bar */}
        <div className="flex justify-end pt-2 border-t-2 border-slate-900">
          <div className="border-2 border-slate-900 px-5 py-2 flex items-center gap-8 bg-slate-100 font-black text-sm">
            <span>{lang === 'tr' ? 'Genel Toplam:' : 'Grand Total:'}</span>
            <span className="font-mono text-base">{fmtKg(grandTotalKg)} kg</span>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-4 pt-2 border-t border-slate-300 flex justify-between text-[10px] text-slate-500">
          <span>{lang === 'tr' ? 'Lütfen üretim öncesi tüm ölçü ve miktarları kontrol ediniz.' : 'Please verify all dimensions and quantities before production.'}</span>
          <span>{projectName} • {dateStr}</span>
        </div>
      </div>
    </div>
  );
};

export default MaterialAnalysisReport;
