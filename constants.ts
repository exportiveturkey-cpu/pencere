
import { ProfileSystem, GlassType, Project, Accessory, CatalogProfileItem, BrandTenant, BrandTenantId } from './types';

export const PROFILE_SYSTEMS: ProfileSystem[] = [
  // --- KURTOĞLU ALÜMİNYUM ---
  { 
    id: 'kurt-58t', 
    name: 'Kurtoğlu 58T (Thermal Hinged)', 
    type: 'hinged',
    materialType: 'aluminum',
    uValue: 2.0, frameWidth: 58, frameDepth: 58, sashDepth: 68, thermalBreakWidth: 20, wallThickness: 1.8,
    pricePerMeter: 92, profileLength: 6.0,
    laborPricePerKg: 34,
    laborPricePerKgUsd: 1.00,
    tiltTurnLaborPrice: 340,
    tiltTurnLaborPriceUsd: 10.0,
    correctionConfig: { sashOverlap: 8, glassClearance: 5, mullionCorrection: 0, frameCornerWelding: 0 },
    profileCodes: { frame: '58T-102-18', sash: '58T-201-18', mullion: '58T-301-18', glazingBead: '58T-405-00' },
    profileWeights: { frame: 1.471, sash: 1.420, mullion: 1.360, glazingBead: 0.374 }
  },
  { 
    id: 'kurt-ktr-64t', 
    name: 'Kurtoğlu KTR 64T (Thermal Hinged)', 
    type: 'hinged',
    materialType: 'aluminum',
    uValue: 1.8, frameWidth: 64, frameDepth: 64, sashDepth: 74, thermalBreakWidth: 24, wallThickness: 1.6,
    pricePerMeter: 98, profileLength: 6.0,
    laborPricePerKg: 35,
    laborPricePerKgUsd: 1.05,
    tiltTurnLaborPrice: 350,
    tiltTurnLaborPriceUsd: 10.5,
    correctionConfig: { sashOverlap: 8, glassClearance: 5, mullionCorrection: 0, frameCornerWelding: 0 },
    profileCodes: { frame: '64T-102-18', sash: '64T-201-18', mullion: '64T-301-18', glazingBead: '64T-401' },
    profileWeights: { frame: 1.509, sash: 1.451, mullion: 1.404, glazingBead: 0.280 }
  },
  { 
    id: 'kurt-70t-th', 
    name: 'Kurtoğlu 70T-TH (Thermal Hinged)', 
    type: 'hinged',
    materialType: 'aluminum',
    uValue: 1.6, frameWidth: 70, frameDepth: 70, sashDepth: 80, thermalBreakWidth: 24, wallThickness: 2.0,
    pricePerMeter: 105, profileLength: 6.0,
    laborPricePerKg: 38,
    laborPricePerKgUsd: 1.15,
    tiltTurnLaborPrice: 350,
    tiltTurnLaborPriceUsd: 10.5,
    correctionConfig: { sashOverlap: 8, glassClearance: 5, mullionCorrection: 0, frameCornerWelding: 0 },
    profileCodes: { frame: '70T-101', sash: '70T-201', mullion: '70T-301', glazingBead: '70T-401' },
    profileWeights: { frame: 1.550, sash: 1.850, mullion: 1.650, glazingBead: 0.290 }
  },
  { 
    id: 'kurt-51ls', 
    name: 'Kurtoğlu 51LS (Thermal Sliding)', 
    type: 'sliding',
    materialType: 'aluminum',
    uValue: 2.2, frameWidth: 51, frameDepth: 120, sashDepth: 45, thermalBreakWidth: 18, wallThickness: 1.8,
    pricePerMeter: 120, profileLength: 6.0,
    laborPricePerKg: 42,
    laborPricePerKgUsd: 1.25,
    hbsbLaborPrice: 750,
    hbsbLaborPriceUsd: 22.5,
    correctionConfig: { sashOverlap: 30, glassClearance: 5, mullionCorrection: 0, frameCornerWelding: 0 },
    profileCodes: { frame: '51LS-101', sash: '51LS-201', mullion: '51LS-301', glazingBead: '51LS-401' },
    profileWeights: { frame: 2.350, sash: 1.750, mullion: 1.950, glazingBead: 0.280 }
  },
  // --- ASAŞ ALÜMİNYUM (RESCARA SİSTEMLERİ) ---
  { 
    id: 'asas-rwt-64', 
    name: 'Asaş Rescara RWT 64 (Thermal Hinged)', 
    type: 'hinged',
    materialType: 'aluminum',
    uValue: 1.7, frameWidth: 64, frameDepth: 64, sashDepth: 74, thermalBreakWidth: 24, wallThickness: 1.6,
    pricePerMeter: 102, profileLength: 6.0,
    laborPricePerKg: 36,
    laborPricePerKgUsd: 1.10,
    tiltTurnLaborPrice: 350,
    tiltTurnLaborPriceUsd: 10.5,
    correctionConfig: { sashOverlap: 8, glassClearance: 5, mullionCorrection: 0, frameCornerWelding: 0 },
    profileCodes: { frame: 'RWT64-101', sash: 'RWT64-201', mullion: 'RWT64-301', glazingBead: 'RWT64-401' },
    profileWeights: { frame: 1.480, sash: 1.720, mullion: 1.560, glazingBead: 0.285 }
  },
  { 
    id: 'asas-rwt-75', 
    name: 'Asaş Rescara RWT 75 (High Insulation Hinged)', 
    type: 'hinged',
    materialType: 'aluminum',
    uValue: 1.3, frameWidth: 75, frameDepth: 75, sashDepth: 85, thermalBreakWidth: 34, wallThickness: 2.0,
    pricePerMeter: 118, profileLength: 6.0,
    laborPricePerKg: 40,
    laborPricePerKgUsd: 1.20,
    tiltTurnLaborPrice: 350,
    tiltTurnLaborPriceUsd: 10.5,
    correctionConfig: { sashOverlap: 8, glassClearance: 5, mullionCorrection: 0, frameCornerWelding: 0 },
    profileCodes: { frame: 'RWT75-101', sash: 'RWT75-201', mullion: 'RWT75-301', glazingBead: 'RWT75-401' },
    profileWeights: { frame: 1.680, sash: 1.950, mullion: 1.780, glazingBead: 0.295 }
  },
  { 
    id: 'asas-rs-56', 
    name: 'Asaş Rescara RS 56 (Thermal Sliding / Sürme)', 
    type: 'sliding',
    materialType: 'aluminum',
    uValue: 2.1, frameWidth: 56, frameDepth: 125, sashDepth: 48, thermalBreakWidth: 20, wallThickness: 1.8,
    pricePerMeter: 125, profileLength: 6.0,
    laborPricePerKg: 44,
    laborPricePerKgUsd: 1.30,
    hbsbLaborPrice: 750,
    hbsbLaborPriceUsd: 22.5,
    correctionConfig: { sashOverlap: 30, glassClearance: 5, mullionCorrection: 0, frameCornerWelding: 0 },
    profileCodes: { frame: 'RS56-101', sash: 'RS56-201', mullion: 'RS56-301', glazingBead: 'RS56-401' },
    profileWeights: { frame: 2.400, sash: 1.820, mullion: 2.000, glazingBead: 0.280 }
  },
  { 
    id: 'asas-rne-55', 
    name: 'Asaş Rescara RNE 55 (Non-Thermal Hinged)', 
    type: 'hinged',
    materialType: 'aluminum',
    uValue: 2.8, frameWidth: 55, frameDepth: 55, sashDepth: 65, wallThickness: 1.5,
    pricePerMeter: 78, profileLength: 6.0,
    laborPricePerKg: 32,
    laborPricePerKgUsd: 0.95,
    tiltTurnLaborPrice: 320,
    tiltTurnLaborPriceUsd: 9.5,
    correctionConfig: { sashOverlap: 8, glassClearance: 5, mullionCorrection: 0, frameCornerWelding: 0 },
    profileCodes: { frame: 'RNE55-101', sash: 'RNE55-201', mullion: 'RNE55-301', glazingBead: 'RNE55-401' },
    profileWeights: { frame: 1.250, sash: 1.420, mullion: 1.310, glazingBead: 0.250 }
  },
  // --- PİMAPEN PVC SİSTEMLERİ ---
  { 
    id: 'pvc-carisma-70', 
    name: 'Pimapen Carisma (70mm 5-Chamber PVC)', 
    type: 'hinged',
    materialType: 'pvc',
    uValue: 1.3, frameWidth: 70, frameDepth: 70, sashDepth: 80, wallThickness: 3.0,
    pricePerMeter: 85, profileLength: 6.0,
    correctionConfig: { sashOverlap: 8, glassClearance: 4, mullionCorrection: 0, frameCornerWelding: 3 },
    profileCodes: { frame: 'CRM-101', sash: 'CRM-201', mullion: 'CRM-301', glazingBead: 'CRM-401' },
    profileWeights: { frame: 1.250, sash: 1.450, mullion: 1.350, glazingBead: 0.220 }
  },
  { 
    id: 'pvc-albatros-sliding', 
    name: 'Pimapen Albatros (Sliding PVC)', 
    type: 'sliding',
    materialType: 'pvc',
    uValue: 1.8, frameWidth: 60, frameDepth: 100, sashDepth: 42, wallThickness: 2.8,
    pricePerMeter: 95, profileLength: 6.0,
    correctionConfig: { sashOverlap: 28, glassClearance: 4, mullionCorrection: 0, frameCornerWelding: 3 },
    profileCodes: { frame: 'ALB-101', sash: 'ALB-201', mullion: 'ALB-301', glazingBead: 'ALB-401' },
    profileWeights: { frame: 1.450, sash: 1.250, mullion: 1.350, glazingBead: 0.200 }
  }
];

export const BRAND_TENANTS: Record<BrandTenantId, BrandTenant> = {
  all: {
    id: 'all',
    name: 'Tüm Sistemler (Alumetric Master)',
    tagline: 'Çoklu Marka & Sistem Entegrasyon Portalı',
    brandColor: '#0284c7', // Sky Blue
    brandColorHover: '#0369a1',
    badgeBg: 'bg-sky-500/20',
    badgeText: 'text-sky-300',
    badgeBorder: 'border-sky-500/30',
    systemPrefixes: [],
    domainHint: 'app.alumetric.net',
    dealerTitle: 'Mühendislik & Fabrikasyon Paketi',
    description: 'Kurtoğlu, Asaş ve PVC serilerini tek merkezden yönetin.'
  },
  kurtoglu: {
    id: 'kurtoglu',
    name: 'Kurtoğlu Alüminyum',
    tagline: 'Resmi Bayi & Üretici Mühendislik Sürümü',
    brandColor: '#2563eb', // Royal Blue
    brandColorHover: '#1d4ed8',
    badgeBg: 'bg-blue-500/20',
    badgeText: 'text-blue-300',
    badgeBorder: 'border-blue-500/30',
    systemPrefixes: ['kurt-'],
    domainHint: 'kurtoglu.alumetric.net',
    dealerTitle: 'Kurtoğlu Alüminyum Bayi Portalı',
    description: '58T, KTR 64T, 70T-TH ve 51LS serilerine özel optimize katalog.'
  },
  asas: {
    id: 'asas',
    name: 'Asaş Alüminyum (Rescara)',
    tagline: 'Asaş Rescara Mimari Sistemler Sürümü',
    brandColor: '#dc2626', // Asaş Red
    brandColorHover: '#b91c1c',
    badgeBg: 'bg-red-500/20',
    badgeText: 'text-red-300',
    badgeBorder: 'border-red-500/30',
    systemPrefixes: ['asas-'],
    domainHint: 'asas.alumetric.net',
    dealerTitle: 'Asaş Rescara Bayi Portalı',
    description: 'RWT 64, RWT 75, RS 56 ve RNE 55 serilerine özel optimize katalog.'
  },
  pimapen: {
    id: 'pimapen',
    name: 'Pimapen PVC Sistemleri',
    tagline: 'Pimapen Doğrama & Sürme Portalı',
    brandColor: '#16a34a', // Emerald Green
    brandColorHover: '#15803d',
    badgeBg: 'bg-emerald-500/20',
    badgeText: 'text-emerald-300',
    badgeBorder: 'border-emerald-500/30',
    systemPrefixes: ['pvc-'],
    domainHint: 'pimapen.alumetric.net',
    dealerTitle: 'Pimapen Bayi Portalı',
    description: 'Carisma 70 ve Albatros PVC sürme serilerine özel katalog.'
  }
};

export const MOCK_ACCESSORIES: Accessory[] = [
  { id: 'sig-h1', name: 'Siegenia Globe Alüminyum Pencere Kolu (Sürme & Kasa)', type: 'handle', unit: 'pce', price: 18.5, compatibility: 'both' },
  { id: 'sig-h2', name: 'Siegenia Titan AF Kilitlenebilir Kol (Güvenlikli, Tilt&Turn)', type: 'handle', unit: 'pce', price: 28.0, compatibility: 'hinged' },
  { id: 'sig-h3', name: 'Siegenia HS Portal Kaldırmalı-Sürme Kolu (Lift-Slide)', type: 'handle', unit: 'pce', price: 95.0, compatibility: 'sliding' },
  { id: 'sig-sh1', name: 'Siegenia Gömme Sürme Tutamak (Flush)', type: 'handle', unit: 'pce', price: 16.0, compatibility: 'sliding' },
  { id: 'sig-g1', name: 'EPDM Dış Cam Fitili (Orijinal Siegenia/Kurtoğlu)', type: 'gasket', unit: 'meter', price: 1.6, compatibility: 'both' },
  { id: 'sig-g2', name: 'EPDM İç Cam Fitili (Orijinal Siegenia/Kurtoğlu)', type: 'gasket', unit: 'meter', price: 1.9, compatibility: 'both' },
  { id: 'sig-hi2', name: 'Siegenia Favorit Standart Kanat Menteşesi (80kg)', type: 'hinge', unit: 'pce', price: 9.5, maxWeightKg: 80, compatibility: 'hinged' },
  { id: 'sig-hi1', name: 'Siegenia Titan AF Ağır İş Menteşesi (130kg)', type: 'hinge', unit: 'pce', price: 16.5, maxWeightKg: 130, compatibility: 'hinged' },
  { id: 'sig-hi3', name: 'Siegenia Titan Axxent 24+ Gizli Kanat Menteşesi (150kg)', type: 'hinge', unit: 'pce', price: 42.0, maxWeightKg: 150, compatibility: 'hinged' },
  { id: 'sig-sr1', name: 'Siegenia Eco Slide Sürme Makaraları (100kg)', type: 'other', unit: 'pce', price: 14.5, maxWeightKg: 100, compatibility: 'sliding' },
  { id: 'sig-sr2', name: 'Siegenia HS Portal Tandem Sürme Tekerleği (150kg)', type: 'other', unit: 'pce', price: 38.0, maxWeightKg: 150, compatibility: 'sliding' },
  { id: 'sig-sr3', name: 'Siegenia HS Portal Ağır Ray Makara Seti (300kg)', type: 'other', unit: 'pce', price: 74.0, maxWeightKg: 300, compatibility: 'sliding' },
  { id: 'sig-sr4', name: 'Siegenia HS Portal Tandem Ağır Sürme Arabası (400kg)', type: 'other', unit: 'pce', price: 125.0, maxWeightKg: 400, compatibility: 'sliding' },
  { id: 'sig-l1', name: 'Siegenia Titan AF Çift Açılım Kilit Takımı (3 Noktalı)', type: 'lock', unit: 'pce', price: 54.0, compatibility: 'hinged' },
  { id: 'sig-c1', name: 'Kurtoğlu Köşe Birleştirme Takozu (Orijinal Alüminyum)', type: 'corner', unit: 'pce', price: 3.5, compatibility: 'both' },
  // --- PVC AKSESUARLARI ---
  { id: 'pvc-h1', name: 'Pvc Yaprak Menteşe (Standard PVC)', type: 'hinge', unit: 'pce', price: 2.5, maxWeightKg: 80, compatibility: 'hinged' },
  { id: 'pvc-h2', name: 'Pvc 3D Ayarlı Menteşe (Ağır Tip 120kg)', type: 'hinge', unit: 'pce', price: 6.0, maxWeightKg: 120, compatibility: 'hinged' },
  { id: 'pvc-l1', name: 'Pvc İspanyolet Kilit Seti (Tek Açılım)', type: 'lock', unit: 'pce', price: 8.5, compatibility: 'hinged' },
  { id: 'pvc-l2', name: 'Pvc Çift Açılım İspanyolet Takımı', type: 'lock', unit: 'pce', price: 18.0, compatibility: 'hinged' },
  { id: 'pvc-sr1', name: 'Pvc Ayarlı Tekli Sürme Tekerleği', type: 'other', unit: 'pce', price: 3.0, maxWeightKg: 80, compatibility: 'sliding' },
  { id: 'pvc-g1', name: 'Pvc TPE Gri Cam Fitili (Orijinal Gri)', type: 'gasket', unit: 'meter', price: 0.8, compatibility: 'both' }
];

export const GLASS_TYPES: GlassType[] = [
  // --- SINGLE GLAZING (TEK CAMLAR) ---
  { id: 'single4', name: '4mm Float Cam (Single)', uValue: 5.8, thickness: 4, pricePerSqm: 30 },
  { id: 'single6', name: '6mm Float Cam (Single)', uValue: 5.7, thickness: 6, pricePerSqm: 40 },
  { id: 'single8', name: '8mm Temperli Cam (Single)', uValue: 5.6, thickness: 8, pricePerSqm: 50 },
  { id: 'single10', name: '10mm Temperli Cam (Single)', uValue: 5.5, thickness: 10, pricePerSqm: 65 },
  { id: 'lam44', name: '4+4 Lamine Emniyet Camı (8.8mm)', uValue: 5.6, thickness: 8, pricePerSqm: 55 },
  { id: 'lam55', name: '5+5 Lamine Emniyet Camı (10.10mm)', uValue: 5.5, thickness: 10, pricePerSqm: 65 },
  { id: 'lam66', name: '6+6 Lamine Emniyet Camı (12.12mm)', uValue: 5.4, thickness: 12, pricePerSqm: 75 },

  // --- DOUBLE GLAZING (ÇİFT CAMLAR) ---
  { id: 'double20', name: '4+12+4 Isıcam Sinerji (20mm)', uValue: 1.3, thickness: 20, pricePerSqm: 60 },
  { id: 'double24', name: '4+16+4 Isıcam Konfor (24mm)', uValue: 1.1, thickness: 24, pricePerSqm: 65 },
  { id: 'double24_6', name: '6+12+6 Isıcam Sinerji (24mm)', uValue: 1.2, thickness: 24, pricePerSqm: 75 },
  { id: 'double26_lam', name: '6+16+4 Lamine Çift Cam (26mm)', uValue: 1.2, thickness: 26, pricePerSqm: 85 },
  { id: 'double28', name: '4+20+4 Isıcam Konfor (28mm)', uValue: 1.1, thickness: 28, pricePerSqm: 70 },
  { id: 'double28_lam', name: '6+16+6 Lamine Çift Cam (28mm)', uValue: 1.1, thickness: 28, pricePerSqm: 95 },
  { id: 'double30', name: '4+22+4 Ekstra Geniş (30mm)', uValue: 1.1, thickness: 30, pricePerSqm: 75 },
  { id: 'double32', name: '4+24+4 Ekstra Geniş (32mm)', uValue: 1.0, thickness: 32, pricePerSqm: 80 },

  // --- TRIPLE GLAZING (ÜÇLÜ CAMLAR) ---
  { id: 'triple36', name: '4+12+4+12+4 Isıcam Üçlü K (36mm)', uValue: 0.7, thickness: 36, pricePerSqm: 110 },
  { id: 'triple40', name: '4+14+4+14+4 Isıcam Üçlü K (40mm)', uValue: 0.65, thickness: 40, pricePerSqm: 120 },
  { id: 'triple44', name: '4+16+4+16+4 Isıcam Üçlü K (44mm)', uValue: 0.6, thickness: 44, pricePerSqm: 130 },
  { id: 'triple44_heavy', name: '6+14+4+14+6 Akustik Üçlü (44mm)', uValue: 0.6, thickness: 44, pricePerSqm: 150 },
  { id: 'triple48', name: '4+18+4+18+4 Isıcam Üçlü K (48mm)', uValue: 0.55, thickness: 48, pricePerSqm: 140 },
];

export const MOCK_PROJECTS: Project[] = [
  {
    id: 'p1',
    name: 'Standard Unit Test',
    client: 'Sample Construction Ltd.',
    date: '2024-03-20',
    status: 'Draft',
    units: [],
    projectNumber: 'ALU-2024-1001'
  }
];

export const INITIAL_ROOT_NODE = {
  id: 'root',
  type: 'glass' as const,
  openingType: 'fixed' as const,
};

export const COLOR_GROUPS = [
  {
    id: 'pres',
    nameTr: 'Pres (Ham Alüminyum)',
    nameEn: 'Mill Finish (Raw)',
    defaultPricePerKg: 160,
    descriptionTr: 'Yüzey işlemsiz ham pres döküm alüminyum profiller',
    descriptionEn: 'Untreated raw extruded aluminum profiles'
  },
  {
    id: 'group1',
    nameTr: '1. Grup Renkler (Standard Ral)',
    nameEn: '1st Group Colors (Standard Ral)',
    defaultPricePerKg: 185,
    descriptionTr: 'RAL 9016 P/M, 9010 P/M, 8014 P/M, 7016 P/M, 9005 P/M',
    descriptionEn: 'RAL 9016 G/M, 9010 G/M, 8014 G/M, 7016 G/M, 9005 G/M'
  },
  {
    id: 'group2',
    nameTr: '2. Grup Renkler (Özel Ral / Texture)',
    nameEn: '2nd Group Colors (Special Ral / Texture)',
    defaultPricePerKg: 205,
    descriptionTr: 'RAL 9001, 7031, 5002, 7040, 9003, 7039, 1013, 1015, 5005, 7035, 7042, 8016, 3020, 9006, 9002, 7016 Texture',
    descriptionEn: 'RAL 9001, 7031, 5002, 7040, 9003, 7039, 1013, 1015, 5005, 7035, 7042, 8016, 3020, 9006, 9002, 7016 Texture'
  },
  {
    id: 'mat_eloxal',
    nameTr: 'Mat Eloksallı',
    nameEn: 'Matte Anodized',
    defaultPricePerKg: 195,
    descriptionTr: 'Naturel, Bronz, Kahve eloksallı mat kartela renkleri',
    descriptionEn: 'Natural, Bronze, Brown anodized matte catalog colors'
  },
  {
    id: 'parlak_eloxal',
    nameTr: 'Parlak Eloksallı',
    nameEn: 'Polished Anodized',
    defaultPricePerKg: 215,
    descriptionTr: 'Naturel, Bronz, Kahve eloksallı parlak kartela renkleri',
    descriptionEn: 'Natural, Bronze, Brown anodized glossy catalog colors'
  },
  {
    id: 'mat_siyah_eloxal',
    nameTr: 'Mat Siyah Eloksallı',
    nameEn: 'Matte Black Anodized',
    defaultPricePerKg: 210,
    descriptionTr: 'Mat eloksallı siyah renk kaplama',
    descriptionEn: 'Matte anodized black color finish'
  },
  {
    id: 'parlak_siyah_eloxal',
    nameTr: 'Parlak Siyah Eloksallı',
    nameEn: 'Polished Black Anodized',
    defaultPricePerKg: 225,
    descriptionTr: 'Parlak eloksallı parlak siyah kimyasal kaplama',
    descriptionEn: 'Glossy anodized polished black glossy finish'
  },
  {
    id: 'wood_transfer',
    nameTr: 'Ahşap Transfer Kaplamalı',
    nameEn: 'Wood Transfer Coated',
    defaultPricePerKg: 250,
    descriptionTr: 'Ahşap desen kaplamalı dekoratif transfer profiller',
    descriptionEn: 'Decorative wood-pattern sublimation coated profiles'
  }
];

export const KURTOGLU_70T_CATALOG: CatalogProfileItem[] = [
  // Frame Profiles (Kasa)
  { code: '70T-102-18', weight: 1.627, type: 'frame', nameTr: 'Kasa Profili (Eko)', nameEn: 'Frame Profile (Eco)' },
  { code: '70TH-102-18', weight: 1.637, type: 'frame', nameTr: 'Kasa Profili (Yalıtımlı)', nameEn: 'Thermal Frame Profile' },
  { code: '70T-103-18', weight: 1.821, type: 'frame', nameTr: 'Hemyüz Kasa Profili', nameEn: 'Flush Frame Profile' },
  { code: '70TH-103-18', weight: 1.837, type: 'frame', nameTr: 'Hemyüz Kasa Profili (Yalıtımlı)', nameEn: 'Thermal Flush Frame Profile' },
  { code: '70T-112-18', weight: 1.765, type: 'frame', nameTr: 'Dışa Açılır Kasa Profili', nameEn: 'Outward Opening Frame Profile' },
  { code: '70TH-112-18', weight: 1.775, type: 'frame', nameTr: 'Dışa Açılır Kasa (Yalıtımlı)', nameEn: 'Thermal Outward Opening Frame' },
  { code: '70T-122-18', weight: 1.852, type: 'frame', nameTr: 'Sıva Üstü Kasa Profili', nameEn: 'Wall Joint Frame Profile' },
  { code: '70TH-122-18', weight: 1.862, type: 'frame', nameTr: 'Sıva Üstü Kasa (Yalıtımlı)', nameEn: 'Thermal Wall Joint Frame' },
  { code: '70T-141-18', weight: 2.009, type: 'frame', nameTr: 'Dar Kasa Profili', nameEn: 'Narrow Frame Profile' },
  { code: '70TH-141-18', weight: 2.012, type: 'frame', nameTr: 'Dar Kasa Profili (Yalıtımlı)', nameEn: 'Thermal Narrow Frame Profile' },
  { code: '70T-109-18', weight: 3.336, type: 'frame', nameTr: 'Geniş Kasa Profili', nameEn: 'Wide Frame Profile' },
  { code: '70TH-109-18', weight: 3.396, type: 'frame', nameTr: 'Geniş Kasa Profili (Yalıtımlı)', nameEn: 'Thermal Wide Frame Profile' },

  // Sash Profiles (Kanat)
  { code: '70T-201-18', weight: 1.616, type: 'sash', nameTr: 'Pencere Kanat Profili (Eko)', nameEn: 'Window Sash Profile (Eco)' },
  { code: '70TH-201-18', weight: 1.621, type: 'sash', nameTr: 'Pencere Kanat (Yalıtımlı)', nameEn: 'Thermal Window Sash' },
  { code: '70T-202-18', weight: 1.857, type: 'sash', nameTr: 'Dışa Açılır Kanat Profili', nameEn: 'Outward Opening Sash Profile' },
  { code: '70TH-202-18', weight: 1.870, type: 'sash', nameTr: 'Dışa Açılır Kanat (Yalıtımlı)', nameEn: 'Thermal Outward Opening Sash' },
  { code: '70T-211-18', weight: 1.601, type: 'sash', nameTr: 'İçeri Açılır Kanat Profili', nameEn: 'Inward Opening Sash Profile' },
  { code: '70TH-211-18', weight: 1.606, type: 'sash', nameTr: 'İçeri Açılır Kanat (Yalıtımlı)', nameEn: 'Thermal Inward Opening Sash' },
  { code: '70T-212-18', weight: 1.842, type: 'sash', nameTr: 'Gizli Kanat Profili', nameEn: 'Hidden Sash Profile' },
  { code: '70TH-212-18', weight: 1.855, type: 'sash', nameTr: 'Gizli Kanat (Yalıtımlı)', nameEn: 'Thermal Hidden Sash' },
  { code: '70T-216-18', weight: 2.270, type: 'sash', nameTr: 'Kapı Kanat Profili', nameEn: 'Door Sash Profile' },
  { code: '70TH-216-18', weight: 2.297, type: 'sash', nameTr: 'Kapı Kanat (Yalıtımlı)', nameEn: 'Thermal Door Sash' },
  { code: '70T-217-18', weight: 2.217, type: 'sash', nameTr: 'Dışa Açılır Kapı Kanat', nameEn: 'Outward Opening Door Sash' },
  { code: '70TH-217-18', weight: 2.244, type: 'sash', nameTr: 'Dışa Açılır Kapı (Yalıtımlı)', nameEn: 'Thermal Outward Opening Door' },

  // Mullion Profiles (Orta Kayıt)
  { code: '70T-301-18', weight: 1.492, type: 'mullion', nameTr: 'Orta Kayıt Profili (Dar)', nameEn: 'Narrow Mullion/Transom' },
  { code: '70TH-301-18', weight: 1.495, type: 'mullion', nameTr: 'Orta Kayıt Dar (Yalıtımlı)', nameEn: 'Thermal Narrow Mullion' },
  { code: '70T-302-18', weight: 1.746, type: 'mullion', nameTr: 'Geniş Orta Kayıt Profili', nameEn: 'Wide Mullion Profile' },
  { code: '70TH-302-18', weight: 1.756, type: 'mullion', nameTr: 'Geniş Orta Kayıt (Yalıtımlı)', nameEn: 'Thermal Wide Mullion' },
  { code: '70T-312-18', weight: 1.880, type: 'mullion', nameTr: 'Dar Orta Kayıt Profili', nameEn: 'Narrow Mullion Profile' },
  { code: '70TH-312-18', weight: 1.890, type: 'mullion', nameTr: 'Dar Orta Kayıt (Yalıtımlı)', nameEn: 'Thermal Narrow Mullion' },
  { code: '70T-303-18', weight: 1.940, type: 'mullion', nameTr: 'Dekoratif Orta Kayıt Profili', nameEn: 'Decorative Mullion Profile' },
  { code: '70TH-303-18', weight: 1.956, type: 'mullion', nameTr: 'Dekoratif Orta Kayıt (Yalıtımlı)', nameEn: 'Thermal Dec. Mullion' },
  { code: '70T-322-18', weight: 2.628, type: 'mullion', nameTr: 'Geniş Eta Orta Kayıt Profili', nameEn: 'Wide Eta Mullion Profile' },
  { code: '70TH-322-18', weight: 2.638, type: 'mullion', nameTr: 'Geniş Eta Orta Kayıt (Yalıtımlı)', nameEn: 'Thermal Wide Eta Mullion' },
  { code: '70T-362-18', weight: 1.838, type: 'mullion', nameTr: 'Ağır Tip Orta Kayıt Profili', nameEn: 'Heavy Mullion Profile' },
  { code: '70TH-362-18', weight: 1.848, type: 'mullion', nameTr: 'Ağır Tip Orta Kayıt (Yalıtımlı)', nameEn: 'Thermal Heavy Mullion' }
];

export const KURTOGLU_51LS_CATALOG: CatalogProfileItem[] = [
  // Frame Profiles (Kasa) - 1 ile başlayanlar
  { code: '51LS-101-00', weight: 1.805, type: 'frame', nameTr: 'Kasa Profili', nameEn: 'Frame Profile' },
  { code: '51LSM-101-00', weight: 1.904, type: 'frame', nameTr: 'Kasa Profili (Monorail)', nameEn: 'Monorail Frame Profile' },
  { code: '51LS-102-00', weight: 1.820, type: 'frame', nameTr: 'Çift Raylı Kasa Profili', nameEn: 'Double Track Frame' },
  { code: '51LS-112-00', weight: 2.023, type: 'frame', nameTr: 'Yüksek Çift Raylı Kasa', nameEn: 'Double Track Frame (High)' },
  { code: '51LS-151-00', weight: 2.322, type: 'frame', nameTr: 'Kasa Profili (Geniş)', nameEn: 'Wide Frame Profile' },
  { code: '51LS-152-00', weight: 2.338, type: 'frame', nameTr: 'Yarım Eko Çift Ray Kasa', nameEn: 'Double Track Eco Frame' },
  { code: '51LS-153-00', weight: 3.295, type: 'frame', nameTr: 'Yarım Eko Üç Ray Kasa', nameEn: 'Triple Track Eco Frame' },
  { code: '51LS-162-00', weight: 2.541, type: 'frame', nameTr: 'Çift Raylı Kasa (Sineklikli)', nameEn: 'Double Track Frame with Flyscreen' },
  { code: '51LS-163-00', weight: 3.498, type: 'frame', nameTr: 'Yarım Eko Üç Ray Kasa (Yüksek)', nameEn: 'Triple Track Eco Frame (High)' },
  { code: '51LS-103-00', weight: 2.777, type: 'frame', nameTr: 'Üç Raylı Kasa Profili', nameEn: 'Triple Track Frame' },
  { code: '51LS-113-00', weight: 2.980, type: 'frame', nameTr: 'Üç Raylı Kasa Profili (Yüksek)', nameEn: 'Triple Track Frame (High)' },
  { code: '51LS-182-00', weight: 1.962, type: 'frame', nameTr: 'Eko Çift Raylı Kasa', nameEn: 'Double Track Eco Frame' },
  { code: '51LS-192-00', weight: 2.165, type: 'frame', nameTr: 'Eko Çift Raylı Kasa (Sineklikli)', nameEn: 'Double Track Eco Frame with Flyscreen' },
  { code: '51LS-183-00', weight: 2.919, type: 'frame', nameTr: 'Eko Üç Raylı Kasa', nameEn: 'Triple Track Eco Frame' },
  { code: '51LS-193-00', weight: 3.122, type: 'frame', nameTr: 'Eko Üç Raylı Kasa (Yüksek)', nameEn: 'Triple Track Eco Frame (High)' },
  { code: '51LS-172-00', weight: 2.280, type: 'frame', nameTr: 'Özel Çift Raylı Kasa', nameEn: 'Special Double Track Frame' },
  { code: '51LS-173-00', weight: 3.152, type: 'frame', nameTr: 'Özel Üç Raylı Kasa', nameEn: 'Special Triple Track Frame' },
  { code: '51LSM-190-00', weight: 0.975, type: 'frame', nameTr: 'Kasa Adaptör Profili', nameEn: 'Frame Adapter Profile' },
  { code: '58T-153-15', weight: 1.905, type: 'frame', nameTr: '58T Serisi Kasa Profili', nameEn: '58T Series Frame Profile' },
  { code: '58T-151-15', weight: 2.148, type: 'frame', nameTr: '58T Serisi Kasa (Alternatif)', nameEn: '58T Series Frame (Alternative)' },

  // Sash Profiles (Kanat) - 2 ile başlayanlar
  { code: '51LS-201-00', weight: 1.521, type: 'sash', nameTr: 'Sürme Kanat Profili (Eko)', nameEn: 'Sliding Sash Profile (Eco)' },
  { code: '51LS-211-00', weight: 1.103, type: 'sash', nameTr: 'Dar Sürme Kanat Profili', nameEn: 'Narrow Sliding Sash' },
  { code: '51LS-212-00', weight: 2.039, type: 'sash', nameTr: 'Geniş Sürme Kanat Profili', nameEn: 'Wide Sliding Sash' },
  { code: '51LS-213-00', weight: 2.157, type: 'sash', nameTr: 'Ağır Tip Kanat Profili', nameEn: 'Heavy Duty Sliding Sash' },

  // Mullion/Transom Profiles (Orta Kayıt) - 3 ile başlayanlar
  { code: '51LS-301-00', weight: 1.409, type: 'mullion', nameTr: 'Orta Kayıt Profili', nameEn: 'Mullion Profile' },

  // Special/Accessory/Mullion supplementary profiles (listed on catalog sheet, starting with other numbers)
  { code: '51LS-561-00', weight: 1.844, type: 'sash', nameTr: 'Kanat Adaptör Profili / Kamçı', nameEn: 'Sash Adapter Profile' },
  { code: '51LSM-503-00', weight: 1.100, type: 'sash', nameTr: 'Sürme Kenet Profili', nameEn: 'Interlocking Profile' },
  { code: '51LS-541-00', weight: 1.389, type: 'mullion', nameTr: 'Eşik Profili / Damlalık', nameEn: 'Threshold Profile / Drip' },
  { code: '07-123-00', weight: 1.591, type: 'mullion', nameTr: 'Yardımcı Profil', nameEn: 'Auxiliary Profile' },
  { code: '07-124-00', weight: 0.129, type: 'mullion', nameTr: 'Mini Adaptör / Kapak', nameEn: 'Cover-Adapter Profile' }
];

export const KURTOGLU_KTR64T_CATALOG: CatalogProfileItem[] = [
  // Frame Profiles (Kasa)
  { code: '64T-102-18', weight: 1.509, type: 'frame', nameTr: 'Kasa Profili (1.8mm)', nameEn: 'Frame Profile (1.8mm)' },
  { code: '64T-102-15', weight: 1.390, type: 'frame', nameTr: 'Kasa Profili (1.5mm)', nameEn: 'Frame Profile (1.5mm)' },
  { code: '64T-112-15', weight: 1.595, type: 'frame', nameTr: 'Pervazlı Kasa Profili (1.5mm)', nameEn: 'Flanged Frame Profile (1.5mm)' },
  { code: '64T-122-18', weight: 1.646, type: 'frame', nameTr: 'Dar Pervazlı Kasa Profili (1.8mm)', nameEn: 'Narrow Flanged Frame (1.8mm)' },
  { code: '64T-132-15', weight: 1.700, type: 'frame', nameTr: 'Geniş Pervazlı Kasa Profili (1.5mm)', nameEn: 'Wide Flanged Frame (1.5mm)' },
  { code: '64T-142-15', weight: 1.603, type: 'frame', nameTr: 'Yuvarlak Pervazlı Kasa Profili (1.5mm)', nameEn: 'Rounded Frame Profile (1.5mm)' },
  { code: '64T-103-18', weight: 1.701, type: 'frame', nameTr: 'Geniş Kasa Profili (1.8mm)', nameEn: 'Wide Frame Profile (1.8mm)' },
  { code: '64T-113-18', weight: 1.930, type: 'frame', nameTr: 'Pervazlı Geniş Kasa Profili (1.8mm)', nameEn: 'Wide Flanged Frame (1.8mm)' },
  { code: '64T-133-18', weight: 1.995, type: 'frame', nameTr: 'Geniş Pervazlı Yüksek Kasa (1.8mm)', nameEn: 'Extra Wide Flanged Frame (1.8mm)' },
  { code: '64T-104-18', weight: 1.897, type: 'frame', nameTr: 'Ekstra Geniş Kasa Profili (1.8mm)', nameEn: 'Extra Wide Frame Profile (1.8mm)' },
  { code: '64T-105-18', weight: 2.479, type: 'frame', nameTr: 'Ağır Tip Geniş Kasa Profili (1.8mm)', nameEn: 'Heavy Wide Frame Profile (1.8mm)' },
  { code: '64T-123-18', weight: 1.562, type: 'frame', nameTr: 'Düz / Çift Yönlü Kasa Profili (1.8mm)', nameEn: 'Flush / Symmetrical Frame (1.8mm)' },

  // Sash Profiles (Kanat)
  { code: '64T-201-18', weight: 1.451, type: 'sash', nameTr: 'Pencere Kanat Profili (1.8mm)', nameEn: 'Window Sash Profile (1.8mm)' },
  { code: '64T-201-15', weight: 1.316, type: 'sash', nameTr: 'Pencere Kanat Profili (1.5mm)', nameEn: 'Window Sash Profile (1.5mm)' },
  { code: '64T-201-20', weight: 1.492, type: 'sash', nameTr: 'Pencere Kanat Profili (2.0mm)', nameEn: 'Window Sash Profile (2.0mm)' },
  { code: '64T-202-18', weight: 1.688, type: 'sash', nameTr: 'Geniş Pencere Kanat Profili (1.8mm)', nameEn: 'Wide Window Sash (1.8mm)' },
  { code: '64T-202-15', weight: 1.508, type: 'sash', nameTr: 'Geniş Pencere Kanat Profili (1.5mm)', nameEn: 'Wide Window Sash (1.5mm)' },
  { code: '64T-202-20', weight: 1.753, type: 'sash', nameTr: 'Geniş Pencere Kanat Profili (2.0mm)', nameEn: 'Wide Window Sash (2.0mm)' },
  { code: '64T-203-18', weight: 1.880, type: 'sash', nameTr: 'Yüksek Pencere Kanat Profili (1.8mm)', nameEn: 'High Window Sash (1.8mm)' },
  { code: '64T-204-18', weight: 2.068, type: 'sash', nameTr: 'Ağır Pencere Kanat Profili (1.8mm)', nameEn: 'Heavy Window Sash (1.8mm)' },
  { code: '64T-204-15', weight: 1.837, type: 'sash', nameTr: 'Ağır Pencere Kanat Profili (1.5mm)', nameEn: 'Heavy Window Sash (1.5mm)' },
  { code: '64T-204-20', weight: 2.169, type: 'sash', nameTr: 'Ağır Pencere Kanat Profili (2.0mm)', nameEn: 'Heavy Window Sash (2.0mm)' },
  { code: '64T-205-18', weight: 2.259, type: 'sash', nameTr: 'Kapı Kanat Profili (1.8mm)', nameEn: 'Door Sash Profile (1.8mm)' },
  { code: '64T-205-15', weight: 1.987, type: 'sash', nameTr: 'Kapı Kanat Profili (1.5mm)', nameEn: 'Door Sash Profile (1.5mm)' },
  { code: '64T-205-20', weight: 2.332, type: 'sash', nameTr: 'Kapı Kanat Profili (2.0mm)', nameEn: 'Door Sash Profile (2.0mm)' },
  { code: '64T-206-18', weight: 2.342, type: 'sash', nameTr: 'Ekstra Geniş Kanat Profili (1.8mm)', nameEn: 'Extra Wide Sash Profile (1.8mm)' },
  { code: '64T-207-18', weight: 2.518, type: 'sash', nameTr: 'Ağır Tip Kapı Kanat Profili (1.8mm)', nameEn: 'Heavy Door Sash Profile (1.8mm)' },
  { code: '64T-215-18', weight: 2.127, type: 'sash', nameTr: 'Dar Tip Kapı Kanat Profili (1.8mm)', nameEn: 'Slim Door Sash Profile (1.8mm)' },

  // Mullion Profiles (Orta Kayıt)
  { code: '64T-301-18', weight: 1.404, type: 'mullion', nameTr: 'Orta Kayıt Profili (1.8mm)', nameEn: 'Mullion Profile (1.8mm)' },
  { code: '64T-301-15', weight: 1.306, type: 'mullion', nameTr: 'Orta Kayıt Profili (1.5mm)', nameEn: 'Mullion Profile (1.5mm)' },
  { code: '64T-301-20', weight: 1.438, type: 'mullion', nameTr: 'Orta Kayıt Profili (2.0mm)', nameEn: 'Mullion Profile (2.0mm)' },
  { code: '64T-306-18', weight: 1.554, type: 'mullion', nameTr: 'Dar Yüksek Orta Kayıt (1.8mm)', nameEn: 'Slim Deep Mullion (1.8mm)' },
  { code: '64T-302-18', weight: 1.648, type: 'mullion', nameTr: 'Geniş Orta Kayıt Profili (1.8mm)', nameEn: 'Wide Mullion Profile (1.8mm)' },
  { code: '64T-302-15', weight: 1.514, type: 'mullion', nameTr: 'Geniş Orta Kayıt Profili (1.5mm)', nameEn: 'Wide Mullion Profile (1.5mm)' },
  { code: '64T-302-20', weight: 1.706, type: 'mullion', nameTr: 'Geniş Orta Kayıt Profili (2.0mm)', nameEn: 'Wide Mullion Profile (2.0mm)' },
  { code: '64T-303-18', weight: 1.835, type: 'mullion', nameTr: 'Ağır Orta Kayıt Profili (1.8mm)', nameEn: 'Heavy Mullion Profile (1.8mm)' },
  { code: '64T-304-18', weight: 2.036, type: 'mullion', nameTr: 'Ekstra Geniş Orta Kayıt (1.8mm)', nameEn: 'Extra Wide Mullion (1.8mm)' },
  { code: '64T-304-15', weight: 1.843, type: 'mullion', nameTr: 'Ekstra Geniş Orta Kayıt (1.5mm)', nameEn: 'Extra Wide Mullion (1.5mm)' },
  { code: '64T-305-18', weight: 2.618, type: 'mullion', nameTr: 'Çok Geniş Orta Kayıt Profili (1.8mm)', nameEn: 'Very Wide Mullion (1.8mm)' },
  { code: '64T-312-18', weight: 2.694, type: 'mullion', nameTr: 'Takviyeli Oval Orta Kayıt (1.8mm)', nameEn: 'Reinforced Aero Mullion (1.8mm)' },
  { code: '64T-312-15', weight: 2.404, type: 'mullion', nameTr: 'Takviyeli Oval Orta Kayıt (1.5mm)', nameEn: 'Reinforced Aero Mullion (1.5mm)' },
  { code: '64T-322-18', weight: 2.482, type: 'mullion', nameTr: 'Geniş Kutu Takviyeli Orta Kayıt (1.8mm)', nameEn: 'Wide Box Reinforced Mullion (1.8mm)' }
];

export const KURTOGLU_58T_CATALOG: CatalogProfileItem[] = [
  // Frame Profiles (Kasa)
  { code: '58T-102-18', weight: 1.471, type: 'frame', nameTr: 'Kasa Profili (1.8mm)', nameEn: 'Frame Profile (1.8mm)' },
  { code: '58T-102-15', weight: 1.352, type: 'frame', nameTr: 'Kasa Profili (1.5mm)', nameEn: 'Frame Profile (1.5mm)' },
  { code: '58T-112-15', weight: 1.557, type: 'frame', nameTr: 'Pervazlı Kasa Profili (1.5mm)', nameEn: 'Flanged Frame Profile (1.5mm)' },
  { code: '58T-122-18', weight: 1.608, type: 'frame', nameTr: 'Dar Pervazlı Kasa Profili (1.8mm)', nameEn: 'Narrow Flanged Frame (1.8mm)' },
  { code: '58T-132-15', weight: 1.661, type: 'frame', nameTr: 'Geniş Pervazlı Kasa Profili (1.5mm)', nameEn: 'Wide Flanged Frame (1.5mm)' },
  { code: '58T-142-15', weight: 1.565, type: 'frame', nameTr: 'Yuvarlak Pervazlı Kasa Profili (1.5mm)', nameEn: 'Rounded Frame Profile (1.5mm)' },
  { code: '58T-103-18', weight: 1.663, type: 'frame', nameTr: 'Geniş Kasa Profili (1.8mm)', nameEn: 'Wide Frame Profile (1.8mm)' },
  { code: '58T-113-18', weight: 1.892, type: 'frame', nameTr: 'Pervazlı Geniş Kasa Profili (1.8mm)', nameEn: 'Wide Flanged Frame (1.8mm)' },
  { code: '58T-133-18', weight: 1.957, type: 'frame', nameTr: 'Geniş Pervazlı Yüksek Kasa (1.8mm)', nameEn: 'Extra Wide Flanged Frame (1.8mm)' },
  { code: '58T-104-18', weight: 1.860, type: 'frame', nameTr: 'Ekstra Geniş Kasa Profili (1.8mm)', nameEn: 'Extra Wide Frame Profile (1.8mm)' },
  { code: '58T-105-18', weight: 2.441, type: 'frame', nameTr: 'Ağır Tip Geniş Kasa Profili (1.8mm)', nameEn: 'Heavy Wide Frame Profile (1.8mm)' },
  { code: '58T-123-18', weight: 1.530, type: 'frame', nameTr: 'Düz / Çift Yönlü Kasa Profili (1.8mm)', nameEn: 'Flush / Symmetrical Frame (1.8mm)' },

  // Sash Profiles (Kanat)
  { code: '58T-201-18', weight: 1.420, type: 'sash', nameTr: 'Pencere Kanat Profili (1.8mm)', nameEn: 'Window Sash Profile (1.8mm)' },
  { code: '58T-201-15', weight: 1.285, type: 'sash', nameTr: 'Pencere Kanat Profili (1.5mm)', nameEn: 'Window Sash Profile (1.5mm)' },
  { code: '58T-201-20', weight: 1.461, type: 'sash', nameTr: 'Pencere Kanat Profili (2.0mm)', nameEn: 'Window Sash Profile (2.0mm)' },
  { code: '58T-202-18', weight: 1.657, type: 'sash', nameTr: 'Geniş Pencere Kanat Profili (1.8mm)', nameEn: 'Wide Window Sash (1.8mm)' },
  { code: '58T-202-15', weight: 1.477, type: 'sash', nameTr: 'Geniş Pencere Kanat Profili (1.5mm)', nameEn: 'Wide Window Sash (1.5mm)' },
  { code: '58T-202-20', weight: 1.722, type: 'sash', nameTr: 'Geniş Pencere Kanat Profili (2.0mm)', nameEn: 'Wide Window Sash (2.0mm)' },
  { code: '58T-203-18', weight: 1.850, type: 'sash', nameTr: 'Yüksek Pencere Kanat Profili (1.8mm)', nameEn: 'High Window Sash (1.8mm)' },
  { code: '58T-204-18', weight: 2.037, type: 'sash', nameTr: 'Ağır Pencere Kanat Profili (1.8mm)', nameEn: 'Heavy Window Sash (1.8mm)' },
  { code: '58T-204-15', weight: 1.806, type: 'sash', nameTr: 'Ağır Pencere Kanat Profili (1.5mm)', nameEn: 'Heavy Window Sash (1.5mm)' },
  { code: '58T-204-20', weight: 2.138, type: 'sash', nameTr: 'Ağır Pencere Kanat Profili (2.0mm)', nameEn: 'Heavy Window Sash (2.0mm)' },
  { code: '58T-205-18', weight: 2.235, type: 'sash', nameTr: 'Kapı Kanat Profili (1.8mm)', nameEn: 'Door Sash Profile (1.8mm)' },
  { code: '58T-205-15', weight: 1.963, type: 'sash', nameTr: 'Kapı Kanat Profili (1.5mm)', nameEn: 'Door Sash Profile (1.5mm)' },
  { code: '58T-205-20', weight: 2.308, type: 'sash', nameTr: 'Kapı Kanat Profili (2.0mm)', nameEn: 'Door Sash Profile (2.0mm)' },
  { code: '58T-206-18', weight: 2.311, type: 'sash', nameTr: 'Ekstra Geniş Kanat Profili (1.8mm)', nameEn: 'Extra Wide Sash Profile (1.8mm)' },
  { code: '58T-206-20', weight: 2.388, type: 'sash', nameTr: 'Ekstra Geniş Kanat Profili (2.0mm)', nameEn: 'Extra Wide Sash Profile (2.0mm)' },
  { code: '58T-207-18', weight: 2.495, type: 'sash', nameTr: 'Ağır Tip Kapı Kanat Profili (1.8mm)', nameEn: 'Heavy Door Sash Profile (1.8mm)' },
  { code: '58T-207-20', weight: 2.581, type: 'sash', nameTr: 'Ağır Tip Kapı Kanat Profili (2.0mm)', nameEn: 'Heavy Door Sash Profile (2.0mm)' },
  { code: '58T-215-18', weight: 2.103, type: 'sash', nameTr: 'Dar Tip Kapı Kanat Profili (1.8mm)', nameEn: 'Slim Door Sash Profile (1.8mm)' },

  // Mullion Profiles (Orta Kayıt)
  { code: '58T-301-18', weight: 1.360, type: 'mullion', nameTr: 'Orta Kayıt Profili (1.8mm)', nameEn: 'Mullion Profile (1.8mm)' },
  { code: '58T-301-15', weight: 1.262, type: 'mullion', nameTr: 'Orta Kayıt Profili (1.5mm)', nameEn: 'Mullion Profile (1.5mm)' },
  { code: '58T-301-20', weight: 1.394, type: 'mullion', nameTr: 'Orta Kayıt Profili (2.0mm)', nameEn: 'Mullion Profile (2.0mm)' },
  { code: '58T-306-18', weight: 1.510, type: 'mullion', nameTr: 'Dar Yüksek Orta Kayıt (1.8mm)', nameEn: 'Slim Deep Mullion (1.8mm)' },
  { code: '58T-302-18', weight: 1.604, type: 'mullion', nameTr: 'Geniş Orta Kayıt Profili (1.8mm)', nameEn: 'Wide Mullion Profile (1.8mm)' },
  { code: '58T-302-15', weight: 1.470, type: 'mullion', nameTr: 'Geniş Orta Kayıt Profili (1.5mm)', nameEn: 'Wide Mullion Profile (1.5mm)' },
  { code: '58T-302-20', weight: 1.662, type: 'mullion', nameTr: 'Geniş Orta Kayıt Profili (2.0mm)', nameEn: 'Wide Mullion Profile (2.0mm)' },
  { code: '58T-303-18', weight: 1.791, type: 'mullion', nameTr: 'Ağır Orta Kayıt Profili (1.8mm)', nameEn: 'Heavy Mullion Profile (1.8mm)' },
  { code: '58T-304-18', weight: 1.992, type: 'mullion', nameTr: 'Ekstra Geniş Orta Kayıt (1.8mm)', nameEn: 'Extra Wide Mullion (1.8mm)' },
  { code: '58T-304-15', weight: 1.800, type: 'mullion', nameTr: 'Ekstra Geniş Orta Kayıt (1.5mm)', nameEn: 'Extra Wide Mullion (1.5mm)' },
  { code: '58T-305-18', weight: 2.574, type: 'mullion', nameTr: 'Çok Geniş Orta Kayıt Profili (1.8mm)', nameEn: 'Very Wide Mullion (1.8mm)' },
  { code: '58T-312-18', weight: 2.650, type: 'mullion', nameTr: 'Takviyeli Oval Orta Kayıt (1.8mm)', nameEn: 'Reinforced Aero Mullion (1.8mm)' },
  { code: '58T-312-15', weight: 2.360, type: 'mullion', nameTr: 'Takviyeli Oval Orta Kayıt (1.5mm)', nameEn: 'Reinforced Aero Mullion (1.5mm)' },
  { code: '58T-322-18', weight: 2.438, type: 'mullion', nameTr: 'Geniş Kutu Takviyeli Orta Kayıt (1.8mm)', nameEn: 'Wide Box Reinforced Mullion (1.8mm)' },
  { code: '58T-323-18', weight: 2.036, type: 'mullion', nameTr: 'Dar Kutu Takviyeli Orta Kayıt (1.8mm)', nameEn: 'Slim Box Reinforced Mullion (1.8mm)' },
  { code: '58T-342-15', weight: 2.017, type: 'mullion', nameTr: 'Flanşlı Takviyeli Orta Kayıt (1.5mm)', nameEn: 'Flanged Reinforced Mullion (1.5mm)' }
];
