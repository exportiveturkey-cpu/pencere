
import { Unit, ProfileSystem, WindowNode, GlassType, UnitShape, Accessory, ProfileBarConfig, isDoorUnit, Language } from '../types';
import { GLASS_TYPES, PROFILE_SYSTEMS, KURTOGLU_70T_CATALOG, KURTOGLU_51LS_CATALOG, KURTOGLU_KTR64T_CATALOG, KURTOGLU_58T_CATALOG, ASAS_RWT64_CATALOG, ASAS_RWT75_CATALOG } from '../constants';

export interface CutPieceDetail {
  id?: string;
  length: number;
  label: string;
  code?: string;
  unitName: string;
  unitId?: string;
  color?: string;
  angleLeft: number;  // 45 or 90
  angleRight: number; // 45 or 90
  pieceNumber?: number;
  orientation?: string; // Sol, Sağ, A, Ü, Dky., Yty., F
  isArched?: boolean;
  weightPerMeter?: number;
}

export interface OptimizedBar {
  barLength: number;
  cuts: number[]; 
  cutPieces?: CutPieceDetail[];
  remaining: number;
}

export interface SystemOptimization {
  systemId: string;
  systemName: string;
  profileLabel: string;
  profileCode: string;
  profileColor?: string;
  totalBars: number;
  barLength: number; 
  totalEfficiency: number; 
  totalWaste: number; 
  bars: OptimizedBar[];
  totalCutCount: number;
  allCutPieces?: CutPieceDetail[];
  isCustomLength?: boolean;
  isMixedLength?: boolean;
  barLengthsBreakdown?: Record<number, number>; // e.g. { 6000: 8, 7000: 3 }
  weightPerMeter?: number;
  isArched?: boolean;
}

export interface CutItem {
  length: number;
  label: string; 
  profileCode?: string;
  quantity: number;
  systemName: string;
  weight?: number;
}

export interface GlassOrderItem {
  width: number;
  height: number;
  type: string;
  quantity: number;
  area: number;
  weight: number;
  unitName: string;
  shape: UnitShape;
}

export interface AccessorySummaryItem {
  id: string;
  name: string;
  type: string;
  quantity: number;
  unit: 'pce' | 'meter';
}

const SAW_BLADE_THICKNESS = 5; 

// Helper to find system with fallback
const findSystem = (systemId: string, systems: ProfileSystem[]): ProfileSystem | undefined => {
  let system = systems.find(s => s.id === systemId);
  if (system) return system;
  system = systems.find(s => s.name.toLowerCase().includes(systemId.toLowerCase()));
  if (system) return system;
  return systems[0];
};

const extractCuts = (unit: Unit, system: ProfileSystem): (CutPieceDetail & { weightPerMeter?: number })[] => {
  if (!unit || !Number.isFinite(unit.width) || !Number.isFinite(unit.height) || unit.width <= 0 || unit.height <= 0) {
    return [];
  }
  const cuts: (CutPieceDetail & { weightPerMeter?: number })[] = [];
  const config = system.correctionConfig || { sashOverlap: 8, glassClearance: 5, mullionCorrection: 0, frameCornerWelding: 0 };
  const unitColor = unit.specificColor || unit.color || 'RAL 7016';
  
  // Custom weights/codes support
  let frameCode = system.profileCodes?.frame;
  let frameWeight = system.profileWeights?.frame || 0;
  let sashCode = system.profileCodes?.sash;
  let sashWeight = system.profileWeights?.sash || 0;
  let mullionCode = system.profileCodes?.mullion;
  let mullionWeight = system.profileWeights?.mullion || 0;

  const catalogToUse = system.id === 'kurt-70t-th' 
    ? KURTOGLU_70T_CATALOG 
    : system.id === 'kurt-51ls'
      ? KURTOGLU_51LS_CATALOG
      : system.id === 'kurt-ktr-64t'
        ? KURTOGLU_KTR64T_CATALOG
        : system.id === 'kurt-58t'
          ? KURTOGLU_58T_CATALOG
          : system.id === 'asas-rwt-64' || system.id.includes('rwt-64')
            ? ASAS_RWT64_CATALOG
            : system.id === 'asas-rwt-75' || system.id.includes('rwt-75')
              ? ASAS_RWT75_CATALOG
              : null;

  if (catalogToUse) {
    if (unit.selectedFrameProfile) {
      const match = catalogToUse.find(c => c.code === unit.selectedFrameProfile);
      if (match) {
        frameCode = match.code;
        frameWeight = match.weight;
      }
    }
    if (unit.selectedSashProfile) {
      const match = catalogToUse.find(c => c.code === unit.selectedSashProfile);
      if (match) {
        sashCode = match.code;
        sashWeight = match.weight;
      }
    }
    if (unit.selectedMullionProfile) {
      const match = catalogToUse.find(c => c.code === unit.selectedMullionProfile);
      if (match) {
        mullionCode = match.code;
        mullionWeight = match.weight;
      }
    }
  }

  const frameWidth = system.frameWidth;

  const isSliding = system.name.toLowerCase().includes('sürme') || system.name.toLowerCase().includes('sliding');
  
  const frameW = unit.width + (2 * config.frameCornerWelding);
  const frameH = unit.height + (2 * config.frameCornerWelding);

  // Kasa Kesimleri (Miter 45 for hinged, 90 for sliding)
  const frameAngle = isSliding ? 90 : 45;
  let seq = 1;
  const isArch = unit.shape === 'arch';
  const archR = unit.archHeight && unit.archHeight > 0 ? unit.archHeight : unit.width / 2;
  const sideFrameH = isArch ? Math.max(100, frameH - archR) : frameH;

  // Sol & Sağ dikme
  cuts.push({ length: Math.round(sideFrameH), label: isSliding ? 'Kasa Yan Dikme' : 'Frame Profile', code: frameCode, weightPerMeter: frameWeight, unitName: unit.name, unitId: unit.id, color: unitColor, angleLeft: isArch ? 90 : frameAngle, angleRight: frameAngle, orientation: 'Sol', pieceNumber: seq++ });
  cuts.push({ length: Math.round(sideFrameH), label: isSliding ? 'Kasa Yan Dikme' : 'Frame Profile', code: frameCode, weightPerMeter: frameWeight, unitName: unit.name, unitId: unit.id, color: unitColor, angleLeft: frameAngle, angleRight: isArch ? 90 : frameAngle, orientation: 'Sağ', pieceNumber: seq++ });
  // Alt kasa
  cuts.push({ length: Math.round(frameW), label: isSliding ? 'Kasa Alt/Üst Ray' : 'Frame Profile', code: frameCode, weightPerMeter: frameWeight, unitName: unit.name, unitId: unit.id, color: unitColor, angleLeft: frameAngle, angleRight: frameAngle, orientation: 'A', pieceNumber: seq++ });
  // Üst kasa (kemerli ise kemer yayı olarak işaretle)
  if (isArch) {
    const arcLen = Math.round(Math.PI * (unit.width / 2));
    cuts.push({ length: arcLen, label: 'Kemerli Kasa Profili', code: frameCode, weightPerMeter: frameWeight, unitName: unit.name, unitId: unit.id, color: unitColor, angleLeft: 90, angleRight: 90, orientation: 'F', pieceNumber: seq++, isArched: true });
  } else {
    cuts.push({ length: Math.round(frameW), label: isSliding ? 'Kasa Alt/Üst Ray' : 'Frame Profile', code: frameCode, weightPerMeter: frameWeight, unitName: unit.name, unitId: unit.id, color: unitColor, angleLeft: frameAngle, angleRight: frameAngle, orientation: 'Ü', pieceNumber: seq++ });
  }

  const traverse = (node: WindowNode, w: number, h: number) => {
    if (node.type === 'container' && node.children?.length === 2 && node.splitRatio) {
      const isVert = node.direction === 'vertical';
      const rawLength = isVert ? h : w;
      const mullionCutLen = (rawLength - (2 * frameWidth)) + config.mullionCorrection;
      if (mullionCutLen > 0) {
          cuts.push({ 
            length: Math.round(mullionCutLen), 
            label: isVert ? 'Mullion (Vertical)' : 'Transom (Horizontal)', 
            code: mullionCode, 
            weightPerMeter: mullionWeight,
            unitName: unit.name,
            unitId: unit.id,
            color: unitColor,
            angleLeft: 90,
            angleRight: 90,
            orientation: isVert ? 'Dky.' : 'Yty.',
            pieceNumber: seq++
          });
      }
      const avail = isVert ? w - frameWidth : h - frameWidth;
      const s1 = avail * node.splitRatio[0];
      const s2 = avail * node.splitRatio[1];
      traverse(node.children[0], isVert ? s1 : w, isVert ? h : s1);
      traverse(node.children[1], isVert ? s2 : w, isVert ? h : s2);
    } else {
      if (node.type === 'void') return; // Exclude void openings from sash/bead cuts
      const isOpening = node.openingType && node.openingType !== 'fixed';
      const daylightW = w - (2 * frameWidth);
      const daylightH = h - (2 * frameWidth);
      
      let beadW = daylightW;
      let beadH = daylightH;

      if (isOpening) {
        // Kanat Kesimleri
        const sashCutW = (daylightW + (2 * config.sashOverlap)) + (2 * config.frameCornerWelding);
        const sashCutH = (daylightH + (2 * config.sashOverlap)) + (2 * config.frameCornerWelding);
        if (sashCutW > 0 && sashCutH > 0) {
            cuts.push({ length: Math.round(sashCutH), label: 'Sash Profile', code: sashCode, weightPerMeter: sashWeight, unitName: unit.name, unitId: unit.id, color: unitColor, angleLeft: 45, angleRight: 45, orientation: 'Sol', pieceNumber: seq++ });
            cuts.push({ length: Math.round(sashCutH), label: 'Sash Profile', code: sashCode, weightPerMeter: sashWeight, unitName: unit.name, unitId: unit.id, color: unitColor, angleLeft: 45, angleRight: 45, orientation: 'Sağ', pieceNumber: seq++ });
            cuts.push({ length: Math.round(sashCutW), label: 'Sash Profile', code: sashCode, weightPerMeter: sashWeight, unitName: unit.name, unitId: unit.id, color: unitColor, angleLeft: 45, angleRight: 45, orientation: 'A', pieceNumber: seq++ });
            cuts.push({ length: Math.round(sashCutW), label: 'Sash Profile', code: sashCode, weightPerMeter: sashWeight, unitName: unit.name, unitId: unit.id, color: unitColor, angleLeft: 45, angleRight: 45, orientation: 'Ü', pieceNumber: seq++ });
        }
        const sashProfileWidth = 55;
        beadW = sashCutW - (2 * sashProfileWidth);
        beadH = sashCutH - (2 * sashProfileWidth);
      }

      // Cam Çıtası Kesimleri
      if (beadW > 0 && beadH > 0 && !isSliding) {
          const beadWeight = system.profileWeights?.glazingBead || 0.28;
          cuts.push({ length: Math.round(beadH), label: 'Glazing Bead', code: system.profileCodes?.glazingBead, weightPerMeter: beadWeight, unitName: unit.name, unitId: unit.id, color: unitColor, angleLeft: 45, angleRight: 45, orientation: 'Sol' });
          cuts.push({ length: Math.round(beadH), label: 'Glazing Bead', code: system.profileCodes?.glazingBead, weightPerMeter: beadWeight, unitName: unit.name, unitId: unit.id, color: unitColor, angleLeft: 45, angleRight: 45, orientation: 'Sağ' });
          cuts.push({ length: Math.round(beadW), label: 'Glazing Bead', code: system.profileCodes?.glazingBead, weightPerMeter: beadWeight, unitName: unit.name, unitId: unit.id, color: unitColor, angleLeft: 45, angleRight: 45, orientation: 'A' });
          cuts.push({ length: Math.round(beadW), label: 'Glazing Bead', code: system.profileCodes?.glazingBead, weightPerMeter: beadWeight, unitName: unit.name, unitId: unit.id, color: unitColor, angleLeft: 45, angleRight: 45, orientation: 'Ü' });
      }
    }
  };
  traverse(unit.rootNode, unit.width, unit.height);
  return cuts;
};

export const calculateProjectOptimization = (
  units: Unit[], 
  systems: ProfileSystem[],
  customBarLengthMm?: number,
  profileBarLengths?: Record<string, number | ProfileBarConfig>
): SystemOptimization[] => {
  const result: SystemOptimization[] = [];
  const cutsByProfile: Record<string, { 
    system: ProfileSystem; 
    label: string; 
    code: string; 
    lengths: number[];
    pieces: CutPieceDetail[];
    color?: string;
    weightPerMeter?: number;
    isArched?: boolean;
  }> = {};

  if (!units || units.length === 0) return [];

  units.forEach(u => {
    const system = findSystem(u.system, systems);
    if (!system) return;
    
    const unitCuts = extractCuts(u, system);
    unitCuts.forEach(cut => {
        const key = `${system.id}-${cut.code || cut.label}${cut.isArched ? '-ARCH' : ''}`;
        if (!cutsByProfile[key]) {
            cutsByProfile[key] = { 
                system, 
                label: cut.label, 
                code: cut.code || '-', 
                lengths: [],
                pieces: [],
                color: cut.color || u.specificColor || u.color,
                weightPerMeter: cut.weightPerMeter || 0,
                isArched: !!cut.isArched
            };
        }
        const qty = u.quantity || 1;
        for (let i = 0; i < qty; i++) {
            cutsByProfile[key].lengths.push(cut.length);
            cutsByProfile[key].pieces.push({
              ...cut,
              id: `${cut.unitId || u.id}-${cut.code}-${i}-${Math.random().toString(36).substring(2, 7)}`
            });
        }
    });
  });

  for (const key in cutsByProfile) {
    const profileData = cutsByProfile[key];
    const defaultBarLengthMm = (profileData.system.profileLength || 6.0) * 1000;
    const baseProjectLengthMm = (customBarLengthMm && customBarLengthMm >= 1000 && customBarLengthMm <= 15000)
      ? customBarLengthMm
      : defaultBarLengthMm;

    // Check profile-specific bar length override
    const rawSetting = 
      (profileBarLengths?.[key]) ||
      (profileData.code && profileBarLengths?.[profileData.code]) ||
      (profileData.label.toLowerCase().includes('frame') ? profileBarLengths?.['frame'] : undefined) ||
      (profileData.label.toLowerCase().includes('sash') ? profileBarLengths?.['sash'] : undefined) ||
      (profileData.label.toLowerCase().includes('mullion') || profileData.label.toLowerCase().includes('transom') ? profileBarLengths?.['mullion'] : undefined) ||
      (profileData.label.toLowerCase().includes('bead') ? profileBarLengths?.['bead'] : undefined);

    let configMode: 'single' | 'mixed' | 'manual' = 'single';
    let barLengthMm = baseProjectLengthMm;
    let mixedLengths: number[] | undefined = undefined;
    let manualSplits: { lengthMm: number; count: number }[] | undefined = undefined;

    if (typeof rawSetting === 'number') {
      if (rawSetting >= 1000 && rawSetting <= 15000) {
        barLengthMm = rawSetting;
      }
      configMode = 'single';
    } else if (rawSetting && typeof rawSetting === 'object') {
      configMode = rawSetting.mode || 'single';
      if (rawSetting.lengthMm && rawSetting.lengthMm >= 1000) barLengthMm = rawSetting.lengthMm;
      if (rawSetting.mixedLengths && rawSetting.mixedLengths.length > 0) mixedLengths = rawSetting.mixedLengths;
      if (rawSetting.manualSplits && rawSetting.manualSplits.length > 0) manualSplits = rawSetting.manualSplits;
    }

    const optimizedBars = optimizeCutsAdvanced(profileData.pieces, {
      mode: configMode,
      baseLength: barLengthMm,
      mixedLengths,
      manualSplits
    });

    const breakdown: Record<number, number> = {};
    optimizedBars.forEach(b => {
      breakdown[b.barLength] = (breakdown[b.barLength] || 0) + 1;
    });

    const totalUsedLength = optimizedBars.reduce((acc, bar) => acc + (bar.barLength - bar.remaining), 0);
    const totalCapacity = optimizedBars.reduce((acc, bar) => acc + bar.barLength, 0);
    const efficiency = totalCapacity > 0 ? (totalUsedLength / totalCapacity) * 100 : 0;
    const isMixed = Object.keys(breakdown).length > 1;
    const isCustom = !isMixed && barLengthMm !== 6000;

    result.push({
      systemId: profileData.system.id,
      systemName: profileData.system.name,
      profileLabel: profileData.label,
      profileCode: profileData.code,
      profileColor: profileData.color,
      barLength: barLengthMm,
      totalBars: optimizedBars.length,
      bars: optimizedBars,
      totalEfficiency: efficiency,
      totalWaste: 100 - efficiency,
      totalCutCount: profileData.lengths.length,
      allCutPieces: profileData.pieces,
      isCustomLength: isCustom,
      isMixedLength: isMixed,
      barLengthsBreakdown: breakdown,
      weightPerMeter: profileData.weightPerMeter || 0,
      isArched: !!profileData.isArched
    });
  }
  return result;
};

interface MutableBar {
  barLength: number;
  pieces: CutPieceDetail[];
  remaining: number;
}

const toOptimizedBars = (bars: MutableBar[]): OptimizedBar[] => {
  let seq = 1;
  return bars
    .filter(b => b.pieces.length > 0)
    .map(b => {
      const sorted = [...b.pieces].sort((a, bPiece) => bPiece.length - a.length);
      sorted.forEach(p => {
        if (p.pieceNumber === undefined) {
          p.pieceNumber = seq++;
        }
      });
      return {
        barLength: b.barLength,
        cuts: sorted.map(p => p.length),
        cutPieces: sorted,
        remaining: b.remaining
      };
    });
};

const evaluateSolutionScore = (bars: MutableBar[]): [number, number] => {
  // Primary objective: minimize bar count.
  // Secondary objective: concentrate waste onto the sparsest bar (maximize sum of squared used ratios / minimize minimum-used bar).
  const nonEmpty = bars.filter(b => b.pieces.length > 0);
  if (nonEmpty.length === 0) return [0, 0];
  let minUsed = Number.MAX_VALUE;
  for (const b of nonEmpty) {
    const used = b.barLength - b.remaining;
    if (used < minUsed) minUsed = used;
  }
  return [nonEmpty.length, minUsed];
};

const isBetterPacking = (candidate: MutableBar[], currentBest: MutableBar[] | null): boolean => {
  if (!currentBest) return true;
  const [candCount, candMinUsed] = evaluateSolutionScore(candidate);
  const [bestCount, bestMinUsed] = evaluateSolutionScore(currentBest);
  if (candCount !== bestCount) return candCount < bestCount;
  // Fewer cuts/length on the least-filled bar makes it easier to absorb/reuse remnants in workshop
  return candMinUsed < bestMinUsed;
};

const greedyPackSingleStock = (
  orderedPieces: CutPieceDetail[],
  stockLength: number,
  strategy: 'FFD' | 'BFD' | 'WFD'
): MutableBar[] => {
  const bars: MutableBar[] = [];

  for (const piece of orderedPieces) {
    const req = piece.length + SAW_BLADE_THICKNESS;
    if (req > stockLength) {
      // Oversized cut safety fallback
      bars.push({ barLength: stockLength, pieces: [piece], remaining: stockLength - req });
      continue;
    }

    let chosenIdx = -1;
    if (strategy === 'FFD') {
      for (let i = 0; i < bars.length; i++) {
        if (bars[i].remaining >= req) {
          chosenIdx = i;
          break;
        }
      }
    } else if (strategy === 'BFD') {
      let bestRem = Number.MAX_VALUE;
      for (let i = 0; i < bars.length; i++) {
        if (bars[i].remaining >= req) {
          const remAfter = bars[i].remaining - req;
          if (remAfter < bestRem) {
            bestRem = remAfter;
            chosenIdx = i;
          }
        }
      }
    } else {
      let maxRem = -1;
      for (let i = 0; i < bars.length; i++) {
        if (bars[i].remaining >= req && bars[i].remaining > maxRem) {
          maxRem = bars[i].remaining;
          chosenIdx = i;
        }
      }
    }

    if (chosenIdx !== -1) {
      bars[chosenIdx].pieces.push(piece);
      bars[chosenIdx].remaining -= req;
    } else {
      bars.push({
        barLength: stockLength,
        pieces: [piece],
        remaining: stockLength - req
      });
    }
  }

  return bars;
};

/**
 * Exact/bounded branch-and-bound subset completion for packing a single bar:
 * Picks the largest remaining piece first, then searches for the subset of remaining
 * pieces that maximizes bar fill <= stockLength (minimizing offcut waste).
 */
const findBestSubsetForBar = (
  remainingPieces: CutPieceDetail[],
  stockLength: number
): number[] => {
  if (remainingPieces.length === 0) return [];

  const firstReq = remainingPieces[0].length + SAW_BLADE_THICKNESS;
  if (firstReq >= stockLength) return [0];

  const restCount = remainingPieces.length - 1;
  const reqs = new Array<number>(remainingPieces.length);
  for (let i = 0; i < remainingPieces.length; i++) {
    reqs[i] = remainingPieces[i].length + SAW_BLADE_THICKNESS;
  }

  // Group identical lengths in rest to prune duplicate branches massively!
  const groups: { req: number; indices: number[] }[] = [];
  for (let i = 1; i < remainingPieces.length; i++) {
    const r = reqs[i];
    if (groups.length > 0 && groups[groups.length - 1].req === r) {
      groups[groups.length - 1].indices.push(i);
    } else {
      groups.push({ req: r, indices: [i] });
    }
  }

  // Suffix max achievable sum for bounding
  const suffixSum = new Array<number>(groups.length + 1).fill(0);
  for (let g = groups.length - 1; g >= 0; g--) {
    suffixSum[g] = suffixSum[g + 1] + groups[g].req * groups[g].indices.length;
  }

  let bestFill = firstReq;
  let bestCounts = new Array<number>(groups.length).fill(0);
  const currCounts = new Array<number>(groups.length).fill(0);
  let steps = 0;
  const MAX_STEPS = restCount <= 40 ? 12000 : 6000;

  const dfs = (gIdx: number, currentSum: number) => {
    if (bestFill === stockLength || steps >= MAX_STEPS) return;
    steps++;

    if (currentSum > bestFill) {
      bestFill = currentSum;
      bestCounts = [...currCounts];
    }

    if (gIdx >= groups.length) return;
    if (currentSum + suffixSum[gIdx] <= bestFill) return;

    const grp = groups[gIdx];
    const maxTake = Math.min(
      grp.indices.length,
      Math.floor((stockLength - currentSum) / grp.req)
    );

    // Try taking more of larger pieces first
    for (let k = maxTake; k >= 0; k--) {
      currCounts[gIdx] = k;
      dfs(gIdx + 1, currentSum + k * grp.req);
      if (bestFill === stockLength || steps >= MAX_STEPS) break;
    }
    currCounts[gIdx] = 0;
  };

  dfs(0, firstReq);

  const pickedIndices = [0];
  for (let g = 0; g < groups.length; g++) {
    for (let c = 0; c < bestCounts[g]; c++) {
      pickedIndices.push(groups[g].indices[c]);
    }
  }
  return pickedIndices;
};

const binCompletionPackSingleStock = (
  sortedPieces: CutPieceDetail[],
  stockLength: number
): MutableBar[] => {
  const pool = [...sortedPieces];
  const bars: MutableBar[] = [];

  while (pool.length > 0) {
    const pickedIdxSet = new Set(findBestSubsetForBar(pool, stockLength));
    const barPieces: CutPieceDetail[] = [];
    const nextPool: CutPieceDetail[] = [];
    let used = 0;

    for (let i = 0; i < pool.length; i++) {
      if (pickedIdxSet.has(i)) {
        barPieces.push(pool[i]);
        used += pool[i].length + SAW_BLADE_THICKNESS;
      } else {
        nextPool.push(pool[i]);
      }
    }

    bars.push({
      barLength: stockLength,
      pieces: barPieces,
      remaining: stockLength - used
    });
    pool.length = 0;
    pool.push(...nextPool);
  }

  return bars;
};

/**
 * Local search: attempts to empty the least-filled bar(s) via direct moves,
 * 1-for-1 / 2-for-1 swaps, and multi-bar re-packing.
 */
const refineSingleStockPacking = (initialBars: MutableBar[], stockLength: number): MutableBar[] => {
  let bars: MutableBar[] = initialBars.map(b => ({
    barLength: b.barLength,
    pieces: [...b.pieces],
    remaining: b.remaining
  }));

  const cloneBars = (src: MutableBar[]): MutableBar[] =>
    src.map(b => ({ barLength: b.barLength, pieces: [...b.pieces], remaining: b.remaining }));

  const recomputeBar = (b: MutableBar) => {
    const used = b.pieces.reduce((s, p) => s + p.length + SAW_BLADE_THICKNESS, 0);
    b.remaining = b.barLength - used;
  };

  let improved = true;
  let pass = 0;
  while (improved && pass < 8) {
    improved = false;
    pass++;

    // Sort bars from fullest (least remaining) to sparsest (most remaining)
    bars.sort((a, b) => a.remaining - b.remaining);
    if (bars.length <= 1) break;

    const lastIdx = bars.length - 1;
    const sparseBar = bars[lastIdx];

    // 1. Direct move of pieces from sparsest bar into earlier bars
    for (let pi = sparseBar.pieces.length - 1; pi >= 0; pi--) {
      const piece = sparseBar.pieces[pi];
      const req = piece.length + SAW_BLADE_THICKNESS;
      for (let bi = 0; bi < lastIdx; bi++) {
        if (bars[bi].remaining >= req) {
          bars[bi].pieces.push(piece);
          bars[bi].remaining -= req;
          sparseBar.pieces.splice(pi, 1);
          sparseBar.remaining += req;
          improved = true;
          break;
        }
      }
    }

    if (sparseBar.pieces.length === 0) {
      bars.pop();
      improved = true;
      continue;
    }

    // 2. Try pairwise / triplet bar re-pack (dissolve sparsest + 1 or 2 fuller bars and re-pack cleanly)
    if (bars.length >= 2) {
      for (let partnerA = lastIdx - 1; partnerA >= Math.max(0, lastIdx - 4); partnerA--) {
        const combinedPieces = [...bars[partnerA].pieces, ...sparseBar.pieces].sort((a, b) => b.length - a.length);
        const repacked = binCompletionPackSingleStock(combinedPieces, stockLength);
        if (repacked.length < 2) {
          bars.splice(lastIdx, 1);
          bars.splice(partnerA, 1, ...repacked);
          improved = true;
          break;
        }
      }
      if (improved) continue;
    }

    if (bars.length >= 3) {
      let eliminated = false;
      for (let partnerA = 0; partnerA < lastIdx - 1 && !eliminated; partnerA++) {
        for (let partnerB = partnerA + 1; partnerB < lastIdx && !eliminated; partnerB++) {
          const combinedPieces = [
            ...bars[partnerA].pieces,
            ...bars[partnerB].pieces,
            ...sparseBar.pieces
          ].sort((a, b) => b.length - a.length);
          const totalReq = combinedPieces.reduce((s, p) => s + p.length + SAW_BLADE_THICKNESS, 0);
          if (totalReq <= stockLength * 2) {
            const repacked = binCompletionPackSingleStock(combinedPieces, stockLength);
            if (repacked.length <= 2) {
              const nextBars = cloneBars(bars.filter((_, idx) => idx !== partnerA && idx !== partnerB && idx !== lastIdx));
              nextBars.push(...repacked);
              bars = nextBars;
              eliminated = true;
              improved = true;
            }
          }
        }
      }
      if (improved) continue;
    }

    // 3. 1-for-1 Swap to free space or enable placing a sparse piece elsewhere
    for (let si = 0; si < sparseBar.pieces.length && !improved; si++) {
      const sPiece = sparseBar.pieces[si];
      const sReq = sPiece.length + SAW_BLADE_THICKNESS;

      for (let bi = 0; bi < lastIdx && !improved; bi++) {
        const bar = bars[bi];
        for (let pi = 0; pi < bar.pieces.length && !improved; pi++) {
          const bPiece = bar.pieces[pi];
          const bReq = bPiece.length + SAW_BLADE_THICKNESS;
          if (bReq >= sReq) continue; // only worthwhile if we pull smaller out or trade for fit

          // What if we swap sPiece (larger) into bar (replacing bPiece), provided bar still fits,
          // and move bPiece (smaller) into some OTHER bar or sparseBar?
          const barRemAfterSwap = bar.remaining + bReq - sReq;
          if (barRemAfterSwap >= 0) {
            // Find any OTHER earlier bar that can take bPiece
            for (let bj = 0; bj < lastIdx; bj++) {
              if (bj === bi) continue;
              if (bars[bj].remaining >= bReq) {
                bar.pieces.splice(pi, 1, sPiece);
                recomputeBar(bar);
                bars[bj].pieces.push(bPiece);
                recomputeBar(bars[bj]);
                sparseBar.pieces.splice(si, 1);
                recomputeBar(sparseBar);
                if (sparseBar.pieces.length === 0) bars.pop();
                improved = true;
                break;
              }
            }
          }
        }
      }
    }
  }

  return bars.filter(b => b.pieces.length > 0);
};

const packSingleStockOptimal = (
  sortedPieces: CutPieceDetail[],
  stockLength: number
): OptimizedBar[] => {
  if (sortedPieces.length === 0) return [];

  const totalReq = sortedPieces.reduce((s, p) => s + p.length + SAW_BLADE_THICKNESS, 0);
  const theoreticalMin = Math.ceil(totalReq / stockLength);

  const candidates: MutableBar[][] = [
    greedyPackSingleStock(sortedPieces, stockLength, 'FFD'),
    greedyPackSingleStock(sortedPieces, stockLength, 'BFD'),
    greedyPackSingleStock(sortedPieces, stockLength, 'WFD'),
    binCompletionPackSingleStock(sortedPieces, stockLength)
  ];

  // Add paired large-small ordering heuristic
  const asc = [...sortedPieces].reverse();
  const interleaved: CutPieceDetail[] = [];
  let lo = 0;
  let hi = sortedPieces.length - 1;
  while (lo <= hi) {
    interleaved.push(sortedPieces[lo++]);
    if (lo <= hi) interleaved.push(sortedPieces[hi--]);
  }
  candidates.push(greedyPackSingleStock(interleaved, stockLength, 'FFD'));
  candidates.push(greedyPackSingleStock(asc, stockLength, 'BFD'));

  let best: MutableBar[] | null = null;
  for (const cand of candidates) {
    const refined = refineSingleStockPacking(cand, stockLength);
    if (isBetterPacking(refined, best)) {
      best = refined;
    }
    if (best && best.length <= theoreticalMin) break;
  }

  // Deterministic pseudo-random shuffle restarts if still above theoretical lower bound
  if (best && best.length > theoreticalMin && sortedPieces.length <= 120) {
    let seed = 1337;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let iter = 0; iter < 24; iter++) {
      const shuffled = [...sortedPieces];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(nextRand() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      const attempt = refineSingleStockPacking(
        greedyPackSingleStock(shuffled, stockLength, iter % 2 === 0 ? 'FFD' : 'BFD'),
        stockLength
      );
      if (isBetterPacking(attempt, best)) {
        best = attempt;
      }
      if (best.length <= theoreticalMin) break;
    }
  }

  return toOptimizedBars(best || candidates[0]);
};

const optimizeCutsAdvanced = (
  input: (number | CutPieceDetail)[], 
  config: {
    mode: 'single' | 'mixed' | 'manual';
    baseLength: number;
    mixedLengths?: number[];
    manualSplits?: { lengthMm: number; count: number }[];
  }
): OptimizedBar[] => {
  // Normalize items to CutPieceDetail objects
  const pieces: CutPieceDetail[] = input.map((item, idx) => {
    if (typeof item === 'number') {
      return {
        id: `piece-${idx}`,
        length: item,
        label: 'Profil Kesimi',
        unitName: `P${idx + 1}`,
        angleLeft: 45,
        angleRight: 45,
        pieceNumber: idx + 1
      };
    }
    return { ...item };
  });

  // Sort descending by length
  const sortedPieces = [...pieces].sort((a, b) => b.length - a.length);
  sortedPieces.forEach((p, idx) => {
    p.pieceNumber = idx + 1;
  });

  const bars: OptimizedBar[] = [];

  // Manual splits mode: Pre-seed specific bar counts and lengths
  if (config.mode === 'manual' && config.manualSplits && config.manualSplits.length > 0) {
    config.manualSplits.forEach(split => {
      const bLen = split.lengthMm || config.baseLength;
      for (let i = 0; i < (split.count || 0); i++) {
        bars.push({
          barLength: bLen,
          cuts: [],
          cutPieces: [],
          remaining: bLen
        });
      }
    });

    for (const piece of sortedPieces) {
      const cut = piece.length;
      const cutWithKerf = cut + SAW_BLADE_THICKNESS;
      let bestBarIndex = -1;
      let minRemaining = Number.MAX_VALUE;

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
        bars[bestBarIndex].cutPieces = bars[bestBarIndex].cutPieces || [];
        bars[bestBarIndex].cutPieces.push(piece);
        bars[bestBarIndex].remaining -= cutWithKerf;
      } else {
        bars.push({
          barLength: config.baseLength,
          cuts: [cut],
          cutPieces: [piece],
          remaining: config.baseLength - cutWithKerf
        });
      }
    }

    return bars.filter(b => b.cuts.length > 0);
  }

  // Automatic optimization mode
  const allowedStockLengths = (config.mode === 'mixed' && config.mixedLengths && config.mixedLengths.length > 0)
    ? [...config.mixedLengths].sort((a, b) => a - b)
    : [config.baseLength];

  // Single stock length: use exact subset-sum bin completion + swap refinement
  if (allowedStockLengths.length === 1) {
    return packSingleStockOptimal(sortedPieces, allowedStockLengths[0]);
  }

  // Mixed stock lengths mode: greedy multi-stock + compare against best single stock length
  for (let cIdx = 0; cIdx < sortedPieces.length; cIdx++) {
    const piece = sortedPieces[cIdx];
    const cut = piece.length;
    const cutWithKerf = cut + SAW_BLADE_THICKNESS;
    let bestBarIndex = -1;
    let minRemaining = Number.MAX_VALUE;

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
      bars[bestBarIndex].cutPieces = bars[bestBarIndex].cutPieces || [];
      bars[bestBarIndex].cutPieces.push(piece);
      bars[bestBarIndex].remaining -= cutWithKerf;
    } else {
      let bestStockLength = allowedStockLengths[0];
      let bestWasteRatio = Number.MAX_VALUE;
      const remainingPieces = sortedPieces.slice(cIdx + 1);

      for (const stockLen of allowedStockLengths) {
        if (stockLen < cutWithKerf) continue;

        let rem = stockLen - cutWithKerf;
        for (const nextPiece of remainingPieces) {
          const nextWithKerf = nextPiece.length + SAW_BLADE_THICKNESS;
          if (rem >= nextWithKerf) {
            rem -= nextWithKerf;
          }
        }

        const wasteRatio = rem / stockLen;
        if (wasteRatio < bestWasteRatio - 0.03) {
          bestWasteRatio = wasteRatio;
          bestStockLength = stockLen;
        }
      }

      bars.push({
        barLength: bestStockLength,
        cuts: [cut],
        cutPieces: [piece],
        remaining: bestStockLength - cutWithKerf
      });
    }
  }

  // Compare mixed greedy against pure optimal single-stock choices
  let bestMixedOrSingle = bars;
  const mixedUsedTotal = bars.reduce((s, b) => s + b.barLength, 0);
  let bestTotalStock = mixedUsedTotal;

  for (const sLen of allowedStockLengths) {
    if (sortedPieces.some(p => p.length + SAW_BLADE_THICKNESS > sLen)) continue;
    const singleCand = packSingleStockOptimal(sortedPieces, sLen);
    const singleStockSum = singleCand.reduce((s, b) => s + b.barLength, 0);
    if (singleStockSum < bestTotalStock) {
      bestTotalStock = singleStockSum;
      bestMixedOrSingle = singleCand;
    }
  }

  return bestMixedOrSingle;
};

export const getAggregatedCuttingList = (units: Unit[], systems: ProfileSystem[]): Record<string, CutItem[]> => {
    const listBySystem: Record<string, CutItem[]> = {};
    if (!units || units.length === 0) return {};

    units.forEach(u => {
        const system = findSystem(u.system, systems);
        if (!system) return;
        const rawCuts = extractCuts(u, system);
        if (!listBySystem[system.name]) listBySystem[system.name] = [];
        
        const unitQty = u.quantity || 1;
        rawCuts.forEach(cut => {
            const existing = listBySystem[system.name].find(item => 
              Math.abs(item.length - cut.length) < 1 && 
              item.label === cut.label && 
              item.profileCode === cut.code
            );
            if (existing) {
              existing.quantity += unitQty;
            } else {
              listBySystem[system.name].push({ 
                length: Math.round(cut.length), 
                label: cut.label, 
                profileCode: cut.code,
                quantity: unitQty, 
                systemName: system.name,
                weight: cut.weightPerMeter ? (cut.length / 1000) * cut.weightPerMeter : 0
              });
            }
        });
    });
    return listBySystem;
};

export const getAggregatedGlassOrder = (units: Unit[], systems: ProfileSystem[]): GlassOrderItem[] => {
  const list: GlassOrderItem[] = [];
  if (!units) return [];

  units.forEach(u => {
    if (u.includeGlass === false) return; // Skip if glass is excluded
    const system = findSystem(u.system, systems);
    if (!system) return;
    const unitPanes = extractGlassPanes(u, system);
    const unitQty = u.quantity || 1;
    unitPanes.forEach(pane => {
      const existing = list.find(p => p.width === pane.width && p.height === pane.height && p.type === pane.type && p.shape === pane.shape);
      if (existing) {
        existing.quantity += unitQty;
        if (!existing.unitName.includes(u.name)) {
          existing.unitName = `${existing.unitName}, ${u.name}`;
        }
      } else {
        list.push({ ...pane, quantity: unitQty });
      }
    });
  });
  return list.sort((a, b) => (b.width * b.height) - (a.width * a.height));
};

export const extractGlassPanes = (unit: Unit, system: ProfileSystem): GlassOrderItem[] => {
  if (!unit || !Number.isFinite(unit.width) || !Number.isFinite(unit.height) || unit.width <= 0 || unit.height <= 0) {
    return [];
  }
  const panes: GlassOrderItem[] = [];
  const config = system.correctionConfig || { glassClearance: 5, sashOverlap: 8 };
  const frameWidth = system.frameWidth;
  const glassTypeObj = GLASS_TYPES.find(g => g.id === unit.glassType) || GLASS_TYPES[0];

  const traverse = (node: WindowNode, w: number, h: number) => {
    if (node.type === 'container' && node.children?.length === 2 && node.splitRatio) {
      const isVert = node.direction === 'vertical';
      const avail = isVert ? w - frameWidth : h - frameWidth;
      const s1 = avail * node.splitRatio[0];
      const s2 = avail * node.splitRatio[1];
      traverse(node.children[0], isVert ? s1 : w, isVert ? h : s1);
      traverse(node.children[1], isVert ? s2 : w, isVert ? h : s2);
    } else {
      if (node.type === 'void') return; // Exclude void openings from glass orders & weight
      let glassW, glassH;
      const isOpening = node.openingType && node.openingType !== 'fixed';
      
      if (isOpening) {
        const daylightW = w - (2 * frameWidth);
        const daylightH = h - (2 * frameWidth);
        const sashW = daylightW + (2 * config.sashOverlap);
        const sashH = daylightH + (2 * config.sashOverlap);
        const sashProfileWidth = 55; 
        glassW = sashW - (2 * sashProfileWidth) - (2 * config.glassClearance);
        glassH = sashH - (2 * sashProfileWidth) - (2 * config.glassClearance);
      } else {
        const daylightW = w - (2 * frameWidth);
        const daylightH = h - (2 * frameWidth);
        glassW = daylightW - (2 * config.glassClearance);
        glassH = daylightH - (2 * config.glassClearance);
      }
      
      const area = (glassW * glassH) / 1000000;
      const weight = area * glassTypeObj.thickness * 2.5;

      panes.push({
        width: Math.round(glassW),
        height: Math.round(glassH),
        type: glassTypeObj.name,
        quantity: 1,
        area: Number(area.toFixed(3)),
        weight: Number(weight.toFixed(2)),
        unitName: unit.name,
        shape: unit.shape || 'rect'
      });
    }
  };

  traverse(unit.rootNode, unit.width, unit.height);
  return panes;
};

export interface QuoteUnitTechnicalSummary {
  elementTitle: string;       // e.g. "Pencere Elementi 1790 mm x 1235 mm"
  unitContent: string;        // e.g. "orta adaptörlü pencere", "vasistas pencere", "Sabit Alan"
  glazingBeadType: string;    // e.g. "Düz Cam Çıtası" or "Oval Cam Çıtası (08-110-00)"
  glassPaneCount: number;     // e.g. 2
  glassThicknessMm: number;   // e.g. 24
  glassAreaSqm: number;       // total net glass area m²
  frameAreaSqm: number;       // outer frame area m²
  glassRatioPct: number;      // Glasanteil Ff % (0..100)
  glassEntrySummary: string;  // e.g. "2 x 24mm kalınlığı için hazırlandı"
}

const ALL_BEAD_CATALOGS = [
  ...KURTOGLU_58T_CATALOG,
  ...KURTOGLU_KTR64T_CATALOG,
  ...KURTOGLU_70T_CATALOG,
  ...KURTOGLU_51LS_CATALOG,
  ...ASAS_RWT64_CATALOG,
  ...ASAS_RWT75_CATALOG,
];

export const getQuoteUnitTechnicalSummary = (
  unit: Unit,
  system: ProfileSystem | undefined,
  lang: Language = 'tr'
): QuoteUnitTechnicalSummary => {
  const isTr = lang === 'tr';
  const sys = system || findSystem(unit.system, PROFILE_SYSTEMS) || PROFILE_SYSTEMS[0];
  const isDoor = isDoorUnit(unit);
  const isSlidingSys = sys.type === 'sliding';
  const sysNameUp = (sys.name || '').toUpperCase();
  const isLiftSlide =
    sysNameUp.includes('LS') ||
    sysNameUp.includes('HBSB') ||
    sysNameUp.includes('KALDIR') ||
    sysNameUp.includes('LIFT');

  // 1. Collect all non-void leaf nodes to derive opening / typology description
  const leaves: WindowNode[] = [];
  const collectLeaves = (node?: WindowNode) => {
    if (!node) return;
    if (node.type === 'container' && node.children && node.children.length > 0) {
      node.children.forEach(collectLeaves);
    } else if (node.type !== 'void') {
      leaves.push(node);
    }
  };
  collectLeaves(unit.rootNode);

  const countBy = {
    fixed: 0,
    tilt: 0,
    turn: 0,
    tiltTurn: 0,
    sliding: 0,
    panel: 0,
  };

  leaves.forEach(leaf => {
    if (leaf.type === 'panel') {
      countBy.panel += 1;
      return;
    }
    const ot = leaf.openingType || 'fixed';
    if (ot === 'tilt') countBy.tilt += 1;
    else if (ot === 'turn-left' || ot === 'turn-right') countBy.turn += 1;
    else if (ot === 'tilt-turn-left' || ot === 'tilt-turn-right') countBy.tiltTurn += 1;
    else if (ot === 'sliding') countBy.sliding += 1;
    else countBy.fixed += 1;
  });

  const hingedOpenCount = countBy.turn + countBy.tiltTurn;
  const totalOpenCount = hingedOpenCount + countBy.tilt + countBy.sliding;

  // Element Title (LogiKal style: "Pencere Elementi 1790 mm x 1235 mm")
  const elementKind = isSlidingSys
    ? isTr ? 'Sürme Elementi' : 'Sliding Element'
    : isDoor
      ? isTr ? 'Kapı Elementi' : 'Door Element'
      : isTr ? 'Pencere Elementi' : 'Window Element';

  const elementTitle = `${elementKind} ${unit.width} mm x ${unit.height} mm`;

  // Unit Content Description (Ünite içeriği)
  let unitContent = '';
  const targetNoun = isDoor
    ? isTr ? 'kapı' : 'door'
    : isTr ? 'pencere' : 'window';

  if (isSlidingSys) {
    if (isLiftSlide) {
      unitContent =
        leaves.length >= 2
          ? isTr
            ? `${leaves.length} kanatlı kaldır sür kapı`
            : `${leaves.length}-leaf lift & slide door`
          : isTr
            ? 'kaldır sür kapı için'
            : 'lift & slide door';
    } else {
      unitContent =
        leaves.length >= 2
          ? isTr
            ? `${leaves.length} kanatlı sürme ${targetNoun}`
            : `${leaves.length}-leaf sliding ${targetNoun}`
          : isTr
            ? `sürme ${targetNoun}`
            : `sliding ${targetNoun}`;
    }
  } else if (totalOpenCount === 0) {
    unitContent =
      countBy.panel > 0 && countBy.fixed === 0
        ? isTr ? 'Sabit Panel Alanı' : 'Fixed Panel Field'
        : isTr ? 'Sabit Alan' : 'Fixed Field';
  } else if (leaves.length === 1) {
    if (countBy.tilt === 1) unitContent = isTr ? 'vasistas pencere' : 'tilt (hopper) window';
    else if (countBy.tiltTurn === 1) unitContent = isTr ? `çift açılım ${targetNoun}` : `tilt & turn ${targetNoun}`;
    else if (countBy.turn === 1) unitContent = isTr ? `tek açılım ${targetNoun}` : `single-turn ${targetNoun}`;
    else if (countBy.sliding === 1) unitContent = isTr ? `sürme ${targetNoun}` : `sliding ${targetNoun}`;
  } else if (leaves.length === 2 && hingedOpenCount === 2 && countBy.fixed === 0) {
    unitContent = isDoor
      ? isTr ? 'çift kanat kapı' : 'double-leaf door'
      : isTr ? 'orta adaptörlü pencere' : 'double sash (flying mullion) window';
  } else {
    const parts: string[] = [];
    if (countBy.tiltTurn > 0) parts.push(isTr ? `${countBy.tiltTurn} çift açılım` : `${countBy.tiltTurn} tilt & turn`);
    if (countBy.turn > 0) parts.push(isTr ? `${countBy.turn} tek açılım` : `${countBy.turn} turn`);
    if (countBy.tilt > 0) parts.push(isTr ? `${countBy.tilt} vasistas` : `${countBy.tilt} tilt`);
    if (countBy.sliding > 0) parts.push(isTr ? `${countBy.sliding} sürme` : `${countBy.sliding} sliding`);
    if (countBy.fixed > 0) parts.push(isTr ? `${countBy.fixed} sabit` : `${countBy.fixed} fixed`);
    unitContent = `${parts.join(' + ')} ${targetNoun}`;
  }

  // Fallback to explicit typology if still blank
  if (!unitContent && unit.typology) {
    unitContent = unit.typology;
  }

  // 2. Glazing Bead Type (Cam Çıtası)
  let glazingBeadType = isTr ? 'Düz Cam Çıtası' : 'Flat Glazing Bead';
  const auxBeadCode = (unit.selectedAuxiliaryProfiles || []).find(code => {
    const up = code.toUpperCase();
    return up.startsWith('08-') || up.includes('CITA') || up.includes('ÇITA') || up.includes('-40');
  });
  const beadLookupCode = auxBeadCode || sys.profileCodes?.glazingBead || '';
  if (beadLookupCode) {
    const matched = ALL_BEAD_CATALOGS.find(c => c.code.toUpperCase() === beadLookupCode.toUpperCase());
    if (matched) {
      const nTr = matched.nameTr.toLowerCase();
      if (nTr.includes('oval') || nTr.includes('round')) {
        glazingBeadType = isTr ? `Oval Cam Çıtası (${matched.code})` : `Round Glazing Bead (${matched.code})`;
      } else if (nTr.includes('geniş') || nTr.includes('wide')) {
        glazingBeadType = isTr ? `Geniş Düz Cam Çıtası (${matched.code})` : `Wide Glazing Bead (${matched.code})`;
      } else {
        glazingBeadType = isTr ? `Düz Cam Çıtası (${matched.code})` : `Flat Glazing Bead (${matched.code})`;
      }
    } else if (auxBeadCode) {
      glazingBeadType = isTr ? `Düz Cam Çıtası (${auxBeadCode})` : `Flat Glazing Bead (${auxBeadCode})`;
    }
  }

  // 3. Glass panes, Glass Ratio (Glasanteil Ff %), and Glass Entry Summary
  const panes = extractGlassPanes(unit, sys);
  const glassTypeObj = GLASS_TYPES.find(g => g.id === unit.glassType) || GLASS_TYPES[0];
  const glassThicknessMm = unit.glassThickness || glassTypeObj?.thickness || 24;
  const glassPaneCount = panes.length;

  const glassAreaSqm = panes.reduce((sum, p) => {
    const w = Math.max(0, p.width);
    const h = Math.max(0, p.height);
    return sum + (w * h) / 1_000_000;
  }, 0);

  const frameAreaSqm =
    unit.width > 0 && unit.height > 0 ? (unit.width * unit.height) / 1_000_000 : 0;

  const rawRatio = frameAreaSqm > 0 ? (glassAreaSqm / frameAreaSqm) * 100 : 0;
  const glassRatioPct = Math.max(0, Math.min(100, rawRatio));

  const glassEntrySummary =
    glassPaneCount > 0
      ? unit.includeGlass === false
        ? isTr
          ? `${glassPaneCount} x ${glassThicknessMm}mm (Cam hariç)`
          : `${glassPaneCount} x ${glassThicknessMm}mm (Glass excluded)`
        : isTr
          ? `${glassPaneCount} x ${glassThicknessMm}mm kalınlığı için hazırlandı`
          : `Prepared for ${glassPaneCount} x ${glassThicknessMm}mm thickness`
      : isTr
        ? 'Cam yok'
        : 'No glass';

  return {
    elementTitle,
    unitContent,
    glazingBeadType,
    glassPaneCount,
    glassThicknessMm,
    glassAreaSqm,
    frameAreaSqm,
    glassRatioPct,
    glassEntrySummary,
  };
};

export const getProjectAccessorySummary = (units: Unit[], accessories: Accessory[]): AccessorySummaryItem[] => {
  const summary: Record<string, AccessorySummaryItem> = {};

  units.forEach(unit => {
    if (!unit || !Number.isFinite(unit.width) || !Number.isFinite(unit.height) || unit.width <= 0 || unit.height <= 0) {
      return;
    }
    const unitQty = unit.quantity || 1;
    const perimeterM = (2 * (unit.width + unit.height)) / 1000;

    const selectedIds = [
      unit.selectedHandle, unit.selectedGasket, unit.selectedHinge, 
      unit.selectedCorner, unit.selectedLock, unit.selectedAutomation,
      unit.selectedLockStriker, unit.selectedDoorCloser, unit.selectedKickplate,
      unit.selectedOther
    ].filter(Boolean) as string[];

    selectedIds.forEach(id => {
      const acc = accessories.find(a => a.id === id);
      if (!acc) return;

      if (!summary[id]) {
        summary[id] = {
          id: acc.id,
          name: acc.name,
          type: acc.type,
          quantity: 0,
          unit: acc.unit
        };
      }

      if (acc.unit === 'pce') {
        summary[id].quantity += unitQty;
      } else {
        summary[id].quantity += perimeterM * unitQty;
      }
    });
  });

  return Object.values(summary);
};
