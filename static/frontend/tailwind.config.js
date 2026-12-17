/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        apple: {
          bg: 'var(--bg)',
          bg2: 'var(--bg-2)',
          grouped: 'var(--bg-grouped)',
          cell: 'var(--bg-cell)',
          elevated: 'var(--bg-elevated)',
          label: 'var(--label)',
          label2: 'var(--label-2)',
          label3: 'var(--label-3)',
          separator: 'var(--separator)',
          fill: 'var(--fill)',
          fill2: 'var(--fill-2)',
          accent: 'var(--accent)',
          accentFill: 'var(--accent-fill)',
          accentText: 'var(--accent-text)',
          red: 'var(--red)',
          redText: 'var(--red-text)',
          green: 'var(--green)',
          greenText: 'var(--green-text)',
          orange: 'var(--orange)',
          orangeText: 'var(--orange-text)',
        },
        sentinel: {
          950: 'var(--bg-grouped)',
          900: 'var(--bg-2)',
          850: 'var(--bg-cell)',
          800: 'var(--bg-elevated)',
          700: 'var(--fill)',
          600: 'var(--separator)',
          accent: 'var(--accent)',
          accentBlue: 'var(--accent-fill)',
          critical: 'var(--red)',
          warning: 'var(--orange)',
          success: 'var(--green)',
        },
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Text"',
          '"SF Pro Display"',
          '"Segoe UI"',
          'Roboto',
          '"Helvetica Neue"',
          'Arial',
          'sans-serif',
        ],
        mono: [
          'ui-monospace',
          '"SF Mono"',
          'Menlo',
          'Consolas',
          'monospace',
        ],
      },
      borderRadius: {
        'apple-sm': 'var(--radius-sm)',
        'apple-md': 'var(--radius-md)',
        'apple-lg': 'var(--radius-lg)',
      },
      boxShadow: {
        'apple-card': '0 1px 2px rgba(0,0,0,0.04)',
        'apple-sheet': '0 20px 50px -12px rgba(0,0,0,0.28)',
        'apple-segment': '0 1px 2px rgba(0,0,0,0.12), 0 3px 8px rgba(0,0,0,0.06)',
        'panel': '0 1px 2px rgba(0,0,0,0.05)',
        'lift': '0 12px 32px -10px rgba(0,0,0,0.22)',
        'dialog': '0 24px 64px -16px rgba(0,0,0,0.32)',
      },
      transitionTimingFunction: {
        'apple': 'cubic-bezier(0.32, 0.72, 0, 1)',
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
        'sheet-in': {
          '0%': { opacity: '0', transform: 'translateY(12px) scale(0.985)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'toast-in': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'shimmer': {
          '0%': { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.2s cubic-bezier(0.32, 0.72, 0, 1) both',
        'scale-in': 'scale-in 0.22s cubic-bezier(0.32, 0.72, 0, 1) both',
        'sheet-in': 'sheet-in 0.32s cubic-bezier(0.32, 0.72, 0, 1) both',
        'toast-in': 'toast-in 0.25s cubic-bezier(0.32, 0.72, 0, 1) both',
        'shimmer': 'shimmer 1.4s linear infinite',
      },
    },
  },
  plugins: [],
};
