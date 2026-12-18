/** @type {import('tailwindcss').Config} */
// Même configuration que celle déclarée dans chaque page pour le CDN (Tailwind 3.4.17).
module.exports = {
  content: ["./*.html", "./*.js"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        brand: { 400: "#34d399", 500: "#10b981", 600: "#059669" },
      },
    },
  },
  plugins: [],
};
