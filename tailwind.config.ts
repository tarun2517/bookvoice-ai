import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#080b12",
        panel: "#101522",
        line: "rgba(255,255,255,0.1)",
        violet: "#8b5cf6",
        cyan: "#22d3ee",
        mint: "#34d399"
      },
      boxShadow: {
        glow: "0 0 60px rgba(139, 92, 246, 0.22)",
        soft: "0 24px 80px rgba(0, 0, 0, 0.35)"
      }
    }
  },
  plugins: []
};

export default config;
