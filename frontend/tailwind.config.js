/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', '"Noto Sans Tamil"', "system-ui", "sans-serif"],
      },
      colors: {
        agri: {
          50: "#effbf3",
          100: "#d8f5e1",
          200: "#b3eac6",
          300: "#80d9a2",
          400: "#47be78",
          500: "#22a35c",
          600: "#148349",
          700: "#11683c",
          800: "#105331",
          900: "#0e4429",
          950: "#062717",
        },
      },
      boxShadow: {
        soft: "0 4px 24px -6px rgba(14, 68, 41, 0.08)",
        card: "0 1px 3px rgba(15, 23, 42, 0.04), 0 8px 24px -10px rgba(14, 68, 41, 0.07)",
      },
    },
  },
  plugins: [],
};
