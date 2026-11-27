/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,ts,jsx,tsx}', './components/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Aesthetic Brown, Cream & Baby Blue palette
        'app-brown': '#3B2418',       // Deep rich warm brown
        'app-brown-dark': '#29180F',  // Darker shade of brown for borders/accents
        'app-brown-light': '#543625', // Lighter warm brown
        'app-cream': '#F2E8DA',       // Elegant warm cream
        'app-cream-light': '#FAF5EE', // Bright soft cream for panels & card backgrounds
        'app-cream-dark': '#E5D6C2',  // Tinted cream for borders & dividers
        'app-cream-muted': '#D4C2AA', // Neutral warm sand for borders
        'app-blue': '#8EC5FF',        // Signature Baby Blue accent
        'app-blue-hover': '#74B3F7',  // Interactive hover baby blue
        'app-blue-soft': '#E6F1FE',   // Subtle pastel blue tint for active backgrounds
        'app-text-main': '#28170E',   // Deep espresso/brown text (ultra readable, not harsh black)
        'app-text-muted': '#7A6458',  // Soft muted cocoa text
        'app-text-subtle': '#A89487', // Faded warm text
        
        // Semantic status tags with organic warm harmony
        'status-success': '#2E7D32',
        'status-success-bg': '#E8F5E9',
        'status-warning': '#B26A00',
        'status-warning-bg': '#FFF3E0',
        'status-danger': '#C62828',
        'status-danger-bg': '#FFEBEE',
        'status-info': '#1565C0',
        'status-info-bg': '#E3F2FD',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
