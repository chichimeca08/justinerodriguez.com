import { defineConfig } from "vite";
import { content } from "./src/content.ts";
import { renderBody, renderHead } from "./src/render.ts";

// Static HTML from the data file: the page must work with JavaScript off.
// index.html is English, es/index.html is Spanish.
export default defineConfig({
  build: { rollupOptions: { input: { en: "index.html", es: "es/index.html" } } },
  plugins: [
    {
      name: "render-content",
      transformIndexHtml(html, ctx) {
        const lang = ctx.path.startsWith("/es/") ? "es" : "en";
        return html
          .replace("<!--head-->", renderHead(content, lang))
          .replace("<!--body-->", renderBody(content, lang));
      },
    },
  ],
});
