/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: 'var(--color-canvas)',
        surface: 'var(--color-surface)',
        'surface-muted': 'var(--color-surface-muted)',
        accent: 'var(--color-accent)',
        'accent-hover': 'var(--color-accent-hover)',
        ink: 'var(--color-ink)',
        'ink-secondary': 'var(--color-ink-secondary)',
        'ink-muted': 'var(--color-ink-muted)',
        'ink-inverse': 'var(--color-ink-inverse)',
        'border-subtle': 'var(--color-border-subtle)',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Noto Sans Thai"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      borderRadius: {
        card: '1.5rem', // rounded-3xl (24px)
        pill: '9999px',
      },
      boxShadow: {
        soft: '0 2px 16px -4px rgba(15, 15, 15, 0.06)',
        elevated: '0 10px 30px -10px rgba(15, 15, 15, 0.12)',
      },
    },
  },
  plugins: [],
}
