/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        'digital-blue': '#00A8FF',
        'ambient-purple': '#3C1B6D',
        'highlight': '#FFD700',
        'dark-bg': '#0D0D2B',
        'light-text': '#E0E0E0',
        'subtle-shadow': 'rgba(0, 0, 0, 0.2)',
      },
    },
  },
  plugins: [],
}

