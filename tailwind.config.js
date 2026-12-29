/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Schibsted Grotesk"', 'system-ui', 'sans-serif'] },
      colors: {
        // Cartão de registo da mesa
        card: { DEFAULT: '#F1F5F0', line: '#CBD8CC', soft: '#E1EAE1' },
        ink: { DEFAULT: '#0B2A1D', soft: '#46614F' },
        player: '#1F4FC4',
        banker: '#C4202F',
        tie: '#A87400',
        gold: { DEFAULT: '#E9C46A', light: '#F6DE9C', dark: '#B88A2B' },
        // Toda a app usa estes tons: mudar aqui muda todas as páginas
        zinc: {
          300: '#DAE8DE',
          400: '#B5CDBD',
          500: '#9ABAA6',
          600: '#8DB09A',
          700: '#2F6B4C',
          800: '#1B4E36',
          900: '#0F3B28',
          950: '#082A1C',
        },
        purple: { 300: '#F6DE9C', 400: '#E9C46A', 500: '#B88A2B', 600: '#8A6518', 900: '#1B4E36' },
        indigo: { 300: '#F6DE9C', 400: '#E9C46A', 500: '#B88A2B', 600: '#8A6518' },
      },
    },
  },
  plugins: [],
};
