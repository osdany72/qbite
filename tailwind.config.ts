import type { Config } from 'tailwindcss';

const rgb = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: rgb('paper'),
        card: rgb('card'),
        sand: rgb('sand'),
        ink: rgb('ink'),
        'ink-2': rgb('ink-2'),
        muted: rgb('muted'),
        line: rgb('line'),
        brand: {
          DEFAULT: rgb('brand'),
          fg: rgb('brand-fg'),
        },
        accent: {
          DEFAULT: rgb('accent'),
          soft: rgb('accent-soft'),
        },
        // Alias de compatibilidad con la landing inicial
        coral: {
          DEFAULT: rgb('brand'),
          dark: rgb('accent'),
          soft: rgb('accent-soft'),
        },
        gold: {
          DEFAULT: '#F2B45C',
          soft: rgb('gold-soft'),
          deep: rgb('gold-deep'),
        },
        green: {
          DEFAULT: '#1FA855',
          dark: '#0F7A3C',
          soft: rgb('green-soft'),
        },
      },
      fontFamily: {
        sans: ['var(--font-ui)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'Georgia', 'serif'],
      },
      borderRadius: {
        '4xl': '2rem',
      },
      boxShadow: {
        soft: '0 18px 50px -24px rgb(60 30 15 / 0.25)',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fade-in .2s ease-out',
      },
    },
  },
  plugins: [],
};

export default config;
