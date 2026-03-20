import type { Config } from 'tailwindcss'
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#7C3AED',
          'primary-light': '#EDE9FE',
          secondary: '#F97316',
          accent: '#EC4899',
          surface: '#FAFAFA',
          'surface-card': '#FFFFFF',
        },
        category: {
          food: '#F97316',
          fashion: '#EC4899',
          entertainment: '#8B5CF6',
          transport: '#3B82F6',
          subscriptions: '#06B6D4',
          health: '#10B981',
          travel: '#F59E0B',
          education: '#6366F1',
          other: '#9CA3AF',
        },
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['Cal Sans', 'Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
export default config
