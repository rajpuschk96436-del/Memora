import tailwind from "@tailwindcss/vite";
export default {
  plugins: [tailwind()],
  base: "./",
  build: { assetsInlineLimit: 4000000 },
  server: { port: 5173, strictPort: true },
};
