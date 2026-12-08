# Hill Galaxy Phase II: presentation site

A full-screen sales presentation for Hill Galaxy Phase II, Mira Road East (RR Builders). It follows the structure and motion of the reference presentation it was modelled on, in its own palette: Midnight Galaxy (navy, champagne and ivory). The colours live in the `@theme` block of `app/globals.css`, the silk backgrounds in `lib/scene.ts` and the map tints in `components/location`. Next.js 16 (App Router, Cache Components), TypeScript, Tailwind CSS 4, GSAP, three.js with React Three Fiber, MapLibre and Marzipano.

**This is a private showcase.** Some media and the fonts are placeholders taken from the reference; see [PLACEHOLDERS.md](PLACEHOLDERS.md). Replace them before the site goes live. The site asks search engines not to index it.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # every page prerenders as static HTML
```

## How it works

- **The shell:** one persistent client experience, `components/shell/experience.tsx`, rendered by `app/layout.tsx`. It holds:
  - the demo disclaimer, shown above the gate on every fresh load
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
| `/tower` | 360° orbit, Day / Evening / Night; a change of light washes down the tower, over the ground and up the sky | `public/orbit` frames and mattes; night is graded from the evening set |
| `/residences` | Visual selection on the elevation, unit finder | `content/residences.ts` (sample units) |
| `/layouts` | Podium and amenities floor plans with a key; a click zooms to the spot | `content/layouts.ts` |
| `/floor-plans` | Plans by floor; point at a home to outline it, click for its unit plan; 1 BHK in 3D | `content/project.ts`, `content/unit-outlines.json` |
| `/specifications` | Four categories | `content/specifications.ts` |
| `/amenities` | Amenities in groups, auto-advancing | `content/amenities.ts` |
| `/views` | 360° aerial panorama, by day | `public/panorama`, cut from `Inputes/Deep_landmark.jpg` by `process_inputs.py` |
| `/location` | Live map (OpenFreeMap) with the tower's 3D model | `content/location.ts`, `public/models/tower.glb` |
| `/gallery` | Carousel of renders and amenities | `content/renders.ts` |
| `/films` | Walkthrough, drone view, short film | `public/film` |
| `/e-brochure` | Page by page, PDF download | `public/brochure` |

## Assets

Client source files live outside the repo in `../Inputes`.

```bash
node scripts/process-renders.mjs      # orbit frames -> public/orbit, stills -> assets/renders
node scripts/build-orbit-mattes.mjs   # tower masks for the change of light -> public/orbit/matte (new renders need a new scripts/orbit-camera.json)
python scripts/process_inputs.py      # logos, brochure, amenities, plans, panorama, films (Pillow, PyMuPDF, ffmpeg)
python scripts/trace_logos.py components/brand/logo-paths.ts   # logos -> SVG paths (potracer)
python scripts/make_type_art.py       # chapter type art from the display font (fontTools)
node scripts/build-tower-model.mjs    # ELEVATION 02.glb -> public/models/tower.glb (levelled, real metres, 648 MB -> 1 MB)
node scripts/fetch-routes.mjs         # map routes along OpenStreetMap roads -> content/routes.ts
```

The location map's coordinates (the site and each place's pin, and whether its route is on foot or by car) are in `content/map-points.json`. After changing any of them, re-run `fetch-routes.mjs`. If a route takes an odd way round, add `"via": [[lng, lat], ...]` to that place to steer it.

Search for `TODO(client)` and `PLACEHOLDER` to find what is still to come.
