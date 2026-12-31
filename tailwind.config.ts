import type { Config } from "tailwindcss";
import defaultTheme from "tailwindcss/defaultTheme";
import colors from "tailwindcss/colors";

// Màu lấy từ biến CSS trong globals.css, nên đổi sáng/tối không phải sửa class ở từng trang.
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;
const scale = (name: string) =>
  Object.fromEntries([50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map((s) => [s, v(`${name}-${s}`)]));
const text = (name: "red" | "amber" | "sky" | "violet") => ({ ...colors[name], 300: v(`${name}-300`), 400: v(`${name}-400`) });

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["Be Vietnam Pro", ...defaultTheme.fontFamily.sans] },
      colors: { slate: scale("slate"), emerald: scale("emerald"), red: text("red"), amber: text("amber"), sky: text("sky"), violet: text("violet") },
    },
  },
  plugins: [],
};
export default config;
