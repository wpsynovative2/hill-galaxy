# Hill Galaxy Phase II

Sales site for Hill Galaxy Phase II, Mira Road (E), by RR Builders.
Next.js 16 (App Router, Cache Components), TypeScript and Tailwind CSS 4.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build; every page is prerendered as static HTML
```

## Pages

| Route | What it shows |
|---|---|
| `/` | Hero, tagline and links into the site. Scroll or swipe to continue to The Vision. |
| `/the-vision` | Six chapters; scroll, swipe or use ↑/↓ to move between them. |
| `/tower` | The tower in 360°, from the orbit renders. Drag, scroll or use ←/→ to turn it; switch day/evening. |
| `/residences` | Floor picker for all 26 floors, zoomable plans, room sizes for each home on the typical floor, 1 BHK in 3D. |
| `/specifications` | The building at a glance. |
| `/amenities` | The 3rd-floor amenities. |
| `/location` | Address, connectivity, site office and map. |
| `/gallery` | Renders and amenity images, filterable. |
| `/film` | Walkthrough, drone view and short film. |
| `/e-brochure` | Brochure page by page, with PDF download. |
| `/about-us` | Developer, partner, offices, MahaRERA registration. |

## Where things live

- `content/` holds all copy and data. Edit text here, not in components.
  - `site.ts`: name, tagline, disclaimer, logos, page order and menu.
  - `project.ts`: developer, RERA, facts, amenities, floors and room sizes, location, films, brochure.
  - `vision.ts`: the six chapters. `gallery.ts`: gallery items. `renders.ts`: stills from the orbit.
- `app/globals.css`: colour palette, type and shared component styles. The palette is the `@theme` block at the top; change those hex values to re-skin the site.
- `components/`: page components, by page.

Search for `TODO(client)` to find details still to confirm.

## Assets

Source files from the client live outside the repo in `../Inputes`. Two scripts turn them into web assets:

```bash
node scripts/process-renders.mjs      # orbit frames -> public/orbit, stills -> assets/renders
python scripts/process_inputs.py      # logos, brochure, amenities, plans, films (needs Pillow, PyMuPDF, ffmpeg)
python scripts/process_inputs.py --skip-video   # everything except the films
```

The films in `public/film` total about 104 MB. For production, consider hosting them on YouTube or Vimeo and pointing `films` in `content/project.ts` at those.
