import { PalettePreset, ThemeCustomization, ThemeMode, ThemeVariables } from '../types';

export const PALETTE_PRESETS: PalettePreset[] = [
  {
    id: 'autumn',
    name: 'Осінній бурштин',
    description: 'Теплий пергамент, кленова теракота й золотий бурштин',
    light: {
      bgCanvas: '#FBF7F1',
      bgCard: '#FFFDF9',
      bgSubtle: '#F3EAE0',
      borderHairline: '#E2D3C0',
      textPrimary: '#2A1F18',
      textSecondary: '#6D5A4B',
      accent: '#A64B22',
      accentHover: '#8C3C18',
      accentFg: '#FFFDF9',
      tagBg: '#F5E5D2',
      tagText: '#783313',
    },
    dark: {
      bgCanvas: '#110D0A',
      bgCard: '#1A1410',
      bgSubtle: '#261D17',
      borderHairline: '#3E2F23',
      textPrimary: '#F9F2EA',
      textSecondary: '#C5B3A1',
      accent: '#E09145',
      accentHover: '#EC9F55',
      accentFg: '#130E0A',
      tagBg: '#322217',
      tagText: '#F5CB96',
    },
  },
  {
    id: 'lavender',
    name: 'Лавандовий графіт',
    description: 'Вечірнє чорнило та приглушена лаванда',
    light: {
      bgCanvas: '#F6F6FB',
      bgCard: '#FDFDFF',
      bgSubtle: '#ECECF6',
      borderHairline: '#E0E0EF',
      textPrimary: '#23232E',
      textSecondary: '#666680',
      accent: '#6469A6',
      accentHover: '#555A98',
      accentFg: '#FDFDFF',
      tagBg: '#E3E4F5',
      tagText: '#3F4380',
    },
    dark: {
      bgCanvas: '#09090E',
      bgCard: '#13141D',
      bgSubtle: '#1D1E2B',
      borderHairline: '#2D2F45',
      textPrimary: '#F6F7FC',
      textSecondary: '#B4B6CF',
      accent: '#B6BAFF',
      accentHover: '#CDD0FF',
      accentFg: '#09090E',
      tagBg: '#272947',
      tagText: '#E2E4FF',
    },
  },
  {
    id: 'sage',
    name: 'Шавлієвий туман',
    description: 'Спокійний м’ятно-зелений пастель',
    light: {
      bgCanvas: '#F4F8F6',
      bgCard: '#FBFEFC',
      bgSubtle: '#E8F0EC',
      borderHairline: '#D7E3DC',
      textPrimary: '#1E2924',
      textSecondary: '#5A6E64',
      accent: '#4F7A65',
      accentHover: '#416654',
      accentFg: '#FBFEFC',
      tagBg: '#DFECE5',
      tagText: '#2E5241',
    },
    dark: {
      bgCanvas: '#070C0A',
      bgCard: '#101915',
      bgSubtle: '#192620',
      borderHairline: '#263B32',
      textPrimary: '#F2F8F5',
      textSecondary: '#AFC4B9',
      accent: '#8EE0B6',
      accentHover: '#ACEBD0',
      accentFg: '#070C0A',
      tagBg: '#1C352A',
      tagText: '#D5F7E6',
    },
  },
  {
    id: 'rose',
    name: 'Приглушена троянда',
    description: 'Пудровий пил та м’який сливовий тон',
    light: {
      bgCanvas: '#FAF5F7',
      bgCard: '#FFFCFD',
      bgSubtle: '#F2E9ED',
      borderHairline: '#E8DAE0',
      textPrimary: '#2D2227',
      textSecondary: '#735E67',
      accent: '#996277',
      accentHover: '#825063',
      accentFg: '#FFFCFD',
      tagBg: '#F2E1E8',
      tagText: '#69394C',
    },
    dark: {
      bgCanvas: '#0E090C',
      bgCard: '#181115',
      bgSubtle: '#231A1F',
      borderHairline: '#422E39',
      textPrimary: '#FAF3F6',
      textSecondary: '#CCAFC0',
      accent: '#F0A8C3',
      accentHover: '#F7C2D6',
      accentFg: '#0E090C',
      tagBg: '#3D232F',
      tagText: '#FFE1ED',
    },
  },
  {
    id: 'sky',
    name: 'Ранкове небо',
    description: 'Димчасто-блакитний і морський графіт',
    light: {
      bgCanvas: '#F4F7FB',
      bgCard: '#FCFDFF',
      bgSubtle: '#E9EFF7',
      borderHairline: '#D9E2EE',
      textPrimary: '#1F2630',
      textSecondary: '#5B687A',
      accent: '#52749C',
      accentHover: '#446185',
      accentFg: '#FCFDFF',
      tagBg: '#E1EAF5',
      tagText: '#2E4B6E',
    },
    dark: {
      bgCanvas: '#080C12',
      bgCard: '#111722',
      bgSubtle: '#1A2330',
      borderHairline: '#2B3B4E',
      textPrimary: '#F3F7FD',
      textSecondary: '#AEC0D6',
      accent: '#94C2F7',
      accentHover: '#B5D6FA',
      accentFg: '#080C12',
      tagBg: '#1D2F47',
      tagText: '#DBEBFF',
    },
  },
  {
    id: 'stone',
    name: 'Нейтральний алебастр',
    description: 'Стриманий камінь і м’який монохром',
    light: {
      bgCanvas: '#F6F6F7',
      bgCard: '#FFFFFF',
      bgSubtle: '#ECECEE',
      borderHairline: '#DFDFE4',
      textPrimary: '#222226',
      textSecondary: '#686870',
      accent: '#595966',
      accentHover: '#474752',
      accentFg: '#FFFFFF',
      tagBg: '#E8E8EC',
      tagText: '#383842',
    },
    dark: {
      bgCanvas: '#0A0A0C',
      bgCard: '#141418',
      bgSubtle: '#1E1E25',
      borderHairline: '#32323D',
      textPrimary: '#F7F7FA',
      textSecondary: '#B6B6C4',
      accent: '#E2E2EC',
      accentHover: '#F5F5FA',
      accentFg: '#0A0A0C',
      tagBg: '#2B2B36',
      tagText: '#F2F2FA',
    },
  },
];

export const CUSTOM_PASTEL_SWATCHES = {
  accents: [
    { label: 'Кленова теракота', hex: '#A64B22' },
    { label: 'Золотий бурштин', hex: '#B4691E' },
    { label: 'Осінній багрянець', hex: '#963A2E' },
    { label: 'Шавлієвий мох', hex: '#4F7A65' },
    { label: 'Теплий какао', hex: '#7A5E48' },
    { label: 'Лавандовий графіт', hex: '#6469A6' },
  ],
  lightCanvases: [
    { label: 'Осінній пергамент', canvas: '#FBF7F1', card: '#FFFDF9' },
    { label: 'Теплий льон', canvas: '#F7F0E6', card: '#FFFDF9' },
    { label: 'М’який папір', canvas: '#F6F6FB', card: '#FDFDFF' },
    { label: 'Чистий туман', canvas: '#F4F8F6', card: '#FBFEFC' },
    { label: 'Пудрова роса', canvas: '#FAF5F7', card: '#FFFCFD' },
  ],
  darkCanvases: [
    { label: 'Тепле еспресо', canvas: '#110D0A', card: '#1A1410' },
    { label: 'Темний горіх', canvas: '#15100C', card: '#201813' },
    { label: 'Вечірній графіт', canvas: '#09090E', card: '#13141D' },
    { label: 'Нічний ліс', canvas: '#070C0A', card: '#101915' },
    { label: 'Сливова ніч', canvas: '#0E090C', card: '#181115' },
  ],
};

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const num = parseInt(
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean,
    16,
  );
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixHex(hexA: string, hexB: string, weightB: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const w = Math.max(0, Math.min(1, weightB));
  return rgbToHex(
    a.r * (1 - w) + b.r * w,
    a.g * (1 - w) + b.g * w,
    a.b * (1 - w) + b.b * w,
  );
}

function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function resolveThemeVariables(
  customization: ThemeCustomization,
  mode: ThemeMode,
): ThemeVariables {
  const basePreset =
    PALETTE_PRESETS.find((p) => p.id === customization.paletteId) ||
    PALETTE_PRESETS[0];

  if (customization.paletteId !== 'custom') {
    return mode === 'light' ? basePreset.light : basePreset.dark;
  }

  const defaultVars = mode === 'light' ? basePreset.light : basePreset.dark;
  const bgCanvas = customization.customCanvas || defaultVars.bgCanvas;
  const bgCard =
    customization.customCard ||
    (mode === 'light'
      ? mixHex(bgCanvas, '#FFFFFF', 0.65)
      : mixHex(bgCanvas, '#FFFFFF', 0.065));

  const rawAccent = customization.customAccent || defaultVars.accent;
  // Ensure accent stays comfortable & high-contrast for the active mode
  const accent =
    mode === 'light'
      ? getRelativeLuminance(rawAccent) > 0.45
        ? mixHex(rawAccent, '#1C1C26', 0.35)
        : rawAccent
      : getRelativeLuminance(rawAccent) < 0.42
        ? mixHex(rawAccent, '#FFFFFF', 0.5)
        : rawAccent;

  const accentHover =
    mode === 'light'
      ? mixHex(accent, '#000000', 0.14)
      : mixHex(accent, '#FFFFFF', 0.2);

  const accentFg =
    getRelativeLuminance(accent) > 0.38 ? '#130E0A' : '#FFFDF9';

  const borderHairline =
    mode === 'light'
      ? mixHex(bgCanvas, '#2A1F18', 0.12)
      : mixHex(bgCanvas, '#F9E8D4', 0.2);

  const bgSubtle =
    mode === 'light'
      ? mixHex(bgCanvas, '#2A1F18', 0.055)
      : mixHex(bgCanvas, '#F9E8D4', 0.11);

  const tagBg =
    mode === 'light'
      ? mixHex(bgCanvas, accent, 0.16)
      : mixHex(bgCanvas, accent, 0.25);

  const tagText =
    mode === 'light'
      ? mixHex(accent, '#2A1F18', 0.32)
      : mixHex(accent, '#FFF8EE', 0.55);

  return {
    bgCanvas,
    bgCard,
    bgSubtle,
    borderHairline,
    textPrimary: defaultVars.textPrimary,
    textSecondary: defaultVars.textSecondary,
    accent,
    accentHover,
    accentFg,
    tagBg,
    tagText,
  };
}
