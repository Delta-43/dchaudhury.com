# dchaudhury.com

Source for [dchaudhury.com](https://dchaudhury.com), the portfolio of Debadeep Chaudhury: software development and data engineering, with research and teaching behind it.

## How it's built

- [Astro](https://astro.build), static output, TypeScript strict, no UI framework. Page text lives in Markdown content collections under `src/content`.
- Design: the Vienna Voxel system. Schibsted Grotesk and DM Mono are self-hosted (SIL Open Font License).
- Hosting: Cloudflare Workers with static assets. Every push to `main` deploys, and every pull request gets a preview.
- Every page stands in front of one pixel drawing, and the light in it changes with the scroll position. A drawing is a map of colour numbers plus one palette per light (`src/assets/pictures`), painted on a `<canvas>` by a few small modules in `src/scripts/day/`:
  - `field.ts` draws a picture, changes its light and keeps the wall clean behind the words.
  - `page.ts` runs the inner pages. `home.ts` and `scene.ts` add the screenshots, the creatures and the windows of the first page.
  - `stage.ts` has the page colours, the pause button and the frame loop.
- The picture on the Research page is real data: astrocytes from Figure 1B of [Ciuba et al., 2025](https://doi.org/10.1016/j.stem.2024.12.011), under CC BY 4.0, cropped and turned into pixels.
- [`/homelab`](https://dchaudhury.com/homelab) shows the live status of my two servers. Each server runs `scripts/homelab-report.py`, which signs a short summary with its own Ed25519 key. `worker/index.ts` checks the signature against the public keys in `src/data/homelab.json` and only accepts the services listed there.

## Run it locally

```sh
pnpm install
pnpm dev                 # Astro dev server
pnpm check               # astro check, plus type checks for the Worker
pnpm build
pnpm exec wrangler dev   # the built site with the Worker, as in production
```
