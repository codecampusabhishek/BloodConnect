/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        burgundy: {
          DEFAULT: '#941B27',
          dark: '#7F1521',
          crimson: '#B51F32',
          light: '#F8EAEB',
          soft: '#FAECEE'
        },
        offwhite: '#FAF8F6',
        neutralgrey: '#F3F3F3',
        bordergrey: '#E7E2E0',
        darktext: '#242424',
        subtext: '#737373'
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        editorial: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif']
      }
    },
  },
  plugins: [],
}
