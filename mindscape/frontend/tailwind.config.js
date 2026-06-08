/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Fraunces"', 'serif'],
        body: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      colors: {
        cream: '#F6F1E7',
        ink: '#1a1a2e',
        sage: {
          50: '#f3f7f3',
          100: '#e3ede3',
          200: '#c7dac7',
          300: '#9fbf9f',
          400: '#759f75',
          500: '#5a8a5a',
          600: '#456e45',
          700: '#385838',
          800: '#2e482e',
          900: '#1f311f',
        },
        clay: {
          50: '#fbf5ef',
          100: '#f5e6d5',
          200: '#eccdac',
          300: '#dfae7b',
          400: '#d28f54',
          500: '#c47538',
          600: '#a85e2d',
          700: '#874929',
          800: '#6c3b27',
          900: '#583223',
        },
      },
      boxShadow: {
        soft: '0 4px 24px -8px rgba(26, 26, 46, 0.12)',
        card: '0 8px 32px -12px rgba(26, 26, 46, 0.18)',
      },
    },
  },
  plugins: [],
};
