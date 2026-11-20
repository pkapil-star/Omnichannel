/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,ts,jsx,tsx}', './components/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'bg-primary':       '#2B2D31',
        'bg-secondary':     '#1E1F22',
        'bg-surface':       '#313338',
        'bg-surface-hover': '#3A3C41',
        'bg-elevated':      '#404249',
        'text-primary':     '#D9DADC',
        'text-secondary':   '#949BA4',
        'text-muted':       '#6D6F78',
        'accent':           '#FFC93C',
        'accent-hover':     '#FFD966',
        'border-col':       '#3F4147',
        'success':          '#23A55A',
        'warning':          '#F0B232',
        'danger':           '#F23F43',
        'info':             '#5865F2',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
