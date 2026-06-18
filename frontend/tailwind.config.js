export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}"
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        darkBg: "#090d16",
        darkCard: "#111827",
        glassBg: "rgba(255, 255, 255, 0.03)",
        glassBorder: "rgba(255, 255, 255, 0.08)",
        darkGlassBg: "rgba(17, 24, 39, 0.7)",
        darkGlassBorder: "rgba(255, 255, 255, 0.05)"
      }
    }
  },
  plugins: []
}
