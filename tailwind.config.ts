import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class", "[data-theme='dark']"],
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        "bg-base": "var(--c-bg-base)",
        "bg-elevated": "var(--c-bg-elevated)",
        "bg-input": "var(--c-bg-input)",
        "bg-hover": "var(--c-bg-hover)",
        "bg-active": "var(--c-bg-active)",
        "border-subtle": "var(--c-border-subtle)",
        "border-strong": "var(--c-border-strong)",
        "text-primary": "var(--c-text-primary)",
        "text-secondary": "var(--c-text-secondary)",
        "text-muted": "var(--c-text-muted)",
        "text-inverse": "var(--c-text-inverse)",
        "accent-cyan": "var(--c-accent-cyan)",
        "accent-cyan-hover": "var(--c-accent-cyan-hover)",
        "accent-orange": "var(--c-accent-orange)",
        "accent-orange-hover": "var(--c-accent-orange-hover)",
        "success": "var(--c-success)",
        "warning": "var(--c-warning)",
        "danger": "var(--c-danger)",
        "info": "var(--c-info)",
      },
      fontFamily: {
        sans: ["'Inter var'", "Inter", "system-ui", "sans-serif"],
        mono: ["'JetBrains Mono'", "'SF Mono'", "ui-monospace", "monospace"],
      },
      borderRadius: {
        xs: "4px",
        sm: "6px",
        md: "8px",
        lg: "12px",
        xl: "16px",
        "2xl": "20px",
      },
      boxShadow: {
        xs: "0 1px 2px rgba(0,0,0,0.4)",
        sm: "0 2px 6px rgba(0,0,0,0.4)",
        md: "0 4px 14px rgba(0,0,0,0.45)",
        lg: "0 8px 26px rgba(0,0,0,0.55)",
        xl: "0 20px 60px rgba(0,0,0,0.65)",
        "glow-cyan": "0 0 0 2px rgba(0, 217, 255, 0.25), 0 0 22px rgba(0, 217, 255, 0.4)",
        "glow-orange": "0 0 0 2px rgba(255, 107, 53, 0.25), 0 0 22px rgba(255, 107, 53, 0.4)",
        inset: "inset 0 1px 0 rgba(255,255,255,0.04)",
      },
      transitionTimingFunction: {
        "out-quart": "cubic-bezier(0.22, 1, 0.36, 1)",
        "in-out-cubic": "cubic-bezier(0.65, 0, 0.35, 1)",
        "bounce-soft": "cubic-bezier(0.34, 1.56, 0.64, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
