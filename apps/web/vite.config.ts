import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  build: {
    outDir: "dist",
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/\/node_modules\/d3-[^/]+\//.test(id)) return "chart-math";
          if (/\/node_modules\/recharts\//.test(id)) return "charts";
          if (/\/node_modules\/(react-markdown|remark-[^/]+|unified|micromark|mdast-[^/]+|hast-[^/]+|unist-[^/]+)\//.test(id)) return "markdown";
        }
      }
    }
  }
});