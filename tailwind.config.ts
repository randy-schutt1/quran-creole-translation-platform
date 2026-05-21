import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "1.5rem",
      screens: { "2xl": "1400px" },
    },
    extend: {
      colors: {
        // Approved Enterprise Blue Command Center palette
        haiti: {
          blue: "#00209F",
          navy: "#001B5E",
          deepest: "#000F3F",
          red: "#D21034",
        },
        approval: {
          DEFAULT: "#15803D",
          soft: "#DCFCE7",
          ink: "#14532D",
        },
        warning: {
          DEFAULT: "#D97706",
          soft: "#FEF3C7",
          ink: "#92400E",
        },
        gold: {
          DEFAULT: "#D4AF37",
          soft: "#FEF6D6",
          ink: "#7C5E00",
        },
        purple: {
          accent: "#7C3AED",
          soft: "#EDE9FE",
        },
        bg: "#F7F9FC",
        card: "#FFFFFF",
        ink: "#0F172A",
        muted: "#475569",
        line: "#E2E8F0",
        // shadcn-compatible aliases
        border: "#E2E8F0",
        input: "#E2E8F0",
        ring: "#00209F",
        background: "#F7F9FC",
        foreground: "#0F172A",
        primary: { DEFAULT: "#00209F", foreground: "#FFFFFF" },
        secondary: { DEFAULT: "#F1F5F9", foreground: "#0F172A" },
        destructive: { DEFAULT: "#D21034", foreground: "#FFFFFF" },
        accent: { DEFAULT: "#F1F5F9", foreground: "#0F172A" },
        popover: { DEFAULT: "#FFFFFF", foreground: "#0F172A" },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"],
        arabic: [
          "var(--font-amiri)",
          "Amiri",
          "Scheherazade New",
          "Noto Naskh Arabic",
          "serif",
        ],
      },
      borderRadius: {
        lg: "12px",
        md: "10px",
        sm: "8px",
      },
      boxShadow: {
        card: "0 1px 2px rgba(15,23,42,0.04), 0 1px 3px rgba(15,23,42,0.06)",
        pop: "0 8px 24px rgba(15,23,42,0.08)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [tailwindcssAnimate],
};

export default config;
