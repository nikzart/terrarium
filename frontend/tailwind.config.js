export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'tron-blue': '#00d9ff',
        'tron-cyan': '#6fc3df',
        'tron-orange': '#ff6c00',
        'tron-yellow': '#ffd700',
        'grid-dark': '#0a0e27',
        'grid-darker': '#050812',
      },
      boxShadow: {
        'tron-glow': '0 0 20px rgba(0, 217, 255, 0.5)',
        'tron-glow-strong': '0 0 30px rgba(0, 217, 255, 0.8)',
      },
      animation: {
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
        'scan-line': 'scan-line 4s linear infinite',
      },
      keyframes: {
        'pulse-glow': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.5' },
        },
        'scan-line': {
          '0%': { transform: 'translateY(0)' },
          '100%': { transform: 'translateY(100vh)' },
        }
      }
    },
  },
  plugins: [],
}
