/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        lifelink: {
          50: '#F0F7FF',
          100: '#E0EFFF',
          200: '#B9DDFF',
          300: '#7CC2FF',
          400: '#38A2FF',
          500: '#0C82EB',
          600: '#0066CC', // Primary LifeLink Blue
          700: '#0052A8',
          800: '#05468B',
          900: '#0A3B73',
          950: '#07254C',
        },
        medical: {
          green: '#10B981',
          emergency: '#EF4444',
          surface: '#F8FAFC',
          card: '#FFFFFF',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'card-subtle': '0 2px 8px -2px rgba(0, 0, 0, 0.05), 0 1px 4px -1px rgba(0, 0, 0, 0.03)',
        'card-hover': '0 12px 24px -6px rgba(0, 102, 204, 0.12), 0 4px 8px -2px rgba(0, 0, 0, 0.05)',
        'phone-frame': '0 25px 50px -12px rgba(15, 23, 42, 0.25)',
      },
    },
  },
  plugins: [],
};
