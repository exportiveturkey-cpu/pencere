
export type Language = 'en' | 'tr';

export interface Project {
  id: string;
  name: string;
  client: string;
  date: string;
  status: 'Draft' | 'Production' | 'Completed';
  units: Unit[];
  quoteText?: string;
  isExport?: boolean;
  projectNumber?: string;
  discountPercentage?: number;
  clientApprovalStatus?: 'Pending' | 'Approved' | 'ChangesRequested';
  clientApprovalNotes?: string;
  clientSignatureName?: string;
  clientSignatureDate?: string;
  clientSignatureData?: string;
  shadingItems?: ShadingItem[];
  glassToolReports?: GlassToolReport[];
  customBarLengthMm?: number; // Proje genel ekstrüzyon profil sipariş boyu (örn. 6500, 6800, 7000 mm - Varsayılan 6000 mm)
  profileBarLengths?: Record<string, number | ProfileBarConfig>; // Profil kodu veya tipine göre tek veya karma boylar
  updatedAt?: number;
}

export type BankCurrency = 'TRY' | 'USD' | 'EUR' | 'GBP';

export interface BankAccount {
  id: string;
  bankName: string;
  branch?: string;
  currency: BankCurrency;
  iban: string;
  accountNo?: string;
  swiftCode?: string;
}

export interface CompanyBankInfo {
  companyName?: string;
  address?: string;
  phone?: string;
  email?: string;
  taxOffice?: string;
  taxNumber?: string;
  accountHolder?: string;
  paymentTerms?: string;
  deliveryTerms?: string;
  validityDays?: string;
  accounts: BankAccount[];
}

export interface ProfileBarConfig {
  mode: 'single' | 'mixed' | 'manual';
  lengthMm?: number; // Tek boy için (örn. 6000, 7000)
  mixedLengths?: number[]; // Karma boy için (örn. [6000, 7000])
  manualSplits?: { lengthMm: number; count: number }[]; // Manuel boy bölme için (örn. [{ lengthMm: 6000, count: 8 }, { lengthMm: 7000, count: 3 }])
}

export interface GlassToolReport {
  id: string;
  name: string;
  fileData: string;
  fileType: 'pdf' | 'image';
  fileSize?: number;
  uploadedAt: string;
  glassCombination?: string;
  ugValue?: number;
  lightTransmission?: number;
  solarFactor?: number;
  soundReductionRw?: number;
  totalThicknessMm?: number;
  spacerGas?: string;
  standards?: string;
  notes?: string;
  includeInQuotePrint?: boolean;
}

export interface Accessory {
  id: string;
  name: string;
  type: 'handle' | 'gasket' | 'hinge' | 'lock' | 'corner' | 'automation' | 'kickplate' | 'doorCloser' | 'lockStriker' | 'other';
  unit: 'pce' | 'meter';
  price: number;
  maxWeightKg?: number;
  compatibility?: 'sliding' | 'hinged' | 'both';
  imageUrl?: string;
}

export type UnitShape = 'rect' | 'triangle' | 'arch';

export interface Unit {
  id: string;
  name: string;
  width: number;
  height: number;
  shape?: UnitShape;
  archHeight?: number;
  system: string;
  color: string;
  specificColor?: string;
  glassType: string;
  glassThickness: number;
  rootNode: WindowNode;
  quantity: number;
  hasThreshold?: boolean;
  hasFlyScreen?: boolean;
  includeGlass?: boolean;
  customGlassPrice?: number;
  selectedHandle?: string;
  selectedGasket?: string;
  selectedHinge?: string;
  selectedCorner?: string;
  selectedLock?: string;
  selectedAutomation?: string;
  selectedLockStriker?: string;
  selectedDoorCloser?: string;
  selectedKickplate?: string;
  selectedOther?: string;
  typology?: string;
  selectedFrameProfile?: string;
  selectedSashProfile?: string;
  selectedMullionProfile?: string;
  selectedAuxiliaryProfiles?: string[];
  selectedFrameProfileImage?: string;
  selectedSashProfileImage?: string;
  selectedMullionProfileImage?: string;
  customProfileImages?: Record<string, string>;
  viewPerspective?: 'interior' | 'exterior';
  planSectionUrl?: string;
  crossSectionUrl?: string;
  planSectionProfileCode?: string;
  crossSectionProfileCode?: string;
  custom3dImage?: string;
  preferredView?: '2d' | '3d';
  unitType?: 'window' | 'door';
}

/**
 * Determines whether a unit is categorized as a Door or Window for CAD drawing and accessories.
 * In architectural standards:
 * - Windows (Pencere): Handles are located inside only (exterior view has NO handle).
 * - Doors (Kapı): Handles are located both inside and outside (exterior view HAS handle).
 */
export function isDoorUnit(unit?: {
  unitType?: string;
  typology?: string;
  name?: string;
  hasThreshold?: boolean;
} | null): boolean {
  if (!unit) return false;
  if (unit.unitType === 'door') return true;
  if (unit.unitType === 'window') return false;

  const typology = (unit.typology || '').toLowerCase();
  if (
    typology.includes('door') ||
    typology.includes('kapı') ||
    typology.includes('kapi')
  ) {
    return true;
  }

  const name = (unit.name || '').toLowerCase().trim();
  if (
    name.includes('kapı') ||
    name.includes('kapi') ||
    name.includes('door') ||
    name.includes('balkon') ||
    name.includes('giris') ||
    name.includes('giriş') ||
    /^k[-_0-9]/i.test(name) ||
    /^k[0-9]/i.test(name)
  ) {
    return true;
  }

  if (unit.hasThreshold) {
    return true;
  }

  return false;
}

export type NodeType = 'container' | 'glass' | 'sash' | 'panel' | 'void';
export type SplitDirection = 'vertical' | 'horizontal';

export interface WindowNode {
  id: string;
  type: NodeType;
  direction?: SplitDirection;
  children?: WindowNode[];
  splitRatio?: number[];
  openingType?: 'fixed' | 'turn-left' | 'turn-right' | 'tilt' | 'tilt-turn-left' | 'tilt-turn-right' | 'sliding' | 'sliding-left' | 'sliding-right';
  handlePosition?: 'left' | 'right' | 'bottom'; 
}

export interface CuttingCorrectionConfig {
  sashOverlap: number;
  glassClearance: number;
  mullionCorrection: number;
  frameCornerWelding: number;
}

export interface MachineConfig {
  id: string;
  name: string;
  brand: string;
  bladeThickness: number;
  minWaste: number;
  clampingOffset: number;
}

export interface ProfileCodes {
  frame: string;
  sash: string;
  mullion: string;
  glazingBead: string;
}

export interface ProfileWeights {
  frame: number;
  sash: number;
  mullion: number;
  glazingBead: number;
}

export interface ProfileSystem {
  id: string;
  name: string;
  type: 'sliding' | 'hinged';
  materialType?: 'aluminum' | 'pvc';
  cncCode?: string; 
  uValue: number;
  frameWidth: number;
  frameDepth: number;         // New: Kasa derinliği
  sashDepth?: number;         // New: Kanat derinliği
  thermalBreakWidth?: number; // New: Isı köprüsü genişliği (Polyamid)
  wallThickness: number;      // New: Et kalınlığı
  pricePerMeter: number;
  profileLength: number;
  correctionConfig: CuttingCorrectionConfig;
  defaultCornerCleat?: string;
  profileCodes?: ProfileCodes;
  profileWeights?: ProfileWeights;
  laborPricePerKg?: number;
  laborPricePerKgUsd?: number;
  tiltTurnLaborPrice?: number;        // ALÜMİNYUM ÇİFT AÇILIM PENCERE KANAT AKSESUAR MONTAJ BEDELİ (TL / Adet)
  tiltTurnLaborPriceUsd?: number;     // ALÜMİNYUM ÇİFT AÇILIM PENCERE KANAT AKSESUAR MONTAJ BEDELİ (USD / Adet)
  hbsbLaborPrice?: number;            // ALÜMİNYUM HBSB SÜRME AKSESUAR MONTAJ BEDELİ (HER KANAT İÇİN) (TL / Adet)
  hbsbLaborPriceUsd?: number;         // ALÜMİNYUM HBSB SÜRME AKSESUAR MONTAJ BEDELİ (HER KANAT İÇİN) (USD / Adet)
  supportedTypologies?: string[];
  planSectionUrl?: string;
  crossSectionUrl?: string;
  planSectionProfileCode?: string;
  crossSectionProfileCode?: string;
  framePlanSectionUrl?: string;
  frameCrossSectionUrl?: string;
  framePlanSectionProfileCode?: string;
  frameCrossSectionProfileCode?: string;
  sashPlanSectionUrl?: string;
  sashCrossSectionUrl?: string;
  sashPlanSectionProfileCode?: string;
  sashCrossSectionProfileCode?: string;
  mullionPlanSectionUrl?: string;
  mullionCrossSectionUrl?: string;
  mullionPlanSectionProfileCode?: string;
  mullionCrossSectionProfileCode?: string;
  profileDrawings?: ProfileDrawing[];
}

export interface ProfileDrawing {
  id: string;
  code: string;
  type: 'frame' | 'sash' | 'mullion' | 'general' | 'other';
  planSectionUrl?: string;
  crossSectionUrl?: string;
  description?: string;
}

export interface GlassType {
  id: string;
  name: string;
  uValue: number;
  thickness: number;
  pricePerSqm: number;
}

export interface Customer {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  status: 'active' | 'blocked';
  notes?: string;
  address?: string;
}

export interface ColorGroup {
  id: string;
  nameTr: string;
  nameEn: string;
  defaultPricePerKg: number;
  descriptionTr?: string;
  descriptionEn?: string;
}

export interface AppData {
  projects: Project[];
  systems: ProfileSystem[];
  accessories: Accessory[];
  machines?: MachineConfig[];
  customers?: Customer[];
}

export interface CatalogProfileItem {
  code: string;
  weight: number;
  type: 'frame' | 'sash' | 'mullion' | 'other';
  nameTr: string;
  nameEn: string;
}

export type TrapezoidInputMethod = 'sides-diagonal' | 'steep-sides';

export interface TrapezoidSpec {
  inputMethod: TrapezoidInputMethod;
  rearWidth: number;     // A-B (rear / wall width in mm)
  frontWidth: number;    // D-C (front / garden edge length in mm)
  leftDepth: number;     // A-D (left side length in mm)
  rightDepth: number;    // B-C (right side length in mm)
  diagonalAC?: number;   // A-C (diagonal from rear-left to front-right in mm)
  frontShiftMm?: number; // optional lateral shift of front edge in 'steep-sides' mode
  bayCount?: number;     // number of rafter/glass bays (panels across width)
}

export type OvalMode = 'combo' | 'standalone';
export type OvalWingSide = 'left' | 'right';

export interface OvalSpec {
  mode: OvalMode;           // 'combo' (Main Retractable Rect + Fixed Oval Wing) or 'standalone' (Fixed Half-Circle/Ellipse Only)
  wingSide: OvalWingSide;   // 'left' | 'right' side attachment (or curve facing direction in standalone)
  mainWidthMm: number;      // Main rectangular width (e.g. 6000 mm in combo mode)
  depthMm: number;          // Roof depth / oval baseline span 2*b (e.g. 4000 mm)
  mainBayCount: number;     // Number of bays across main rectangular roof (e.g. 6)
  ovalProjectionMm: number; // Outward oval radius/projection a (e.g. R2000 mm)
  sliceCount: number;       // Number of horizontal CNC glass slices inside oval wing (e.g. 3)
}

export interface ShadingItem {
  id: string;
  productType: string;
  name: string;
  modelStyle?: string;
  width: number;       // in mm
  height: number;      // in mm (or drop/projection/height)
  depth?: number;      // in mm (projection depth for structures)
  frontHeight?: number; // in mm
  backHeight?: number;  // in mm
  geometryMode?: 'rectangle' | 'trapezoid' | 'oval';
  trapezoidSpec?: TrapezoidSpec;
  ovalSpec?: OvalSpec;
  quantity: number;
  unitPrice: number;    // set directly or based on m²
  color: string;
  notes?: string;
  bgImageUrl?: string; // photo of house
  imageUrl?: string;   // custom product/render image url from ShadeVision
  planSectionUrl?: string; // Plan Section Image url
  crossSectionUrl?: string; // Vertical/Cross Section Image url
  planSectionProfileCode?: string;
  crossSectionProfileCode?: string;
  overlayX?: number;   // X placement percentage of drawing on user image
  overlayY?: number;   // Y placement percentage on user image
  overlayScale?: number; // scale percent of drawing overlay (e.g. 1.0 = 100%)
  overlayRotate?: number; // rotation in degrees
  louverAngle?: number;
  ledOn?: boolean;
  extension?: number;
  guillotinePanelCount?: 2 | 3 | 4;
  guillotineCleaningTilt?: boolean;
  guillotineGlassType?: 'insulated' | 'single';
  guillotineStackDirection?: 'down' | 'up';
  // Zip Perde (zip-blind) specific options
  zipFabricType?: 'screen' | 'blackout' | 'transparent';
  zipBoxSize?: '100' | '125' | '150';
  zipMountType?: 'in-jamb' | 'on-face';
  zipControlType?: 'remote' | 'switch' | 'smart';
  // Cam Balkon (glass-balcony) specific options
  balconySystemType?: 'folding' | 'sliding';
  balconyPanelCount?: number;
  balconyGlassType?: 'single-8' | 'single-10' | 'insulated';
  balconyOpeningSide?: 'left' | 'right' | 'center';
}

export type BrandTenantId = 'all' | 'kurtoglu' | 'asas' | 'pimapen';

export interface BrandTenant {
  id: BrandTenantId;
  name: string;
  tagline: string;
  brandColor: string;
  brandColorHover: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  systemPrefixes: string[]; // e.g. ['kurt-'] or ['asas-'] or [] for all
  domainHint: string;
  dealerTitle: string;
  description: string;
}

