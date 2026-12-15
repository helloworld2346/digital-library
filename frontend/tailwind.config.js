/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
        serif: ['"Newsreader"', 'Georgia', 'serif'],
      },
      colors: {
        apple: {
          bg: '#FFFFFF',
          surface: '#F5F5F7',
          ink: '#1D1D1F',
          muted: '#6E6E73',
          border: 'rgba(0, 0, 0, 0.08)',
        },
        ruby: {
          50: '#FEF2F2',
          100: '#FEE2E2',
          200: '#FECACA',
          500: '#DC2626',
          600: '#C81E1E',
          700: '#B91C1C',
          800: '#991B1B',
          900: '#7F1D1D',
        },
        bronze: {
          300: '#D4B475',
          400: '#C49A4A',
          500: '#A67C2E',
          600: '#8C6520',
        },
      },
      boxShadow: {
        'apple-sm': '0 1px 2px rgba(0, 0, 0, 0.04), 0 4px 12px rgba(0, 0, 0, 0.03)',
        'apple-md': '0 4px 16px rgba(0, 0, 0, 0.06), 0 12px 32px rgba(0, 0, 0, 0.05)',
        'apple-lg': '0 12px 32px rgba(0, 0, 0, 0.08), 0 24px 64px rgba(0, 0, 0, 0.08)',
        'book-3d': '-12px 18px 34px rgba(15, 23, 42, 0.18), -3px 6px 12px rgba(15, 23, 42, 0.10)',
      },
      transitionTimingFunction: {
        apple: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};
