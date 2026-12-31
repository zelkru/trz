import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import { en, es, pickLang, type Key } from "./src/strings";

/** Public address, needed for canonical links, the sitemap and share images. Vercel provides its own. */
const host = process.env.SITE_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site = host ? `https://${host.replace(/^https?:\/\//, "").replace(/\/+$/, "")}` : null;
const PAGES = ["/", "/cut/"];
const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** Sends a first visit from a Spanish device to the Spanish page, before anything is painted. */
const REDIRECT = `<script data-redirect>(() => {
  let saved = null;
  try { saved = localStorage.getItem("trz-lang"); } catch {}
  if ((${pickLang})(saved, navigator.languages) === "es") location.replace("/es" + location.pathname + location.search + location.hash);
})();</script>`;

/** Turns a finished English page into its Spanish twin, from the same markup and strings. */
function toSpanish(html: string) {
  const key = (name: string) => es[html.match(new RegExp(`data-${name}="(\\w+)"`))![1] as Key];
  return html
    .replace(/<script data-redirect>[\s\S]*?<\/script>\s*/, "")
    .replace('<html lang="en"', '<html lang="es"')
    .replace(/<title>[^<]*/, () => `<title>${escape(key("title"))}`)
    .replace(/(<meta name="description" content=")[^"]*/, (_, tag) => tag + escape(key("description")))
    .replace(/(<[^>]*\bdata-t="(\w+)"[^>]*>)[^<]*/g, (_, tag, k: Key) => tag + escape(es[k]))
    .replace(/(data-label="(\w+)" aria-label=")[^"]*/g, (_, tag, k: Key) => tag + escape(es[k]))
    .replace(/data-path="([^"]+)" href="[^"]*"/g, 'data-path="$1" href="/es$1"')
    .replace(/href="\/es([^"]*)" hreflang="es"( data-label)/, 'href="$1" hreflang="en"$2');
}

/** What search engines and social networks read. Absolute links need the public address. */
function metadata(html: string, path: string, lang: "en" | "es") {
  const text = (tag: RegExp) => html.match(tag)![1]!;
  const title = text(/<title>([^<]*)/), description = text(/<meta name="description" content="([^"]*)/);
  const url = `${site}${lang === "es" ? "/es" : ""}${path}`;
  const tags = [
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="trz" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:locale" content="${lang === "es" ? "es_ES" : "en_US"}" />`,
    `<meta property="og:locale:alternate" content="${lang === "es" ? "en_US" : "es_ES"}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ];
  if (site) {
    const app = {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "trz",
      url,
      description: (lang === "es" ? es : en)[path === "/" ? "homeDescription" : "toolDescription"],
      image: `${site}/og.png`,
      inLanguage: lang,
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires JavaScript",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    };
    tags.push(
      `<link rel="canonical" href="${url}" />`,
      `<link rel="alternate" hreflang="en" href="${site}${path}" />`,
      `<link rel="alternate" hreflang="es" href="${site}/es${path}" />`,
      `<link rel="alternate" hreflang="x-default" href="${site}${path}" />`,
      `<meta property="og:url" content="${url}" />`,
      `<meta property="og:image" content="${site}/og.png" />`,
      `<meta property="og:image:width" content="2400" />`,
      `<meta property="og:image:height" content="1260" />`,
      `<meta property="og:image:alt" content="${escape((lang === "es" ? es : en).homeTitle)}" />`,
      `<script type="application/ld+json">${JSON.stringify(app)}</script>`,
    );
  }
  return html.replace("</head>", `  ${tags.join("\n    ")}\n  </head>`);
}

function languages(): Plugin {
  return {
    name: "trz-languages",
    transformIndexHtml: (html) =>
      html.includes('<html lang="en"') ? html.replace(/(<meta name="viewport"[^>]*>)/, (tag) => `${tag}\n    ${REDIRECT}`) : html,
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = PAGES.find((p) => `/es${p}` === req.url?.split("?")[0]);
        if (!path) return next();
        const html = toSpanish(readFileSync(`.${path}index.html`, "utf8"));
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.end(await server.transformIndexHtml(path, html));
      });
    },
  };
}

/** Puts the small stylesheets in the page, so nothing blocks the first paint, and preloads the text font. */
function finishPages(): Plugin {
  return {
    name: "trz-finish-pages",
    apply: "build",
    enforce: "post",
    generateBundle(_, bundle) {
      const font = Object.keys(bundle).find((f) => /geist-latin-wght-normal.*\.woff2$/.test(f));
      const inlined = new Set<string>();
      for (const page of [...Object.values(bundle)]) {
        if (page.type !== "asset" || !page.fileName.endsWith(".html")) continue;
        const path = `/${page.fileName.replace(/index\.html$/, "")}`;
        let html = String(page.source).replace(/<link rel="stylesheet"[^>]*href="\/([^"]+)"[^>]*>/g, (tag, file: string) => {
          const css = bundle[file];
          if (css?.type !== "asset") return tag;
          inlined.add(file);
          return `<style>${String(css.source).trim()}</style>`;
        });
        if (font) {
          const preload = `<link rel="preload" href="/${font}" as="font" type="font/woff2" crossorigin />`;
          html = html.replace(/(<meta name="viewport"[^>]*>)/, (tag) => `${tag}\n    ${preload}`);
        }
        page.source = metadata(html, path, "en");
        this.emitFile({ type: "asset", fileName: `es/${page.fileName}`, source: metadata(toSpanish(html), path, "es") });
      }
      for (const file of inlined) delete bundle[file];

      const robots = `User-agent: *\nAllow: /\n${site ? `\nSitemap: ${site}/sitemap.xml\n` : ""}`;
      this.emitFile({ type: "asset", fileName: "robots.txt", source: robots });
      if (site) {
        const urls = PAGES.flatMap((p) => [p, `/es${p}`].map((own) => `  <url>
    <loc>${site}${own}</loc>
    <xhtml:link rel="alternate" hreflang="en" href="${site}${p}"/>
    <xhtml:link rel="alternate" hreflang="es" href="${site}/es${p}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${site}${p}"/>
  </url>`)).join("\n");
        this.emitFile({ type: "asset", fileName: "sitemap.xml", source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n` });
      }
    },
  };
}

export default defineConfig({
  plugins: [languages(), finishPages()],
  build: { rolldownOptions: { input: ["index.html", "cut/index.html"] } },
});
