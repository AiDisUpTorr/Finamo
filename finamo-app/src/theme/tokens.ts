import { Platform } from 'react-native';

export const colors = {
  obsidian: '#070B14',
  obsidianInput: 'rgba(7, 11, 20, 0.76)',
  obsidianFocus: 'rgba(10, 16, 30, 0.92)',
  obsidianInner: 'rgba(7, 11, 20, 0.58)',
  midnight: '#0D1B2A',
  slatecool: '#6B7F99',

  // Glass surfaces (1:1 app_layout.html & landing.html)
  glassSurface: 'rgba(14, 23, 42, 0.74)',
  glassSurfaceDeep: 'rgba(10, 16, 30, 0.86)',
  glassPill: 'rgba(255, 255, 255, 0.06)',
  navbarBlack: 'rgba(5, 7, 12, 0.92)',

  // Borders & hairlines
  border: 'rgba(255, 255, 255, 0.12)',
  borderSubtle: 'rgba(255, 255, 255, 0.07)',
  borderInput: 'rgba(255, 255, 255, 0.14)',
  borderNavbar: 'rgba(209, 213, 219, 0.32)',

  // Typography grays
  white: '#F8FAFC',
  pureWhite: '#FFFFFF',
  slate100: '#F1F5F9',
  slate200: '#E2E8F0',
  slate300: '#CBD5E1',
  slate400: '#94A3B8',
  slate500: '#64748B',

  // Brand accents
  gold: '#D4AF37',
  amber300: '#FCD34D',
  amber200: '#FDE68A',
  goldSoft: 'rgba(212, 175, 55, 0.15)',
  goldBorder: 'rgba(212, 175, 55, 0.32)',
  goldFocusRing: 'rgba(212, 175, 55, 0.18)',

  electric: '#4F8BFF',
  blue500: '#3B82F6',
  blue300: '#93C5FD',
  blue200: '#BFDBFE',
  electricSoft: 'rgba(79, 139, 255, 0.15)',
  electricBorder: 'rgba(79, 139, 255, 0.30)',

  emerald: '#10B981',
  emerald300: '#6EE7B7',
  emerald200: '#A7F3D0',
  emeraldSoft: 'rgba(16, 185, 129, 0.15)',
  emeraldBorder: 'rgba(16, 185, 129, 0.34)',

  rose: '#F43F5E',
  red500: '#EF4444',
  rose400: '#FB7185',
  rose300: '#FDA4AF',
  rose200: '#FECDD3',
  roseSoft: 'rgba(244, 63, 94, 0.15)',
  roseBorder: 'rgba(244, 63, 94, 0.35)',

  // Terms & Privacy dedicated legal atmospheres (1:1 terms.html & privacy.html)
  legalNavyDeep: '#060D1F',
  legalNavy: '#0D1E42',
  legalNavyMid: '#162D5E',
  legalNavyCard: 'rgba(11, 24, 54, 0.84)',
  legalNavyBorder: 'rgba(59, 130, 246, 0.24)',
  legalBlueBright: '#2563EB',

  termsTeal: '#0D9488',
  termsTealBright: '#14B8A6',
  termsTealSoftText: '#5EEAD4',
  termsTealAccent: '#2DD4BF',
  termsTealBg: 'rgba(13, 148, 136, 0.20)',
  termsTealBorder: 'rgba(20, 184, 166, 0.38)',

  privacyRed: '#DC2626',
  privacyRedBright: '#EF4444',
  privacyRedSoftText: '#FCA5A5',
  privacyRedAccent: '#F87171',
  privacyRedBg: 'rgba(220, 38, 38, 0.18)',
  privacyRedBorder: 'rgba(239, 68, 68, 0.36)',
} as const;

export const fonts = {
  display: Platform.select({
    web: '"Plus Jakarta Sans", "Inter", system-ui, -apple-system, sans-serif',
    ios: 'System',
    default: 'sans-serif-medium',
  }) as string,
  sans: Platform.select({
    web: '"Inter", system-ui, -apple-system, sans-serif',
    ios: 'System',
    default: 'sans-serif',
  }) as string,
  mono: Platform.select({
    web: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    ios: 'Menlo',
    default: 'monospace',
  }) as string,
} as const;

let webStylesInjected = false;

/**
 * Injects Google Fonts (Plus Jakarta Sans, Inter, JetBrains Mono) and
 * dark-scheme form/control styles on Web so web builds render identically to templates/*.html.
 */
export function ensureWebFontsAndStyles(): void {
  if (Platform.OS !== 'web' || typeof document === 'undefined' || webStylesInjected) {
    return;
  }
  webStylesInjected = true;

  const fontLink = document.createElement('link');
  fontLink.rel = 'stylesheet';
  fontLink.href =
    'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap';
  document.head.appendChild(fontLink);

  const styleEl = document.createElement('style');
  styleEl.id = 'finamo-web-lux-styles';
  styleEl.textContent = `
    :root { color-scheme: dark; }
    html, body, #root {
      background-color: #070B14;
      color: #F8FAFC;
      font-family: 'Inter', sans-serif;
    }
    ::selection {
      background: rgba(212, 175, 55, 0.30);
      color: #FFFFFF;
    }
    .finamo-input-web, .finamo-select-web {
      background: rgba(7, 11, 20, 0.76);
      border: 1px solid rgba(255, 255, 255, 0.14);
      color: #F8FAFC;
      font-family: 'Inter', sans-serif;
      outline: none;
      box-sizing: border-box;
      transition: border-color 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease;
    }
    .finamo-input-web:focus, .finamo-select-web:focus {
      border-color: #D4AF37;
      box-shadow: 0 0 0 3px rgba(212, 175, 55, 0.16);
      background: rgba(10, 16, 30, 0.92);
    }
    .finamo-select-web option {
      background-color: #0D1B2A;
      color: #F8FAFC;
    }
    .finamo-month-web {
      background: transparent;
      border: none;
      color: #E2E8F0;
      font-family: 'Inter', sans-serif;
      font-size: 12px;
      font-weight: 600;
      outline: none;
      color-scheme: dark;
    }
    .finamo-range-web {
      width: 100%;
      accent-color: #FBBF24;
      cursor: pointer;
    }
    @keyframes finamoRingPulse {
      0%, 100% {
        box-shadow: 0 0 0 0 rgba(212, 175, 55, 0.28), 0 12px 32px rgba(0, 0, 0, 0.5);
      }
      50% {
        box-shadow: 0 0 0 14px rgba(212, 175, 55, 0), 0 12px 36px rgba(79, 139, 255, 0.28);
      }
    }
  `;
  document.head.appendChild(styleEl);
}
