/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        app: {
          background: '#0A0C10',
          surface: '#12161F',
          elevated: '#181D29',
          border: 'rgba(255, 255, 255, 0.08)',
          ink: '#ECE7DC',
          muted: '#8A93A5',
          brass: '#C8A253',
          combat: '#D94848',
        },
        mtg: {
          white: '#E6D5B8',
          blue: '#4A90E2',
          black: '#8B5CF6',
          red: '#E05252',
          green: '#34A863',
          gold: '#D4A843',
          colorless: '#7C98B3',
        }
      },
      fontFamily: {
        display: ['Cinzel', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 1px 0 rgba(255, 255, 255, 0.05) inset, 0 8px 24px -12px rgba(0, 0, 0, 0.75)',
        'brass': '0 0 0 1px rgba(200, 162, 83, 0.35), 0 6px 20px -8px rgba(200, 162, 83, 0.25)',
        'combat': '0 0 0 1px rgba(217, 72, 72, 0.35), 0 6px 20px -8px rgba(217, 72, 72, 0.25)',
      },
      animation: {
        'scale-in': 'scaleIn 0.22s cubic-bezier(0.16, 1, 0.3, 1)',
        'fade-in': 'fadeIn 0.18s ease-out',
      },
      keyframes: {
        scaleIn: {
          '0%': { transform: 'scale(0.95)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' }
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' }
        }
      }
    },
  },
  plugins: [],
}
