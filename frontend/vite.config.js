import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    host:true,
    proxy: {
      "/api": {
        target: "http://192.168.0.168:3000",
        changeOrigin: true,
      },
    },
  },
});

