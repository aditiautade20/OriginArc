import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        alabaster: '#F8F6F1',
        forest: {
          DEFAULT: '#243328',
          light: '#344739',
          dark: '#19241C',
        },
        terracotta: {
          DEFAULT: '#C46D4E',
          light: '#D3866A',
          dark: '#A6563A',
        },
        sand: {
          DEFAULT: '#EAE4D7',
          light: '#F1ECE2',
          dark: '#DCD3C1',
        },
        surface: '#FFFDF9',
        stone: {
          border: '#DDD6C7',
          muted: '#59635B',
          subtle: '#747E76',
        },
        status: {
          success: '#2E5B3E',
          warning: '#9A6324',
          danger: '#9E3B33',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', '"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      letterSpacing: {
        editorial: '0.16em',
        wideLabel: '0.12em',
      },
      maxWidth: {
        editorial: '1400px',
      },
      transitionTimingFunction: {
        editorial: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};

export default config;
