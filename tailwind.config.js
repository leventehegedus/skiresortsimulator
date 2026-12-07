/** Visual language: light, flat, black hairlines, square corners, Space Mono body (see docs/DECISIONS.md). */
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#ffffff',
        ink: '#212020',
        muted: '#605f5f',
        panel: '#ffffff',
        'panel-2': '#f3f3f3',
        'panel-3': '#dedede',
        ice: '#254fa0',
        'ice-strong': '#212020',
        green: '#1f7a4d',
        amber: '#8a5a00',
        danger: '#b3261e',
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Helvetica Neue"', 'Helvetica', 'Arial', 'sans-serif'],
      },
      borderRadius: { lg: '2px', xl: '2px', '2xl': '2px' },
    },
  },
};
