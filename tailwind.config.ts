import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        academy: {
          ink: "#090909",
          panel: "#111111",
          line: "#262626",
          gold: "#D6AD55",
          cream: "#F5F0E6",
          muted: "#A6A29A"
        }
      },
      fontFamily: {
        sans: ["Arial", "Helvetica", "sans-serif"]
      }
    }
  },
  plugins: []
};

export default config;
