/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html",
  ],

  theme: {
    extend: {
      colors: {
        primary: {
          50: "#F0FDF4",
          100: "#DCFCE7",
          200: "#BBF7D0",
          300: "#86EFAC",
          400: "#4ADE80",
          500: "#22C55E",
          600: "#16A34A",
          700: "#15803D",
          800: "#166534",
          900: "#14532D",
          950: "#052E16",
        },

        surface: "#F8FAFC",
        accent: "#0D9488",
        dark: "#0F172A",
      },

      fontFamily: {
        sans: ["Inter", "sans-serif"],
      },

      boxShadow: {
        card: "0 4px 24px rgba(15, 23, 42, 0.06)",
        soft: "0 2px 8px rgba(15, 23, 42, 0.04)",
      },

      borderRadius: {
        card: "16px",
      },
    },
  },

  plugins: [],
};