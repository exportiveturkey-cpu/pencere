import React, { useEffect, useMemo, useState } from 'react';
import { ProfileSystem } from '../types';

export type PartThumbCategory =
  | 'frame'
  | 'sash'
  | 'mullion'
  | 'bead'
  | 'corner'
  | 'gasket'
  | 'handle'
  | 'hinge'
  | 'lock'
  | 'automation'
  | 'doorCloser'
  | 'lockStriker'
  | 'kickplate'
  | 'screw'
  | 'drainage'
  | 'auxiliary'
  | 'other';

interface ProfilePartThumbProps {
  code?: string;
  label?: string;
  category?: PartThumbCategory;
  system?: ProfileSystem;
  customImagesMap?: Record<string, string>;
  imageUrl?: string;
  lookupKeys?: string[];
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const normCode = (c: string) => c.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/70th/, '70t');

export const inferPartCategory = (code = '', label = '', explicit?: PartThumbCategory): PartThumbCategory => {
  if (explicit) return explicit;
  const s = `${code} ${label}`.toLowerCase();
  if (s.includes('fitil') || s.includes('gasket') || s.includes('bini') || s.includes('tozluk') || s.includes('fırça')) return 'gasket';
  if (s.includes('çıta') || s.includes('cita') || s.includes('bead') || code.startsWith('08-')) return 'bead';
  if (s.includes('takoz') || s.includes('köşe') || s.includes('kose') || s.includes('corner') || s.includes('cleat') || code.startsWith('09-')) return 'corner';
  if (s.includes('tahliye') || s.includes('drain')) return 'drainage';
  if (s.includes('vida') || s.includes('ysb') || s.includes('yhb') || s.includes('screw')) return 'screw';
  if (s.includes('kol') || s.includes('handle')) return 'handle';
  if (s.includes('menteşe') || s.includes('mentese') || s.includes('hinge')) return 'hinge';
  if (s.includes('kilit') || s.includes('lock') || s.includes('ispanyolet')) return 'lock';
  if (s.includes('motor') || s.includes('otomasyon') || s.includes('automation')) return 'automation';
  if (s.includes('kapatıcı') || s.includes('closer')) return 'doorCloser';
  if (s.includes('karşılık') || s.includes('striker')) return 'lockStriker';
  if (s.includes('tekme') || s.includes('kick')) return 'kickplate';
  if (s.includes('kanat') || s.includes('sash')) return 'sash';
  if (s.includes('orta kayıt') || s.includes('mullion') || s.includes('transom')) return 'mullion';
  if (s.includes('kasa') || s.includes('frame') || s.includes('ray')) return 'frame';
  return 'auxiliary';
};

export const resolveProfileImageCandidates = (
  code?: string,
  system?: ProfileSystem,
  customImagesMap?: Record<string, string>,
  imageUrl?: string,
  lookupKeys?: string[]
): string[] => {
  const cleanCode = (code || '').trim();
  let preferredCustomSrc = '';

  if (imageUrl) {
    preferredCustomSrc = imageUrl;
  } else {
    if (customImagesMap) {
      const keysToCheck = [cleanCode, ...(lookupKeys || [])].filter(k => k && k !== '-');
      for (const rawKey of keysToCheck) {
        if (customImagesMap[rawKey]) {
          preferredCustomSrc = customImagesMap[rawKey];
          break;
        }
        const targetNorm = normCode(rawKey);
        if (!targetNorm) continue;
        const found = Object.keys(customImagesMap).find(k => normCode(k) === targetNorm);
        if (found && customImagesMap[found]) {
          preferredCustomSrc = customImagesMap[found];
          break;
        }
      }
    }

    if (!preferredCustomSrc && cleanCode && cleanCode !== '-' && system?.profileDrawings && system.profileDrawings.length > 0) {
      const targetNorm = normCode(cleanCode);
      const match = system.profileDrawings.find(d => normCode(d.code) === targetNorm);
      if (match?.crossSectionUrl) preferredCustomSrc = match.crossSectionUrl;
      else if (match?.planSectionUrl) preferredCustomSrc = match.planSectionUrl;
    }
  }

  const list: string[] = [];
  if (preferredCustomSrc) list.push(preferredCustomSrc);
  if (cleanCode && cleanCode !== '-') {
    const bare = cleanCode.replace(/^(KTR|ASAS|ASAŞ)\s+/i, '').trim();
    list.push(`/profiles/${cleanCode}.png`);
    if (bare !== cleanCode) list.push(`/profiles/${bare}.png`);
    list.push(`/profiles/${cleanCode}.jpg`);
    if (bare !== cleanCode) list.push(`/profiles/${bare}.jpg`);
  }
  return list;
};

export const FallbackTechnicalSvg: React.FC<{ category: PartThumbCategory; className?: string }> = ({ category, className = 'w-8 h-8' }) => {
  switch (category) {
    case 'frame':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" stroke="#1e293b" strokeWidth="1.6">
          <path d="M5 30V7h14v9h12v14H5z" fill="#f8fafc" />
          <rect x="8" y="10" width="8" height="17" strokeWidth="1.2" />
          <rect x="19" y="19" width="9" height="8" strokeWidth="1.2" />
          <path d="M12 10v17M5 20h14" strokeWidth="0.9" stroke="#64748b" />
        </svg>
      );
    case 'sash':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" stroke="#1e293b" strokeWidth="1.6">
          <path d="M7 29V9h10V5h12v24H7z" fill="#f8fafc" />
          <rect x="10" y="12" width="16" height="14" strokeWidth="1.2" />
          <path d="M17 9v20" strokeWidth="1" stroke="#64748b" />
        </svg>
      );
    case 'mullion':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" stroke="#1e293b" strokeWidth="1.6">
          <path d="M13 4h10v10h6v8h-6v10H13V22H7v-8h6V4z" fill="#f8fafc" />
          <rect x="15" y="12" width="6" height="12" strokeWidth="1.1" />
        </svg>
      );
    case 'bead':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" stroke="#1e293b" strokeWidth="1.8">
          <path d="M11 29h4l8-22H12l2 4h5l-6 14h-2z" fill="#f8fafc" />
        </svg>
      );
    case 'corner':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" stroke="#1e293b" strokeWidth="1.6">
          <path d="M7 7h7v15h15v7H7V7z" fill="#e2e8f0" />
          <path d="M14 14l8 8" strokeWidth="1.1" stroke="#475569" />
          <circle cx="10.5" cy="11" r="1.2" fill="#1e293b" />
          <circle cx="24" cy="25.5" r="1.2" fill="#1e293b" />
        </svg>
      );
    case 'gasket':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" stroke="#1e293b" strokeWidth="1.6">
          <path d="M15 29v-8c-4 0-6-2-6-5 0-4 4-8 9-8s9 4 9 8c0 3-2 5-6 5v8" fill="#f1f5f9" />
          <path d="M13 24h10M12 27h12" strokeWidth="1.3" />
        </svg>
      );
    case 'handle':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" stroke="#1e293b" strokeWidth="1.7">
          <rect x="8" y="8" width="7" height="16" rx="2" fill="#e2e8f0" />
          <circle cx="11.5" cy="13" r="1.6" fill="#1e293b" />
          <path d="M11.5 19h15a2 2 0 010 4h-15" fill="#cbd5e1" />
        </svg>
      );
    case 'hinge':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" stroke="#1e293b" strokeWidth="1.6">
          <rect x="14" y="6" width="8" height="24" rx="3" fill="#e2e8f0" />
          <path d="M14 13h8M14 23h8" strokeWidth="1.3" />
          <rect x="6" y="10" width="8" height="16" rx="1" fill="#f8fafc" />
          <circle cx="10" cy="14" r="1.1" fill="#1e293b" />
          <circle cx="10" cy="22" r="1.1" fill="#1e293b" />
        </svg>
      );
    case 'lock':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" stroke="#1e293b" strokeWidth="1.6">
          <rect x="10" y="6" width="16" height="24" rx="1.5" fill="#e2e8f0" />
          <circle cx="18" cy="15" r="3" fill="#f8fafc" />
          <path d="M18 18v5" strokeWidth="2" />
          <rect x="26" y="11" width="4" height="5" fill="#94a3b8" />
        </svg>
      );
    case 'screw':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" stroke="#1e293b" strokeWidth="1.6">
          <path d="M7 11v14l4-3h16l3-4-3-4H11l-4-3z" fill="#f1f5f9" />
          <path d="M14 14v8M18 14v8M22 14v8M26 14v8" strokeWidth="1.2" />
        </svg>
      );
    case 'drainage':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" stroke="#1e293b" strokeWidth="1.6">
          <rect x="6" y="12" width="24" height="12" rx="4" fill="#cbd5e1" />
          <path d="M11 20h14" strokeWidth="1.6" stroke="#334155" />
        </svg>
      );
    case 'automation':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" stroke="#1e293b" strokeWidth="1.6">
          <rect x="6" y="11" width="24" height="14" rx="2" fill="#e2e8f0" />
          <path d="M16 14l-3 5h4l-2 4 5-6h-4l2-3h-2z" fill="#475569" stroke="none" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" stroke="#1e293b" strokeWidth="1.6">
          <rect x="7" y="7" width="22" height="22" rx="2" fill="#f8fafc" />
          <path d="M12 13h12M12 18h12M12 23h8" stroke="#64748b" strokeWidth="1.4" />
        </svg>
      );
  }
};

export const ProfilePartThumb: React.FC<ProfilePartThumbProps> = ({
  code,
  label,
  category,
  system,
  customImagesMap,
  imageUrl,
  lookupKeys,
  size = 'md',
  className = '',
}) => {
  const cleanCode = useMemo(() => (code || '').trim(), [code]);
  const inferred = useMemo(() => inferPartCategory(cleanCode, label, category), [cleanCode, label, category]);

  const candidates = useMemo(
    () => resolveProfileImageCandidates(cleanCode, system, customImagesMap, imageUrl, lookupKeys),
    [cleanCode, system, customImagesMap, imageUrl, lookupKeys]
  );

  const [candidateIdx, setCandidateIdx] = useState(0);

  useEffect(() => {
    setCandidateIdx(0);
  }, [candidates.join('|')]);

  const boxSize =
    size === 'sm' ? 'w-7 h-7' :
    size === 'lg' ? 'w-14 h-14' :
    'w-10 h-10';

  const imgSize =
    size === 'sm' ? 'w-6 h-6' :
    size === 'lg' ? 'w-12 h-12' :
    'w-9 h-9';

  const activeSrc = candidateIdx < candidates.length ? candidates[candidateIdx] : '';

  return (
    <div
      className={`${boxSize} bg-white border border-slate-300 rounded flex items-center justify-center shrink-0 overflow-hidden p-0.5 ${className}`}
      title={cleanCode ? `${cleanCode}${label ? ' — ' + label : ''}` : label}
    >
      {activeSrc ? (
        <img
          src={activeSrc}
          alt={cleanCode || label || 'profile'}
          loading="lazy"
          className="w-full h-full object-contain"
          onError={() => setCandidateIdx(prev => prev + 1)}
        />
      ) : (
        <FallbackTechnicalSvg category={inferred} className={imgSize} />
      )}
    </div>
  );
};

export default ProfilePartThumb;
