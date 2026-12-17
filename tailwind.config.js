/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: '#0077E6', dark: '#005BB5', light: '#E6F1FD' },
        surface: '#F8FAFC',
      },
    },
  },
  plugins: [],
}
