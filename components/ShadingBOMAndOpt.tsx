import React, { useMemo, useState, useEffect } from 'react';
import { flushSync } from 'react-dom';
import { ShadingItem, Language, Project } from '../types';
import { solveTrapezoidGeometry } from '../services/trapezoidGeometry';
import { solveOvalGeometry } from '../services/ovalGeometry';
import { Scissors, FileText, Package, Cpu, Layers, Download, LayoutGrid, Tag, Info, Percent, Wrench, CheckCircle, Settings, RefreshCw, Save, Edit2, DollarSign, TrendingUp, Zap, Printer } from 'lucide-react';

interface ShadingBOMAndOptProps {
  shadingItems: ShadingItem[];
  project?: Project;
  onUpdateProject?: (project: Project) => void;
  lang: Language;
  theme: 'light' | 'dark';
  currencySymbol: string;
}

export interface ShadingMaterial {
  category: 'profile' | 'fabric' | 'motor' | 'accessory';
  nameTr: string;
  nameEn: string;
  code: string;
  quantity: number;
  unit: 'pce' | 'meter' | 'sqm';
  dimensions?: string;
  lengths?: number[]; // list of cutting lengths in mm (per-unit single lengths)
}

export interface ShadingConfig {
  motorBrand: string;
  fabricBrand: string;
  barLength: number;
  sawKerf: number;
  codeOverrides: Record<string, string>;
  nameOverridesTr: Record<string, string>;
  nameOverridesEn: Record<string, string>;
  enableBomPricing?: boolean;
  markupPercentage?: number;
  materialCosts?: Record<string, number>;
  pricingMethod?: 'piece' | 'weight';
  aluminiumKgPrice?: number;
  profileWeights?: Record<string, number>;
  brandMotorCosts?: Record<string, Record<string, number>>;
  brandFabricCosts?: Record<string, number>;
}

export const DEFAULT_BRAND_MOTOR_COSTS: Record<string, Record<string, number>> = {
  'Somfy': { 'PRG': 450, 'RRF': 480, 'GUI': 480, 'ZIP': 220, 'AWN': 180, 'GLS': 550 },
  'Becker': { 'PRG': 420, 'RRF': 450, 'GUI': 450, 'ZIP': 200, 'AWN': 170, 'GLS': 520 },
  'Cherubini': { 'PRG': 380, 'RRF': 410, 'GUI': 410, 'ZIP': 180, 'AWN': 150, 'GLS': 480 },
  'Albert Genau': { 'PRG': 430, 'RRF': 460, 'GUI': 460, 'ZIP': 210, 'AWN': 175, 'GLS': 530 },
  'Mosel': { 'PRG': 240, 'RRF': 270, 'GUI': 260, 'ZIP': 110, 'AWN': 95, 'GLS': 320 },
  'Nice': { 'PRG': 400, 'RRF': 430, 'GUI': 430, 'ZIP': 190, 'AWN': 160, 'GLS': 500 },
};

export const DEFAULT_BRAND_FABRIC_COSTS: Record<string, number> = {
  'Serge Ferrari Soltis': 15,
  'Sauleda Acrylic': 12,
  'Dickson Constant': 14,
  'Recasens': 11,
  'Mehler Texnologies': 13,
  'Sattler': 16,
};

export const DEFAULT_PROFILE_WEIGHTS: Record<string, number> = {
  'PRG-RAIL-200': 6.2, // 6.2 kg/m
  'PRG-BEAM-220': 7.5, // 7.5 kg/m
  'PRG-POST-100': 4.8, // 4.8 kg/m
  'PRG-GUT-150': 3.5,  // 3.5 kg/m
  'PRG-LVR-180': 2.8,  // 2.8 kg/m
  
  'RRF-RAIL-200': 6.5,
  'RRF-BEAM-220': 7.8,
  'RRF-POST-100': 5.0,
  'RRF-GUT-150': 3.8,
  'RRF-LVR-180': 3.0,
  
  'ZIP-GUIDE-45': 1.1, // 1.1 kg/m
  'ZIP-BOX-120': 2.4,  // 2.4 kg/m
  'ZIP-BAR-50': 1.5,   // 1.5 kg/m
  'ZIP-TUBE-70': 1.8,  // 1.8 kg/m
  
  'AWN-TUBE-40': 2.2,
  'AWN-FRONT-80': 1.6,
  'AWN-ROUT-70': 1.5,
  
  'GUI-TRACK-150': 3.8,
  'GUI-BOX-180': 4.5,
  'GUI-SASH-H': 1.4,
  'GUI-SASH-V': 1.2,
  
  'BAL-RAIL-120': 2.8,
  'BAL-SIDE-80': 1.4,
  'BAL-SASH-B': 1.3,
  'BAL-SASH-V': 0.9,

  'GLS-RAIL-220': 6.8, // 6.8 kg/m
  'GLS-BEAM-250': 7.9, // 7.9 kg/m
  'GLS-POST-120': 5.2, // 5.2 kg/m
  'GLS-GUT-160': 3.6,  // 3.6 kg/m
  'GLS-SASH-100': 3.2, // 3.2 kg/m
  'GLS-RAF-180': 4.6,  // 4.6 kg/m (stepped intermediate winter garden rafter)
  'GLS-ARC-250': 7.4,  // 7.4 kg/m (curved bent perimeter arc carrier beam)
  'GLS-MUL-120': 3.4,  // 3.4 kg/m (oval horizontal divider mullion)
  'TRP-INFILL-FRM': 3.2, // 3.2 kg/m (trapezoid infill closure frame)
};

export const DEFAULT_CONFIG: ShadingConfig = {
  motorBrand: 'Somfy',
  fabricBrand: 'Serge Ferrari Soltis',
  barLength: 6000,
  sawKerf: 5,
  codeOverrides: {},
  nameOverridesTr: {},
  nameOverridesEn: {},
  enableBomPricing: false,
  markupPercentage: 35,
  pricingMethod: 'piece',
  aluminiumKgPrice: 5.5,
  profileWeights: { ...DEFAULT_PROFILE_WEIGHTS },
  materialCosts: {
    'PRG-RAIL-200': 45,
    'PRG-BEAM-220': 55,
    'PRG-POST-100': 35,
    'PRG-GUT-150': 30,
    'PRG-LVR-180': 25,
    'MOT-PRG-DRV': 450,
    'ACC-LED-W': 8,
    'ACC-PRG-KIT': 90,
    'ZIP-GUIDE-45': 20,
    'ZIP-BOX-120': 45,
    'ZIP-BOX-150': 58,
    'ZIP-BAR-50': 15,
    'ZIP-TUBE-70': 18,
    'FAB-FER-SOL': 15,
    'FAB-ZIP-BLK': 22,
    'FAB-ZIP-CLR': 28,
    'MOT-SOM-ZIP': 220,
    'ACC-ZIP-KIT': 5,
    'ACC-ZIP-SMART': 85,
    'AWN-TUBE-40': 18,
    'AWN-FRONT-80': 22,
    'AWN-ROUT-70': 16,
    'FAB-ACR-AWN': 12,
    'MOT-SOM-AWN': 180,
    'ACC-AWN-ARM': 65,
    'ACC-AWN-BRK': 15,
    'GUI-TRACK-150': 45,
    'GUI-BOX-180': 60,
    'GUI-SASH-H': 15,
    'GUI-SASH-V': 12,
    'MOT-AG-GUI': 480,
    'ACC-GUI-GLS': 85,
    'ACC-GUI-GLS-SGL': 55,
    'ACC-GUI-SEAL': 30,
    'ACC-GUI-TILT': 115,
    'BAL-RAIL-120': 30,
    'BAL-SIDE-80': 18,
    'BAL-SASH-B': 10,
    'BAL-SASH-V': 8,
    'ACC-BAL-GLS': 55,
    'ACC-BAL-GLS-8': 40,
    'ACC-BAL-GLS-10': 48,
    'ACC-BAL-ACC': 40,
    'ACC-BAL-FOLD': 65,
    // Retractable Glass Roof & Winter Garden
    'GLS-RAIL-220': 52,
    'GLS-BEAM-250': 62,
    'GLS-POST-120': 42,
    'GLS-GUT-160': 34,
    'GLS-SASH-100': 38,
    'GLS-RAF-180': 44,
    'MOT-GLS-ROOF': 550,
    'ACC-GLS-LAM': 110,
    'ACC-GLS-KIT': 120,
    // Trapezoidal Winter Garden & Angled Closure Additions
    'ACC-GLS-TRP': 35,     // Per raw sqm trapezoidal glass CNC/template surcharge
    'ACC-ANG-BRK': 42,     // Articulated angled corner hinge bracket set per corner
    'TRP-INFILL-FRM': 28,  // Fixed trapezoid closure trim profile
    'TRP-INFILL-PAN': 95,  // Fixed aluminum/glass trapezoid closure cassette per sqm
    // Oval / Semi-Circular Winter Garden Wing Additions
    'GLS-ARC-250': 85,     // Curved perimeter carrier beam per piece/segment
    'GLS-MUL-120': 32,     // Horizontal oval slice divider mullion per piece
    'ACC-BEND-ALU': 65,    // Aluminum roll-bending & radius tooling labor per curved meter
    'ACC-GLS-OVL': 48,     // Oval CNC curved glass waterjet cutting & raw sheet waste surcharge per sqm
    // Add variations for other types
    'RRF-RAIL-200': 48,
    'RRF-BEAM-220': 58,
    'RRF-POST-100': 38,
    'RRF-GUT-150': 32,
    'RRF-LVR-180': 28,
    'MOT-RRF-DRV': 480,
    'ACC-RRF-KIT': 95,
  }
};

const PREDEFINED_MOTORS = ["Somfy", "Becker", "Cherubini", "Albert Genau", "Mosel", "Nice"];
const PREDEFINED_FABRICS = ["Serge Ferrari Soltis", "Sauleda Acrylic", "Dickson Constant", "Recasens", "Mehler Texnologies", "Sattler"];

// Generates individual items for a single ShadingItem using a custom config
export const getShadingItemBOM = (item: ShadingItem, config: ShadingConfig): ShadingMaterial[] => {
  const materials: ShadingMaterial[] = [];
  const w = item.width;
  const h = item.height;
  const d = item.depth || 0;
  const qty = item.quantity || 1;
  const type = item.productType;

  // Helper to apply override mappings
  const applyOverrides = (mat: ShadingMaterial): ShadingMaterial => {
    const originalCode = mat.code;
    const customCode = config.codeOverrides[originalCode];
    const customNameTr = config.nameOverridesTr[originalCode];
    const customNameEn = config.nameOverridesEn[originalCode];

    return {
      ...mat,
      code: customCode && customCode.trim() !== '' ? customCode : originalCode,
      nameTr: customNameTr && customNameTr.trim() !== '' ? customNameTr : mat.nameTr,
      nameEn: customNameEn && customNameEn.trim() !== '' ? customNameEn : mat.nameEn,
    };
  };

  const isTrapezoid = item.geometryMode === 'trapezoid' && !!item.trapezoidSpec;
  const trapSol = isTrapezoid && item.trapezoidSpec ? solveTrapezoidGeometry(item.trapezoidSpec, type) : null;
  const isOval = item.geometryMode === 'oval' && !!item.ovalSpec;
  const ovalSol = isOval && item.ovalSpec ? solveOvalGeometry(item.ovalSpec, type) : null;
  const repeatForQty = (arr: number[]): number[] => Array.from({ length: qty }, () => arr).flat();

  if (type === 'bioclimatic-pergola' || type === 'rolling-roof') {
    const isPergola = type === 'bioclimatic-pergola';
    const prefix = isPergola ? 'PRG' : 'RRF';
    const labelPrefix = isPergola ? 'Pergola' : 'Rolling Roof';

    if (ovalSol && ovalSol.isValid) {
      if (ovalSol.mode === 'combo') {
        const mw = ovalSol.mainWidthMm;
        const md = ovalSol.depthMm;
        materials.push(applyOverrides({
          category: 'profile',
          nameTr: `${labelPrefix} Ana Bölge Yan Ray Profili`,
          nameEn: `${labelPrefix} Main Zone Carrier Rail Profile`,
          code: `${prefix}-RAIL-200`,
          quantity: 2 * qty,
          unit: 'pce',
          dimensions: `${md} mm`,
          lengths: repeatForQty([md, md])
        }));
        materials.push(applyOverrides({
          category: 'profile',
          nameTr: `${labelPrefix} Ön ve Arka Yük Kirişi`,
          nameEn: `${labelPrefix} Front & Rear Load Bearing Beam`,
          code: `${prefix}-BEAM-220`,
          quantity: 2 * qty,
          unit: 'pce',
          dimensions: `${mw} mm`,
          lengths: repeatForQty([mw, mw])
        }));
        materials.push(applyOverrides({
          category: 'profile',
          nameTr: `${labelPrefix} Taşıyıcı Direk Kolon Profili`,
          nameEn: `${labelPrefix} Structural Post Pillar Profile`,
          code: `${prefix}-POST-100`,
          quantity: (ovalSol.radiusXMm >= 1500 ? 5 : 4) * qty,
          unit: 'pce',
          dimensions: `${h} mm`,
          lengths: repeatForQty(Array(ovalSol.radiusXMm >= 1500 ? 5 : 4).fill(h))
        }));
        materials.push(applyOverrides({
          category: 'profile',
          nameTr: `${labelPrefix} Drenaj Oluk Profili`,
          nameEn: `${labelPrefix} Drainage Gutter Profile`,
          code: `${prefix}-GUT-150`,
          quantity: 2 * qty,
          unit: 'pce',
          dimensions: `${mw} mm`,
          lengths: repeatForQty([mw, mw])
        }));
        const louverSpacing = isPergola ? 250 : 280;
        const louverCount = Math.max(4, Math.ceil(md / louverSpacing));
        const louverLen = Math.max(300, mw - 80);
        materials.push(applyOverrides({
          category: 'profile',
          nameTr: isPergola ? 'Motorlu Bioklimatik Lamel Profili' : 'Motorlu Rolling Roof Lamel Profili',
          nameEn: isPergola ? 'Motorized Bioclimatic Louvers' : 'Motorized Rolling Louvers',
          code: `${prefix}-LVR-180`,
          quantity: louverCount * qty,
          unit: 'pce',
          dimensions: `${louverLen} mm`,
          lengths: repeatForQty(Array(louverCount).fill(louverLen))
        }));
        materials.push(applyOverrides({
          category: 'motor',
          nameTr: `${config.motorBrand} RTS Bioklimatik Pivot Motor Seti`,
          nameEn: `${config.motorBrand} RTS Bioclimatic Pivot Motor Set`,
          code: `MOT-${prefix}-DRV`,
          quantity: 1 * qty,
          unit: 'pce'
        }));
      }
      materials.push(applyOverrides({
        category: 'profile',
        nameTr: `Oval Ek Bükümlü Alüminyum Çevre Kirişi (R${ovalSol.radiusXMm})`,
        nameEn: `Oval Wing Roll-Bent Aluminum Arc Beam (R${ovalSol.radiusXMm})`,
        code: 'GLS-ARC-250',
        quantity: 1 * qty,
        unit: 'pce',
        dimensions: `${ovalSol.arcLengthMm} mm`,
        lengths: repeatForQty([ovalSol.arcLengthMm])
      }));
      if (ovalSol.intermediateMullionsMm.length > 0) {
        materials.push(applyOverrides({
          category: 'profile',
          nameTr: `Oval Sabit Kanat Yatay Cam Bölme Kayıt Profili (${ovalSol.intermediateMullionsMm.length} Adet)`,
          nameEn: `Oval Wing Horizontal Glass Divider Mullion (${ovalSol.intermediateMullionsMm.length} Pcs)`,
          code: 'GLS-MUL-120',
          quantity: ovalSol.intermediateMullionsMm.length * qty,
          unit: 'pce',
          dimensions: `${ovalSol.intermediateMullionsMm.join(' / ')} mm`,
          lengths: repeatForQty(ovalSol.intermediateMullionsMm)
        }));
      }
      materials.push(applyOverrides({
        category: 'accessory',
        nameTr: `Alüminyum Profil Yarıçaplı Silindir Büküm İşçiliği (R${ovalSol.radiusXMm})`,
        nameEn: `Aluminum Profile Radius Roll-Bending Labor (R${ovalSol.radiusXMm})`,
        code: 'ACC-BEND-ALU',
        quantity: Math.round(ovalSol.arcLengthM * qty * 100) / 100,
        unit: 'meter',
        dimensions: `${ovalSol.arcLengthM.toFixed(2)} m`
      }));
      materials.push(applyOverrides({
        category: 'accessory',
        nameTr: `Oval Sabit Kısım Lamine Temperli Cam (${ovalSol.slices.length} Dilim CNC)`,
        nameEn: `Oval Wing Laminated Tempered Glass (${ovalSol.slices.length}-Slice CNC)`,
        code: 'ACC-GLS-LAM',
        quantity: ovalSol.slices.length * qty,
        unit: 'pce',
        dimensions: `Net ${ovalSol.ovalNetAreaSqm.toFixed(2)} m² | Ham ${ovalSol.ovalRawGlassAreaSqm.toFixed(2)} m²`
      }));
      materials.push(applyOverrides({
        category: 'accessory',
        nameTr: `Oval CNC Yay Cam Kesim & Ham Plaka Fire Farkı (+%${ovalSol.ovalWasteRatioPct})`,
        nameEn: `Oval CNC Curved Glass Cutting & Raw Envelope Surcharge (+${ovalSol.ovalWasteRatioPct}%)`,
        code: 'ACC-GLS-OVL',
        quantity: Math.round(ovalSol.ovalRawGlassAreaSqm * qty * 100) / 100,
        unit: 'sqm',
        dimensions: `${ovalSol.ovalRawGlassAreaSqm.toFixed(2)} m² Ham`
      }));
      materials.push(applyOverrides({
        category: 'accessory',
        nameTr: `${labelPrefix} Paslanmaz Çelik Vida ve Mekanik Bağlantı Seti`,
        nameEn: `${labelPrefix} Stainless Steel Bolts & Hardware Connection Kit`,
        code: `ACC-${prefix}-KIT`,
        quantity: 1 * qty,
        unit: 'pce'
      }));
    } else if (trapSol && trapSol.isValid) {
      const sideLengths = [trapSol.edgesMm.leftDA, trapSol.edgesMm.rightBC];
      const beamLengths = [trapSol.edgesMm.rearAB, trapSol.edgesMm.frontCD];

      materials.push(applyOverrides({
        category: 'profile',
        nameTr: `${labelPrefix} Yamuk Yan Kasa Ray Profili (Sol / Sağ)`,
        nameEn: `${labelPrefix} Angled Side Rail Profile (Left / Right)`,
        code: `${prefix}-RAIL-200`,
        quantity: 2 * qty,
        unit: 'pce',
        dimensions: `${trapSol.edgesMm.leftDA} / ${trapSol.edgesMm.rightBC} mm`,
        lengths: repeatForQty(sideLengths)
      }));

      materials.push(applyOverrides({
        category: 'profile',
        nameTr: `${labelPrefix} Arka Duvar / Ön Açılı Kiriş Profili`,
        nameEn: `${labelPrefix} Rear / Angled Front Beam Profile`,
        code: `${prefix}-BEAM-220`,
        quantity: 2 * qty,
        unit: 'pce',
        dimensions: `${trapSol.edgesMm.rearAB} / ${trapSol.edgesMm.frontCD} mm`,
        lengths: repeatForQty(beamLengths)
      }));

      materials.push(applyOverrides({
        category: 'profile',
        nameTr: `${labelPrefix} Taşıyıcı Direk Kolon Profili`,
        nameEn: `${labelPrefix} Structural Post Pillar Profile`,
        code: `${prefix}-POST-100`,
        quantity: 4 * qty,
        unit: 'pce',
        dimensions: `${h} mm`,
        lengths: repeatForQty(Array(4).fill(h))
      }));

      materials.push(applyOverrides({
        category: 'profile',
        nameTr: `${labelPrefix} Ön/Arka Drenaj Oluk Profili`,
        nameEn: `${labelPrefix} Front/Rear Drainage Gutter Profile`,
        code: `${prefix}-GUT-150`,
        quantity: 2 * qty,
        unit: 'pce',
        dimensions: `${trapSol.edgesMm.rearAB} / ${trapSol.edgesMm.frontCD} mm`,
        lengths: repeatForQty(beamLengths)
      }));

      // Motorized Louvers fitted strictly inside the inscribed rectangle
      const louverSpacing = isPergola ? 250 : 280;
      const mrWidth = trapSol.hybridZone?.motorizedRect.widthMm || w;
      const mrDepth = trapSol.hybridZone?.motorizedRect.depthMm || d || 2500;
      const louverCountPerUnit = Math.max(4, Math.ceil(mrDepth / louverSpacing));
      const louverLength = Math.max(300, mrWidth - 80);

      materials.push(applyOverrides({
        category: 'profile',
        nameTr: isPergola
          ? `Motorlu Bioklimatik Lamel (${trapSol.hybridZone?.motorizedRect.areaSqm.toFixed(2)} m² Dik Alan)`
          : `Motorlu Rolling Roof Lamel (${trapSol.hybridZone?.motorizedRect.areaSqm.toFixed(2)} m² Dik Alan)`,
        nameEn: isPergola
          ? `Motorized Bioclimatic Louvers (${trapSol.hybridZone?.motorizedRect.areaSqm.toFixed(2)} m² Rect Zone)`
          : `Motorized Rolling Louvers (${trapSol.hybridZone?.motorizedRect.areaSqm.toFixed(2)} m² Rect Zone)`,
        code: `${prefix}-LVR-180`,
        quantity: louverCountPerUnit * qty,
        unit: 'pce',
        dimensions: `${louverLength} mm`,
        lengths: repeatForQty(Array(louverCountPerUnit).fill(louverLength))
      }));

      // Hybrid Fixed Closure Infill for non-rectangular wedges
      if (trapSol.hybridZone && trapSol.hybridZone.infillAreaSqm > 0.05) {
        materials.push(applyOverrides({
          category: 'profile',
          nameTr: 'Trapez Sabit Kapatma Çerçeve & Açılı Trim Profili',
          nameEn: 'Trapezoid Fixed Infill Perimeter Frame Profile',
          code: 'TRP-INFILL-FRM',
          quantity: 1 * qty,
          unit: 'pce',
          dimensions: `${trapSol.hybridZone.infillPerimeterMm} mm`,
          lengths: repeatForQty([trapSol.hybridZone.infillPerimeterMm])
        }));

        materials.push(applyOverrides({
          category: 'accessory',
          nameTr: 'Açılı Üçgen/Yamuk Sabit Kapatma Kaseti (Alüminyum/Cam)',
          nameEn: 'Fixed Angled Wedge Infill Cassette Panel',
          code: 'TRP-INFILL-PAN',
          quantity: Math.round(trapSol.hybridZone.infillAreaSqm * qty * 100) / 100,
          unit: 'sqm',
          dimensions: `${trapSol.hybridZone.infillAreaSqm.toFixed(2)} m²`
        }));
      }

      materials.push(applyOverrides({
        category: 'motor',
        nameTr: `${config.motorBrand} RTS Bioklimatik Pivot Motor Seti`,
        nameEn: `${config.motorBrand} RTS Bioclimatic Pivot Motor Set`,
        code: `MOT-${prefix}-DRV`,
        quantity: 1 * qty,
        unit: 'pce'
      }));

      const perimMeters = Math.round((trapSol.edgesMm.rearAB + trapSol.edgesMm.frontCD + trapSol.edgesMm.leftDA + trapSol.edgesMm.rightBC) / 1000);
      materials.push(applyOverrides({
        category: 'accessory',
        nameTr: 'Samsung Entegre Silikonlu LED Aydınlatma Şeridi',
        nameEn: 'Samsung Integrated Silicon LED Lighting Strip',
        code: 'ACC-LED-W',
        quantity: perimMeters * qty,
        unit: 'meter',
        dimensions: `${perimMeters} m/unit`
      }));

      if (trapSol.nonRightAngleCount > 0) {
        materials.push(applyOverrides({
          category: 'accessory',
          nameTr: `Açılı / Mafsallı Köşe Bağlantı Braketi (${trapSol.anglesDeg.A}°/${trapSol.anglesDeg.B}°/${trapSol.anglesDeg.C}°/${trapSol.anglesDeg.D}°)`,
          nameEn: `Articulated Angled Corner Bracket Set (${trapSol.anglesDeg.A}°/${trapSol.anglesDeg.B}°/${trapSol.anglesDeg.C}°/${trapSol.anglesDeg.D}°)`,
          code: 'ACC-ANG-BRK',
          quantity: trapSol.nonRightAngleCount * qty,
          unit: 'pce'
        }));
      }

      materials.push(applyOverrides({
        category: 'accessory',
        nameTr: `${labelPrefix} Paslanmaz Çelik Vida ve Mekanik Bağlantı Seti`,
        nameEn: `${labelPrefix} Stainless Steel Bolts & Hardware Connection Kit`,
        code: `ACC-${prefix}-KIT`,
        quantity: 1 * qty,
        unit: 'pce'
      }));
    } else {
      // Standard rectangular Profiles (with cutting lengths)
      materials.push(applyOverrides({
        category: 'profile',
        nameTr: `${labelPrefix} Yan Kasa Ray Profili`,
        nameEn: `${labelPrefix} Side Guide Rail Profile`,
        code: `${prefix}-RAIL-200`,
        quantity: 2 * qty,
        unit: 'pce',
        dimensions: `${d} mm`,
        lengths: Array(2).fill(d)
      }));

      materials.push(applyOverrides({
        category: 'profile',
        nameTr: `${labelPrefix} Ön/Arka Kiriş Profili`,
        nameEn: `${labelPrefix} Front/Rear Beam Profile`,
        code: `${prefix}-BEAM-220`,
        quantity: 2 * qty,
        unit: 'pce',
        dimensions: `${w} mm`,
        lengths: Array(2).fill(w)
      }));

      materials.push(applyOverrides({
        category: 'profile',
        nameTr: `${labelPrefix} Taşıyıcı Direk Kolon Profili`,
        nameEn: `${labelPrefix} Structural Post Pillar Profile`,
        code: `${prefix}-POST-100`,
        quantity: 4 * qty,
        unit: 'pce',
        dimensions: `${h} mm`,
        lengths: Array(4).fill(h)
      }));

      materials.push(applyOverrides({
        category: 'profile',
        nameTr: `${labelPrefix} Drenaj Oluk Profili`,
        nameEn: `${labelPrefix} Water Gutter Profile`,
        code: `${prefix}-GUT-150`,
        quantity: 2 * qty,
        unit: 'pce',
        dimensions: `${w} mm`,
        lengths: Array(2).fill(w)
      }));

      // Louvers
      const louverSpacing = isPergola ? 250 : 280;
      const louverCountPerUnit = Math.ceil(d / louverSpacing) || 12;
      const louverLength = w - 80;
      materials.push(applyOverrides({
        category: 'profile',
        nameTr: isPergola ? 'Bioklimatik Panel Döndürülebilir Lamel' : 'Rolling Roof Açılır Panel Lamel',
        nameEn: isPergola ? 'Bioclimatic Louver Rotating Blade' : 'Rolling Roof Folding Panel Louver',
        code: `${prefix}-LVR-180`,
        quantity: louverCountPerUnit * qty,
        unit: 'pce',
        dimensions: `${louverLength} mm`,
        lengths: Array(louverCountPerUnit).fill(louverLength)
      }));

      // Motors
      materials.push(applyOverrides({
        category: 'motor',
        nameTr: `${config.motorBrand} RTS Bioklimatik Pivot Motor Seti`,
        nameEn: `${config.motorBrand} RTS Bioclimatic Pivot Motor Set`,
        code: `MOT-${prefix}-DRV`,
        quantity: 1 * qty,
        unit: 'pce'
      }));

      // Accessories
      const ledMeters = Math.round((2 * w + 2 * d) / 1000);
      materials.push(applyOverrides({
        category: 'accessory',
        nameTr: 'Samsung Entegre Silikonlu LED Aydınlatma Şeridi',
        nameEn: 'Samsung Integrated Silicon LED Lighting Strip',
        code: 'ACC-LED-W',
        quantity: ledMeters * qty,
        unit: 'meter',
        dimensions: `${ledMeters} m/unit`
      }));

      materials.push(applyOverrides({
        category: 'accessory',
        nameTr: `${labelPrefix} Paslanmaz Çelik Vida ve Mekanik Bağlantı Seti`,
        nameEn: `${labelPrefix} Stainless Steel Bolts & Hardware Connection Kit`,
        code: `ACC-${prefix}-KIT`,
        quantity: 1 * qty,
        unit: 'pce'
      }));
    }

  } else if (type === 'zip-blind') {
    const zipFabric = item.zipFabricType || 'screen';
    const zipBox = item.zipBoxSize || '125';
    const zipMount = item.zipMountType || 'in-jamb';
    const zipControl = item.zipControlType || 'remote';
    const tubeLen = Math.max(100, w - 30);

    // Profiles
    materials.push(applyOverrides({
      category: 'profile',
      nameTr: 'Zip Perde Rüzgar Dayanımlı Yan Ray Profili',
      nameEn: 'Zip Screen Side Guide Channel Profile',
      code: 'ZIP-GUIDE-45',
      quantity: 2 * qty,
      unit: 'pce',
      dimensions: `${h} mm (${zipMount === 'in-jamb' ? 'Aralık İçi' : 'Yüzey Üstü'})`,
      lengths: repeatForQty(Array(2).fill(h))
    }));

    materials.push(applyOverrides({
      category: 'profile',
      nameTr: `Zip Perde Üst Alüminyum Koruma Kutusu (${zipBox} mm)`,
      nameEn: `Zip Screen Head Box Aluminum Cover (${zipBox} mm)`,
      code: zipBox === '150' ? 'ZIP-BOX-150' : 'ZIP-BOX-120',
      quantity: 1 * qty,
      unit: 'pce',
      dimensions: `${w} mm`,
      lengths: repeatForQty([w])
    }));

    materials.push(applyOverrides({
      category: 'profile',
      nameTr: 'Zip Alt Baza Ağırlık Profili',
      nameEn: 'Zip Bottom Weighted Terminal Bar',
      code: 'ZIP-BAR-50',
      quantity: 1 * qty,
      unit: 'pce',
      dimensions: `${w} mm`,
      lengths: repeatForQty([w])
    }));

    materials.push(applyOverrides({
      category: 'profile',
      nameTr: 'Alüminyum Kumaş Sarım Borusu (Tüp)',
      nameEn: 'Aluminum Fabric Roller Tube',
      code: 'ZIP-TUBE-70',
      quantity: 1 * qty,
      unit: 'pce',
      dimensions: `${tubeLen} mm`,
      lengths: repeatForQty([tubeLen])
    }));

    // Fabric
    const fabricSqm = Math.round(((w * (h + 200)) / 1000000) * 100) / 100;
    const fabCode = zipFabric === 'blackout' ? 'FAB-ZIP-BLK' : zipFabric === 'transparent' ? 'FAB-ZIP-CLR' : 'FAB-FER-SOL';
    const fabNameTr =
      zipFabric === 'blackout'
        ? `${config.fabricBrand} Blackout Tam Karartma Fermuarlı Kumaş`
        : zipFabric === 'transparent'
          ? 'Şeffaf Mika (PVC) Rüzgar Dayanımlı Fermuarlı Panel'
          : `${config.fabricBrand} Screen (%5) Rüzgar Dayanımlı Fermuarlı Kumaş`;
    const fabNameEn =
      zipFabric === 'blackout'
        ? `${config.fabricBrand} Blackout Zipper Fabric`
        : zipFabric === 'transparent'
          ? 'Clear PVC Windproof Zipper Panel'
          : `${config.fabricBrand} Screen (5%) Wind-Resistant Zipper Fabric`;

    materials.push(applyOverrides({
      category: 'fabric',
      nameTr: fabNameTr,
      nameEn: fabNameEn,
      code: fabCode,
      quantity: fabricSqm * qty,
      unit: 'sqm',
      dimensions: `${w}x${h + 200} mm`
    }));

    // Motor
    materials.push(applyOverrides({
      category: 'motor',
      nameTr: `${config.motorBrand} Engel Algılamalı Akıllı Zip Motoru (${zipControl === 'smart' ? 'Akıllı Ev' : zipControl === 'switch' ? 'Butonlu' : 'Kumandalı'})`,
      nameEn: `${config.motorBrand} Smart Zip Motor (${zipControl === 'smart' ? 'Smart Home' : zipControl === 'switch' ? 'Wall Switch' : 'Remote'})`,
      code: 'MOT-SOM-ZIP',
      quantity: 1 * qty,
      unit: 'pce'
    }));

    if (zipControl === 'smart') {
      materials.push(applyOverrides({
        category: 'accessory',
        nameTr: 'Akıllı Ev / Wi-Fi Zip Perde Kontrol Modülü',
        nameEn: 'Smart Home / Wi-Fi Zip Blind Controller Module',
        code: 'ACC-ZIP-SMART',
        quantity: 1 * qty,
        unit: 'pce'
      }));
    }

    // Accessories
    const sideZipperMeters = Math.ceil((2 * h) / 1000);
    materials.push(applyOverrides({
      category: 'accessory',
      nameTr: 'Rüzgar Dirençli Kenar Fermuar ve Plastik Kılavuz Kanallar',
      nameEn: 'Windproof Side Zipper & Inner PVC Guide Set',
      code: 'ACC-ZIP-KIT',
      quantity: sideZipperMeters * qty,
      unit: 'meter',
      dimensions: `${sideZipperMeters} m/unit`
    }));

  } else if (type === 'awning') {
    // Profiles
    materials.push(applyOverrides({
      category: 'profile',
      nameTr: 'Mafsallı Tente Kare Montaj Çelik Borusu',
      nameEn: 'Folding Awning Square Mounting Steel Bar',
      code: 'AWN-TUBE-40',
      quantity: 1 * qty,
      unit: 'pce',
      dimensions: `${w} mm`,
      lengths: [w]
    }));

    materials.push(applyOverrides({
      category: 'profile',
      nameTr: 'Tente Ön Alüminyum Saçak Profil Barı',
      nameEn: 'Awning Front Alum Profile Header',
      code: 'AWN-FRONT-80',
      quantity: 1 * qty,
      unit: 'pce',
      dimensions: `${w} mm`,
      lengths: [w]
    }));

    materials.push(applyOverrides({
      category: 'profile',
      nameTr: 'Alüminyum Sarım Borusu (Kanalcıklı)',
      nameEn: 'Awning Grooved Roller Winding Tube',
      code: 'AWN-ROUT-70',
      quantity: 1 * qty,
      unit: 'pce',
      dimensions: `${w - 40} mm`,
      lengths: [w - 40]
    }));

    // Fabric
    const fabricSqm = Math.round(((w * (h + 300)) / 1000000) * 100) / 100;
    materials.push(applyOverrides({
      category: 'fabric',
      nameTr: `${config.fabricBrand} UV Korumalı Su İtici Akrilik Tente Kumaşı`,
      nameEn: `${config.fabricBrand} UV Protected Water Repellent Acrylic Awning Fabric`,
      code: 'FAB-ACR-AWN',
      quantity: fabricSqm * qty,
      unit: 'sqm',
      dimensions: `${w}x${h + 300} mm`
    }));

    // Motor
    materials.push(applyOverrides({
      category: 'motor',
      nameTr: `${config.motorBrand} Manuel Acil Redüktörlü Tente Motor Seti`,
      nameEn: `${config.motorBrand} Manual Override Emergency Awning Motor Kit`,
      code: 'MOT-SOM-AWN',
      quantity: 1 * qty,
      unit: 'pce'
    }));

    // Accessories
    materials.push(applyOverrides({
      category: 'accessory',
      nameTr: 'Alüminyum Yaylı Mafsallı Tente Kolu',
      nameEn: 'Aluminum Heavy Duty Spring Loaded Folding Arm',
      code: 'ACC-AWN-ARM',
      quantity: 2 * qty,
      unit: 'pce'
    }));

    materials.push(applyOverrides({
      category: 'accessory',
      nameTr: 'Duvar / Tavan Ağır Hizmet Tente Kurulum Braket Seti',
      nameEn: 'Wall / Ceiling Heavy Duty Installation Bracket Set',
      code: 'ACC-AWN-BRK',
      quantity: 1 * qty,
      unit: 'pce'
    }));

  } else if (type === 'guillotine') {
    const panelCount = item.guillotinePanelCount || 3;
    const isSingleGlass = item.guillotineGlassType === 'single';
    const hasCleaningTilt = !!item.guillotineCleaningTilt;
    const sashHCount = panelCount * 2;
    const sashVCount = panelCount * 2;
    const panelW = Math.max(100, w - 70);
    const vLength = Math.round(h / panelCount);

    // Profiles
    materials.push(applyOverrides({
      category: 'profile',
      nameTr: 'Giyotin Sistem Dikey Taşıyıcı Yan Ray Profili',
      nameEn: 'Guillotine Vertical Carrier Side Guide Track',
      code: 'GUI-TRACK-150',
      quantity: 2 * qty,
      unit: 'pce',
      dimensions: `${h} mm`,
      lengths: repeatForQty([h, h])
    }));

    materials.push(applyOverrides({
      category: 'profile',
      nameTr: 'Giyotin Sistem Üst Motor Kutusu Profili',
      nameEn: 'Guillotine System Top Box Engine Hood',
      code: 'GUI-BOX-180',
      quantity: 1 * qty,
      unit: 'pce',
      dimensions: `${w} mm`,
      lengths: repeatForQty([w])
    }));

    materials.push(applyOverrides({
      category: 'profile',
      nameTr: `Giyotin Cam Panel Alt/Üst Yatay Baza Profili (${panelCount} Kanat)`,
      nameEn: `Guillotine Glass Panel Top/Bottom Horizontal Sash Profile (${panelCount} Panels)`,
      code: 'GUI-SASH-H',
      quantity: sashHCount * qty,
      unit: 'pce',
      dimensions: `${panelW} mm`,
      lengths: repeatForQty(Array(sashHCount).fill(panelW))
    }));

    materials.push(applyOverrides({
      category: 'profile',
      nameTr: `Giyotin Cam Panel Yan Dikey Dikme Profili (${panelCount} Kanat)`,
      nameEn: `Guillotine Glass Panel Side Vertical Sash Profile (${panelCount} Panels)`,
      code: 'GUI-SASH-V',
      quantity: sashVCount * qty,
      unit: 'pce',
      dimensions: `${vLength} mm`,
      lengths: repeatForQty(Array(sashVCount).fill(vLength))
    }));

    // Motor
    materials.push(applyOverrides({
      category: 'motor',
      nameTr: `${config.motorBrand} Giyotin Cam Zincirli/Kayışlı Ağır Hizmet Motor Seti`,
      nameEn: `${config.motorBrand} Guillotine Heavy Duty Chain/Belt Driven Motor Set`,
      code: 'MOT-AG-GUI',
      quantity: 1 * qty,
      unit: 'pce'
    }));

    // Glass Panels
    materials.push(applyOverrides({
      category: 'accessory',
      nameTr: isSingleGlass
        ? `8mm Temperli Tek Cam Paketi (${panelCount} Panel)`
        : `Temperli Çift Katmanlı Isıcam Sinerji Cam Paketi (${panelCount} Panel)`,
      nameEn: isSingleGlass
        ? `8mm Tempered Single Glass Pack (${panelCount} Panels)`
        : `Tempered Double Glazed Energy Saving Glass Pack (${panelCount} Panels)`,
      code: isSingleGlass ? 'ACC-GUI-GLS-SGL' : 'ACC-GUI-GLS',
      quantity: panelCount * qty,
      unit: 'pce',
      dimensions: `${Math.max(80, w - 90)}x${Math.max(80, vLength - 40)} mm`
    }));

    materials.push(applyOverrides({
      category: 'accessory',
      nameTr: 'Giyotin Fitil, Toz Fırçası, Rüzgarlık ve Köşe Tapaları Kiti',
      nameEn: 'Guillotine Pile Weatherstripping, Dust Brush & End Caps Gasket Kit',
      code: 'ACC-GUI-SEAL',
      quantity: 1 * qty,
      unit: 'pce'
    }));

    // Bottom panel cleaning tilt mechanism kit
    if (hasCleaningTilt) {
      materials.push(applyOverrides({
        category: 'accessory',
        nameTr: 'En Alt Kanat Temizlik Amaçlı İçe Açılır Menteşe, Pim ve Emniyet Kilit Kiti',
        nameEn: 'Bottom Panel Cleaning Tilt-In Hinge, Pivot Pin & Safety Latch Kit',
        code: 'ACC-GUI-TILT',
        quantity: 1 * qty,
        unit: 'pce'
      }));
    }

  } else if (type === 'glass-balcony') {
    const sysType = item.balconySystemType || 'folding';
    const glsType = item.balconyGlassType || 'insulated';
    const openSide = item.balconyOpeningSide || 'left';
    const panelCount = Math.max(2, Math.min(12, item.balconyPanelCount || Math.ceil(w / 750) || 4));
    const panelW = Math.round(w / panelCount);
    const sashH = Math.max(100, h - 110);
    const sysLabelTr = sysType === 'sliding' ? 'Sürme Cam Balkon' : 'Katlanır Cam Balkon';
    const sysLabelEn = sysType === 'sliding' ? 'Sliding Glass Balcony' : 'Folding Glass Balcony';

    // Profiles
    materials.push(applyOverrides({
      category: 'profile',
      nameTr: `${sysLabelTr} Alt & Üst Taşıyıcı Ray Profili`,
      nameEn: `${sysLabelEn} Top & Bottom Track Profile`,
      code: 'BAL-RAIL-120',
      quantity: 2 * qty,
      unit: 'pce',
      dimensions: `${w} mm`,
      lengths: repeatForQty(Array(2).fill(w))
    }));

    materials.push(applyOverrides({
      category: 'profile',
      nameTr: `${sysLabelTr} Yan Kasa Bitiş Profili`,
      nameEn: `${sysLabelEn} Side Jamb Finish Profile`,
      code: 'BAL-SIDE-80',
      quantity: 2 * qty,
      unit: 'pce',
      dimensions: `${h} mm`,
      lengths: repeatForQty(Array(2).fill(h))
    }));

    materials.push(applyOverrides({
      category: 'profile',
      nameTr: 'Cam Panel Alt/Üst Yatay Alüminyum Baza Profili',
      nameEn: 'Glass Panel Bottom/Top Horizontal Base Clamping Profile',
      code: 'BAL-SASH-B',
      quantity: panelCount * 2 * qty,
      unit: 'pce',
      dimensions: `${panelW} mm`,
      lengths: repeatForQty(Array(panelCount * 2).fill(panelW))
    }));

    materials.push(applyOverrides({
      category: 'profile',
      nameTr: 'Cam Panel Kenar Dikey Kenet/Dikme Profil Seti',
      nameEn: 'Glass Panel Edge Vertical Lock/Jamb Interlocking Profile',
      code: 'BAL-SASH-V',
      quantity: panelCount * 2 * qty,
      unit: 'pce',
      dimensions: `${sashH} mm`,
      lengths: repeatForQty(Array(panelCount * 2).fill(sashH))
    }));

    // Glass units
    const glsCode = glsType === 'single-8' ? 'ACC-BAL-GLS-8' : glsType === 'single-10' ? 'ACC-BAL-GLS-10' : 'ACC-BAL-GLS';
    const glsNameTr =
      glsType === 'single-8'
        ? '8mm Temperli Tek Cam Balkon Ünitesi'
        : glsType === 'single-10'
          ? '10mm Temperli Tek Cam Balkon Ünitesi'
          : 'Temperli Isıcam Çift Katmanlı Balkon Cam Ünitesi';
    const glsNameEn =
      glsType === 'single-8'
        ? '8mm Tempered Single Balcony Glass Pane'
        : glsType === 'single-10'
          ? '10mm Tempered Single Balcony Glass Pane'
          : 'Tempered Double Glazed Balcony Glass Pane';

    materials.push(applyOverrides({
      category: 'accessory',
      nameTr: glsNameTr,
      nameEn: glsNameEn,
      code: glsCode,
      quantity: panelCount * qty,
      unit: 'pce',
      dimensions: `${Math.max(50, panelW - 20)}x${Math.max(100, h - 120)} mm`
    }));

    materials.push(applyOverrides({
      category: 'accessory',
      nameTr: sysType === 'folding'
        ? `Katlanır Cam Balkon Menteşe, Tekerlek, Kilit ve Conta Kiti (${openSide === 'center' ? 'Çift Yön' : openSide === 'right' ? 'Sağa' : 'Sola'})`
        : `Sürme Cam Balkon Çiftli Tekerlek, Kilit, Çekme Kolu ve Conta Kiti (${openSide === 'center' ? 'Çift Yön' : openSide === 'right' ? 'Sağa' : 'Sola'})`,
      nameEn: sysType === 'folding'
        ? 'Folding Balcony Hinge, Roller, Lock & Magnetic Gasket Kit'
        : 'Sliding Balcony Dual Bearing Wheels, Lock, Handle & Gasket Kit',
      code: sysType === 'folding' ? 'ACC-BAL-FOLD' : 'ACC-BAL-ACC',
      quantity: 1 * qty,
      unit: 'pce'
    }));

  } else if (type === 'retractable-glass' || (trapSol && trapSol.isValid) || (ovalSol && ovalSol.isValid)) {
    const isCustomFixedRoof = type !== 'retractable-glass';

    if (ovalSol && ovalSol.isValid) {
      const sliceCount = ovalSol.slices.length;
      if (ovalSol.mode === 'combo') {
        const mw = ovalSol.mainWidthMm;
        const md = ovalSol.depthMm;
        const bayCount = ovalSol.mainBayCount;
        const bayW = Math.round(mw / bayCount);
        const postCount = ovalSol.radiusXMm >= 1500 ? 5 : 4;

        materials.push(applyOverrides({
          category: 'profile',
          nameTr: 'Hareketli Cam Tavan Sol / Sağ Taşıyıcı Ray Profili',
          nameEn: 'Retractable Glass Roof Left / Right Carrier Rail',
          code: 'GLS-RAIL-220',
          quantity: 2 * qty,
          unit: 'pce',
          dimensions: `${md} mm`,
          lengths: repeatForQty([md, md])
        }));

        materials.push(applyOverrides({
          category: 'profile',
          nameTr: 'Arka Duvar ve Ön Taşıyıcı Çelik Takviyeli Kiriş',
          nameEn: 'Rear Wall & Front Steel-Reinforced Carrier Beam',
          code: 'GLS-BEAM-250',
          quantity: 2 * qty,
          unit: 'pce',
          dimensions: `${mw} mm`,
          lengths: repeatForQty([mw, mw])
        }));

        if (bayCount > 1) {
          materials.push(applyOverrides({
            category: 'profile',
            nameTr: `Bölme Ara Taşıyıcı Mertek Rayı (${bayCount - 1} Adet · ${bayCount} Modül)`,
            nameEn: `Intermediate Bay Rafter Rail (${bayCount - 1} Pcs · ${bayCount} Bays)`,
            code: 'GLS-RAF-180',
            quantity: (bayCount - 1) * qty,
            unit: 'pce',
            dimensions: `${md} mm`,
            lengths: repeatForQty(Array(bayCount - 1).fill(md))
          }));
        }

        materials.push(applyOverrides({
          category: 'profile',
          nameTr: `Taşıyıcı Dikme Kolon Profili (${postCount} Adet · Flanşlı)`,
          nameEn: `Structural Post Pillar Profile (${postCount} Pcs · With Flange)`,
          code: 'GLS-POST-120',
          quantity: postCount * qty,
          unit: 'pce',
          dimensions: `${h} mm`,
          lengths: repeatForQty(Array(postCount).fill(h))
        }));

        materials.push(applyOverrides({
          category: 'profile',
          nameTr: 'Ön Gizli Drenaj ve Su Tahliye Oluk Profili',
          nameEn: 'Front Concealed Gutter & Drainage Profile',
          code: 'GLS-GUT-160',
          quantity: 1 * qty,
          unit: 'pce',
          dimensions: `${mw} mm`,
          lengths: repeatForQty([mw])
        }));

        const transomCount = bayCount * sliceCount;
        const transomLen = Math.max(250, bayW - 40);
        materials.push(applyOverrides({
          category: 'profile',
          nameTr: `Teleskobik Cam Panel Kanat Baza Profili (${bayCount} Modül × ${sliceCount} Sıra)`,
          nameEn: `Telescopic Glass Panel Sash Clamping Profile (${bayCount} Bays × ${sliceCount} Tiers)`,
          code: 'GLS-SASH-100',
          quantity: transomCount * qty,
          unit: 'pce',
          dimensions: `${transomLen} mm`,
          lengths: repeatForQty(Array(transomCount).fill(transomLen))
        }));

        if (!isCustomFixedRoof) {
          materials.push(applyOverrides({
            category: 'motor',
            nameTr: `${config.motorBrand} Ağır Hizmet Teleskobik Cam Tavan Motor & Zincir Sürücü Kiti`,
            nameEn: `${config.motorBrand} Heavy Duty Retractable Glass Roof Motor & Chain Driver Kit`,
            code: 'MOT-GLS-ROOF',
            quantity: 1 * qty,
            unit: 'pce'
          }));
        }
      } else {
        // Standalone Fixed Oval Wing supports
        materials.push(applyOverrides({
          category: 'profile',
          nameTr: 'Oval Sabit Kış Bahçesi Duvar/Bağlantı Taşıyıcı Kirişi',
          nameEn: 'Standalone Oval Wing Wall/Junction Carrier Beam',
          code: 'GLS-BEAM-250',
          quantity: 1 * qty,
          unit: 'pce',
          dimensions: `${ovalSol.depthMm} mm`,
          lengths: repeatForQty([ovalSol.depthMm])
        }));

        materials.push(applyOverrides({
          category: 'profile',
          nameTr: 'Taşıyıcı Dikme Kolon Profili (Flanşlı)',
          nameEn: 'Structural Post Pillar Profile (With Base Flange)',
          code: 'GLS-POST-120',
          quantity: 2 * qty,
          unit: 'pce',
          dimensions: `${h} mm`,
          lengths: repeatForQty([h, h])
        }));

        materials.push(applyOverrides({
          category: 'profile',
          nameTr: 'Oval Yay Çevre Gizli Drenaj Oluk Profili',
          nameEn: 'Oval Arc Perimeter Concealed Gutter Profile',
          code: 'GLS-GUT-160',
          quantity: 1 * qty,
          unit: 'pce',
          dimensions: `${ovalSol.arcLengthMm} mm`,
          lengths: repeatForQty([ovalSol.arcLengthMm])
        }));
      }

      // Common Oval Wing BOM (Combo & Standalone)
      materials.push(applyOverrides({
        category: 'profile',
        nameTr: `Bükümlü Oval Çevre Taşıyıcı Kiriş Profili (R${ovalSol.radiusXMm})`,
        nameEn: `Roll-Bent Curved Perimeter Arc Beam Profile (R${ovalSol.radiusXMm})`,
        code: 'GLS-ARC-250',
        quantity: 1 * qty,
        unit: 'pce',
        dimensions: `${ovalSol.arcLengthMm} mm (${ovalSol.arcLengthM.toFixed(2)} m)`,
        lengths: repeatForQty([ovalSol.arcLengthMm])
      }));

      if (ovalSol.intermediateMullionsMm.length > 0) {
        materials.push(applyOverrides({
          category: 'profile',
          nameTr: `Oval Sabit Kısım Yatay Ara Bölme Kayıt Profili (${ovalSol.intermediateMullionsMm.length} Adet)`,
          nameEn: `Oval Wing Horizontal Divider Mullion Profile (${ovalSol.intermediateMullionsMm.length} Pcs)`,
          code: 'GLS-MUL-120',
          quantity: ovalSol.intermediateMullionsMm.length * qty,
          unit: 'pce',
          dimensions: `${ovalSol.intermediateMullionsMm.join(' / ')} mm`,
          lengths: repeatForQty(ovalSol.intermediateMullionsMm)
        }));
      }

      materials.push(applyOverrides({
        category: 'accessory',
        nameTr: `Alüminyum Profil Yarıçaplı Silindir Büküm İşçiliği (R${ovalSol.radiusXMm})`,
        nameEn: `Aluminum Profile Radius Roll-Bending & Tooling Labor (R${ovalSol.radiusXMm})`,
        code: 'ACC-BEND-ALU',
        quantity: Math.round(ovalSol.arcLengthM * qty * 100) / 100,
        unit: 'meter',
        dimensions: `${ovalSol.arcLengthM.toFixed(2)} m`
      }));

      const totalGlassPanes =
        (ovalSol.mode === 'combo' ? ovalSol.mainBayCount * sliceCount : 0) + sliceCount;
      materials.push(applyOverrides({
        category: 'accessory',
        nameTr: ovalSol.mode === 'combo'
          ? `4+4 Lamine Temperli Cam Paketi (${ovalSol.mainBayCount * sliceCount} Açılır + ${sliceCount} Oval CNC Dilim)`
          : `4+4 Lamine Temperli Oval CNC Cam Paketi (${sliceCount} Dilim)`,
        nameEn: ovalSol.mode === 'combo'
          ? `4+4 Laminated Tempered Glass Pack (${ovalSol.mainBayCount * sliceCount} Retractable + ${sliceCount} Oval CNC)`
          : `4+4 Laminated Tempered Oval CNC Glass Pack (${sliceCount} Slices)`,
        code: 'ACC-GLS-LAM',
        quantity: totalGlassPanes * qty,
        unit: 'pce',
        dimensions: `Net ${ovalSol.totalNetAreaSqm.toFixed(2)} m² | Oval Ham ${ovalSol.ovalRawGlassAreaSqm.toFixed(2)} m²`
      }));

      materials.push(applyOverrides({
        category: 'accessory',
        nameTr: `Oval CNC Kavisli Cam Kesim & Ham Plaka Fire Farkı (+%${ovalSol.ovalWasteRatioPct})`,
        nameEn: `Oval CNC Curved Glass Cutting & Raw Sheet Waste Surcharge (+${ovalSol.ovalWasteRatioPct}%)`,
        code: 'ACC-GLS-OVL',
        quantity: Math.round(ovalSol.ovalRawGlassAreaSqm * qty * 100) / 100,
        unit: 'sqm',
        dimensions: `${ovalSol.ovalRawGlassAreaSqm.toFixed(2)} m² Ham`
      }));

      materials.push(applyOverrides({
        category: 'accessory',
        nameTr: 'EPDM Kauçuk Fitil, Paslanmaz Rulman ve Oval Bağlantı Kiti',
        nameEn: 'EPDM Rubber Gaskets, Stainless Bearings & Oval Hardware Kit',
        code: 'ACC-GLS-KIT',
        quantity: 1 * qty,
        unit: 'pce'
      }));
    } else if (trapSol && trapSol.isValid) {
      const sideLengths = [trapSol.edgesMm.leftDA, trapSol.edgesMm.rightBC];
      const beamLengths = [trapSol.edgesMm.rearAB, trapSol.edgesMm.frontCD];

      materials.push(applyOverrides({
        category: 'profile',
        nameTr: 'Kış Bahçesi Sol / Sağ Yan Taşıyıcı Ray Profili',
        nameEn: 'Winter Garden Left / Right Side Carrier Rail',
        code: 'GLS-RAIL-220',
        quantity: 2 * qty,
        unit: 'pce',
        dimensions: `${trapSol.edgesMm.leftDA} / ${trapSol.edgesMm.rightBC} mm`,
        lengths: repeatForQty(sideLengths)
      }));

      materials.push(applyOverrides({
        category: 'profile',
        nameTr: 'Arka Duvar ve Ön Açılı Taşıyıcı Kiriş Profili',
        nameEn: 'Rear Wall & Angled Front Load Bearing Beam',
        code: 'GLS-BEAM-250',
        quantity: 2 * qty,
        unit: 'pce',
        dimensions: `${trapSol.edgesMm.rearAB} / ${trapSol.edgesMm.frontCD} mm`,
        lengths: repeatForQty(beamLengths)
      }));

      if (trapSol.intermediateRaftersMm.length > 0) {
        const minR = Math.min(...trapSol.intermediateRaftersMm);
        const maxR = Math.max(...trapSol.intermediateRaftersMm);
        materials.push(applyOverrides({
          category: 'profile',
          nameTr: `Kademeli Ara Mertek Tavan Taşıyıcı Profili (${trapSol.intermediateRaftersMm.length} Adet)`,
          nameEn: `Stepped Intermediate Roof Rafter Profile (${trapSol.intermediateRaftersMm.length} Pcs)`,
          code: 'GLS-RAF-180',
          quantity: trapSol.intermediateRaftersMm.length * qty,
          unit: 'pce',
          dimensions: minR === maxR ? `${minR} mm` : `${minR}..${maxR} mm`,
          lengths: repeatForQty(trapSol.intermediateRaftersMm)
        }));
      }

      materials.push(applyOverrides({
        category: 'profile',
        nameTr: 'Ağır Hizmet Taşıyıcı Dikme Kolon Profili (Flanşlı)',
        nameEn: 'Heavy Structural Post Pillar Profile (With Base Flange)',
        code: 'GLS-POST-120',
        quantity: 4 * qty,
        unit: 'pce',
        dimensions: `${h} mm`,
        lengths: repeatForQty(Array(4).fill(h))
      }));

      materials.push(applyOverrides({
        category: 'profile',
        nameTr: 'Ön Açılı Gizli Drenaj ve Su Tahliye Oluk Profili',
        nameEn: 'Angled Front Concealed Gutter & Drainage Profile',
        code: 'GLS-GUT-160',
        quantity: 1 * qty,
        unit: 'pce',
        dimensions: `${trapSol.edgesMm.frontCD} mm`,
        lengths: repeatForQty([trapSol.edgesMm.frontCD])
      }));

      const crossSashLengths = trapSol.bays.flatMap(b => [
        Math.max(250, b.rearSpanMm - 40),
        Math.max(250, b.frontSpanMm - 40),
      ]);
      materials.push(applyOverrides({
        category: 'profile',
        nameTr: 'Bölme Cam Baskı / Klemens Baza Profili',
        nameEn: 'Bay Glass Clamping & Transom Profile',
        code: 'GLS-SASH-100',
        quantity: crossSashLengths.length * qty,
        unit: 'pce',
        dimensions: `${trapSol.bayCount} Bölme`,
        lengths: repeatForQty(crossSashLengths)
      }));

      if (!isCustomFixedRoof) {
        materials.push(applyOverrides({
          category: 'motor',
          nameTr: `${config.motorBrand} Ağır Hizmet Teleskobik Cam Tavan Motor & Zincir Sürücü Kiti`,
          nameEn: `${config.motorBrand} Heavy Duty Retractable Glass Roof Motor & Chain Driver Kit`,
          code: 'MOT-GLS-ROOF',
          quantity: 1 * qty,
          unit: 'pce'
        }));
      }

      materials.push(applyOverrides({
        category: 'accessory',
        nameTr: `4+4 Lamine Temperli Çift Cam Paketi (${trapSol.bayCount} Yamuk Bölme)`,
        nameEn: `4+4 Laminated Tempered Double Glazed Glass Pack (${trapSol.bayCount} Trapezoid Bays)`,
        code: 'ACC-GLS-LAM',
        quantity: trapSol.bayCount * qty,
        unit: 'pce',
        dimensions: `Net ${trapSol.netAreaSqm.toFixed(2)} m² | Ham ${trapSol.totalRawGlassSqm.toFixed(2)} m²`
      }));

      materials.push(applyOverrides({
        category: 'accessory',
        nameTr: `Yamuk Cam Zarfı & CNC Açılı Kesim / Şablon Farkı (+%${trapSol.wasteRatioPct} Fire)`,
        nameEn: `Trapezoidal Raw Sheet Envelope & CNC Angled Cutting Surcharge (+${trapSol.wasteRatioPct}% Waste)`,
        code: 'ACC-GLS-TRP',
        quantity: Math.round(trapSol.totalRawGlassSqm * qty * 100) / 100,
        unit: 'sqm',
        dimensions: `${trapSol.totalRawGlassSqm.toFixed(2)} m² Ham`
      }));

      if (trapSol.nonRightAngleCount > 0) {
        materials.push(applyOverrides({
          category: 'accessory',
          nameTr: `Mafsallı / Açılı Köşe Bağlantı Braketi (${trapSol.anglesDeg.A}°/${trapSol.anglesDeg.B}°/${trapSol.anglesDeg.C}°/${trapSol.anglesDeg.D}°)`,
          nameEn: `Articulated Angled Corner Hinge Bracket (${trapSol.anglesDeg.A}°/${trapSol.anglesDeg.B}°/${trapSol.anglesDeg.C}°/${trapSol.anglesDeg.D}°)`,
          code: 'ACC-ANG-BRK',
          quantity: trapSol.nonRightAngleCount * qty,
          unit: 'pce'
        }));
      }

      materials.push(applyOverrides({
        category: 'accessory',
        nameTr: 'EPDM Kauçuk Fitil, Paslanmaz Rulman ve Bağlantı Kiti',
        nameEn: 'EPDM Rubber Gaskets, Stainless Bearings & Hardware Kit',
        code: 'ACC-GLS-KIT',
        quantity: 1 * qty,
        unit: 'pce'
      }));
    } else {
      // Standard rectangular Retractable Glass Roof
      materials.push(applyOverrides({
        category: 'profile',
        nameTr: 'Hareketli Cam Tavan Ağır Hizmet Ray Profili',
        nameEn: 'Retractable Glass Heavy Duty Carrier Guide Rail',
        code: 'GLS-RAIL-220',
        quantity: 2 * qty,
        unit: 'pce',
        dimensions: `${d || h} mm`,
        lengths: Array(2).fill(d || h)
      }));

      materials.push(applyOverrides({
        category: 'profile',
        nameTr: 'Ön ve Arka Ağır Yük Taşıyıcı Çelik Takviyeli Kiriş Profili',
        nameEn: 'Front & Rear Heavy Load Bearing Steel-Reinforced Beam',
        code: 'GLS-BEAM-250',
        quantity: 2 * qty,
        unit: 'pce',
        dimensions: `${w} mm`,
        lengths: Array(2).fill(w)
      }));

      materials.push(applyOverrides({
        category: 'profile',
        nameTr: 'Ağır Hizmet Taşıyıcı Dikme Kolon Profili (Flanşlı)',
        nameEn: 'Heavy Structural Post Pillar Profile (With Base Flange)',
        code: 'GLS-POST-120',
        quantity: 4 * qty,
        unit: 'pce',
        dimensions: `${h} mm`,
        lengths: Array(4).fill(h)
      }));

      materials.push(applyOverrides({
        category: 'profile',
        nameTr: 'Entegre Gizli Drenaj ve Su Tahliye Oluk Profili',
        nameEn: 'Integrated Concealed Gutter & Water Drainage Profile',
        code: 'GLS-GUT-160',
        quantity: 1 * qty,
        unit: 'pce',
        dimensions: `${w} mm`,
        lengths: [w]
      }));

      const glassModuleCount = 4;
      const sashLength = w - 120;
      materials.push(applyOverrides({
        category: 'profile',
        nameTr: 'Hareketli Cam Panel Taşıyıcı Kanat Baza Profili',
        nameEn: 'Retractable Glass Panel Sash Clamping Profile',
        code: 'GLS-SASH-100',
        quantity: glassModuleCount * 2 * qty,
        unit: 'pce',
        dimensions: `${sashLength} mm`,
        lengths: Array(glassModuleCount * 2).fill(sashLength)
      }));

      materials.push(applyOverrides({
        category: 'motor',
        nameTr: `${config.motorBrand} Ağır Hizmet Teleskobik Cam Tavan Motor & Zincir Sürücü Kiti`,
        nameEn: `${config.motorBrand} Heavy Duty Retractable Glass Roof Motor & Chain Driver Kit`,
        code: 'MOT-GLS-ROOF',
        quantity: 1 * qty,
        unit: 'pce'
      }));

      const singleGlassDepth = Math.round(((d || h) / glassModuleCount) + 80);
      materials.push(applyOverrides({
        category: 'accessory',
        nameTr: '4+4 Lamine Temperli Çift Cam Güneş Korumalı Isıcam Paketi',
        nameEn: '4+4 Laminated Tempered Double Glazed Sun Protection Glass Pack',
        code: 'ACC-GLS-LAM',
        quantity: glassModuleCount * qty,
        unit: 'pce',
        dimensions: `${w - 140}x${singleGlassDepth} mm`
      }));

      materials.push(applyOverrides({
        category: 'accessory',
        nameTr: 'EPDM Kauçuk Fitil, Triger Çekme Kayışı, Paslanmaz Rulman ve Bağlantı Kiti',
        nameEn: 'EPDM Rubber Gaskets, Timing Belt Drive, Stainless Bearings & Hardware Kit',
        code: 'ACC-GLS-KIT',
        quantity: 1 * qty,
        unit: 'pce'
      }));
    }
  }

  return materials;
};

export interface TrapezoidPriceSummary {
  netAreaSqm: number;
  rawGlassAreaSqm: number;
  wasteRatioPct: number;
  steppedRaftersMm: number[];
  maxAngleDeviationDeg: number;
  hybridMotorizedSqm?: number;
  hybridInfillSqm?: number;
}

export interface OvalPriceSummary {
  mode: 'combo' | 'standalone';
  netOvalAreaSqm: number;
  rawOvalGlassAreaSqm: number;
  wasteRatioPct: number;
  totalNetAreaSqm: number;
  arcLengthMm: number;
  sliceCount: number;
  intermediateMullionsMm: number[];
}

export const calculateShadingItemPrice = (
  item: ShadingItem,
  config: ShadingConfig
): {
  finalPrice: number;
  totalCost: number;
  materials: { name: string; code: string; qty: number; unit: string; cost: number; total: number; isWeightBased?: boolean; weight?: number; lenMeters?: number }[];
  trapezoidSummary?: TrapezoidPriceSummary;
  ovalSummary?: OvalPriceSummary;
} => {
  const singleItem = { ...item, quantity: 1 };
  const materials = getShadingItemBOM(singleItem, config);
  
  let totalCost = 0;
  const breakDown: { name: string; code: string; qty: number; unit: string; cost: number; total: number; isWeightBased?: boolean; weight?: number; lenMeters?: number }[] = [];
  
  materials.forEach(mat => {
    const code = mat.code;
    const defaultMatch = Object.entries(config.codeOverrides).find(([def, cust]) => cust === code);
    const originalCode = defaultMatch ? defaultMatch[0] : code;
    
    let unitCost = 0;
    let matTotal = 0;
    let isWeightBased = false;
    let weight = 0;
    let lenMeters = 0;

    if (config.pricingMethod === 'weight' && mat.category === 'profile') {
      isWeightBased = true;
      const defaultW = DEFAULT_PROFILE_WEIGHTS[originalCode] || DEFAULT_PROFILE_WEIGHTS[code] || 1.5;
      weight = config.profileWeights?.[code] ?? config.profileWeights?.[originalCode] ?? defaultW;
      
      if (mat.lengths && mat.lengths.length > 0) {
        const sumMm = mat.lengths.reduce((sum, l) => sum + l, 0);
        lenMeters = sumMm / 1000;
      } else if (mat.dimensions && mat.dimensions.includes('mm')) {
        const parsed = parseFloat(mat.dimensions);
        if (!isNaN(parsed)) {
          lenMeters = (parsed * mat.quantity) / 1000;
        } else {
          lenMeters = mat.quantity;
        }
      } else {
        lenMeters = mat.quantity;
      }
      
      const kgPrice = config.aluminiumKgPrice ?? 5.5;
      
      // Cost per single piece (average) = (total meters / quantity) * weight * kgPrice
      unitCost = (lenMeters / (mat.quantity || 1)) * weight * kgPrice;
      matTotal = lenMeters * weight * kgPrice;
    } else {
      unitCost =
        config.materialCosts?.[code] ??
        config.materialCosts?.[originalCode] ??
        DEFAULT_CONFIG.materialCosts?.[code] ??
        DEFAULT_CONFIG.materialCosts?.[originalCode] ??
        0;
      matTotal = mat.quantity * unitCost;
    }
    
    totalCost += matTotal;
    
    breakDown.push({
      name: mat.nameTr,
      code: mat.code,
      qty: mat.quantity,
      unit: mat.unit,
      cost: unitCost,
      total: matTotal,
      isWeightBased,
      weight,
      lenMeters
    });
  });
  
  const markup = config.markupPercentage ?? 35;
  const finalPrice = totalCost * (1 + markup / 100);

  let trapezoidSummary: TrapezoidPriceSummary | undefined;
  if (item.geometryMode === 'trapezoid' && item.trapezoidSpec) {
    const sol = solveTrapezoidGeometry(item.trapezoidSpec, item.productType);
    if (sol.isValid) {
      trapezoidSummary = {
        netAreaSqm: sol.netAreaSqm,
        rawGlassAreaSqm: sol.totalRawGlassSqm,
        wasteRatioPct: sol.wasteRatioPct,
        steppedRaftersMm: sol.allRaftersMm,
        maxAngleDeviationDeg: sol.maxAngleDeviationDeg,
        hybridMotorizedSqm: sol.hybridZone?.motorizedRect.areaSqm,
        hybridInfillSqm: sol.hybridZone?.infillAreaSqm,
      };
    }
  }
  
  let ovalSummary: OvalPriceSummary | undefined;
  if (item.geometryMode === 'oval' && item.ovalSpec) {
    const oSol = solveOvalGeometry(item.ovalSpec, item.productType);
    if (oSol.isValid) {
      ovalSummary = {
        mode: oSol.mode,
        netOvalAreaSqm: oSol.ovalNetAreaSqm,
        rawOvalGlassAreaSqm: oSol.ovalRawGlassAreaSqm,
        wasteRatioPct: oSol.ovalWasteRatioPct,
        totalNetAreaSqm: oSol.totalNetAreaSqm,
        arcLengthMm: oSol.arcLengthMm,
        sliceCount: oSol.slices.length,
        intermediateMullionsMm: oSol.intermediateMullionsMm,
      };
    }
  }
  
  return {
    finalPrice: Math.round(finalPrice),
    totalCost: Math.round(totalCost),
    materials: breakDown,
    trapezoidSummary,
    ovalSummary,
  };
};

// 1D Bin-packing cutting optimization (First-Fit Decreasing)
export const optimizeShadingCuts = (lengths: number[], barLengthMm: number, sawKerfMm: number) => {
  const sortedCuts = [...lengths].sort((a, b) => b - a);
  const bars: { cuts: number[]; remaining: number }[] = [];
  
  for (const cut of sortedCuts) {
    const cutWithKerf = cut + sawKerfMm;
    let bestBarIndex = -1;
    let minRemaining = Number.MAX_VALUE;

    // Best-fit search
    for (let i = 0; i < bars.length; i++) {
      if (bars[i].remaining >= cutWithKerf) {
        const remainingAfter = bars[i].remaining - cutWithKerf;
        if (remainingAfter < minRemaining) {
          minRemaining = remainingAfter;
          bestBarIndex = i;
        }
      }
    }

    if (bestBarIndex !== -1) {
      bars[bestBarIndex].cuts.push(cut);
      bars[bestBarIndex].remaining -= cutWithKerf;
    } else {
      bars.push({
        cuts: [cut],
        remaining: barLengthMm - cutWithKerf
      });
    }
  }
  return bars;
};

export const ShadingBOMAndOpt: React.FC<ShadingBOMAndOptProps> = ({ shadingItems, project, onUpdateProject, lang, theme, currencySymbol }) => {
  const [viewMode, setViewMode] = useState<'bom' | 'opt' | 'settings'>('bom');
  const [bomFilter, setBomFilter] = useState<'all' | 'profile' | 'fabric' | 'motor' | 'accessory'>('all');

  // Load custom configurations from local storage (merging new default SKUs safely)
  const [config, setConfig] = useState<ShadingConfig>(() => {
    const saved = localStorage.getItem('alumetric_shading_config');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return {
          ...DEFAULT_CONFIG,
          ...parsed,
          materialCosts: { ...DEFAULT_CONFIG.materialCosts, ...(parsed.materialCosts || {}) },
          profileWeights: { ...DEFAULT_PROFILE_WEIGHTS, ...(parsed.profileWeights || {}) },
        };
      } catch (e) {
        return DEFAULT_CONFIG;
      }
    }
    return DEFAULT_CONFIG;
  });

  const [localMotor, setLocalMotor] = useState(config.motorBrand);
  const [localFabric, setLocalFabric] = useState(config.fabricBrand);
  const [localBarLength, setLocalBarLength] = useState(config.barLength);
  const [localSawKerf, setLocalSawKerf] = useState(config.sawKerf);
  
  // Cost-based pricing states
  const [localEnableBomPricing, setLocalEnableBomPricing] = useState(config.enableBomPricing || false);
  const [localMarkupPercentage, setLocalMarkupPercentage] = useState(config.markupPercentage ?? 35);
  const [localPricingMethod, setLocalPricingMethod] = useState<'piece' | 'weight'>(config.pricingMethod || 'piece');
  const [localAluminiumKgPrice, setLocalAluminiumKgPrice] = useState<number>(config.aluminiumKgPrice ?? 5.5);
  const [editingCostCode, setEditingCostCode] = useState<string | null>(null);
  const [tempCostValue, setTempCostValue] = useState<string>('');
  const [editingWeightCode, setEditingWeightCode] = useState<string | null>(null);
  const [tempWeightValue, setTempWeightValue] = useState<string>('');

  // For inline mappings editing
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [tempCustomCode, setTempCustomCode] = useState('');
  const [tempCustomNameTr, setTempCustomNameTr] = useState('');
  const [tempCustomNameEn, setTempCustomNameEn] = useState('');
  const [tempCustomCost, setTempCustomCost] = useState('');
  const [settingsSubTab, setSettingsSubTab] = useState<'codes' | 'brand-matrix'>('codes');
  const [printScope, setPrintScope] = useState<'both' | 'bom' | 'opt'>('both');

  useEffect(() => {
    const resetPrintScope = () => setPrintScope('both');
    window.addEventListener('afterprint', resetPrintScope);
    return () => window.removeEventListener('afterprint', resetPrintScope);
  }, []);

  const handlePrintPdf = (scope: 'both' | 'bom' | 'opt') => {
    flushSync(() => {
      setPrintScope(scope);
    });
    window.print();
  };

  // Update form values if config changes
  useEffect(() => {
    setLocalMotor(config.motorBrand);
    setLocalFabric(config.fabricBrand);
    setLocalBarLength(config.barLength);
    setLocalSawKerf(config.sawKerf);
    setLocalEnableBomPricing(config.enableBomPricing || false);
    setLocalMarkupPercentage(config.markupPercentage ?? 35);
    setLocalPricingMethod(config.pricingMethod || 'piece');
    setLocalAluminiumKgPrice(config.aluminiumKgPrice ?? 5.5);
  }, [config]);

  const saveConfig = (newCfg: ShadingConfig) => {
    setConfig(newCfg);
    localStorage.setItem('alumetric_shading_config', JSON.stringify(newCfg));
    
    // Auto-sync pricing if enabled
    if (newCfg.enableBomPricing && project && onUpdateProject) {
      const updatedItems = (project.shadingItems || []).map(item => {
        const computed = calculateShadingItemPrice(item, newCfg);
        return { ...item, unitPrice: computed.finalPrice };
      });
      onUpdateProject({
        ...project,
        shadingItems: updatedItems
      });
    }
  };

  const handleApplyBOMPricesToProposal = () => {
    if (!project || !onUpdateProject) return;
    const updatedItems = (project.shadingItems || []).map(item => {
      const computed = calculateShadingItemPrice(item, config);
      return { ...item, unitPrice: computed.finalPrice };
    });
    onUpdateProject({
      ...project,
      shadingItems: updatedItems
    });
    alert(
      lang === 'tr' 
        ? 'Malzeme listesi maliyet hesaplamaları başarıyla teklif birim fiyatlarına aktarıldı!' 
        : 'Material list cost computations successfully applied to proposal unit prices!'
    );
  };

  const handleResetSettings = () => {
    if (confirm(lang === 'tr' ? 'Tüm malzeme kodları ve marka tanımları fabrika ayarlarına sıfırlanacaktır. Emin misiniz?' : 'All material codes and brands will be reset to defaults. Are you sure?')) {
      saveConfig(DEFAULT_CONFIG);
    }
  };

  const handleSaveGlobalParams = (e: React.FormEvent) => {
    e.preventDefault();
    const updatedMaterialCosts = { ...(config.materialCosts || {}) };
    
    // If brand is in motor costs matrix, sync default motor items
    const brandMotorCosts = (config.brandMotorCosts || DEFAULT_BRAND_MOTOR_COSTS)[localMotor];
    if (brandMotorCosts) {
      if (brandMotorCosts.PRG) updatedMaterialCosts['MOT-PRG-DRV'] = brandMotorCosts.PRG;
      if (brandMotorCosts.RRF) updatedMaterialCosts['MOT-RRF-DRV'] = brandMotorCosts.RRF;
      if (brandMotorCosts.GUI) updatedMaterialCosts['MOT-AG-GUI'] = brandMotorCosts.GUI;
      if (brandMotorCosts.ZIP) updatedMaterialCosts['MOT-SOM-ZIP'] = brandMotorCosts.ZIP;
      if (brandMotorCosts.AWN) updatedMaterialCosts['MOT-SOM-AWN'] = brandMotorCosts.AWN;
      if (brandMotorCosts.GLS) updatedMaterialCosts['MOT-GLS-ROOF'] = brandMotorCosts.GLS;
    }

    const brandFabricCost = (config.brandFabricCosts || DEFAULT_BRAND_FABRIC_COSTS)[localFabric];
    if (brandFabricCost) {
      updatedMaterialCosts['FAB-FER-SOL'] = brandFabricCost;
      updatedMaterialCosts['FAB-ACR-AWN'] = brandFabricCost;
    }

    const updated = {
      ...config,
      motorBrand: localMotor,
      fabricBrand: localFabric,
      barLength: Number(localBarLength) || 6000,
      sawKerf: Number(localSawKerf) || 5,
      enableBomPricing: localEnableBomPricing,
      markupPercentage: Number(localMarkupPercentage) ?? 35,
      pricingMethod: localPricingMethod,
      aluminiumKgPrice: localAluminiumKgPrice,
      materialCosts: updatedMaterialCosts
    };
    saveConfig(updated);
    alert(lang === 'tr' ? 'Küresel marka, ebat ve fiyatlandırma parametreleri kaydedildi!' : 'Global brand, dimension and pricing settings saved successfully!');
  };

  const handleStartEditingCode = (code: string, currentCustomCode: string, currentNameTr: string, currentNameEn: string, currentCost?: number) => {
    setEditingCode(code);
    setTempCustomCode(currentCustomCode || code);
    setTempCustomNameTr(config.nameOverridesTr[code] || currentNameTr);
    setTempCustomNameEn(config.nameOverridesEn[code] || currentNameEn);
    const cost = currentCost ?? (config.materialCosts?.[code] ?? DEFAULT_CONFIG.materialCosts?.[code] ?? 0);
    setTempCustomCost(cost.toString());
  };

  const handleSaveCodeOverride = (defaultCode: string) => {
    const updatedCodes = { ...config.codeOverrides };
    const updatedNamesTr = { ...config.nameOverridesTr };
    const updatedNamesEn = { ...config.nameOverridesEn };
    const updatedCosts = { ...(config.materialCosts || {}) };

    if (tempCustomCode.trim() !== '' && tempCustomCode !== defaultCode) {
      updatedCodes[defaultCode] = tempCustomCode.trim();
    } else {
      delete updatedCodes[defaultCode];
    }

    if (tempCustomNameTr.trim() !== '') {
      updatedNamesTr[defaultCode] = tempCustomNameTr.trim();
    } else {
      delete updatedNamesTr[defaultCode];
    }

    if (tempCustomNameEn.trim() !== '') {
      updatedNamesEn[defaultCode] = tempCustomNameEn.trim();
    } else {
      delete updatedNamesEn[defaultCode];
    }

    if (tempCustomCost.trim() !== '') {
      const parsed = parseFloat(tempCustomCost);
      if (!isNaN(parsed)) {
        updatedCosts[defaultCode] = parsed;
      }
    }

    const updated = {
      ...config,
      codeOverrides: updatedCodes,
      nameOverridesTr: updatedNamesTr,
      nameOverridesEn: updatedNamesEn,
      materialCosts: updatedCosts
    };
    saveConfig(updated);
    setEditingCode(null);
  };

  const handleStartEditingCost = (code: string, currentCost: number) => {
    setEditingCostCode(code);
    setTempCostValue(currentCost.toString());
  };

  const handleSaveCost = (defaultCode: string) => {
    const updatedCosts = { ...(config.materialCosts || {}) };
    updatedCosts[defaultCode] = parseFloat(tempCostValue) || 0;

    const updated = {
      ...config,
      materialCosts: updatedCosts
    };
    saveConfig(updated);
    setEditingCostCode(null);
  };

  const handleStartEditingWeight = (code: string, currentWeight: number) => {
    setEditingWeightCode(code);
    setTempWeightValue(currentWeight.toString());
  };

  const handleSaveWeight = (defaultCode: string) => {
    const updatedWeights = { ...(config.profileWeights || {}) };
    updatedWeights[defaultCode] = parseFloat(tempWeightValue) || 0;

    const updated = {
      ...config,
      profileWeights: updatedWeights
    };
    saveConfig(updated);
    setEditingWeightCode(null);
  };

  const dict = useMemo(() => ({
    tr: {
      bomTitle: 'Malzeme Listesi (BOM)',
      optTitle: 'Profil Kesim Planı',
      settingsTitle: 'Malzeme & Kod Ayarları',
      noItems: 'Henüz eklenmiş gölgelendirme teklifiniz bulunmamaktadır. Lütfen 3D Tasarımcı ekranından sistem tasarlayıp ekleyin.',
      filterAll: 'Tüm Malzemeler',
      filterProfile: 'Alüminyum Profiller',
      filterFabric: 'Örtü ve Kumaşlar',
      filterMotor: 'Motor ve Otomasyon',
      filterAccessory: 'Aksesuarlar & Camlar',
      systemDetails: 'Sistem Bazlı Malzemeler',
      aggregatedSummary: 'Proje Geneli Malzeme Metrajı',
      itemCode: 'Malzeme Kodu',
      itemName: 'Açıklama',
      itemQty: 'Miktar',
      itemUnit: 'Birim',
      itemDim: 'Ölçüler / Kesim',
      efficiency: 'Kullanım Oranı',
      waste: 'Fire Oranı',
      barsUsed: 'Gereken Profil (Boy)',
      totalCuts: 'Toplam Kesim Sayısı',
      barLength: 'Standart Profil Boyu',
      bladeKerf: 'Testere Kalınlığı (Fire)',
      barNo: 'Profil Boyu',
      remaining: 'Kalan Artık',
      exportCSV: 'Excel/CSV Olarak İndir',
      exportCombinedPdf: 'Malzeme + Kesim PDF',
      exportBomPdf: 'Malzeme Listesi PDF',
      exportOptPdf: 'Kesim Planı PDF',
      successMessage: 'Malzeme optimizasyon raporu başarıyla güncellendi.',
      profilAnalysis: 'Alüminyum Kesim Optimizasyon Analizi',
      globalSettingsLabel: 'Küresel Marka ve Boyut Ayarları',
      motorBrandLabel: 'Varsayılan Motor Markası',
      fabricBrandLabel: 'Varsayılan Kumaş/Tente Markası',
      stockBarLengthLabel: 'Standart Stok Profil Boyu (mm)',
      sawBladeKerfLabel: 'Testere Bıçağı Kalınlığı (mm)',
      customCodeMappings: 'Malzeme Kodları ve Fiyat Listesi',
      customCodeDesc: 'Aşağıdaki tabloda Alumetric tarafında otomatik üretilen malzemelerin varsayılan kodlarını, açıklamalarını ve birim alış maliyetlerini kendi ERP sisteminize göre özelleştirebilirsiniz.',
      originalCode: 'Sistem Kodu',
      customCode: 'Sizin Kodunuz (SKU)',
      customNameTr: 'Özel Türkçe İsim',
      customNameEn: 'Özel İngilizce İsim',
      unitCostLabel: 'Birim Fiyat ($)',
      brandMatrixTab: '⚡ Motor & Kumaş Marka Matrisi',
      codeListTab: '📋 Malzeme Kod & Fiyat Listesi',
      actions: 'İşlem',
      edit: 'Düzenle',
      save: 'Kaydet',
      cancel: 'İptal',
      resetDefaults: 'Ayarları Sıfırla'
    },
    en: {
      bomTitle: 'Material List (BOM)',
      optTitle: 'Cutting Optimization',
      settingsTitle: 'Material & Code Settings',
      noItems: 'No active shading systems found. Please design and add shading items using the 3D Designer.',
      filterAll: 'All Materials',
      filterProfile: 'Aluminum Profiles',
      filterFabric: 'Fabrics & Screens',
      filterMotor: 'Motors & Automation',
      filterAccessory: 'Accessories & Glass',
      systemDetails: 'System-Based Itemization',
      aggregatedSummary: 'Project Aggregated Bill',
      itemCode: 'Material Code',
      itemName: 'Description',
      itemQty: 'Quantity',
      itemUnit: 'Unit',
      itemDim: 'Dimensions / Cut',
      efficiency: 'Efficiency',
      waste: 'Waste',
      barsUsed: 'Required Bars (qty)',
      totalCuts: 'Total Cut Count',
      barLength: 'Stock Bar Length',
      bladeKerf: 'Saw Blade Kerf',
      barNo: 'Stock Bar',
      remaining: 'Remaining Leftover',
      exportCSV: 'Export as Excel/CSV',
      exportCombinedPdf: 'BOM + Cutting Plan PDF',
      exportBomPdf: 'Material List PDF',
      exportOptPdf: 'Cutting Plan PDF',
      successMessage: 'Material optimization report updated successfully.',
      profilAnalysis: 'Aluminum Profile Cutting Stock Optimization',
      globalSettingsLabel: 'Global Brand and Dimensions Setup',
      motorBrandLabel: 'Default Motor Brand',
      fabricBrandLabel: 'Default Screen/Fabric Brand',
      stockBarLengthLabel: 'Stock Profile Length (mm)',
      sawBladeKerfLabel: 'Saw Blade Kerf/Thickness (mm)',
      customCodeMappings: 'Material SKU & Price Library',
      customCodeDesc: 'Customize the default Alumetric material codes, descriptions, and default unit costs in the table below to match your internal ERP or supplier price lists.',
      originalCode: 'System Code',
      customCode: 'Your Code (SKU)',
      customNameTr: 'Custom Name (TR)',
      customNameEn: 'Custom Name (EN)',
      unitCostLabel: 'Unit Cost ($)',
      brandMatrixTab: '⚡ Motor & Fabric Brand Matrix',
      codeListTab: '📋 Material Codes & Prices',
      actions: 'Actions',
      edit: 'Edit',
      save: 'Save',
      cancel: 'Cancel',
      resetDefaults: 'Reset to Defaults'
    }
  }), []);

  const tLocal = (key: keyof typeof dict['en']) => {
    return dict[lang === 'tr' ? 'tr' : 'en'][key];
  };

  // 1. Generate individual BOM lists using customized config
  const systemBOMs = useMemo(() => {
    return shadingItems.map(item => ({
      item,
      bom: getShadingItemBOM(item, config)
    }));
  }, [shadingItems, config]);

  // Project-wide Material Cost and Suggested Pricing calculations
  const pricingSummary = useMemo(() => {
    let totalMaterialCost = 0;
    let totalProposalPrice = 0;
    
    shadingItems.forEach(item => {
      const result = calculateShadingItemPrice(item, config);
      totalMaterialCost += result.totalCost * (item.quantity || 1);
      totalProposalPrice += (item.unitPrice || 0) * (item.quantity || 1);
    });

    const suggestedProposalPrice = totalMaterialCost * (1 + (config.markupPercentage ?? 35) / 100);
    
    return {
      totalMaterialCost,
      totalProposalPrice,
      suggestedProposalPrice
    };
  }, [shadingItems, config]);

  // 2. Aggregate BOM across all systems for summary
  const aggregatedBOM = useMemo(() => {
    const map: Record<string, ShadingMaterial & { isProfileWithLengths: boolean; originalCode: string }> = {};
    
    systemBOMs.forEach(({ bom }) => {
      bom.forEach(mat => {
        // Find original code mapping if overridden
        let originalCode = mat.code;
        // Search default list to find matching default code if current code is custom
        const defaultMatch = Object.entries(config.codeOverrides).find(([def, cust]) => cust === mat.code);
        if (defaultMatch) {
          originalCode = defaultMatch[0];
        }

        const key = mat.code;
        if (!map[key]) {
          map[key] = {
            ...mat,
            originalCode,
            lengths: mat.lengths ? [...mat.lengths] : undefined,
            isProfileWithLengths: !!mat.lengths
          };
        } else {
          map[key].quantity += mat.quantity;
          if (mat.lengths && map[key].lengths) {
            map[key].lengths = [...(map[key].lengths || []), ...(mat.lengths || [])];
          }
        }
      });
    });

    return Object.values(map);
  }, [systemBOMs, config]);

  // 3. Cutting Stock Optimization using customized length & kerf
  const optimizationResults = useMemo(() => {
    const results: {
      profileCode: string;
      nameTr: string;
      nameEn: string;
      totalCuts: number;
      bars: { cuts: number[]; remaining: number }[];
      totalBars: number;
      efficiency: number;
      waste: number;
      totalUsedLengthMm: number;
    }[] = [];

    aggregatedBOM.forEach(mat => {
      if (mat.category === 'profile' && mat.lengths && mat.lengths.length > 0) {
        const rawCuts = mat.lengths; 
        const optimizedBars = optimizeShadingCuts(rawCuts, config.barLength, config.sawKerf);
        
        const totalUsed = optimizedBars.reduce((sum, bar) => sum + (config.barLength - bar.remaining), 0);
        const totalCapacity = optimizedBars.length * config.barLength;
        const efficiency = totalCapacity > 0 ? (totalUsed / totalCapacity) * 100 : 0;

        results.push({
          profileCode: mat.code,
          nameTr: mat.nameTr,
          nameEn: mat.nameEn,
          totalCuts: rawCuts.length,
          bars: optimizedBars,
          totalBars: optimizedBars.length,
          efficiency,
          waste: 100 - efficiency,
          totalUsedLengthMm: totalUsed
        });
      }
    });

    return results;
  }, [aggregatedBOM, config.barLength, config.sawKerf]);

  if (shadingItems.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center max-w-xl mx-auto space-y-4 shadow-xl">
        <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mx-auto border border-indigo-500/10">
          <Info size={22} />
        </div>
        <h4 className="text-white font-bold text-sm uppercase tracking-wider">{lang === 'tr' ? 'Gölgelendirme Kalemleri Boş' : 'No Shading Positions'}</h4>
        <p className="text-xs text-slate-400 leading-relaxed font-semibold">
          {tLocal('noItems')}
        </p>
      </div>
    );
  }

  // Download BOM CSV
  const handleExportCSV = () => {
    let csv = '\uFEFF'; // UTF-8 BOM
    csv += `${lang === 'tr' ? 'Malzeme Kodu,Malzeme Kategorisi,Açıklama,Miktar,Birim,Ölçü' : 'Code,Category,Description,Quantity,Unit,Dimension'}\n`;
    
    aggregatedBOM.forEach(item => {
      const desc = lang === 'tr' ? item.nameTr : item.nameEn;
      csv += `"${item.code}","${item.category.toUpperCase()}","${desc}",${item.quantity},"${item.unit}","${item.dimensions || '-'}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Alumetric_Shading_BOM_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const filteredAggregatedBOM = aggregatedBOM.filter(item => bomFilter === 'all' || item.category === bomFilter);

  // Helper to compile all distinct default material codes for setting mapping editor
  const allDefaultMaterialsInProject = (() => {
    const defaultBOM = shadingItems.flatMap(item => {
      // Create BOM using DEFAULT config to extract clean default keys
      return getShadingItemBOM(item, DEFAULT_CONFIG);
    });

    const uniqueMap: Record<string, ShadingMaterial> = {};
    defaultBOM.forEach(mat => {
      if (!uniqueMap[mat.code]) {
        uniqueMap[mat.code] = mat;
      }
    });
    return Object.values(uniqueMap);
  })();

  const isMotorCustom = !PREDEFINED_MOTORS.includes(localMotor);
  const isFabricCustom = !PREDEFINED_FABRICS.includes(localFabric);

  const showBomOnScreen = viewMode === 'bom';
  const showBomInPrint = printScope === 'both' || printScope === 'bom';
  const showOptOnScreen = viewMode === 'opt';
  const showOptInPrint = printScope === 'both' || printScope === 'opt';
  const totalStockBarsRequired = optimizationResults.reduce((sum, opt) => sum + opt.totalBars, 0);

  return (
    <div className="space-y-8 animate-in fade-in duration-300 font-sans print:bg-white print:text-black print:space-y-5">

      {/* Dedicated A4 Print Header (only visible in PDF/Print output) */}
      <div className="hidden print:block bg-white text-slate-900 border-b-2 border-slate-900 pb-4 mb-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[10px] font-black uppercase tracking-widest text-indigo-700">
              ALUMETRIC · {lang === 'tr' ? 'GÖLGELENDİRME ÜRETİM & KESİM RAPORU' : 'SHADING PRODUCTION & CUTTING REPORT'}
            </div>
            <h1 className="text-xl font-black text-slate-950 uppercase tracking-tight mt-0.5">
              {printScope === 'both'
                ? (lang === 'tr' ? 'Malzeme Listesi (BOM) & Profil Kesim Planı' : 'Bill of Materials (BOM) & Profile Cutting Plan')
                : printScope === 'bom'
                  ? tLocal('bomTitle')
                  : tLocal('optTitle')}
            </h1>
            {project && (
              <div className="text-xs font-bold text-slate-700 mt-1">
                {project.name}
                {project.client ? ` · ${project.client}` : ''}
                {project.projectNumber ? ` (${project.projectNumber})` : ''}
              </div>
            )}
          </div>
          <div className="text-right text-[11px] font-mono text-slate-700 shrink-0">
            <div className="font-bold text-slate-900">
              {lang === 'tr' ? 'Tarih:' : 'Date:'} {new Date().toLocaleDateString(lang === 'tr' ? 'tr-TR' : 'en-US')}
            </div>
            <div>{lang === 'tr' ? 'Motor:' : 'Motor:'} <strong>{config.motorBrand}</strong></div>
            <div>{lang === 'tr' ? 'Kumaş:' : 'Fabric:'} <strong>{config.fabricBrand}</strong></div>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-3 mt-3 pt-3 border-t border-slate-200 text-[11px] font-mono">
          <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
            <span className="block text-[9px] uppercase font-sans font-bold text-slate-500">
              {lang === 'tr' ? 'Sistem / Poz Sayısı' : 'Shading Positions'}
            </span>
            <span className="font-black text-slate-900">{shadingItems.length} {lang === 'tr' ? 'Poz' : 'Pos'}</span>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
            <span className="block text-[9px] uppercase font-sans font-bold text-slate-500">
              {lang === 'tr' ? 'Stok Profil / Testere' : 'Stock Bar / Kerf'}
            </span>
            <span className="font-black text-slate-900">{config.barLength} mm / {config.sawKerf} mm</span>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
            <span className="block text-[9px] uppercase font-sans font-bold text-slate-500">
              {lang === 'tr' ? 'Gereken Toplam Boy' : 'Total Stock Bars'}
            </span>
            <span className="font-black text-indigo-700">{totalStockBarsRequired} {lang === 'tr' ? 'Boy' : 'Bars'}</span>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
            <span className="block text-[9px] uppercase font-sans font-bold text-slate-500">
              {lang === 'tr' ? 'Toplam Malzeme Maliyeti' : 'Total Material Cost'}
            </span>
            <span className="font-black text-emerald-700">
              {pricingSummary.totalMaterialCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {currencySymbol}
            </span>
          </div>
        </div>
      </div>

      {/* Tab Selector & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/5 pb-4 print:hidden">
        <div className="flex bg-slate-950 p-1 rounded-2xl border border-white/5 shadow-inner">
          <button
            onClick={() => setViewMode('bom')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-200 ${viewMode === 'bom' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-200'}`}
          >
            <FileText size={15} />
            <span>{tLocal('bomTitle')}</span>
          </button>
          <button
            onClick={() => setViewMode('opt')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-200 ${viewMode === 'opt' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-200'}`}
          >
            <Scissors size={15} />
            <span>{tLocal('optTitle')}</span>
          </button>
          <button
            onClick={() => setViewMode('settings')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-200 ${viewMode === 'settings' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-200'}`}
          >
            <Settings size={15} />
            <span>{tLocal('settingsTitle')}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {viewMode === 'bom' && (
            <>
              <button
                type="button"
                onClick={handleExportCSV}
                className="bg-slate-900 hover:bg-slate-800 border border-white/5 hover:border-slate-850 text-slate-200 hover:text-white px-3.5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all shadow-md"
              >
                <Download size={14} />
                <span>{tLocal('exportCSV')}</span>
              </button>
              <button
                type="button"
                onClick={() => handlePrintPdf('bom')}
                className="bg-slate-900 hover:bg-slate-800 border border-white/5 hover:border-slate-700 text-slate-200 hover:text-white px-3.5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all shadow-md"
              >
                <Printer size={14} />
                <span>{tLocal('exportBomPdf')}</span>
              </button>
            </>
          )}
          {viewMode === 'opt' && (
            <button
              type="button"
              onClick={() => handlePrintPdf('opt')}
              className="bg-slate-900 hover:bg-slate-800 border border-white/5 hover:border-slate-700 text-slate-200 hover:text-white px-3.5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all shadow-md"
            >
              <Printer size={14} />
              <span>{tLocal('exportOptPdf')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => handlePrintPdf('both')}
            className="bg-sky-500 hover:bg-sky-400 text-white px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all shadow-lg shadow-sky-500/20 cursor-pointer"
          >
            <Printer size={14} />
            <span>{tLocal('exportCombinedPdf')}</span>
          </button>
          <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded-xl flex items-center gap-1.5">
            <CheckCircle size={12} />
            <span>{tLocal('successMessage')}</span>
          </div>
        </div>
      </div>

      {/* VIEW 1: BILL OF MATERIALS */}
      <div className={`${showBomOnScreen ? 'space-y-8' : showBomInPrint ? 'hidden print:block space-y-6' : 'hidden'} ${!showBomInPrint ? 'print:hidden' : ''}`}>
          
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              onClick={() => setBomFilter('all')}
              className={`px-4 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider border transition-all ${bomFilter === 'all' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' : 'bg-slate-900 border-white/5 text-slate-400 hover:text-slate-200'}`}
            >
              <Layers className="inline mr-1" size={13} />
              {tLocal('filterAll')}
            </button>
            <button
              onClick={() => setBomFilter('profile')}
              className={`px-4 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider border transition-all ${bomFilter === 'profile' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' : 'bg-slate-900 border-white/5 text-slate-400 hover:text-slate-200'}`}
            >
              <Package className="inline mr-1" size={13} />
              {tLocal('filterProfile')}
            </button>
            <button
              onClick={() => setBomFilter('fabric')}
              className={`px-4 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider border transition-all ${bomFilter === 'fabric' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' : 'bg-slate-900 border-white/5 text-slate-400 hover:text-slate-200'}`}
            >
              <Layers className="inline mr-1" size={13} />
              {tLocal('filterFabric')}
            </button>
            <button
              onClick={() => setBomFilter('motor')}
              className={`px-4 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider border transition-all ${bomFilter === 'motor' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' : 'bg-slate-900 border-white/5 text-slate-400 hover:text-slate-200'}`}
            >
              <Cpu className="inline mr-1" size={13} />
              {tLocal('filterMotor')}
            </button>
            <button
              onClick={() => setBomFilter('accessory')}
              className={`px-4 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider border transition-all ${bomFilter === 'accessory' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' : 'bg-slate-900 border-white/5 text-slate-400 hover:text-slate-200'}`}
            >
              <Wrench className="inline mr-1" size={13} />
              {tLocal('filterAccessory')}
            </button>
          </div>

          {/* Malzeme Maliyeti & Teklif Fiyatlandırma Yönetim Paneli */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-6 print:hidden">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-indigo-500/10 rounded-2xl text-indigo-400 shrink-0">
                  <TrendingUp size={20} />
                </div>
                <div>
                  <h3 className="font-black text-base text-slate-100 uppercase tracking-tight">
                    {lang === 'tr' ? 'Malzeme Esaslı Teklif Fiyatlandırması' : 'Material-Based Proposal Pricing'}
                  </h3>
                  <p className="text-[11px] text-slate-400 font-medium">
                    {lang === 'tr' 
                      ? 'Gölgelendirme sistemlerinin birim fiyatlarını, aşağıdaki gerçek malzeme metrajı ve maliyet kütüphanesine göre hesaplayın.' 
                      : 'Calculate shading system prices based on the actual material takeoff and cost library below.'}
                  </p>
                </div>
              </div>

              {project && onUpdateProject && (
                <button
                  onClick={handleApplyBOMPricesToProposal}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs uppercase tracking-wider px-5 py-3 rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-indigo-600/10 shrink-0 hover:scale-[1.02] active:scale-[0.98]"
                >
                  <RefreshCw size={14} />
                  <span>{lang === 'tr' ? 'Hesaplanan Fiyatları Teklife Uygula' : 'Apply Computed Prices to Proposal'}</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-6 bg-slate-950/40 p-4 rounded-2xl border border-white/5">
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">
                  {lang === 'tr' ? 'Profil Fiyatlandırma Yöntemi' : 'Profile Pricing Method'}
                </span>
                <div className="flex bg-slate-950 p-1 rounded-xl border border-white/5">
                  <button
                    onClick={() => {
                      const updated = { ...config, pricingMethod: 'piece' as const };
                      saveConfig(updated);
                      setLocalPricingMethod('piece');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      localPricingMethod === 'piece' 
                        ? 'bg-indigo-600 text-white shadow' 
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {lang === 'tr' ? 'Parça / Adet Başı' : 'Per Piece'}
                  </button>
                  <button
                    onClick={() => {
                      const updated = { ...config, pricingMethod: 'weight' as const };
                      saveConfig(updated);
                      setLocalPricingMethod('weight');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      localPricingMethod === 'weight' 
                        ? 'bg-indigo-600 text-white shadow' 
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {lang === 'tr' ? 'Kilo Fiyatı + Metre Ağırlığı' : 'Kg Price + Meter Weight'}
                  </button>
                </div>
              </div>

              {localPricingMethod === 'weight' && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">
                    {lang === 'tr' ? 'Alüminyum Kilo Fiyatı' : 'Aluminum Kg Price'}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="any"
                      value={localAluminiumKgPrice}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value) || 0;
                        setLocalAluminiumKgPrice(val);
                        const updated = { ...config, aluminiumKgPrice: val };
                        saveConfig(updated);
                      }}
                      className="w-24 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs font-mono font-bold text-white focus:outline-none focus:border-indigo-500"
                    />
                    <span className="text-xs font-bold text-slate-400">{currencySymbol} / kg</span>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Card 1: Toplam Malzeme Maliyeti */}
              <div className="bg-slate-950/80 rounded-2xl p-4.5 border border-white/5 shadow-inner flex flex-col justify-between">
                <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block mb-2">
                  {lang === 'tr' ? 'Toplam Malzeme Maliyeti' : 'Total Material Cost'}
                </span>
                <div>
                  <span className="text-2xl font-black text-slate-100">
                    {pricingSummary.totalMaterialCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  <span className="text-sm font-bold text-slate-400 ml-1.5">{currencySymbol}</span>
                </div>
                <span className="text-[9px] text-slate-500 font-mono mt-2 block font-medium">
                  {lang === 'tr' ? 'Projeye ait tüm malzemelerin ham maliyeti' : 'Raw sum of all items in bill of materials'}
                </span>
              </div>

              {/* Card 2: Kar Marjı Oranı */}
              <div className="bg-slate-950/80 rounded-2xl p-4.5 border border-white/5 shadow-inner flex flex-col justify-between">
                <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block mb-2">
                  {lang === 'tr' ? 'Kar Marjı Oranı (%)' : 'Markup Profit Margin (%)'}
                </span>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min="0"
                    max="200"
                    step="5"
                    value={localMarkupPercentage}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setLocalMarkupPercentage(val);
                      const updated = {
                        ...config,
                        markupPercentage: val
                      };
                      saveConfig(updated);
                    }}
                    className="w-full accent-indigo-500 h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer"
                  />
                  <span className="text-lg font-black text-indigo-400 shrink-0 min-w-[45px] text-right">
                    %{localMarkupPercentage}
                  </span>
                </div>
                <span className="text-[9px] text-slate-500 font-mono mt-2 block font-medium">
                  {lang === 'tr' ? 'Maliyetin üzerine eklenecek kar oranı' : 'Profit rate added on top of the cost'}
                </span>
              </div>

              {/* Card 3: Önerilen Fiyat */}
              <div className="bg-slate-950/80 rounded-2xl p-4.5 border border-white/5 shadow-inner flex flex-col justify-between">
                <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block mb-2">
                  {lang === 'tr' ? 'Önerilen Satış Tutarı' : 'Suggested Selling Total'}
                </span>
                <div>
                  <span className="text-2xl font-black text-indigo-400">
                    {pricingSummary.suggestedProposalPrice.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </span>
                  <span className="text-sm font-bold text-indigo-400 ml-1.5">{currencySymbol}</span>
                </div>
                <span className="text-[9px] text-slate-500 font-mono mt-2 block font-medium">
                  {lang === 'tr' ? `Maliyet + %${localMarkupPercentage} Kar Marjı` : `Cost + ${localMarkupPercentage}% Margin`}
                </span>
              </div>

              {/* Card 4: Mevcut Teklif Durumu */}
              <div className="bg-slate-950/80 rounded-2xl p-4.5 border border-white/5 shadow-inner flex flex-col justify-between">
                <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block mb-2">
                  {lang === 'tr' ? 'Mevcut Teklif Tutarı' : 'Current Proposal Price'}
                </span>
                <div>
                  <span className="text-2xl font-black text-slate-100">
                    {pricingSummary.totalProposalPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  <span className="text-sm font-bold text-slate-400 ml-1.5">{currencySymbol}</span>
                </div>
                <div className="mt-2 flex items-center gap-1.5">
                  {Math.abs(pricingSummary.totalProposalPrice - pricingSummary.suggestedProposalPrice) < 5 ? (
                    <span className="text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                      {lang === 'tr' ? 'Eşitlendi ✓' : 'Synced ✓'}
                    </span>
                  ) : (
                    <span className="text-[9px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                      {lang === 'tr' ? 'Fark Var ⚠' : 'Difference ⚠'}
                    </span>
                  )}
                  <span className="text-[9px] text-slate-500 font-semibold font-mono">
                    {lang === 'tr' ? 'Teklifte kayıtlı fiyat' : 'Saved in active quote'}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-indigo-500/5 border border-indigo-500/10 rounded-2xl p-4 flex items-start gap-3">
              <span className="text-base shrink-0">💡</span>
              <p className="text-[11px] text-slate-400 font-semibold leading-relaxed">
                {lang === 'tr' 
                  ? 'Malzemelerin birim maliyetlerini (Birim Maliyet sütunu), aşağıdaki parça tablosundaki kalemlerin sağında bulunan düzenleme simgelerine tıklayarak anında güncelleyebilirsiniz. Değişiklikler anında yukarıdaki hesaplamaya yansır.' 
                  : 'You can instantly modify the unit cost of any item in the material list below by clicking its edit icon. The calculations and suggestions above will adapt instantly.'}
              </p>
            </div>
          </div>

          {/* Aggregated Project BOM */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl avoid-break print:bg-white print:border-slate-200">
            <div className="bg-slate-950 p-6 border-b border-slate-800 flex justify-between items-center print:bg-slate-50 print:border-slate-200">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-indigo-500/10 rounded-xl text-indigo-400">
                  <LayoutGrid size={18} />
                </div>
                <div>
                  <h3 className="font-black text-sm text-white print:text-black uppercase tracking-widest">{tLocal('aggregatedSummary')}</h3>
                  <p className="text-[10px] text-slate-500 mt-0.5 font-semibold uppercase tracking-wider">
                    {lang === 'tr' ? 'Tüm aktif gölgelendirme ünitelerinin parça listesi (Özel kodlar dahildir)' : 'Total itemization across all configured shading items (Includes custom SKUs)'}
                  </p>
                </div>
              </div>
            </div>

            <table className="w-full text-sm text-left border-collapse">
              <thead className="text-[10px] text-slate-400 uppercase bg-slate-950 border-b border-slate-800 print:bg-slate-100 print:text-slate-700 print:border-slate-300">
                <tr>
                  <th className="px-6 py-3.5 font-black tracking-widest">{tLocal('itemCode')}</th>
                  <th className="px-6 py-3.5 font-black tracking-widest">{tLocal('itemName')}</th>
                  <th className="px-6 py-3.5 text-right font-black tracking-widest">{tLocal('itemQty')}</th>
                  <th className="px-6 py-3.5 text-center font-black tracking-widest">{tLocal('itemUnit')}</th>
                  <th className="px-6 py-3.5 text-right font-black tracking-widest">{tLocal('itemDim')}</th>
                  <th className="px-6 py-3.5 text-right font-black tracking-widest">{lang === 'tr' ? 'Birim Maliyet' : 'Unit Cost'}</th>
                  <th className="px-6 py-3.5 text-right font-black tracking-widest">{lang === 'tr' ? 'Toplam Tutar' : 'Total Cost'}</th>
                  <th className="px-6 py-3.5 text-center font-black tracking-widest print:hidden">{tLocal('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 print:divide-slate-200">
                {filteredAggregatedBOM.map((item, idx) => {
                  let categoryColor = 'bg-slate-950 border-white/5 text-slate-400';
                  if (item.category === 'profile') categoryColor = 'bg-sky-500/10 text-sky-400 border-sky-500/10';
                  else if (item.category === 'fabric') categoryColor = 'bg-amber-500/10 text-amber-400 border-amber-500/10';
                  else if (item.category === 'motor') categoryColor = 'bg-fuchsia-500/10 text-fuchsia-400 border-fuchsia-500/10';
                  else if (item.category === 'accessory') categoryColor = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/10';

                  const defaultCodeOfThisItem = item.originalCode || item.code;
                  const isBeingEdited = editingCode === defaultCodeOfThisItem;
                  
                  let unitCost = 0;
                  let totalCostOfItem = 0;
                  let isWeightBased = false;
                  let weightVal = 0;
                  let lenMeters = 0;

                  if (config.pricingMethod === 'weight' && item.category === 'profile') {
                    isWeightBased = true;
                    const defaultW = DEFAULT_PROFILE_WEIGHTS[defaultCodeOfThisItem] || DEFAULT_PROFILE_WEIGHTS[item.code] || 1.5;
                    weightVal = config.profileWeights?.[item.code] ?? config.profileWeights?.[defaultCodeOfThisItem] ?? defaultW;
                    
                    if (item.lengths && item.lengths.length > 0) {
                      const sumMm = item.lengths.reduce((sum, l) => sum + l, 0);
                      lenMeters = sumMm / 1000;
                    } else if (item.dimensions && item.dimensions.includes('mm')) {
                      const parsed = parseFloat(item.dimensions);
                      if (!isNaN(parsed)) {
                        lenMeters = (parsed * item.quantity) / 1000;
                      } else {
                        lenMeters = item.quantity;
                      }
                    } else {
                      lenMeters = item.quantity;
                    }
                    
                    const kgPrice = config.aluminiumKgPrice ?? 5.5;
                    unitCost = (lenMeters / (item.quantity || 1)) * weightVal * kgPrice;
                    totalCostOfItem = lenMeters * weightVal * kgPrice;
                  } else {
                    unitCost =
                      config.materialCosts?.[item.code] ??
                      config.materialCosts?.[defaultCodeOfThisItem] ??
                      DEFAULT_CONFIG.materialCosts?.[item.code] ??
                      DEFAULT_CONFIG.materialCosts?.[defaultCodeOfThisItem] ??
                      0;
                    totalCostOfItem = item.quantity * unitCost;
                  }

                  const isEditingCost = editingCostCode === defaultCodeOfThisItem;
                  const isEditingWeight = editingWeightCode === defaultCodeOfThisItem;

                  return (
                    <tr key={idx} className="hover:bg-slate-850/40 transition-colors">
                      <td className="px-6 py-4 font-mono text-xs font-bold">
                        {isBeingEdited ? (
                          <input
                            type="text"
                            value={tempCustomCode}
                            onChange={(e) => setTempCustomCode(e.target.value)}
                            placeholder={defaultCodeOfThisItem}
                            className="bg-slate-950 border border-indigo-500/30 text-white rounded px-2 py-1 font-mono text-xs w-full focus:outline-none focus:border-indigo-500"
                          />
                        ) : (
                          <div className="flex flex-col gap-1">
                            <span className={`px-2.5 py-1 rounded-lg border text-center print:bg-slate-100 print:text-slate-900 print:border-slate-300 ${categoryColor}`}>
                              {item.code}
                            </span>
                            {item.code !== defaultCodeOfThisItem && (
                              <span className="text-[9px] text-slate-500 font-normal italic text-center print:text-slate-600">
                                {lang === 'tr' ? 'Asıl:' : 'Orig:'} {defaultCodeOfThisItem}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {isBeingEdited ? (
                          <div className="space-y-1">
                            <input
                              type="text"
                              value={tempCustomNameTr}
                              onChange={(e) => setTempCustomNameTr(e.target.value)}
                              placeholder="Türkçe Açıklama"
                              className="bg-slate-950 border border-indigo-500/30 text-white rounded px-2 py-1 text-xs w-full focus:outline-none"
                            />
                            <input
                              type="text"
                              value={tempCustomNameEn}
                              onChange={(e) => setTempCustomNameEn(e.target.value)}
                              placeholder="English Description"
                              className="bg-slate-950 border border-indigo-500/30 text-white rounded px-2 py-1 text-xs w-full focus:outline-none"
                            />
                          </div>
                        ) : (
                          <>
                            <div className="font-bold text-slate-200 text-xs print:text-slate-900">
                              {lang === 'tr' ? item.nameTr : item.nameEn}
                            </div>
                            <div className="text-[9px] text-slate-500 uppercase font-black tracking-wider mt-0.5 font-mono flex items-center gap-2 print:text-slate-600">
                              <span>{item.category}</span>
                            </div>
                          </>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right font-black text-xs text-indigo-400 print:text-indigo-700">
                        {item.quantity.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      </td>
                      <td className="px-6 py-4 text-center font-bold text-slate-400 text-xs font-mono uppercase print:text-slate-700">
                        {item.unit === 'pce' ? (lang === 'tr' ? 'adet' : 'pcs') : item.unit === 'sqm' ? 'm²' : 'm'}
                      </td>
                      <td className="px-6 py-4 text-right font-mono font-bold text-slate-300 text-xs print:text-slate-800">
                        {item.dimensions || '-'}
                      </td>
                      {/* Birim Maliyet Column */}
                      <td className="px-6 py-4 text-right font-mono font-bold text-xs text-slate-300 print:text-slate-900">
                        {isWeightBased ? (
                          isEditingWeight ? (
                            <div className="flex items-center justify-end gap-1">
                              <input
                                type="number"
                                step="any"
                                value={tempWeightValue}
                                onChange={(e) => setTempWeightValue(e.target.value)}
                                className="w-16 bg-slate-950 border border-indigo-500 rounded text-right px-1 py-0.5 text-[11px] font-bold text-white focus:outline-none"
                                autoFocus
                              />
                              <span className="text-[10px] text-slate-500">kg/m</span>
                              <button
                                onClick={() => handleSaveWeight(defaultCodeOfThisItem)}
                                className="text-emerald-400 hover:text-emerald-300 p-0.5"
                                title={lang === 'tr' ? 'Kaydet' : 'Save'}
                              >
                                <CheckCircle size={14} />
                              </button>
                              <button
                                onClick={() => setEditingWeightCode(null)}
                                className="text-rose-400 hover:text-rose-300 p-0.5"
                                title={lang === 'tr' ? 'İptal' : 'Cancel'}
                              >
                                <span className="text-xs font-black">✕</span>
                              </button>
                            </div>
                          ) : (
                            <div className="flex flex-col items-end">
                              <div className="flex items-center justify-end gap-1.5 group/weight">
                                <span className="text-slate-400 text-[10px] font-medium">{weightVal.toFixed(2)} kg/m</span>
                                <button
                                  onClick={() => handleStartEditingWeight(defaultCodeOfThisItem, weightVal)}
                                  className="opacity-0 group-hover/weight:opacity-100 text-indigo-400 hover:text-indigo-300 transition-opacity p-0.5"
                                  title={lang === 'tr' ? 'Metre Ağırlığı Düzenle' : 'Edit Unit Weight'}
                                >
                                  <Edit2 size={10} />
                                </button>
                              </div>
                              <div className="text-[11px] text-slate-300 font-bold mt-0.5">
                                {unitCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {currencySymbol}
                              </div>
                              <span className="text-[9px] text-slate-500 font-mono font-medium">
                                ({((lenMeters / (item.quantity || 1))).toFixed(2)} m × {weightVal.toFixed(2)} kg × {config.aluminiumKgPrice ?? 5.5} {currencySymbol})
                              </span>
                            </div>
                          )
                        ) : (
                          isEditingCost ? (
                            <div className="flex items-center justify-end gap-1">
                              <input
                                type="number"
                                step="any"
                                value={tempCostValue}
                                onChange={(e) => setTempCostValue(e.target.value)}
                                className="w-16 bg-slate-950 border border-indigo-500 rounded text-right px-1 py-0.5 text-[11px] font-bold text-white focus:outline-none"
                                autoFocus
                              />
                              <button
                                onClick={() => handleSaveCost(defaultCodeOfThisItem)}
                                className="text-emerald-400 hover:text-emerald-300 p-0.5"
                                title={lang === 'tr' ? 'Kaydet' : 'Save'}
                              >
                                <CheckCircle size={14} />
                              </button>
                              <button
                                onClick={() => setEditingCostCode(null)}
                                className="text-rose-400 hover:text-rose-300 p-0.5"
                                title={lang === 'tr' ? 'İptal' : 'Cancel'}
                              >
                                <span className="text-xs font-black">✕</span>
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-end gap-1.5 group/cost">
                              <span>{unitCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {currencySymbol}</span>
                              <button
                                onClick={() => handleStartEditingCost(defaultCodeOfThisItem, unitCost)}
                                className="opacity-0 group-hover/cost:opacity-100 text-indigo-400 hover:text-indigo-300 transition-opacity p-0.5"
                                title={lang === 'tr' ? 'Maliyet Düzenle' : 'Edit Cost'}
                              >
                                <Edit2 size={10} />
                              </button>
                            </div>
                          )
                        )}
                      </td>
                      {/* Toplam Tutar Column */}
                      <td className="px-6 py-4 text-right font-mono font-bold text-xs text-emerald-400 print:text-emerald-700">
                        {totalCostOfItem.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {currencySymbol}
                      </td>
                      <td className="px-6 py-4 text-center print:hidden">
                        {isBeingEdited ? (
                          <div className="flex gap-2 justify-center">
                            <button
                              onClick={() => handleSaveCodeOverride(defaultCodeOfThisItem)}
                              className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[10px] px-2.5 py-1 rounded"
                            >
                              {tLocal('save')}
                            </button>
                            <button
                              onClick={() => setEditingCode(null)}
                              className="bg-slate-800 hover:bg-slate-750 text-slate-400 font-bold text-[10px] px-2.5 py-1 rounded"
                            >
                              {tLocal('cancel')}
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleStartEditingCode(defaultCodeOfThisItem, config.codeOverrides[defaultCodeOfThisItem] || defaultCodeOfThisItem, item.nameTr, item.nameEn)}
                            className="bg-slate-800/80 hover:bg-slate-850 hover:text-white border border-white/5 text-slate-400 font-bold text-[10px] uppercase tracking-wider px-2.5 py-1.5 rounded-lg flex items-center gap-1 mx-auto transition-all"
                          >
                            <Edit2 size={10} />
                            <span>{tLocal('edit')}</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-slate-950/90 border-t-2 border-slate-700 print:bg-slate-100 print:border-slate-300">
                <tr>
                  <td colSpan={6} className="px-6 py-3.5 text-right text-xs font-black uppercase tracking-wider text-slate-300 print:text-slate-800">
                    {lang === 'tr' ? 'Genel Toplam Malzeme Maliyeti:' : 'Total Project Material Cost:'}
                  </td>
                  <td className="px-6 py-3.5 text-right font-mono font-black text-sm text-emerald-400 print:text-emerald-700">
                    {pricingSummary.totalMaterialCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {currencySymbol}
                  </td>
                  <td className="print:hidden" />
                </tr>
              </tfoot>
            </table>
          </div>

          {/* System Based Details */}
          <div className="space-y-6">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-white/5 pb-2 print:text-slate-900 print:border-slate-300">
              {tLocal('systemDetails')}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:grid-cols-2 print:gap-4">
              {systemBOMs.map(({ item, bom }, idx) => {
                const trapSummary = item.geometryMode === 'trapezoid' && item.trapezoidSpec
                  ? solveTrapezoidGeometry(item.trapezoidSpec, item.productType)
                  : null;
                const ovalSummary = item.geometryMode === 'oval' && item.ovalSpec
                  ? solveOvalGeometry(item.ovalSpec, item.productType)
                  : null;
                return (
                <div key={idx} className="bg-slate-900/40 border border-slate-850 rounded-2xl p-5 space-y-4 avoid-break print:bg-white print:border-slate-300 print:p-4">
                  <div className="flex justify-between items-start border-b border-white/5 pb-2.5 print:border-slate-200">
                    <div>
                      <h4 className="font-bold text-white text-xs print:text-slate-900">{item.name}</h4>
                      <p className="text-[10px] text-slate-500 font-mono tabular-nums mt-0.5 print:text-slate-600">
                        {ovalSummary && ovalSummary.isValid
                          ? `${ovalSummary.mode === 'combo' ? `${ovalSummary.mainWidthMm}+R${ovalSummary.radiusXMm}` : `R${ovalSummary.radiusXMm}`} × ${ovalSummary.depthMm} mm • Net ${ovalSummary.totalNetAreaSqm.toFixed(2)} m² • ${item.quantity} ${lang === 'tr' ? 'Adet' : 'Qty'}`
                          : trapSummary && trapSummary.isValid
                            ? `${trapSummary.edgesMm.rearAB}/${trapSummary.edgesMm.frontCD} × ${trapSummary.edgesMm.leftDA}/${trapSummary.edgesMm.rightBC} mm • Net ${trapSummary.netAreaSqm.toFixed(2)} m² • ${item.quantity} ${lang === 'tr' ? 'Adet' : 'Qty'}`
                            : item.productType === 'guillotine'
                              ? `${item.width}×${item.height} mm • ${item.guillotinePanelCount || 3} ${lang === 'tr' ? 'Kanat' : 'Panels'} • ${item.quantity} ${lang === 'tr' ? 'Adet' : 'Qty'}`
                              : item.productType === 'zip-blind'
                                ? `${item.width}×${item.height} mm • ${item.zipBoxSize || '125'}mm ${lang === 'tr' ? 'Kaset' : 'Box'} • ${item.quantity} ${lang === 'tr' ? 'Adet' : 'Qty'}`
                                : item.productType === 'glass-balcony'
                                  ? `${item.width}×${item.height} mm • ${item.balconyPanelCount || Math.max(2, Math.ceil(item.width / 750))} ${lang === 'tr' ? 'Kanat' : 'Panels'} • ${item.quantity} ${lang === 'tr' ? 'Adet' : 'Qty'}`
                                  : `${item.width}×${item.height}×${item.depth} mm • ${item.quantity} ${lang === 'tr' ? 'Adet' : 'Qty'}`}
                      </p>
                      {item.productType === 'guillotine' && (
                        <p className="text-[10px] text-sky-400 font-mono tabular-nums mt-0.5 print:text-sky-700">
                          {lang === 'tr'
                            ? `${item.guillotineGlassType === 'single' ? 'Tek Cam (8mm)' : 'Isıcam'} · ${item.guillotineStackDirection === 'up' ? 'Yukarı Toplanma' : 'Aşağı Toplanma'} · ${item.guillotineCleaningTilt ? 'En Alt: Temizlik İçe Açılır' : 'En Alt: Sabit'}`
                            : `${item.guillotineGlassType === 'single' ? 'Single Glass (8mm)' : 'Insulated Glass'} · ${item.guillotineStackDirection === 'up' ? 'Stack Up' : 'Stack Down'} · ${item.guillotineCleaningTilt ? 'Bottom: Cleaning Tilt-In' : 'Bottom: Fixed'}`}
                        </p>
                      )}
                      {item.productType === 'zip-blind' && (
                        <p className="text-[10px] text-indigo-400 font-mono tabular-nums mt-0.5 print:text-indigo-700">
                          {lang === 'tr'
                            ? `${item.zipFabricType === 'blackout' ? 'Blackout' : item.zipFabricType === 'transparent' ? 'Şeffaf Mika' : 'Screen (%5)'} · ${item.zipMountType === 'on-face' ? 'Yüzey Üstü' : 'Aralık İçi'} · ${item.zipControlType === 'smart' ? 'Akıllı Ev' : item.zipControlType === 'switch' ? 'Butonlu' : 'Kumandalı'}`
                            : `${item.zipFabricType === 'blackout' ? 'Blackout' : item.zipFabricType === 'transparent' ? 'Clear PVC' : 'Screen (5%)'} · ${item.zipMountType === 'on-face' ? 'Face Mount' : 'In-Jamb'} · ${item.zipControlType === 'smart' ? 'Smart Home' : item.zipControlType === 'switch' ? 'Switch' : 'Remote'}`}
                        </p>
                      )}
                      {item.productType === 'glass-balcony' && (
                        <p className="text-[10px] text-teal-400 font-mono tabular-nums mt-0.5 print:text-teal-700">
                          {lang === 'tr'
                            ? `${item.balconySystemType === 'sliding' ? 'Sürme' : 'Katlanır'} · ${item.balconyGlassType === 'single-8' ? '8mm Tek' : item.balconyGlassType === 'single-10' ? '10mm Tek' : 'Isıcam'} · ${item.balconyOpeningSide === 'center' ? 'Çift Yön' : item.balconyOpeningSide === 'right' ? 'Sağa Toplanır' : 'Sola Toplanır'}`
                            : `${item.balconySystemType === 'sliding' ? 'Sliding' : 'Folding'} · ${item.balconyGlassType === 'single-8' ? '8mm Single' : item.balconyGlassType === 'single-10' ? '10mm Single' : 'Insulated'} · ${item.balconyOpeningSide === 'center' ? 'Both Ways' : item.balconyOpeningSide === 'right' ? 'Stack Right' : 'Stack Left'}`}
                        </p>
                      )}
                      {trapSummary && trapSummary.isValid && (
                        <p className="text-[10px] text-sky-400 font-mono tabular-nums mt-0.5 print:text-sky-700">
                          {lang === 'tr'
                            ? `Açılar: ${trapSummary.anglesDeg.A}° / ${trapSummary.anglesDeg.B}° / ${trapSummary.anglesDeg.C}° / ${trapSummary.anglesDeg.D}° · Mertekler: ${trapSummary.allRaftersMm.join(' / ')} mm`
                            : `Angles: ${trapSummary.anglesDeg.A}° / ${trapSummary.anglesDeg.B}° / ${trapSummary.anglesDeg.C}° / ${trapSummary.anglesDeg.D}° · Rafters: ${trapSummary.allRaftersMm.join(' / ')} mm`}
                        </p>
                      )}
                      {ovalSummary && ovalSummary.isValid && (
                        <p className="text-[10px] text-sky-400 font-mono tabular-nums mt-0.5 print:text-sky-700">
                          {lang === 'tr'
                            ? `Yay: ${ovalSummary.arcLengthM.toFixed(2)} m · ${ovalSummary.slices.length} Dilim CNC Ham Cam: ${ovalSummary.ovalRawGlassAreaSqm.toFixed(2)} m² (+%${ovalSummary.ovalWasteRatioPct})`
                            : `Arc: ${ovalSummary.arcLengthM.toFixed(2)} m · ${ovalSummary.slices.length}-Slice CNC Raw: ${ovalSummary.ovalRawGlassAreaSqm.toFixed(2)} m² (+${ovalSummary.ovalWasteRatioPct}%)`}
                        </p>
                      )}
                    </div>
                    <span className="text-[9px] bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded uppercase font-black font-mono print:bg-indigo-50 print:text-indigo-800 print:border print:border-indigo-200">
                      {item.geometryMode === 'oval'
                        ? (lang === 'tr' ? 'OVAL / YARIM DAİRE' : 'OVAL WING')
                        : item.geometryMode === 'trapezoid'
                          ? (lang === 'tr' ? 'YAMUK / AÇILI' : 'TRAPEZOID')
                          : item.productType.replace('-', ' ')}
                    </span>
                  </div>

                  <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1 print:max-h-none print:overflow-visible print:pr-0">
                    {bom.map((mat, mIdx) => (
                      <div key={mIdx} className="flex justify-between items-center text-[11px] py-1">
                        <div className="min-w-0 pr-3">
                          <p className="font-semibold text-slate-300 truncate print:text-slate-900 print:whitespace-normal">{lang === 'tr' ? mat.nameTr : mat.nameEn}</p>
                          <p className="text-[9px] text-slate-500 font-mono print:text-slate-600">{mat.code}</p>
                        </div>
                        <div className="text-right shrink-0 font-mono">
                          <span className="font-black text-indigo-400 print:text-indigo-700">{mat.quantity} </span>
                          <span className="text-[9px] text-slate-500 uppercase print:text-slate-600">{mat.unit}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Birim bazlı Maliyet & Fiyatlandırma Detayı */}
                  {(() => {
                    const priceResult = calculateShadingItemPrice(item, config);
                    const hasDifference = Math.abs((item.unitPrice || 0) - priceResult.finalPrice) >= 1;
                    return (
                      <div className="border-t border-white/5 pt-3.5 mt-2.5 space-y-2 print:border-slate-200">
                        <div className="flex justify-between items-center text-[11px]">
                          <span className="text-slate-400 font-medium print:text-slate-600">{lang === 'tr' ? 'Birim Malzeme Maliyeti:' : 'Unit Material Cost:'}</span>
                          <span className="font-mono font-bold text-slate-300 print:text-slate-900">{priceResult.totalCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {currencySymbol}</span>
                        </div>
                        <div className="flex justify-between items-center text-[11px]">
                          <span className="text-slate-400 font-medium print:text-slate-600">
                            {lang === 'tr' ? `Maliyet + %${localMarkupPercentage} Kar Marjı:` : `Cost + ${localMarkupPercentage}% Markup:`}
                          </span>
                          <span className="font-mono font-bold text-indigo-400 print:text-indigo-700">{priceResult.finalPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {currencySymbol}</span>
                        </div>
                        <div className="flex justify-between items-center text-[11px] pt-1.5 border-t border-white/5 border-dashed print:border-slate-200">
                          <span className="text-slate-400 font-semibold print:text-slate-700">{lang === 'tr' ? 'Mevcut Teklif Birim Fiyatı:' : 'Current Offer Unit Price:'}</span>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-black text-slate-100 print:text-slate-950">{(item.unitPrice || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {currencySymbol}</span>
                            {hasDifference ? (
                              <button
                                onClick={() => {
                                  if (!project || !onUpdateProject) return;
                                  const updatedItems = (project.shadingItems || []).map(x => {
                                    if (x.id === item.id) {
                                      return { ...x, unitPrice: priceResult.finalPrice };
                                    }
                                    return x;
                                  });
                                  onUpdateProject({ ...project, shadingItems: updatedItems });
                                }}
                                className="bg-indigo-600 hover:bg-indigo-500 text-white text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded transition-colors print:hidden"
                                title={lang === 'tr' ? 'Fiyatı Güncelle' : 'Update Price'}
                              >
                                {lang === 'tr' ? 'Güncelle' : 'Update'}
                              </button>
                            ) : (
                              <span className="text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/15 px-1.5 py-0.5 rounded font-extrabold font-mono uppercase print:bg-emerald-50 print:text-emerald-700 print:border-emerald-200">
                                {lang === 'tr' ? 'Eşit' : 'Synced'}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
                );
              })}
            </div>
          </div>

      </div>

      {/* VIEW 2: PROFILE CUTTING OPTIMIZATION */}
      <div className={`${showOptOnScreen ? 'space-y-8' : showOptInPrint ? 'hidden print:block space-y-6' : 'hidden'} ${!showOptInPrint ? 'print:hidden' : ''} ${printScope === 'both' ? 'print:break-before-page' : ''}`}>
          
          <div className="p-5 bg-indigo-500/5 border border-indigo-500/10 rounded-2xl flex items-start gap-3 print:bg-slate-50 print:border-slate-300">
            <Info className="text-indigo-400 mt-0.5 shrink-0 print:text-indigo-700" size={18} />
            <div className="text-xs leading-relaxed font-semibold">
              <p className="text-slate-200 font-bold uppercase tracking-wider print:text-slate-900">{tLocal('profilAnalysis')}</p>
              <p className="text-slate-400 mt-0.5 print:text-slate-700">
                {lang === 'tr' 
                  ? `Sistemlerinizdeki alüminyum profillerin kesim ölçüleri birleştirilmiş ve sizin tarafınızdan tanımlanan ${config.barLength} mm ham profil boyları için ${config.sawKerf} mm testere kalınlığı hesaba katılarak bin-packing algoritması ile optimize edilmiştir.`
                  : `Aluminum profiling specifications are combined across all shading products and optimized into stock ${config.barLength} mm profiles including ${config.sawKerf} mm saw blade kerf allowance utilizing First-Fit Decreasing.`}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-8 print:gap-5">
            {optimizationResults.map((opt, mainIdx) => {
              const totalCapacityMm = opt.totalBars * config.barLength;
              const totalWasteMm = Math.max(0, totalCapacityMm - opt.totalUsedLengthMm);
              return (
              <div key={mainIdx} className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl avoid-break print:bg-white print:border-slate-300 print:shadow-none print:rounded-2xl">
                
                {/* Header Profile Summary */}
                <div className="bg-slate-950 p-6 border-b border-slate-800 flex flex-wrap justify-between items-center gap-4 print:bg-slate-50 print:border-slate-200 print:p-4">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-indigo-500/10 rounded-2xl text-indigo-400 print:bg-indigo-50 print:text-indigo-700">
                      <Tag size={20} />
                    </div>
                    <div>
                      <h3 className="font-black text-sm text-white print:text-black uppercase tracking-wider">
                        {lang === 'tr' ? opt.nameTr : opt.nameEn}
                      </h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] bg-slate-900 px-2 py-0.5 rounded font-mono text-emerald-400 border border-white/5 print:bg-emerald-50 print:text-emerald-800 print:border-emerald-300">{opt.profileCode}</span>
                        <span className="text-[10px] text-slate-500 font-bold print:text-slate-600">• {tLocal('profilAnalysis')}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex gap-6 sm:gap-8 text-center">
                    <div>
                      <div className="text-[9px] text-slate-500 uppercase font-black tracking-widest mb-1 print:text-slate-600">{tLocal('barsUsed')}</div>
                      <div className="text-xl font-black text-indigo-400 flex items-baseline justify-center gap-1 print:text-indigo-700">
                        {opt.totalBars} <span className="text-[10px] font-bold text-slate-500 print:text-slate-600">{lang === 'tr' ? 'Adet' : 'Bars'}</span>
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] text-slate-500 uppercase font-black tracking-widest mb-1 print:text-slate-600">{tLocal('efficiency')}</div>
                      <div className="text-xl font-black text-emerald-400 print:text-emerald-700">
                        {opt.efficiency.toFixed(1)}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] text-slate-500 uppercase font-black tracking-widest mb-1 print:text-slate-600">{tLocal('waste')}</div>
                      <div className="text-xl font-black text-rose-400 print:text-rose-700">
                        {opt.waste.toFixed(1)}%
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bars Visualization / List */}
                <div className="p-6 space-y-5 print:p-4 print:space-y-3">
                  <div className="text-[10px] text-slate-400 mb-2 flex justify-between font-bold border-b border-white/5 pb-3 font-mono print:text-slate-700 print:border-slate-200">
                    <span className="uppercase tracking-widest flex items-center gap-2">
                      <LayoutGrid size={12} className="text-indigo-400 print:text-indigo-700" />
                      {tLocal('optTitle')} ({opt.totalCuts} {lang === 'tr' ? 'Kesim' : 'Cuts'})
                    </span>
                    <span className="opacity-70 italic font-medium">
                      {lang === 'tr' ? 'Boy' : 'Bar'}: {(config.barLength / 1000).toFixed(1)}m | {config.sawKerf}mm {lang === 'tr' ? 'Testere Payı' : 'Saw Kerf'}
                    </span>
                  </div>
                  
                  {opt.bars.map((bar, idx) => (
                    <div key={idx} className="flex items-center gap-4 text-xs group avoid-break">
                      <div className="w-16 shrink-0 font-mono">
                        <div className="font-black text-slate-300 uppercase text-[11px] print:text-slate-900">
                          {lang === 'tr' ? 'Boy' : 'Bar'} #{idx + 1}
                        </div>
                      </div>
                      
                      {/* Visual Bar Representation */}
                      <div className="flex-1 h-9 bg-slate-950 rounded-xl relative overflow-hidden flex border border-slate-800 shadow-inner print:bg-slate-100 print:border-slate-400 print-color-exact">
                        {bar.cuts.map((cut, cIdx) => {
                          const percent = (cut / config.barLength) * 100;
                          return (
                            <div 
                              key={cIdx}
                              style={{ width: `${percent}%` }}
                              className="h-full bg-indigo-600 border-r border-white/30 hover:bg-indigo-500 transition-all flex items-center justify-center text-[10px] text-white font-black overflow-hidden whitespace-nowrap print:bg-indigo-600 print:text-white print-color-exact"
                              title={`${cut}mm`}
                            >
                              {cut}
                            </div>
                          );
                        })}
                        {/* Remaining Waste */}
                        <div className="flex-1 bg-stripes-red opacity-25 print:opacity-45 print-color-exact"></div>
                      </div>
                      
                      <div className="w-28 text-right font-mono text-xs text-slate-400 shrink-0 font-bold group-hover:text-indigo-400 transition-colors print:text-slate-800">
                        {bar.remaining > 0 ? `${lang === 'tr' ? 'Artık' : 'Left'}: ${bar.remaining}mm` : '0 mm'}
                      </div>
                    </div>
                  ))}

                  <div className="pt-2 border-t border-white/5 flex flex-wrap justify-between gap-2 text-[10px] font-mono text-slate-400 print:border-slate-200 print:text-slate-700">
                    <span>
                      {lang === 'tr' ? 'Kullanılan Net Boy:' : 'Net Used Length:'} <strong className="text-slate-200 print:text-slate-950">{(opt.totalUsedLengthMm / 1000).toFixed(2)} m</strong>
                    </span>
                    <span>
                      {lang === 'tr' ? 'Toplam Artık / Fire:' : 'Total Waste / Remnant:'} <strong className="text-rose-400 print:text-rose-700">{(totalWasteMm / 1000).toFixed(2)} m</strong>
                    </span>
                  </div>
                </div>

              </div>
              );
            })}
          </div>

      </div>

      {/* VIEW 3: SETTINGS EDITOR */}
      {viewMode === 'settings' && (
        <div className="space-y-8 animate-in slide-in-from-bottom duration-300 print:hidden">
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Left Col: Global Params Form */}
            <form onSubmit={handleSaveGlobalParams} className="lg:col-span-1 bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6 shadow-xl h-fit">
              <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2 border-b border-white/5 pb-3">
                <Wrench size={14} className="text-indigo-400" />
                {tLocal('globalSettingsLabel')}
              </h3>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase tracking-wider text-slate-400 font-bold font-mono">
                    {tLocal('motorBrandLabel')}
                  </label>
                  <select
                    value={isMotorCustom ? "custom" : localMotor}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "custom") {
                        setLocalMotor("");
                      } else {
                        setLocalMotor(val);
                      }
                    }}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2.5 font-bold focus:outline-none focus:border-indigo-500 transition-colors"
                  >
                    <option value="Somfy">Somfy (Fransa)</option>
                    <option value="Becker">Becker (Almanya)</option>
                    <option value="Cherubini">Cherubini (İtalya)</option>
                    <option value="Albert Genau">Albert Genau</option>
                    <option value="Mosel">Mosel (Ekonomik)</option>
                    <option value="Nice">Nice (İtalya)</option>
                    <option value="custom">✨ {lang === 'tr' ? 'Diğer (Özel Marka Girin)' : 'Other (Type Custom Brand)'}</option>
                  </select>

                  {isMotorCustom && (
                    <div className="mt-2 animate-in slide-in-from-top-1 duration-200">
                      <input
                        type="text"
                        value={localMotor}
                        onChange={(e) => setLocalMotor(e.target.value)}
                        placeholder={lang === 'tr' ? 'Motor markasını yazınız...' : 'Type motor brand...'}
                        className="w-full bg-slate-950 border border-indigo-500/30 text-white text-xs rounded-xl px-3 py-2.5 font-bold focus:outline-none focus:border-indigo-500"
                        required
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase tracking-wider text-slate-400 font-bold font-mono">
                    {tLocal('fabricBrandLabel')}
                  </label>
                  <select
                    value={isFabricCustom ? "custom" : localFabric}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "custom") {
                        setLocalFabric("");
                      } else {
                        setLocalFabric(val);
                      }
                    }}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2.5 font-bold focus:outline-none focus:border-indigo-500 transition-colors"
                  >
                    <option value="Serge Ferrari Soltis">Serge Ferrari Soltis</option>
                    <option value="Sauleda Acrylic">Sauleda (İspanya)</option>
                    <option value="Dickson Constant">Dickson (Fransa)</option>
                    <option value="Recasens">Recasens (İspanya)</option>
                    <option value="Mehler Texnologies">Mehler Texnologies (Almanya)</option>
                    <option value="Sattler">Sattler (Avusturya)</option>
                    <option value="custom">✨ {lang === 'tr' ? 'Diğer (Özel Kumaş/Tente Girin)' : 'Other (Type Custom Fabric)'}</option>
                  </select>

                  {isFabricCustom && (
                    <div className="mt-2 animate-in slide-in-from-top-1 duration-200">
                      <input
                        type="text"
                        value={localFabric}
                        onChange={(e) => setLocalFabric(e.target.value)}
                        placeholder={lang === 'tr' ? 'Kumaş/Tente markasını yazınız...' : 'Type fabric brand...'}
                        className="w-full bg-slate-950 border border-indigo-500/30 text-white text-xs rounded-xl px-3 py-2.5 font-bold focus:outline-none focus:border-indigo-500"
                        required
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase tracking-wider text-slate-400 font-bold font-mono">
                    {tLocal('stockBarLengthLabel')}
                  </label>
                  <input
                    type="number"
                    value={localBarLength}
                    onChange={(e) => setLocalBarLength(Number(e.target.value))}
                    min={1000}
                    max={12000}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2.5 font-mono font-bold focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase tracking-wider text-slate-400 font-bold font-mono">
                    {tLocal('sawBladeKerfLabel')}
                  </label>
                  <input
                    type="number"
                    value={localSawKerf}
                    onChange={(e) => setLocalSawKerf(Number(e.target.value))}
                    min={0}
                    max={20}
                    step={0.5}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2.5 font-mono font-bold focus:outline-none focus:border-indigo-500"
                  />
                </div>

                {/* Costing & Pricing Settings */}
                <div className="border-t border-white/5 pt-4 mt-4 space-y-4">
                  <h4 className="text-[11px] font-black text-indigo-400 uppercase tracking-widest flex items-center gap-1.5">
                    <TrendingUp size={12} />
                    {lang === 'tr' ? 'Teklif Fiyatlandırma Ayarları' : 'Offer Pricing Settings'}
                  </h4>

                  <div className="flex items-center justify-between p-3 bg-slate-950 rounded-2xl border border-white/5">
                    <div className="space-y-0.5">
                      <span className="text-[11px] font-bold text-slate-200 block">
                        {lang === 'tr' ? 'BOM Fiyatlandırmasını Etkinleştir' : 'Enable BOM Pricing'}
                      </span>
                      <span className="text-[9px] text-slate-500 block">
                        {lang === 'tr' ? 'Teklif birim fiyatlarını otomatik hesapla' : 'Auto calculate offer unit prices'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const val = !localEnableBomPricing;
                        setLocalEnableBomPricing(val);
                        const updated = {
                          ...config,
                          enableBomPricing: val
                        };
                        saveConfig(updated);
                      }}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${localEnableBomPricing ? 'bg-indigo-600' : 'bg-slate-800'}`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${localEnableBomPricing ? 'translate-x-5' : 'translate-x-0'}`}
                      />
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase tracking-wider text-slate-400 font-bold font-mono flex justify-between">
                      <span>{lang === 'tr' ? 'Varsayılan Kar Marjı (%)' : 'Default Markup (%)'}</span>
                      <span className="text-indigo-400 font-black">%{localMarkupPercentage}</span>
                    </label>
                    <input
                      type="number"
                      value={localMarkupPercentage}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setLocalMarkupPercentage(val);
                        const updated = {
                          ...config,
                          markupPercentage: val
                        };
                        saveConfig(updated);
                      }}
                      min={0}
                      max={500}
                      className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2.5 font-mono font-bold focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-black uppercase tracking-wider py-3 rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-lg shadow-indigo-600/10"
                >
                  <Save size={13} />
                  <span>{tLocal('save')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetSettings}
                  className="bg-slate-800 hover:bg-slate-750 text-rose-400 text-[11px] font-black uppercase tracking-wider px-3 rounded-xl flex items-center justify-center transition-all"
                  title={tLocal('resetDefaults')}
                >
                  <RefreshCw size={13} />
                </button>
              </div>
            </form>

            {/* Right Col: Custom Stock Codes & Brand Pricing Matrix */}
            <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-4">
                <div>
                  <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                    <Tag size={14} className="text-indigo-400" />
                    {settingsSubTab === 'codes' ? tLocal('customCodeMappings') : (lang === 'tr' ? 'Motor & Kumaş Marka Fiyat Kütüphanesi' : 'Motor & Fabric Brand Price Library')}
                  </h3>
                  <p className="text-[10px] text-slate-400 font-medium leading-relaxed mt-1">
                    {settingsSubTab === 'codes' ? tLocal('customCodeDesc') : (lang === 'tr' ? 'Tüm motor ve kumaş markalarının varsayılan alış maliyetlerini tek bir matristen yönetin.' : 'Manage default supplier unit costs for all motor and fabric brands in a single matrix.')}
                  </p>
                </div>

                <div className="flex bg-slate-950 p-1 rounded-xl border border-white/5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSettingsSubTab('codes')}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all ${settingsSubTab === 'codes' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                  >
                    {tLocal('codeListTab')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettingsSubTab('brand-matrix')}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all ${settingsSubTab === 'brand-matrix' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                  >
                    {tLocal('brandMatrixTab')}
                  </button>
                </div>
              </div>

              {settingsSubTab === 'codes' ? (
                <div className="overflow-x-auto max-h-[480px] border border-slate-800 rounded-2xl bg-slate-950">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="bg-slate-950 border-b border-slate-850 text-[10px] text-slate-400 uppercase sticky top-0 z-10 shadow-sm">
                      <tr>
                        <th className="px-4 py-3 font-bold font-mono">{tLocal('originalCode')}</th>
                        <th className="px-4 py-3 font-bold">{tLocal('customCode')}</th>
                        <th className="px-4 py-3 font-bold">{tLocal('itemName')}</th>
                        <th className="px-4 py-3 font-bold text-right text-emerald-400">{tLocal('unitCostLabel')}</th>
                        <th className="px-4 py-3 text-center font-bold">{tLocal('actions')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850">
                      {allDefaultMaterialsInProject.map((defItem, dIdx) => {
                        const isEditing = editingCode === defItem.code;
                        const hasCustomSku = !!config.codeOverrides[defItem.code];
                        const activeSku = config.codeOverrides[defItem.code] || defItem.code;
                        const activeNameTr = config.nameOverridesTr[defItem.code] || defItem.nameTr;
                        const currentItemCost = config.materialCosts?.[defItem.code] ?? DEFAULT_CONFIG.materialCosts?.[defItem.code] ?? 0;

                        return (
                          <tr key={dIdx} className="hover:bg-slate-900/60 transition-colors">
                            <td className="px-4 py-3 font-mono font-bold text-slate-500">
                              <span className="bg-slate-900 px-2 py-0.5 rounded border border-white/5">
                                {defItem.code}
                              </span>
                            </td>
                            <td className="px-4 py-3 font-mono">
                              {isEditing ? (
                                <input
                                  type="text"
                                  value={tempCustomCode}
                                  onChange={(e) => setTempCustomCode(e.target.value)}
                                  className="bg-slate-950 border border-indigo-500/30 text-white rounded px-2.5 py-1 text-xs font-mono w-full focus:outline-none focus:border-indigo-500"
                                  placeholder={defItem.code}
                                />
                              ) : (
                                <span className={hasCustomSku ? "text-emerald-400 font-bold" : "text-slate-400 font-medium"}>
                                  {activeSku}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 font-semibold">
                              {isEditing ? (
                                <div className="space-y-1.5">
                                  <input
                                    type="text"
                                    value={tempCustomNameTr}
                                    onChange={(e) => setTempCustomNameTr(e.target.value)}
                                    className="bg-slate-950 border border-indigo-500/30 text-white rounded px-2 py-0.5 text-xs w-full focus:outline-none"
                                    placeholder="TR"
                                  />
                                  <input
                                    type="text"
                                    value={tempCustomNameEn}
                                    onChange={(e) => setTempCustomNameEn(e.target.value)}
                                    className="bg-slate-950 border border-indigo-500/30 text-white rounded px-2 py-0.5 text-xs w-full focus:outline-none"
                                    placeholder="EN"
                                  />
                                </div>
                              ) : (
                                <div className="truncate max-w-[200px]" title={lang === 'tr' ? activeNameTr : (config.nameOverridesEn[defItem.code] || defItem.nameEn)}>
                                  {lang === 'tr' ? activeNameTr : (config.nameOverridesEn[defItem.code] || defItem.nameEn)}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right font-mono font-bold text-xs">
                              {isEditing ? (
                                <div className="flex items-center justify-end gap-1">
                                  <input
                                    type="number"
                                    step="any"
                                    value={tempCustomCost}
                                    onChange={(e) => setTempCustomCost(e.target.value)}
                                    className="bg-slate-950 border border-emerald-500/50 text-emerald-400 rounded px-2 py-1 text-xs font-mono font-bold w-20 text-right focus:outline-none"
                                    placeholder="0.00"
                                  />
                                  <span className="text-slate-500 text-[10px]">$</span>
                                </div>
                              ) : (
                                <div className="flex items-center justify-end gap-1.5">
                                  <span className="text-emerald-400">
                                    {currentItemCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $
                                  </span>
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3 text-center">
                              {isEditing ? (
                                <div className="flex gap-1 justify-center">
                                  <button
                                    onClick={() => handleSaveCodeOverride(defItem.code)}
                                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[9px] px-2.5 py-1 rounded shadow"
                                  >
                                    {tLocal('save')}
                                  </button>
                                  <button
                                    onClick={() => setEditingCode(null)}
                                    className="bg-slate-800 hover:bg-slate-750 text-slate-400 font-bold text-[9px] px-2 py-1 rounded"
                                  >
                                    {tLocal('cancel')}
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => handleStartEditingCode(defItem.code, activeSku, defItem.nameTr, defItem.nameEn, currentItemCost)}
                                  className="bg-slate-800 hover:bg-indigo-600 text-slate-300 hover:text-white font-bold text-[10px] px-2.5 py-1 rounded transition-colors"
                                >
                                  {tLocal('edit')}
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Motor Brands Matrix */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[11px] font-black text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Zap size={13} />
                        {lang === 'tr' ? 'Motor Markaları & Sistem Fiyat Matrisi ($)' : 'Motor Brands & System Price Matrix ($)'}
                      </h4>
                      <span className="text-[10px] text-slate-400 font-medium">
                        {lang === 'tr' ? 'Varsayılan marka seçildiğinde bu fiyatlar otomatik kullanılır' : 'Used automatically when selected as default'}
                      </span>
                    </div>

                    <div className="overflow-x-auto border border-slate-800 rounded-2xl bg-slate-950">
                      <table className="w-full text-xs text-left border-collapse">
                        <thead className="bg-slate-950 border-b border-slate-850 text-[10px] text-slate-400 uppercase">
                          <tr>
                            <th className="px-3.5 py-3 font-bold">{lang === 'tr' ? 'Motor Markası' : 'Motor Brand'}</th>
                            <th className="px-3 py-3 text-right font-bold">Pergola</th>
                            <th className="px-3 py-3 text-right font-bold">Rolling Roof</th>
                            <th className="px-3 py-3 text-right font-bold">{lang === 'tr' ? 'Giyotin' : 'Guillotine'}</th>
                            <th className="px-3 py-3 text-right font-bold">{lang === 'tr' ? 'Zip Perde' : 'Zip Screen'}</th>
                            <th className="px-3 py-3 text-right font-bold">{lang === 'tr' ? 'Tente' : 'Awning'}</th>
                            <th className="px-3 py-3 text-right font-bold">{lang === 'tr' ? 'Cam Tavan' : 'Glass Roof'}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-850 font-mono">
                          {PREDEFINED_MOTORS.map((mBrand, mIdx) => {
                            const isCurrentSelected = localMotor === mBrand;
                            const brandCosts = config.brandMotorCosts?.[mBrand] || DEFAULT_BRAND_MOTOR_COSTS[mBrand] || { 'PRG': 400, 'RRF': 430, 'GUI': 430, 'ZIP': 190, 'AWN': 160, 'GLS': 500 };

                            const updateMotorBrandCost = (sysKey: string, val: number) => {
                              const updatedBrandCosts = { ...(config.brandMotorCosts || DEFAULT_BRAND_MOTOR_COSTS) };
                              updatedBrandCosts[mBrand] = {
                                ...(updatedBrandCosts[mBrand] || {}),
                                [sysKey]: val
                              };

                              // Also update active material costs if this is the currently active motor brand
                              const updatedMaterialCosts = { ...(config.materialCosts || {}) };
                              if (isCurrentSelected) {
                                if (sysKey === 'PRG') updatedMaterialCosts['MOT-PRG-DRV'] = val;
                                if (sysKey === 'RRF') updatedMaterialCosts['MOT-RRF-DRV'] = val;
                                if (sysKey === 'GUI') updatedMaterialCosts['MOT-AG-GUI'] = val;
                                if (sysKey === 'ZIP') updatedMaterialCosts['MOT-SOM-ZIP'] = val;
                                if (sysKey === 'AWN') updatedMaterialCosts['MOT-SOM-AWN'] = val;
                                if (sysKey === 'GLS') updatedMaterialCosts['MOT-GLS-ROOF'] = val;
                              }

                              const updated = {
                                ...config,
                                brandMotorCosts: updatedBrandCosts,
                                materialCosts: updatedMaterialCosts
                              };
                              saveConfig(updated);
                            };

                            return (
                              <tr key={mIdx} className={`hover:bg-slate-900/60 transition-colors ${isCurrentSelected ? 'bg-indigo-950/20' : ''}`}>
                                <td className="px-3.5 py-3 font-bold font-sans flex items-center gap-2 text-slate-200">
                                  <span>{mBrand}</span>
                                  {isCurrentSelected && (
                                    <span className="text-[9px] bg-indigo-500/20 text-indigo-400 px-1.5 py-0.5 rounded font-black uppercase tracking-wider">
                                      {lang === 'tr' ? 'Seçili' : 'Active'}
                                    </span>
                                  )}
                                </td>
                                {['PRG', 'RRF', 'GUI', 'ZIP', 'AWN', 'GLS'].map(sysKey => (
                                  <td key={sysKey} className="px-3 py-2 text-right">
                                    <div className="flex items-center justify-end gap-1">
                                      <input
                                        type="number"
                                        value={brandCosts[sysKey] ?? 0}
                                        onChange={(e) => updateMotorBrandCost(sysKey, parseFloat(e.target.value) || 0)}
                                        className="w-16 bg-slate-900 border border-slate-800 focus:border-indigo-500 text-right px-1.5 py-1 text-xs font-mono font-bold text-emerald-400 rounded focus:outline-none"
                                      />
                                      <span className="text-[10px] text-slate-500">$</span>
                                    </div>
                                  </td>
                                ))}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Fabric Brands List */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[11px] font-black text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Layers size={13} />
                        {lang === 'tr' ? 'Kumaş & Tente Markaları m² Fiyat Kütüphanesi ($/m²)' : 'Fabric & Screen Brands m² Price Library ($/m²)'}
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                      {PREDEFINED_FABRICS.map((fBrand, fIdx) => {
                        const isCurrentFabric = localFabric === fBrand;
                        const fPrice = config.brandFabricCosts?.[fBrand] ?? DEFAULT_BRAND_FABRIC_COSTS[fBrand] ?? 14;

                        const updateFabricCost = (val: number) => {
                          const updatedFabricCosts = { ...(config.brandFabricCosts || DEFAULT_BRAND_FABRIC_COSTS) };
                          updatedFabricCosts[fBrand] = val;

                          const updatedMaterialCosts = { ...(config.materialCosts || {}) };
                          if (isCurrentFabric) {
                            updatedMaterialCosts['FAB-FER-SOL'] = val;
                            updatedMaterialCosts['FAB-ACR-AWN'] = val;
                          }

                          const updated = {
                            ...config,
                            brandFabricCosts: updatedFabricCosts,
                            materialCosts: updatedMaterialCosts
                          };
                          saveConfig(updated);
                        };

                        return (
                          <div key={fIdx} className={`p-3.5 rounded-2xl border transition-all ${isCurrentFabric ? 'bg-indigo-950/30 border-indigo-500/40' : 'bg-slate-950 border-slate-800'}`}>
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <span className="font-bold text-xs text-slate-200 truncate" title={fBrand}>
                                {fBrand}
                              </span>
                              {isCurrentFabric && (
                                <span className="text-[8px] bg-indigo-500/20 text-indigo-400 px-1.5 py-0.5 rounded font-black uppercase">
                                  {lang === 'tr' ? 'Seçili' : 'Active'}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] text-slate-400 font-medium">{lang === 'tr' ? 'Birim m² Alış:' : 'Unit m² Cost:'}</span>
                              <div className="flex items-center gap-1">
                                <input
                                  type="number"
                                  step="any"
                                  value={fPrice}
                                  onChange={(e) => updateFabricCost(parseFloat(e.target.value) || 0)}
                                  className="w-16 bg-slate-900 border border-slate-800 focus:border-indigo-500 text-right px-2 py-1 text-xs font-mono font-bold text-emerald-400 rounded focus:outline-none"
                                />
                                <span className="text-[10px] text-slate-400 font-mono font-bold">$/m²</span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

            </div>

          </div>

        </div>
      )}

      {/* Styled Stripes styling */}
      <style>{`
        .bg-stripes-red {
          background-image: linear-gradient(45deg, #ef4444 25%, transparent 25%, transparent 50%, #ef4444 50%, #ef4444 75%, transparent 75%, transparent);
          background-size: 8px 8px;
        }
        @media print {
          .print-color-exact {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>

    </div>
  );
};
