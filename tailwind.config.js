/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0c1723',
        ink: '#eaf2f8',
        muted: '#91a4b7',
        panel: '#132234',
        'panel-2': '#182b3f',
        'panel-3': '#20374d',
        ice: '#8bd5ee',
        'ice-strong': '#47b8dc',
        green: '#8ed3b2',
        amber: '#f0c77b',
        danger: '#ed8c83',
      },
      fontFamily: { sans: ['Inter Variable', 'Inter', 'system-ui', 'sans-serif'] },
    },
  },
};
