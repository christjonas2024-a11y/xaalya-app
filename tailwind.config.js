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
      // Tailles agrandies pour la lisibilité (avant : 12, 14 et 16 px).
      // "2xs" remplace les anciennes tailles de 9 et 10 px des badges.
      fontSize: {
        "2xs": ["0.75rem", { lineHeight: "1.125rem" }],
        xs: ["0.875rem", { lineHeight: "1.25rem" }],
        sm: ["0.9375rem", { lineHeight: "1.5rem" }],
        base: ["1.0625rem", { lineHeight: "1.75rem" }],
      },
    },
  },
  plugins: [],
};
