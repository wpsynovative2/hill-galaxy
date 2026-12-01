# Hill Galaxy Phase II: presentation site

A full-screen sales presentation for Hill Galaxy Phase II, Mira Road East (RR Builders). It follows the structure, motion and palette of the reference presentation it was modelled on. Next.js 16 (App Router, Cache Components), TypeScript, Tailwind CSS 4, GSAP, three.js with React Three Fiber, MapLibre and Marzipano.

**This is a private showcase.** Some media and the fonts are placeholders taken from the reference; see [PLACEHOLDERS.md](PLACEHOLDERS.md). Replace them before the site goes live. The site asks search engines not to index it.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # every page prerenders as static HTML
```

## How it works

- **The shell:** one persistent client experience, `components/shell/experience.tsx`, rendered by `app/layout.tsx`. It holds:
  - the full-screen gate
  - the WebGL silk background
  - the header and menu
  - the route stage, which plays each page's leave and reveal animations
- **Pages:** each route folder under `app/` sets only the title and returns `null`. `components/screens/registry.tsx` maps the route to its screen.
- **Motion:**
  - `lib/reveal.ts` animates anything marked `data-reveal` (rise, lines, mask, draw and others) as a page arrives.
  - `lib/gsap.ts` defines the two curves everything uses: `silk` and `curtain`.
- **Background moods:** `lib/scene.ts` holds the background's moods; each route names one in `content/site.ts`.

## Sections

| Route | Screen | Built from |
|---|---|---|
| `/` | Title card; Enter opens the menu | Hill Galaxy wordmark (`scripts/trace_logos.py`) |
| `/about-us` | Legacy figures, projects map, landmark projects | `content/about.ts` |
| `/galaxy-life` | Six chapters with drawn type art | `content/galaxy-life.ts`, `scripts/make_type_art.py` |
| `/tower` | 360° orbit, Day / Evening / Night | `public/orbit` frames; night is graded from the evening set |
| `/residences` | Visual selection on the elevation, unit finder | `content/residences.ts` (sample units) |
| `/layouts` | Podium and amenities floor plans with a key | `content/layouts.ts` |
| `/floor-plans` | Plans by floor, homes, room sizes, 1 BHK in 3D | `content/project.ts` |
| `/specifications` | Four categories | `content/specifications.ts` |
| `/amenities` | Amenities in groups, auto-advancing | `content/amenities.ts` |
| `/views` | 360° aerial panoramas | placeholder tiles |
| `/location` | Live map (OpenFreeMap) with the tower in 3D | `content/location.ts` |
| `/gallery` | Carousel of renders and amenities | `content/renders.ts` |
| `/films` | Walkthrough, drone view, short film | `public/film` |
| `/e-brochure` | Page by page, PDF download | `public/brochure` |

## Assets

Client source files live outside the repo in `../Inputes`.

```bash
node scripts/process-renders.mjs      # orbit frames -> public/orbit, stills -> assets/renders
python scripts/process_inputs.py      # logos, brochure, amenities, plans, films (Pillow, PyMuPDF, ffmpeg)
python scripts/trace_logos.py components/brand/logo-paths.ts   # logos -> SVG paths (potracer)
python scripts/make_type_art.py       # chapter type art from the display font (fontTools)
node scripts/fetch-routes.mjs         # map routes along OpenStreetMap roads -> content/routes.ts
```

The location map's coordinates (the site and each place's pin, and whether its route is on foot or by car) are in `content/map-points.json`. After changing any of them, re-run `fetch-routes.mjs`. If a route takes an odd way round, add `"via": [[lng, lat], ...]` to that place to steer it.

Search for `TODO(client)` and `PLACEHOLDER` to find what is still to come.
