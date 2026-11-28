/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      colors: {
        surface: '#F8F9FF',
        'surface-low': '#EFF4FF',
        'surface-container': '#E5EEFF',
        'surface-high': '#DCE9FF',
        primary: '#006948',
        'primary-dark': '#00855D',
        'primary-fixed': '#85F8C4',
        'primary-dim': '#68DBA9',
        secondary: '#565E74',
        tertiary: '#4B41E1',
        'tertiary-container': '#645EFB',
        'on-surface': '#0B1C30',
        'on-surface-variant': '#3D4A42',
        'outline-variant': '#BCCAC0',
        'inverse-surface': '#213145',
        'inverse-on-surface': '#EAF1FF',
        error: '#BA1A1A',
        'error-soft': '#FFDAD6',
        'secondary-container': '#DAE2FD',
      },
      boxShadow: {
        card: '0 1px 8px rgba(0,0,0,0.04)',
        'card-md': '0 2px 12px rgba(0,0,0,0.08)',
      },
    },
  },
  plugins: [],
}
