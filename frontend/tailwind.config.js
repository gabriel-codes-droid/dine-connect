/** @type {import('tailwindcss').Config} */

// One accent (aubergine), one neutral family. Green / amber / red are reserved for status.
const primary = {
  DEFAULT: '#8A2F61',
  light: '#DDA5C3',
  dark: '#702450',
  50: '#FBF4F8',
  100: '#F6E6EF',
  200: '#ECCDDF',
  300: '#DDA5C3',
  400: '#CF83AB',
  500: '#AB4A7E',
  600: '#8A2F61',
  700: '#702450',
  800: '#581D40',
  900: '#421731',
  950: '#280B1D',
};

const gray = {
  50: '#F7F7F8',
  100: '#EFEEF1',
  200: '#E1DFE4',
  300: '#C9C6CE',
  400: '#9A96A1',
  500: '#6C6874',
  600: '#524E5A',
  700: '#3D3944',
  800: '#29262F',
  900: '#1B191F',
  950: '#121014',
};

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary,
        gray,
        'bg-light': gray[50],
        ivory: gray[50],
        'text-main': gray[900],
        'text-muted': gray[500],
        border: gray[200],
        dark: {
          bg: gray[950],
          surface: gray[900],
          card: gray[900],
          border: gray[800],
          text: gray[50],
          muted: gray[400],
        },
        success: { DEFAULT: '#15803D', light: '#F0FDF4', dark: '#166534' },
        danger: { DEFAULT: '#DC2626', light: '#FEF2F2', dark: '#991B1B' },
        warning: { DEFAULT: '#B45309', light: '#FFFBEB', dark: '#92400E' },
      },

      fontFamily: {
        sans: ['"Hanken Grotesk Variable"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },

      // Radius rule: controls are 10px, cards and panels are 16px, badges are full.
      borderRadius: { md: '10px', lg: '10px', xl: '10px', '2xl': '16px' },

      boxShadow: {
        soft: '0 1px 2px 0 rgb(40 11 29 / 0.04)',
        card: '0 8px 24px -14px rgb(40 11 29 / 0.28)',
        elevated: '0 20px 44px -20px rgb(40 11 29 / 0.38)',
      },

      animation: {
        'fade-in': 'fadeIn 0.4s ease-out',
        'slide-up': 'slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) both',
      },

      keyframes: {
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
