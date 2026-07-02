module.exports = {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
        },
        accent: {
          50: '#fff7ed',
          100: '#ffedd5',
          400: '#fb923c',
          500: '#f97316',
          600: '#ea580c',
        },
        surface: {
          light: '#f8fafc',
          dark: '#0f172a',
        }
      },
      boxShadow: {
        'card': '0 6px 18px rgba(16,24,40,0.08)',
        'card-dark': '0 6px 18px rgba(0,0,0,0.35)',
        'glow': '0 0 24px rgba(59,130,246,0.25)',
      },
      backgroundImage: {
        'mesh-light': 'radial-gradient(at 40% 20%, rgba(59,130,246,0.08) 0px, transparent 50%), radial-gradient(at 80% 0%, rgba(139,92,246,0.06) 0px, transparent 50%), radial-gradient(at 0% 50%, rgba(249,115,22,0.05) 0px, transparent 50%)',
        'mesh-dark': 'radial-gradient(at 40% 20%, rgba(59,130,246,0.15) 0px, transparent 50%), radial-gradient(at 80% 0%, rgba(139,92,246,0.12) 0px, transparent 50%)',
      }
    },
  },
  plugins: [],
};
