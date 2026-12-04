/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '-apple-system',
          '"SF Pro Text"',
          '"SF Pro Display"',
          'BlinkMacSystemFont',
          'system-ui',
          'sans-serif'
        ]
      },
      colors: {
        ios: {
          bg: 'var(--ios-bg)',
          card: 'var(--ios-card)',
          elevated: 'var(--ios-elevated)',
          separator: 'var(--ios-separator)',
          label: 'var(--ios-label)',
          secondary: 'var(--ios-secondary-label)',
          tertiary: 'var(--ios-tertiary-label)',
          fill: 'var(--ios-fill)',
          blue: 'var(--ios-blue)',
          green: 'var(--ios-green)',
          orange: 'var(--ios-orange)',
          red: 'var(--ios-red)',
          indigo: 'var(--ios-indigo)',
          teal: 'var(--ios-teal)'
        }
      },
      borderRadius: {
        'ios-row': '12px',
        'ios-card': '18px',
        'ios-sheet': '20px'
      },
      fontSize: {
        'ios-large-title': ['2.125rem', { lineHeight: '1.15', letterSpacing: '-0.022em', fontWeight: '700' }],
        'ios-title-2': ['1.375rem', { lineHeight: '1.27', letterSpacing: '-0.015em', fontWeight: '700' }],
        'ios-headline': ['1.0625rem', { lineHeight: '1.3', letterSpacing: '-0.01em', fontWeight: '600' }],
        'ios-body': ['1.0625rem', { lineHeight: '1.35', letterSpacing: '-0.01em', fontWeight: '400' }],
        'ios-subhead': ['0.9375rem', { lineHeight: '1.33', letterSpacing: '-0.005em', fontWeight: '400' }],
        'ios-footnote': ['0.8125rem', { lineHeight: '1.38', fontWeight: '400' }],
        'ios-caption': ['0.75rem', { lineHeight: '1.33', fontWeight: '400' }]
      },
      keyframes: {
        'ios-sheet-up': {
          '0%': { transform: 'translate3d(0, 100%, 0)' },
          '100%': { transform: 'translate3d(0, 0, 0)' }
        },
        'ios-fade': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' }
        }
      },
      animation: {
        'ios-sheet-up': 'ios-sheet-up 0.34s cubic-bezier(0.32, 0.72, 0, 1)',
        'ios-fade': 'ios-fade 0.24s cubic-bezier(0.32, 0.72, 0, 1)'
      }
    }
  },
  plugins: []
};