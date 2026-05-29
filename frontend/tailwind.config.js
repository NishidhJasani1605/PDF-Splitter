/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        sand: "#f7f1e4",
        parchment: "#fefaf3",
        pine: "#184e4b",
        ember: "#bc4f35",
        ink: "#172033",
        mist: "#dff1eb",
      },
      fontFamily: {
        sans: ["Manrope", "Segoe UI Variable Text", "Segoe UI", "sans-serif"],
      },
      boxShadow: {
        soft: "0 22px 60px rgba(23, 32, 51, 0.12)",
        inset: "inset 0 1px 0 rgba(255, 255, 255, 0.7)",
      },
      backgroundImage: {
        "hero-glow":
          "radial-gradient(circle at top left, rgba(223, 241, 235, 0.88), transparent 42%), radial-gradient(circle at bottom right, rgba(188, 79, 53, 0.12), transparent 36%)",
      },
    },
  },
  plugins: [],
};
