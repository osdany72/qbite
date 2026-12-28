import type { CSSProperties } from 'react';

export interface MenuThemeTokens {
  id: string;
  name: string;
  dark: boolean;
  bg: string;
  surface: string;
  surface2: string;
  text: string;
  muted: string;
  border: string;
  accent: string;
  accentFg: string;
}

export const MENU_THEMES: MenuThemeTokens[] = [
  {
    id: 'clasico',
    name: 'Clásico',
    dark: false,
    bg: '#FFF8F2',
    surface: '#FFFFFF',
    surface2: '#FBF1E8',
    text: '#1E1410',
    muted: '#74635A',
    border: '#EADDD3',
    accent: '#C93C16',
    accentFg: '#FFFFFF',
  },
  {
    id: 'oscuro',
    name: 'Oscuro',
    dark: true,
    bg: '#12100D',
    surface: '#1C1814',
    surface2: '#25201A',
    text: '#F8F0E5',
    muted: '#C4B39F',
    border: '#D9B25F', // bordes dorados
    accent: '#E8B25C',
    accentFg: '#1A130A',
  },
  {
    id: 'elegante',
    name: 'Elegante',
    dark: false,
    bg: '#FBF5EF',
    surface: '#FFFFFF',
    surface2: '#F5EAE2',
    text: '#2A1518',
    muted: '#7A6468',
    border: '#E3CFC2',
    accent: '#7B1E2B',
    accentFg: '#FFFFFF',
  },
  {
    id: 'minimal',
    name: 'Minimal',
    dark: false,
    bg: '#FFFFFF',
    surface: '#FAFAFA',
    surface2: '#F4F4F4',
    text: '#111111',
    muted: '#666666',
    border: '#E5E5E5',
    accent: '#111111',
    accentFg: '#FFFFFF',
  },
  {
    id: 'brasas',
    name: 'Brasas',
    dark: true,
    bg: '#0F0E0D',
    surface: '#1B1917',
    surface2: '#26221E',
    text: '#F6F1EA',
    muted: '#BDB2A6',
    border: '#C9974E', // bordes dorados cálidos
    accent: '#FF7A33',
    accentFg: '#1A0E07',
  },
];

export function getMenuTheme(id: string): MenuThemeTokens {
  return MENU_THEMES.find((t) => t.id === id) ?? MENU_THEMES[0];
}

function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex([r, g, b]: [number, number, number]) {
  const h = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

function mix(a: string, b: string, t: number) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  if (!ca || !cb) return a;
  return rgbToHex([ca[0] + (cb[0] - ca[0]) * t, ca[1] + (cb[1] - ca[1]) * t, ca[2] + (cb[2] - ca[2]) * t]);
}

function luminance(hex: string) {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0.5;
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function readableOn(hex: string) {
  return luminance(hex) > 0.45 ? '#1A130A' : '#FFFFFF';
}

/**
 * Variables CSS del menú público. El color de marca propio (Premium) solo
 * sustituye el acento; el resto del tema se mantiene legible.
 */
export function menuCssVars(themeId: string, brandColor: string | null | undefined): CSSProperties {
  const t = getMenuTheme(themeId);
  let accent = t.accent;
  let accentFg = t.accentFg;
  // En temas oscuros, un color de marca demasiado oscuro pierde contraste: lo aclaramos.
  if (brandColor && /^#[0-9a-fA-F]{6}$/.test(brandColor)) {
    accent = t.dark && luminance(brandColor) < 0.22 ? mix(brandColor, '#FFFFFF', 0.5) : brandColor;
    accentFg = readableOn(accent);
  }
  const accentStrong = t.dark && luminance(accent) < 0.3 ? mix(accent, '#FFFFFF', 0.55) : accent;
  const vars: Record<string, string> = {
    '--m-bg': t.bg,
    '--m-surface': t.surface,
    '--m-surface-2': t.surface2,
    '--m-text': t.text,
    '--m-muted': t.muted,
    '--m-border': t.border,
    '--m-accent': accent,
    '--m-accent-fg': accentFg,
    '--m-accent-strong': accentStrong,
    '--m-accent-soft': mix(t.surface, accent, t.dark ? 0.16 : 0.1),
    '--m-accent-ring': mix(t.bg, accent, 0.3),
  };
  return vars as CSSProperties;
}
