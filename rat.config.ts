// ============================================================
// Rat Framework Configuration
// ============================================================

import type { RatConfig } from "rat";
import postcss from "postcss";
import tailwindcss from "@tailwindcss/postcss";

export default {
  port: 3000,
  host: "localhost",
  transformCSS: async (css: string, filePath: string) => {
    const result = await postcss([tailwindcss()]).process(css, {
      from: filePath,
    });
    return result.css;
  },
  icons: {
    offline: true,
    collections: ["heroicons", "lucide", "tabler"],
    fallback : false
  },
} satisfies RatConfig;
