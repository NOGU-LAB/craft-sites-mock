import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// 開発サーバの設定。バックエンド (8000) とは別ポート (5173) で起動する。
export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
});
