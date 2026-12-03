/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#05060a',
        navy: '#0a1224',
        gold: { DEFAULT: '#d9a441', light: '#f3cf7a', dim: '#8a6a2c' },
        holo: { DEFAULT: '#3fb8ff', light: '#9fe1ff', dim: '#1d5f8a' },
      },
      fontFamily: {
        display: ['"Cinzel"', 'Georgia', 'serif'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      letterSpacing: { widest2: '0.35em' },
    },
  },
  plugins: [],
};
