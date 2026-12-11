import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eefbf3",
          100: "#d6f5e3",
          200: "#b0eacc",
          300: "#7cd9ab",
          400: "#48c086",
          500: "#1fa468",
          600: "#0d8452",
          700: "#0b6944",
          800: "#0b5438",
          900: "#09452f",
          950: "#04281b",
        },
        gold: {
          400: "#ffd83d",
          500: "#fcd116",
        },
        flame: {
          500: "#e8112d",
          600: "#c80d26",
        },
      },
      fontFamily: {
        sans: [
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
      boxShadow: {
        card: "0 1px 2px 0 rgb(9 69 47 / 0.06), 0 8px 24px -12px rgb(9 69 47 / 0.18)",
      },
    },
  },
  plugins: [],
};

export default config;
