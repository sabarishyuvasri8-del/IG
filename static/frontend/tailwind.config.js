/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        sentinel: {
          950: '#060913',
          900: '#0B1120',
          850: '#10182C',
          800: '#1E293B',
          700: '#334155',
          600: '#475569',
          accent: '#06B6D4', // Cyan
          accentBlue: '#3B82F6', // Electric Blue
          critical: '#F43F5E', // Rose 500
          warning: '#F59E0B', // Amber 500
          success: '#10B981', // Emerald 500
        }
      }
    },
  },
  plugins: [],
}

