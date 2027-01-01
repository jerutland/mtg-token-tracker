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
          background: '#0D0B09',   // Aged leather tome obsidian
          surface: '#171310',      // Carved basalt card tray
          elevated: '#221C17',     // Raised relic stone
          border: 'rgba(212, 175, 102, 0.16)',
          ink: '#F0E6D2',          // Warm vellum parchment ink
          muted: '#9E9280',        // Weathered stone ash
          brass: '#D4AF66',        // Hammered mythic gold foil
          bronze: '#9B7940',       // Burnished bronze filigree
          combat: '#C83E37',       // Crimson combat wax
          aether: '#4B83B8',       // Aether blue (tapped)
        },
        mtg: {
          white: '#E8DEC4',
          blue: '#4A89C7',
          black: '#8A6BA8',
          red: '#CF5343',
          green: '#4B9460',
          gold: '#D4AF66',
          colorless: '#8E9BA6',
        }
      },
      fontFamily: {
        display: ['Cinzel', 'Georgia', 'serif'],
        rules: ['"EB Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 1px 0 rgba(240, 230, 210, 0.06) inset, 0 10px 26px -14px rgba(0, 0, 0, 0.9)',
        'brass': '0 0 0 1px rgba(212, 175, 102, 0.42), 0 8px 22px -10px rgba(212, 175, 102, 0.28)',
        'combat': '0 0 0 1px rgba(200, 62, 55, 0.48), 0 8px 22px -10px rgba(200, 62, 55, 0.34)',
        'aether': '0 0 0 1px rgba(75, 131, 184, 0.48), 0 8px 22px -10px rgba(75, 131, 184, 0.28)',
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
