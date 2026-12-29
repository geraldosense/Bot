/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Schibsted Grotesk"', 'system-ui', 'sans-serif'] },
      colors: {
        // Cartão de registo da mesa
        card: { DEFAULT: '#EDF2F8', line: '#CBD6E4', soft: '#DFE7F1' },
        ink: { DEFAULT: '#0E1D33', soft: '#4A5D78' },
        player: '#2456C7',
        banker: '#C8283C',
        tie: '#A87400',
        // Toda a app usa estes tons: mudar aqui muda todas as páginas
        zinc: {
          300: '#D3DCE8',
          400: '#B4C1D4',
          500: '#98A9C2',
          600: '#8A9CB7',
          700: '#33507A',
          800: '#223A5C',
          900: '#152843',
          950: '#0E1D33',
        },
        purple: { 300: '#B7D0F7', 400: '#93B9F2', 500: '#4C84DA', 600: '#2B66C4', 900: '#1B3B6B' },
        indigo: { 300: '#B7D0F7', 400: '#93B9F2', 500: '#4C84DA', 600: '#2B66C4' },
      },
    },
  },
  plugins: [],
};
