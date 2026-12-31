<div align="center">

<img src="docs/logo.svg" width="72" alt="trz logo">

# trz

**One image. Three parts. Zero seams.**

Cut a wide image into parts that line up to the pixel, then post them as one.

</div>

![The trz landing page: a halftone horizon cut into three panels](docs/landing.webp)

- **Drop, paste or browse.** Any image, 2 to 5 parts, five shapes, drag to reframe.
- **4K by default.** Each part has a 3840 px long edge. Smaller images are enlarged, which adds size, not detail.
- **Preview the post.** See the parts together before you publish.
- **Private.** Everything runs in your browser. Nothing is uploaded.
- **English and Spanish,** picked from your device.

| Cut | Preview |
| --- | --- |
| ![The editor with an image cut into three parts](docs/cut.webp) | ![The same parts shown inside a post](docs/preview.webp) |

## Run it

Needs Node 22 or newer and pnpm.

```sh
pnpm install
pnpm dev
```

`pnpm test` runs the tests, `pnpm build` writes a static site to `dist/`. Set `SITE_URL` when building to add canonical links, share images and a sitemap.

Live at [trz.euxora.net](https://trz.euxora.net), on Cloudflare. To deploy, build with `SITE_URL=trz.euxora.net`, then run `pnpm dlx wrangler deploy`.

Built with TypeScript, Vite, WebGL and Canvas. No framework.
