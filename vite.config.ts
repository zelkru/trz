import { defineConfig, type Plugin } from "vite";

/** Public address, needed for canonical links, the sitemap and share images. Vercel provides its own. */
const host = process.env.SITE_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site = host ? `https://${host.replace(/^https?:\/\//, "").replace(/\/+$/, "")}` : null;
const PAGES = ["/", "/cut/"];

/** Puts the small stylesheets in the page, so nothing blocks the first paint, and preloads the text font. */
function finishPages(): Plugin {
  return {
    name: "trz-finish-pages",
    apply: "build",
    enforce: "post",
    generateBundle(_, bundle) {
      const font = Object.keys(bundle).find((f) => /geist-latin-wght-normal.*\.woff2$/.test(f));
      const inlined = new Set<string>();
      for (const page of Object.values(bundle)) {
        if (page.type !== "asset" || !page.fileName.endsWith(".html")) continue;
        const path = `/${page.fileName.replace(/index\.html$/, "")}`;
        let html = String(page.source).replace(/<link rel="stylesheet"[^>]*href="\/([^"]+)"[^>]*>/g, (tag, file: string) => {
          const css = bundle[file];
          if (css?.type !== "asset") return tag;
          inlined.add(file);
          return `<style>${String(css.source).trim()}</style>`;
        });
        const head = [
          font && `<link rel="preload" href="/${font}" as="font" type="font/woff2" crossorigin />`,
          site && `<link rel="canonical" href="${site}${path}" />`,
          site && `<meta property="og:url" content="${site}${path}" />`,
          site && `<meta property="og:image" content="${site}/og.jpg" />`,
        ].filter(Boolean).join("\n    ");
        html = html.replace(/(<meta name="viewport"[^>]*>)/, (tag) => `${tag}\n    ${head}`);
        page.source = html;
      }
      for (const file of inlined) delete bundle[file];

      const robots = `User-agent: *\nAllow: /\n${site ? `\nSitemap: ${site}/sitemap.xml\n` : ""}`;
      this.emitFile({ type: "asset", fileName: "robots.txt", source: robots });
      if (site) {
        const urls = PAGES.map((p) => `  <url><loc>${site}${p}</loc></url>`).join("\n");
        this.emitFile({ type: "asset", fileName: "sitemap.xml", source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n` });
      }
    },
  };
}

export default defineConfig({
  plugins: [finishPages()],
  build: { rolldownOptions: { input: ["index.html", "cut/index.html"] } },
});
