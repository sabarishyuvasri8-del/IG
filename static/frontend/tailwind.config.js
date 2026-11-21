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
          // Graphite surface ramp — app shell → card → raised control
          950: '#08090B',
          900: '#0B0D10',
          850: '#0F1216',
          800: '#14181D',
          700: '#1E232A',
          600: '#2B313A',
          accent: '#22D3EE',
          accentBlue: '#3B82F6',
          critical: '#F43F5E',
          warning: '#F59E0B',
          success: '#10B981',
        }
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      letterSpacing: {
        label: '0.08em',
      },
      boxShadow: {
        'panel': '0 1px 2px rgba(0,0,0,0.35)',
        'lift': '0 1px 2px rgba(0,0,0,0.3), 0 16px 40px -16px rgba(0,0,0,0.7)',
        'dialog': '0 1px 2px rgba(0,0,0,0.4), 0 24px 64px -24px rgba(0,0,0,0.85)',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.98)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'toast-in': {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'shimmer': {
          '0%': { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.15s ease-out both',
        'scale-in': 'scale-in 0.14s ease-out both',
        'toast-in': 'toast-in 0.18s ease-out both',
        'shimmer': 'shimmer 1.4s linear infinite',
      },
    },
  },
  plugins: [],
};
