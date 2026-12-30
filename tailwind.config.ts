import type { Config } from "tailwindcss";
import defaultTheme from "tailwindcss/defaultTheme";

// Bảng màu chung. Ghi đè "slate" (nền, viền, chữ) và "emerald" (màu nhấn, nay là xanh dương)
// để mọi trang đổi theo mà không phải sửa class.
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["Be Vietnam Pro", ...defaultTheme.fontFamily.sans] },
      colors: {
        slate: {
          50: "#f6f8fc", 100: "#e8ecf5", 200: "#d3d9e8", 300: "#b4bdd3", 400: "#8f9ab5",
          500: "#6b7693", 600: "#4b5573", 700: "#333d5a", 800: "#232b43", 900: "#151b2e", 950: "#0d1120",
        },
        emerald: {
          50: "#eef3ff", 100: "#dde7ff", 200: "#c2d3ff", 300: "#a6c0ff", 400: "#8fb0ff",
          500: "#7aa2ff", 600: "#5a83e8", 700: "#4266c2", 800: "#2f4a91", 900: "#213466", 950: "#141f40",
        },
      },
    },
  },
  plugins: [],
};
export default config;
