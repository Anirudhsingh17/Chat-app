/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          main: '#0a0a0a', // near-black background
          card: '#141414', // panel surface
        },
        primary: {
          DEFAULT: '#e0e0e0', // primary text and neutral elements
          hover: '#f5f5f5',
        },
        accent: {
          DEFAULT: '#ff3300', // raw red
          dim: '#661400',
        },
        text: {
          main: '#e0e0e0',
          secondary: '#888888',
          muted: '#555555',
        },
        border: '#2a2a2a'
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out forwards',
        'slide-up': 'slideUp 0.3s ease-out forwards',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        }
      }
    },
  },
  plugins: [
    // eslint-disable-next-line no-undef
    require('tailwind-scrollbar')({ nocompatible: true }),
  ],
}
