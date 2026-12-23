/**
 * Architectural RAL, anodized, woodgrain, and raw aluminum hex color resolver
 * for realistic colored 2D elevation previews in proposals.
 */

const RAL_HEX_MAP: Record<string, string> = {
  // Whites & Creams
  '1013': '#E3D9C6',
  '1015': '#E6D2B5',
  '9001': '#E9E0D2',
  '9002': '#D7D5CB',
  '9003': '#ECECE7',
  '9010': '#F1ECE1',
  '9016': '#F1F0EA',
  // Blacks & Graphites
  '9004': '#2B2B2C',
  '9005': '#1C1F22',
  '9011': '#292C2F',
  '9017': '#1E1E1E',
  // Metallics
  '9006': '#A1A1A0',
  '9007': '#878581',
  // Greys & Beige-Greys (incl. RAL 7006)
  '7001': '#8C969D',
  '7004': '#9B9B9B',
  '7005': '#6B716F',
  '7006': '#766A5E',
  '7011': '#52595D',
  '7012': '#575D5E',
  '7015': '#4D5258',
  '7016': '#383E42',
  '7021': '#2F3234',
  '7022': '#4B4D46',
  '7024': '#45494E',
  '7030': '#928E85',
  '7031': '#5B686D',
  '7032': '#B5B0A1',
  '7035': '#C5C7C4',
  '7036': '#979392',
  '7037': '#7A7B7A',
  '7038': '#B0B0A9',
  '7039': '#6B665E',
  '7040': '#989EA1',
  '7042': '#8E9291',
  '7043': '#4F5250',
  '7044': '#B7B3A8',
  '7046': '#7E868A',
  '7047': '#C8C8C7',
  '7048': '#817B73',
  // Browns & Bronzes
  '8003': '#7E4B26',
  '8004': '#8D4931',
  '8007': '#6F4A2F',
  '8011': '#5A3826',
  '8014': '#49392D',
  '8016': '#4C2F26',
  '8017': '#44322D',
  '8019': '#3D3635',
  '8022': '#1A1718',
  '8025': '#755847',
  '8028': '#513A2A',
  // Greens / Blues / Reds
  '3000': '#A72920',
  '3004': '#6B1C23',
  '3005': '#59191F',
  '5010': '#004F7C',
  '5011': '#1A2B3C',
  '5014': '#637D96',
  '6005': '#114232',
  '6009': '#27352A',
};

export function resolveProfileHexColor(specificColor?: string, colorGroupId?: string): string {
  const candidates = [specificColor || '', colorGroupId || ''].filter(Boolean);

  for (const raw of candidates) {
    const s = raw.trim();
    if (!s) continue;

    // 1. Direct hex value
    const hexMatch = s.match(/#([0-9a-fA-F]{6})\b/);
    if (hexMatch) return `#${hexMatch[1]}`;

    // 2. 4-digit RAL code match (e.g. "RAL 7006", "7016 Mat", "ral7016")
    const ralMatch = s.match(/\b([1-9]\d{3})\b/);
    if (ralMatch && RAL_HEX_MAP[ralMatch[1]]) {
      return RAL_HEX_MAP[ralMatch[1]];
    }

    // 3. Descriptive Turkish/English surface color keywords
    const low = s.toLowerCase();
    if (low.includes('antrasit') || low.includes('anthracite')) return '#383E42';
    if (low.includes('bej gri') || low.includes('beige grey') || low.includes('taupe')) return '#766A5E';
    if (low.includes('siyah') || low.includes('black')) return '#1E2124';
    if (low.includes('beyaz') || low.includes('white')) return '#F1F0EA';
    if (low.includes('şampanya') || low.includes('sampanya') || low.includes('champagne')) return '#C6B69C';
    if (low.includes('bronz') || low.includes('bronze')) return '#6B5344';
    if (low.includes('altın meşe') || low.includes('altin mese') || low.includes('golden oak') || low.includes('meşe')) return '#8B5A2B';
    if (low.includes('ceviz') || low.includes('walnut')) return '#5A3A24';
    if (low.includes('maun') || low.includes('mahogany')) return '#5E2A22';
    if (low.includes('ahşap') || low.includes('ahsap') || low.includes('wood')) return '#7A4F2B';
    if (low.includes('kahve') || low.includes('brown')) return '#4C362C';
    if (low.includes('krem') || low.includes('cream') || low.includes('bej') || low.includes('beige')) return '#E3D9C6';
    if (low.includes('eloksal') || low.includes('anodiz') || low.includes('natürel') || low.includes('naturel') || low.includes('gümüş') || low.includes('silver') || low.includes('inox')) return '#B8BDC2';
    if (low.includes('koyu gri') || low.includes('dark grey')) return '#4B5055';
    if (low.includes('açık gri') || low.includes('light grey') || low.includes('gri')) return '#94999E';
    if (low.includes('lacivert') || low.includes('navy')) return '#1F3449';
    if (low.includes('yeşil') || low.includes('yesil') || low.includes('green')) return '#274437';
    if (low.includes('pres') || low.includes('ham') || low.includes('raw') || low.includes('mill')) return '#CBD2D9';
  }

  // Soft architectural neutral fallback for standard profiles
  return '#E2E8F0';
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [226, 232, 240];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function isDarkHex(hex: string): boolean {
  const [r, g, b] = parseHexRgb(hex);
  // Perceived luminance
  return (0.299 * r + 0.587 * g + 0.114 * b) < 120;
}

export function adjustHexBrightness(hex: string, delta: number): string {
  const [r, g, b] = parseHexRgb(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v + delta)));
  const toHex = (v: number) => clamp(v).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}
