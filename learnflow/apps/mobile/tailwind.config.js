/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        background: '#0A0A0A',
        surface: '#1A1A1A',
        'surface-light': '#2A2A2A',
        border: '#333333',
        primary: '#6C5CE7',
        'primary-light': '#A29BFE',
        'primary-dark': '#4834D4',
        accent: '#00D2D3',
        'accent-light': '#55E6C1',
        'text-primary': '#FFFFFF',
        'text-secondary': '#B0B0B0',
        'text-muted': '#666666',
        success: '#00B894',
        warning: '#FDCB6E',
        error: '#FF6B6B',
        info: '#74B9FF',
      },
    },
  },
  plugins: [],
};
