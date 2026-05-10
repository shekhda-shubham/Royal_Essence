/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: {
          'bg-primary': '#000000',
          'bg-secondary': '#0b0b0f',
          'bg-card': 'rgba(18, 18, 22, 0.85)',
          'gold': '#d4af37',
          'gold-light': '#f5e6b3',
          'gold-dark': '#b8860b',
          'text-primary': '#ffffff',
          'text-secondary': '#cfcfcf',
          'text-muted': '#777777',
          'border': 'rgba(255, 255, 255, 0.05)',
          'success': '#00c896',
          'danger': '#ff4d4d',
          'glass': 'rgba(20, 20, 25, 0.8)',
        },
      },
      fontFamily: {
        heading: ['Playfair Display', 'Cinzel', 'serif'],
        body: ['Poppins', 'sans-serif'],
      },
      letterSpacing: {
        'luxury': '0.1em',
        'royal': '0.25em',
      },
      backgroundImage: {
        'gold-gradient': 'linear-gradient(135deg, #d4af37, #f5e6b3, #b8860b)',
      },
      boxShadow: {
        'gold-glow': '0 0 40px rgba(212, 175, 55, 0.35)',
        'premium': '0 20px 60px rgba(0, 0, 0, 0.6)',
      },
    },
  },
  plugins: [],
}

