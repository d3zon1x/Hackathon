/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      keyframes: {
        blob: {
          '0%': { transform: 'translate(0px,0px) scale(1)' },
          '25%': { transform: 'translate(40px,-30px) scale(1.15)' },
          '50%': { transform: 'translate(-20px,20px) scale(0.95)' },
          '75%': { transform: 'translate(-50px,10px) scale(1.05)' },
          '100%': { transform: 'translate(0px,0px) scale(1)' },
        },
      },
      animation: {
        blob: 'blob 18s linear infinite',
        blobSlow: 'blob 28s linear infinite',
      },
    },
  },
  plugins: [],
}
