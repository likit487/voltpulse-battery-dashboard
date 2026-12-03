/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#040912',
          900: '#07101f',
          850: '#091425',
          800: '#0b1729',
          700: '#11213a',
          600: '#1a2d4a',
          500: '#243a5c',
        },
        ink: {
          100: '#eaf2ff',
          200: '#c8d6eb',
          300: '#9fb2cc',
          400: '#7689a4',
          500: '#566a86',
          600: '#3f5370',
        },
        emerald: {
          400: '#34d399',
          500: '#22c55e',
          600: '#16a34a',
        },
        electric: {
          400: '#38bdf8',
          500: '#0ea5e9',
        },
        warning: '#f59e0b',
        danger: '#ef4444',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', 'Inter', 'ui-sans-serif', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 0 0 rgba(255,255,255,0.04) inset, 0 20px 45px -25px rgba(0,0,0,0.8)',
        glow: '0 0 35px -8px rgba(34,197,94,0.45)',
        'glow-blue': '0 0 35px -8px rgba(56,189,248,0.45)',
        'glow-red': '0 0 35px -8px rgba(239,68,68,0.45)',
      },
      backgroundImage: {
        'grid-fade':
          'linear-gradient(to right, rgba(148,163,184,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.06) 1px, transparent 1px)',
      },
      animation: {
        'fade-in': 'fadeIn 0.45s ease-out both',
        'slide-up': 'slideUp 0.5s cubic-bezier(0.22, 1, 0.36, 1) both',
        'pulse-soft': 'pulseSoft 2.6s ease-in-out infinite',
        'pulse-ring': 'pulseRing 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'charge-flow': 'chargeFlow 2.4s linear infinite',
        'bubble': 'bubble 2.8s ease-in-out infinite',
        'shimmer': 'shimmer 2.8s linear infinite',
        'spin-slow': 'spin 9s linear infinite',
        'bolt': 'bolt 1.4s ease-in-out infinite',
        'radar': 'radar 2.5s ease-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.55' },
        },
        pulseRing: {
          '0%': { boxShadow: '0 0 0 0 rgba(34,197,94,0.45)' },
          '70%': { boxShadow: '0 0 0 10px rgba(34,197,94,0)' },
          '100%': { boxShadow: '0 0 0 0 rgba(34,197,94,0)' },
        },
        chargeFlow: {
          '0%': { backgroundPosition: '0% 50%' },
          '100%': { backgroundPosition: '200% 50%' },
        },
        bubble: {
          '0%': { transform: 'translateY(0) scale(0.8)', opacity: '0' },
          '20%': { opacity: '0.75' },
          '100%': { transform: 'translateY(-120px) scale(1.25)', opacity: '0' },
        },
        shimmer: {
          '0%': { transform: 'translateX(-120%)' },
          '100%': { transform: 'translateX(220%)' },
        },
        bolt: {
          '0%, 100%': { opacity: '0.35', transform: 'scale(0.94)' },
          '50%': { opacity: '1', transform: 'scale(1.06)' },
        },
        radar: {
          '0%': { transform: 'scale(0.6)', opacity: '0.8' },
          '100%': { transform: 'scale(2.2)', opacity: '0' },
        },
      },
    },
  },
  plugins: [],
}
