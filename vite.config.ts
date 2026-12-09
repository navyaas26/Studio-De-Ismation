import { defineConfig } from "vite";
import solid from "@solidjs/vite-plugin";
import tailwind from "@tailwindcss/vite";
import Icons from "unplugin-icons/vite";
import { cms } from "./server/cms.mjs";
import { fileURLToPath } from "node:url";
export default defineConfig({
  plugins: [solid(), Icons({ compiler: "solid" }), tailwind(), cms()],
  resolve: { alias: { "~": fileURLToPath(new URL("./src", import.meta.url)) } },
});
