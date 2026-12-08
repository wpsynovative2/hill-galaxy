# Interactive Sales App: architecture and reuse guide

How this app is built, and how to build the same app for another real-estate project: same structure, same motion, different inputs. Hill Galaxy Phase II is the worked example throughout.

**How to use this document**

| You want to | Read |
|---|---|
| Know what to collect from the client | [Part 2: Inputs](#part-2-inputs-to-collect) |
| Set up a machine | [Part 3: Tools and accounts](#part-3-tools-and-accounts) |
| Understand the code | [Part 4: Architecture](#part-4-architecture) and [Part 5: Screens](#part-5-the-14-screens) |
| Build the next project | [Part 6: Build steps](#part-6-build-steps-for-a-new-project) |
| Know what will break when the inputs change | [Part 7: Values tied to Hill Galaxy](#part-7-values-tied-to-hill-galaxy) |

---

## Part 1: What the app is

A full-screen sales presentation for one residential tower, used on a sales-gallery screen, a laptop or a phone. It has 14 screens: a home title card plus 13 numbered menu sections.

- **One persistent shell.** Pages never reload. One React component tree holds the full-screen gate, the WebGL background, the header, the menu and the current screen.
- **All content is in the code.** Copy and data are TypeScript files in `content/`; images and video are in `assets/` and `public/`.
- **No server side.** No database, CMS, login, API keys or environment variables. Every page prerenders as static HTML.
- **One external service at runtime:** OpenFreeMap map tiles on the Location screen. Everything else is served by the app itself.

**Not included.** Scope these separately if the next client needs them: enquiry form or CRM, analytics, live availability, CMS, login, languages other than English, offline map, automated tests.

### Technology

| Job | Package | Version installed here |
|---|---|---|
| Framework | `next` (App Router, Turbopack, Cache Components) | 16.4.6 |
| UI | `react`, `react-dom` | 19.3.0 |
| Language | `typescript` (strict) | 5.9.3 |
| Styling | `tailwindcss` through `@tailwindcss/turbopack` (no PostCSS config) | 4.3.3 |
| Animation | `gsap` with SplitText, CustomEase, DrawSVG | 3.15.1 |
| WebGL | `three`, `@react-three/fiber` | 0.187.0, 9.8.2 |
| Map | `maplibre-gl` | 5.24.1 |
| 360° panorama | `marzipano` (no types; declared in `types/marzipano.d.ts`) | 0.10.2 |
| Image tools | `sharp` (arrives with Next.js), `meshoptimizer` | 0.35.5, 1.1.1 |
| Lint | `eslint`, `eslint-config-next` | 9.39.5, 16.4.6 |

This Next.js version differs from older ones. Read the bundled guides in `node_modules/next/dist/docs/` before changing framework code.

---

## Part 2: Inputs to collect

Priority: **A** = the app cannot be finished without it. **B** = the section works with a stand-in. **C** = an upgrade.

### 2.1 Identity and legal

| # | Input | Detail | Used by | Priority |
|---|---|---|---|---|
| 1 | Names | Project, phase, tagline, locality, developer, strategic partner | `content/site.ts`, `content/project.ts` | A |
| 2 | Registration | RERA number, project page URL, QR image (about 650 px square), name of the state authority | Menu footer, About | A |
| 3 | Addresses | Head office, site office, project address | About, Location | A |
| 4 | Disclaimer | Approved legal wording | Gallery | A |
| 5 | Agency credit | Text or logo for the bottom-left corner | Every screen | B |

### 2.2 Brand

| # | Input | Detail | Priority |
|---|---|---|---|
| 6 | Project logo | SVG preferred. Otherwise PNG, dark ink on transparent, 1000 px or wider | A |
| 7 | Developer logo | Same format. The symbol must be separable from the word: it is also used alone as a watermark | A |
| 8 | Palette | Dark ground, deep panel tones, accent metal (8 steps), light ground, one contrast colour. See [4.7](#47-visual-system) | A |
| 9 | Fonts | Licensed `.woff2` files: display face, sans book, sans medium, logo face (heavy), condensed regular and bold | A |

The current fonts in `public/placeholder/fonts` came from the reference presentation and are commercial. **Do not carry `public/placeholder/` into another project.**

### 2.3 The building

| # | Input | Detail | Priority |
|---|---|---|---|
| 10 | Floor list | Every floor from 1 to the top: use, and which plan it shares. Podium, amenity, refuge and home floors | A |
| 11 | Floor plans | One image per distinct floor plan, **all at the same pixel size**, 3000 px wide or more, plus where north is. (Hill Galaxy's were 1470 × 1070, so unit cut-outs had to be enlarged three times) | A |
| 12 | Room sizes | Every room of every home on the typical floor, feet and inches | A |
| 13 | Unit list | Spreadsheet, one row per home: number, floor, position, configuration, RERA carpet, balcony, facing, status | A for launch |
| 14 | 3D home view | Furnished cut-away, transparent PNG, one per configuration | B |
| 15 | Elevation cut-out | Front render, transparent PNG, 2200 px tall or more, **verticals parallel** (two-point perspective or a shift lens) | A |

Carpet areas must come from the sales team and match the RERA registration. The current unit list is sample data and says so on screen.

### 2.4 Tower renders (360° orbit)

| # | Input | Detail | Priority |
|---|---|---|---|
| 16 | Day orbit | **91 PNG frames**, one full turn, 1920 × 1080 (3840 × 2160 is better), 16:9, named `NewLevelSequence.0000.png` to `.0090.png` | A |
| 17 | Evening orbit | Same camera path, same 91 frames, same framing | A |
| 18 | Camera data | Lens (mm), sensor width (mm), height, orbit radius and centre, pitch, yaw, **azimuth of every frame** | A |
| 19 | Tower mask pass | Same frames: tower white, everything else black, soft edges. Trees in front of the tower black | A, or derive it from 18 and 20 |
| 20 | Tower model | `.glb`, real metres, y up, origin at ground under the podium centre, front facing +z, under 100,000 triangles and 10 MB, colour in the material (textures are ignored). Plus the compass direction the front faces | A for the map |
| 21 | Night orbit | Same path, windows lit | C (night is graded from evening today) |

**Ask for 18 and 19 at the start.** Hill Galaxy had neither, so the camera had to be recovered by matching the model against the frames by hand.

### 2.5 Media

| # | Input | Detail | Priority |
|---|---|---|---|
| 22 | Amenity images | 1600 px or wider, no watermarks; name, one-line description, floor and group for each | A |
| 23 | Brochure | PDF, every page the same size | A |
| 24 | Films | MP4 (any resolution; re-encoded to 720p), a title and a good poster time for each | B |
| 25 | 360° aerial panorama | Equirectangular JPG, 2:1, 8000 × 4000 or more (Hill Galaxy's: 14,400 × 7,200), taken above the site; height in metres | B |
| 26 | About photographs | Two: wide, 2880 px | B |
| 27 | Developer's projects map | SVG outline of the city, so pins can be placed in its coordinates | B |

### 2.6 Copy and data

| # | Input | Shape the screen expects | Priority |
|---|---|---|---|
| 28 | About figures | Exactly 8 number-and-label pairs; certificates; offices; projects with locality and status | A |
| 29 | Vision story | 6 chapters in the shape in [5.3](#53-galaxy-life-vision) | A |
| 30 | Specifications | Categories (Hill Galaxy has 4), each with title, tagline, image, 4 to 6 lines | A |
| 31 | Location | Exact coordinates of the site; plot boundary; 5 to 10 places with coordinates, distance text, group, on foot or by car | A |

### 2.7 Folder to receive them in

Keep client originals **outside** the app folder, as Hill Galaxy does. The scripts read `../Inputes` by default (the folder name really is spelled that way); all but `trace_logos.py` accept another path.

```
<project>/
  Inputes/
    DETAILS/            logos, RERA QR, elevation cut-out
    RENDER DAY/         NewLevelSequence.0000.png ...
    RENDER EVENING/     NewLevelSequence.0000.png ...
    *.png               floor plans
    *.mp4  *.pdf  *.jpg  *.glb
  <app>/                this codebase
```

---

## Part 3: Tools and accounts

### Software

| Tool | Version used here | Needed for |
|---|---|---|
| Node.js | 22.16 (Next.js requires 20.9 or newer) | App and `.mjs` scripts |
| npm | 10.9 | Packages |
| Python | 3.13 | `process_inputs.py`, `make_type_art.py`, `trace_logos.py` |
| Python packages | `pillow` 12.3, `pymupdf` 1.28, `fonttools` 4.69, `brotli` 1.2, `numpy` 2.5, `potracer` 0.0.4 | The same scripts |
| ffmpeg | 8.1, on `PATH` | Films, posters, panorama tiles (`v360` filter) |
| Git | any | Version control |
| Chrome | current | Development; WebGL 2 is required |

```bash
npm install
npm install -D sharp        # the scripts import it; today it is present only because Next.js installs it
pip install pillow pymupdf fonttools brotli numpy potracer
```

### Accounts and services

| Service | Key needed? | When |
|---|---|---|
| OpenFreeMap (map tiles) | No | Runtime; keep the attribution control on the map |
| OSRM at `routing.openstreetmap.de` | No | Once, from `fetch-routes.mjs`; the result is saved in the code |
| Git host | Yes | Development |
| Node hosting (Vercel or any Node 20.9+ server) | Yes | Deployment. A Node server is needed because `next/image` resizes images on request |
| Domain | Yes | Launch |

### Size of what is served (Hill Galaxy)

| Folder | Size |
|---|---|
| `public/film` | 104 MB |
| `public/orbit` | 73 MB (1920 px: day 34, evening 25; 1024 px: 14; mattes under 1) |
| `public/brochure` | 21 MB |
| `public/panorama` | 18 MB |
| `public/models` | 1 MB |

A full-HD visitor to the tower downloads about 60 MB in the background. Check the host's size and bandwidth limits first; films are the easiest thing to move to a CDN or YouTube.

---

## Part 4: Architecture

### 4.1 Folders

```
app/                  one folder per route: page.tsx sets the title and returns null
  layout.tsx          font preloads, metadata, mounts <Experience/>
  globals.css         theme tokens, fonts, component classes, map styles
components/
  shell/              experience, gate, route-stage, site-header, site-menu, silk-background
  screens/            one file per screen + registry.tsx (route id -> screen)
  tower/              orbit-view: the 360 degree viewer and its shader
  residences/         elevation-picker, unit-finder
  location/           live-map, tower-layer (three.js inside MapLibre)
  ui/                 page-title, plan-viewer, range-dual, icons
  brand/              logos, type art (SVG path data is generated)
content/              all copy and data; nothing here renders
lib/                  experience (context), reveal, gsap, scene, orbit-engine, use-stepper, use-fullscreen
assets/               images imported by code (sized and optimised by next/image)
public/               files fetched by URL (orbit, panorama, film, brochure, model, fonts)
scripts/              turn client files into assets; never run in the browser
types/                marzipano declaration
```

**Rule for new images:** if code imports it, put it in `assets/`. If it is fetched by a computed URL (frames, tiles, video), put it in `public/`.

### 4.2 The shell

`app/layout.tsx` mounts `<Experience/>` once, inside `<Suspense>` (required, because it reads `useSearchParams`). The pages themselves return `null`.

```
Experience                         components/shell/experience.tsx
├─ SilkBackground                  WebGL, client only, behind everything
├─ page-frame                      hidden and inert while the gate is up
│  ├─ RouteStage                   current screen, leave and reveal animations
│  ├─ SiteHeader          z 30     logo, "03 / 13", Menu button; hidden on home
│  ├─ SiteMenu            z 50     full-screen dialog, previews on the right
│  └─ (lightboxes)        z 70     opened by screens
├─ grain                  z 60     film grain overlay
├─ Gate                   z 100    "Tap anywhere to begin"
├─ Disclaimer             z 105    "A concept presentation", every fresh load
└─ Credit                 z 110    agency credit, bottom left
```

`ExperienceContext` (`lib/experience.ts`) gives screens: `go(path)`, `openMenu()`, `menuOpen`, `gated`, `setTone(tone)`.

**Full-screen gate.** The presentation runs in full screen. Leaving full screen brings the gate back as "Tap to resume". The app tries to lock Esc (Chrome on desktop). Where the browser has no full-screen support, the gate opens the presentation in the window instead.

**Disclaimer.** Every fresh load opens on a popup (`components/shell/disclaimer.tsx`) saying the site demonstrates the web app and is not the project’s official site. The gate shows only its backdrop until the visitor presses "I understand", then plays its intro. It does not come back with "Tap to resume".

### 4.3 Navigation

1. A screen or the menu calls `go("/path")`, which uses the Next.js router.
2. `RouteStage` sees a different pathname, plays the old screen's leave animation, then mounts the new one.
3. The new screen's `data-reveal` elements are hidden, fonts are awaited, then the reveals play in document order.
4. The background eases to the new route's mood.

Exceptions: navigating from the open menu swaps instantly; changing only the query string keeps the screen mounted; an unknown address goes home; reduced motion skips the animations.

| Address | Meaning |
|---|---|
| `/layouts?view=podium` | Which layout plan |
| `/films?view=drone` | Which film |
| `/floor-plans?floor=12&home=3` | Floor, and the opened home |
| `/residences?finder=1` | Open straight into the unit finder |

Because `RouteStage` lags the address during the leave animation, screens must read `useStageLocation()` or `useView()`, **not** `useSearchParams()`.

### 4.4 Adding, removing or renaming a section

A route lives in three places that must agree:

1. `content/site.ts`, `routes[]`: `id`, `path`, `label`, `hint`, `scene`, `tone`, `preview`. Array order is menu order; numbering and the total are computed.
2. `app/<path>/page.tsx`: title and description, returns `null`.
3. `components/screens/registry.tsx`: `id` to screen component.

A route without a registry entry shows its title only, which is useful while building.

### 4.5 Motion

Two easing curves, defined in both `lib/gsap.ts` and `globals.css`. Everything on the site is built from them:

| Name | Curve | Use |
|---|---|---|
| `silk` | `cubic-bezier(0.22, 1, 0.36, 1)` | Everything that arrives |
| `curtain` | `cubic-bezier(0.76, 0, 0.24, 1)` | Masks opening |

Mark an element with `data-reveal` and the stage animates it (`lib/reveal.ts`). Each element starts 0.06 s after the one before, up to 0.8 s:

| Value | Effect | Duration |
|---|---|---|
| `""` | Rise 14 px and fade | 0.9 s |
| `lines` | Text rises line by line out of a mask | 1.0 s |
| `title` | Slow rise | 1.4 s |
| `fade` | Fade | 1.0 s |
| `scale` | Settle from 0.98 | 1.0 s |
| `line`, `line-v` | Rule draws across, or down | 1.1 s |
| `mask` | Curtain opens; the image settles from 1.04 | 1.1 s, 1.6 s |
| `draw` | SVG strokes draw, then fill | 1.2 s + 0.7 s |

`data-delay` adds seconds. `data-count` counts a number up from zero in 1.4 s (Indian digit grouping). Leaving: 0.35 s lift and fade.

Other fixed timings:

| What | Time |
|---|---|
| Change of light on the tower | 2.0 s |
| Amenity slide | 4.0 s |
| Brochure page turn | 0.8 s |
| Header in and out | 0.8 s |
| Map 2D/3D, map to route | 1.6 s, 1.4 s |
| Chapter step lock, amenity step lock | 650 ms, 700 ms |

Every animation checks `prefersReducedMotion()`. Keep that in new code.

**Gestures.** `useStepper` turns one wheel flick, swipe or arrow key into one step. Put `data-own-gesture` on anything that scrolls or drags by itself, and `data-own-keys` on anything that handles its own arrow keys.

### 4.6 Silk background

`silk-background.tsx` draws a gradient with glow and vignette, plus three satin ribbons, in one React Three Fiber canvas. `lib/scene.ts` holds 16 named moods; each route names one, and colours and pose ease towards it. Ribbons show only in `home`, `gilded`, `aboutGold` and `arrival`; the other moods are gradient only. It renders on demand, and falls back to a CSS gradient without WebGL.

### 4.7 Visual system

**Tokens**, in the `@theme` block of `app/globals.css`:

| Group | Tokens | Role |
|---|---|---|
| Dark | `ink`, `midnight`, `navy-950` to `navy-700` | Grounds and panels |
| Accent | `gold-100` to `gold-800` | Rules, labels, buttons |
| Light | `cream-50`, `cream-100`, `ivory` | Light screens, text on dark |
| Contrast | `sapphire` | "Ongoing" status and selected region on About |
| Fonts | `font-sans`, `font-display`, `font-logo`, `font-condensed` | Body, headings, credit, map labels |

**Tone.** `data-tone="dark"` or `"light"` on a section switches `--tone-fg`, `--tone-muted`, `--tone-line`, `--tone-accent`, `--tone-panel` and `--tone-button`. Use `text-fg`, `text-muted`, `border-line` and `text-accent` rather than fixed colours. Set the route's `tone` in `site.ts` so the header and credit match.

**Keep the token names when changing palette** (`navy-900`, `gold-500` and so on, even if the new colours are green and copper). Screens use them by name throughout, so changing only the values recolours the site.

Colours outside the tokens that must be changed by hand:

| Where | What |
|---|---|
| `lib/scene.ts` | The 16 background moods (63 hex values) |
| `components/location/live-map.tsx` | Map tints, buildings, route line (9) |
| `components/location/tower-layer.ts` | Lights and shadow (4) |
| `components/tower/orbit-view.tsx` | Night grading and wash sheen (`vec3` values in the shader) |
| `scripts/build-tower-model.mjs` | Model paint, matched to the day renders |
| `app/layout.tsx` | `themeColor` |
| `app/globals.css` | The arrow colour inside the `.select-lux` SVG |

**Component classes:** `.page`, `.page-scroll`, `.eyebrow`, `.display`, `.num`, `.btn-lux`, `.btn-icon`, `.chip`, `.floor-key`, `.glass-panel`, `.select-lux`, `.range-dual`, `.enter-lux`, `.hairline`.

**Responsive variants:** `split` (64rem or wider, or any short landscape phone: two columns), `stack` (narrow and tall: one column), `short` (height 34rem or less), `roomy` (wide and tall). Root font size steps up at 120, 160 and 240rem for large sales-gallery screens.

The display font has no 5, 6 or 8, so its `unicode-range` leaves digits out. Check the new face, and remove that line if its digits are complete.

### 4.8 The 360° tower

Files: `content/orbit.ts` (data), `lib/orbit-engine.ts` (cache and controls), `components/tower/orbit-view.tsx` (viewer and shader).

- **Frames:** `public/orbit/<day|evening>/<1024|1920>/<NNN>.webp` and `public/orbit/matte/<NNN>.webp`, 91 of each. `ORBIT.frames` sets the count.
- **Cache:** fetches outward from the frame in view, three at a time; keeps 36 decoded bitmaps (18 on low-memory devices); pauses while no tower is on screen; skips preloading when the browser's data saver is on.
- **Controls:** drag (60 frames across the screen), flick with inertia, wheel, arrow keys, buttons (8 frames). The position survives page changes.
- **Light:** day weighs 0, evening 0.5, night 1. The shader blends along that scale; night is graded from evening.
- **Change of light:** the new light washes **down the tower**, spreads as a **ring over the ground** and rises as a **dome up the sky**. The matte separates the tower from its surroundings.

The shader holds copies of the render camera from `scripts/orbit-camera.json`. **With new renders, update both:**

| In the `surroundings` and `facade` functions | Value | Formula |
|---|---|---|
| `vec2(3.0193, 1.6984)` | Ray scale | `1920 / focal`, `1080 / focal` |
| `0.2797`, `0.9601` | Pitch | `sin`, `cos` of the downward pitch (16.24°) |
| `72.64`, `77.46` | Camera height and orbit radius, metres | From the artist |
| `0.6715` | Horizon line | `0.5 + tan(pitch) × focal / 1080` |
| `0.86`, `0.73` | Roof line, and roof-to-foot span, in screen height from the bottom | Read off a frame |
| `60.0` | Ring spread | Tuned by eye |

`focal` is in pixels at 1920 wide: `lens mm / sensor width mm × 1920`. A 12 mm lens on a 36 mm sensor is 640; Hill Galaxy's was solved at 635.9. The ring assumes a level circular orbit at constant height.

**Mattes are required.** Without them the Day, Evening and Night buttons do nothing, because the change waits for a matte that never loads. Until real ones exist, put plain black 1280 × 720 WebP files in `public/orbit/matte/`: the whole picture then changes as surroundings.

### 4.9 Elevation floor picker

`content/elevation-floors.ts` exports `elevationImage` and `elevationFloors: { n, path }[]`, one SVG path per floor in the image's pixels. `elevation-picker.tsx` only draws them, so any method that produces those paths works.

- **Simple:** four corners per floor, measured at the left and right edges of the tower.
- **As built:** because the render's verticals are parallel, a storey has a constant pixel height along any vertical line. Each wall lists its left and right x and the storey height measured there; slab heights follow from `y = HORIZON - storeyHeight × (n - EYE)`. The podium floors are traced by hand.

All numbers belong to this one image at 1371 × 2200. A new elevation means measuring again.

### 4.10 Floor plans and units

| File | Holds |
|---|---|
| `content/project.ts`: `floorTypes`, `TOP_FLOOR` | Which floors share which plan. **Every floor from 1 to `TOP_FLOOR` must appear in one of them**, or the app throws an error |
| `content/project.ts`: `typicalHomes` | Homes on the typical floor: marker position in percent, room list |
| `content/unit-outlines.json` | Each home's outline and room-label positions, in pixels of the typical plan |
| `content/unit-plans.ts` | Joins outlines, cut-out images and room sizes |
| `content/residences.ts` | The unit list (sample: typical floors × six homes) |

`process_inputs.py` cuts each home out of the typical plan along its outline, and stops with an error if the plan's size differs from the size it was traced at. Room sizes are placed by matching room names to label names in order, so the names must be identical in both files.

### 4.11 Live map

MapLibre with the OpenFreeMap Positron style, recoloured on load. Neighbouring buildings are extruded. The tower is a three.js layer in MapLibre's own WebGL context, so buildings hide it and it hides them; if the model fails to load, a plain block stands in. Routes were fetched once and are drawn from `content/routes.ts`.

Settings at the top of `live-map.tsx`: `TOWER_HEIGHT`, `TOWER_FACING` (compass direction of the model's front), `TOWER_SETBACK` (from the pin to the podium centre), `VIEW_3D`, `VIEW_2D`.

### 4.12 360° panorama

Marzipano cube tiles at `public/panorama/<light>/{z}/{f}/{y}/{x}.jpg`, with face sizes 256, 512, 1024, 2048 and 4096, plus `preview.jpg` and `still.webp` (the fallback without WebGL). `LEVELS` in `views.tsx` and `PANORAMA_LEVELS` in `process_inputs.py` must match. To bring the light switch back, add an entry to `LIGHTS` (and to `LightId` and `weights`) and cut its tiles: `process_inputs.py` writes only `day` today.

### 4.13 Accessibility and fallbacks

Keep these when editing: focus moves to the new screen's `h1` (`tabIndex={-1}`); covered content is `inert`; the menu traps Tab and closes on Esc; tabs use arrow keys, Home and End; status text is `aria-live`; every WebGL view has a still fallback; reduced motion is honoured everywhere.

---

## Part 5: The 14 screens

| # | Route (`id`) | Mood, tone | Content | Media |
|---|---|---|---|---|
| – | `/` (`home`) | `home`, dark | `site.ts` | Logo paths |
| 01 | `/about-us` (`about`) | `navy` and `aboutGold` | `about.ts` | 2 photos, map SVG |
| 02 | `/galaxy-life` (`vision`) | per chapter | `galaxy-life.ts` | Type art, 1 render |
| 03 | `/tower` (`tower`) | `tower`, dark | `orbit.ts` | Orbit frames, mattes |
| 04 | `/residences` (`residences`) | `residences`, dark | `residences.ts`, `elevation-floors.ts` | Elevation, orbit, unit cut-outs |
| 05 | `/layouts` (`layouts`) | `brochure`, light | `layouts.ts` | 2 plans |
| 06 | `/floor-plans` (`floor-plans`) | `cream`, light | `project.ts`, `unit-plans.ts` | Plans, cut-outs, 3D view |
| 07 | `/specifications` (`specifications`) | `navy`, dark | `specifications.ts` | 1 image per category |
| 08 | `/amenities` (`amenities`) | `amenities`, dark | `amenities.ts` | 1 image each |
| 09 | `/views` (`views`) | `views`, dark | In `views.tsx` | Panorama tiles |
| 10 | `/location` (`location`) | `cream`, light | `location.ts`, `map-points.json`, `routes.ts` | Tower model |
| 11 | `/gallery` (`gallery`) | `gallery`, dark | `renders.ts`, `project.ts` | Stills, amenities |
| 12 | `/films` (`films`) | `views`, dark | `project.ts` | MP4 and posters |
| 13 | `/e-brochure` (`e-brochure`) | `brochure`, light | `project.ts` | Page images, PDF |

### 5.1 Home
"Presenting", the project logo drawing itself on a satin plaque, the tagline, and an **Enter** button that opens the menu. No header.

### 5.2 About
Vertical tabs, three panels: **Our legacy** (photo, certificates, 8 counting figures), **Our projects** (region buttons, localities, city map with pins), **Landmark projects** (photo, list, offices). The second and third panels turn the page gold and light.

### 5.3 Galaxy Life (vision)
Six full-screen chapters, stepped by wheel, swipe, keys, buttons or a side index. The last one leads to the tower. The layout of each is fixed in JSX, in this order:

| Chapter | Copy shape |
|---|---|
| 1 `phase` (gilt frame) | Lead line, drawn artwork, closing line |
| 2 `arrival` (gilt frame) | Lead line, drawn artwork, closing line |
| 3 `landmark` | One sentence beside the project logo |
| 4 `homebuyers` | 4 title lines, 2 lead lines, 1 paragraph |
| 5 `desired` | 3 title lines, 6 qualities (name and one line) |
| 6 `together` | Full-bleed render, drawn artwork, 1 line, 2 closing lines |

The four drawn artworks (`phase`, `galaxyLife`, `theGalaxyLife`, `glyph`) come from the `ART` table in `scripts/make_type_art.py`. The chapter 6 image crop is tuned to its render.

### 5.4 Tower
Full-bleed orbit, Day / Evening / Night, turn arrows, "Drag to orbit" hint that fades on first use.

### 5.5 Residences
Landing: title, a small orbit, two ways in. **Visual selection:** elevation with every floor pickable, stepper, link to that floor's plan. **Unit finder:** filters for configuration, unit, floor range, area range and features, each showing how many homes it would leave; plan cards or a list; five sort orders.

### 5.6 Layouts
Plan on the left with numbered markers, key on the right. Pointing at either highlights both; clicking zooms to the spot.

### 5.7 Floor plans
Floor keys, home list with sorting, plan with homes that outline on hover. Opening a home shows its own plan with room sizes, areas, a room schedule, a key plan with north, and "See view". Tabs: floor plan and 3D view; or unit plan and key sheet.

### 5.8 Specifications
Category tabs, 3:4 picture with lightbox, ruled list.

### 5.9 Amenities
Group tabs, large picture with progress bars, list beside it. Slides advance within a group every 4 seconds.

### 5.10 Views
Slow-turning 360° panorama; pause; quarter-turn arrows (45°); resumes 4 seconds after a drag.

### 5.11 Location
Full-screen map, 2D/3D switch, dark panel with grouped places. Picking one draws its road route and fits it in view.

### 5.12 Gallery
Three-card carousel, two categories (Elevation, Amenities), full-screen view, disclaimer.

### 5.13 Films
One film filling the screen, chosen from the menu. Pauses under the menu or the gate.

### 5.14 E-brochure
One page at a time with a wipe and a gold edge; PDF download.

---

## Part 6: Build steps for a new project

The shortest route to the same structure is to copy this codebase and replace content, media and the values in Part 7. Keep the old media as stand-ins and replace it section by section: imported images that are missing stop the build.

### Step 1. Copy, without history

```powershell
robocopy F:\Projects\HIll-Galaxy-synovative\hill-galaxy F:\Projects\<new>\<app> /E /XD .git node_modules .next /XF tsconfig.tsbuildinfo
cd F:\Projects\<new>\<app>
git init
npm install
npm install -D sharp
npm run dev
```

Leave `.git` behind: it holds Hill Galaxy's history and points at its remote. Change `name` in `package.json`.

`next.config.ts` turns on `experimental.agentFeedback`, which makes `next dev` write a block into `AGENTS.md`. Keep or remove it deliberately.

### Step 2. Identity and palette
1. `content/site.ts`: the `site` object. `content/project.ts`: `developer`, `rera`, `location`.
2. `app/globals.css`: token values and `@font-face`. `app/layout.tsx`: font list and `themeColor`.
3. `lib/scene.ts`: the 16 moods. Then the other colours listed in [4.7](#47-visual-system).
4. Logos: with SVG files, put the paths straight into `components/brand/logo-paths.ts` (same shape: `viewBox` and arrays of paths per part). With PNG files, edit and run `trace_logos.py`.
5. Type art: edit `ART` and the font path in `make_type_art.py`, then run it.

### Step 3. Run the asset scripts

Edit the file names at the top of each script first; they are Hill Galaxy's.

| Order | Command | Edit first | Produces |
|---|---|---|---|
| 1 | `node scripts/process-renders.mjs [inputDir]` | `STILLS` (frame numbers for the ten stills) | `public/orbit/*`, `assets/renders/*` |
| 2 | `python scripts/process_inputs.py --input <dir>` | `BROCHURE_PDF`, `LOGOS`, `PLANS`, `FILMS`, `PANORAMA`, `AMENITY_XREFS`, `ISOMETRIC_XREF`, output PDF name | Brand, brochure, amenities, plans, panorama, films, elevation |
| 3 | `python scripts/trace_logos.py components/brand/logo-paths.ts` | Absolute input path, crop and grouping numbers | Logo paths |
| 4 | `python scripts/make_type_art.py` | `ART`, font path | Chapter artwork |
| 5 | `node scripts/build-tower-model.mjs [input.glb]` | Nearly everything: it is written for one Unreal export | `public/models/tower.glb` |
| 6 | `node scripts/build-orbit-mattes.mjs [inputDir]` | `scripts/orbit-camera.json`, `DECK` | `public/orbit/matte/*` |
| 7 | `node scripts/fetch-routes.mjs` | `content/map-points.json` | `content/routes.ts` |

Options for script 2: `--skip-video`, `--only-video`, `--only-panorama`.

Shortcuts when the inputs are good:
- **Amenity images supplied as files:** drop the `AMENITY_XREFS` step and save them as WebP in `assets/amenities`. Otherwise find the object numbers with PyMuPDF's `page.get_images()`.
- **Model already to spec (input 20):** skip script 5, which exists to repair a 648 MB export, and place the file at `public/models/tower.glb`. The loader accepts meshopt-compressed or plain GLB.
- **Mask pass supplied (input 19):** skip script 6, and convert the masks to 1280 × 720 WebP at `public/orbit/matte/NNN.webp`.

Script 2 needs the outlines from step 4 before it can cut the unit plans. On the first run, trace them first.

### Step 4. Building data
1. `TOP_FLOOR` and `floorTypes`, covering every floor.
2. Trace each home on the typical plan into `unit-outlines.json`: `plan` is the image size, `outline` the polygon, `labels` the room names with positions.
3. `typicalHomes` with room sizes. `residences.ts` with the real unit list.
4. `elevation-floors.ts` for the new elevation ([4.9](#49-elevation-floor-picker)).
5. `layouts.ts` marker positions, in percent of the plan image.

### Step 5. Tower
Update `orbit-camera.json`, the shader values ([4.8](#48-the-360-tower)), `ORBIT.startFrame`, the posters, and `ORBIT.frames` if it is not 91.

### Step 6. Location
`map-points.json` (site and places; add `via` points if a route goes an odd way round), then run `fetch-routes.mjs`, then set the tower values in `live-map.tsx`. Place ids must match between `map-points.json`, `project.ts` and `location.ts`.

### Step 7. Remaining content
`about.ts`, `galaxy-life.ts`, `specifications.ts`, `amenities.ts`, `renders.ts`, films and brochure in `project.ts`. Then the hard-coded text in Part 7.

### Step 8. Check

```bash
npx tsc --noEmit
npm run lint
npm run build
npm start

# leftovers from this project
grep -rniE "hill ?galaxy|rr builders|mira road|borivali|skyler|P5170|1 BHK" app components content lib scripts
```

| Check | Pass when |
|---|---|
| Leftovers | The search below shows nothing unexpected, and no Hill Galaxy file is left in `public/` or `assets/` |
| Gate | Opens full screen; leaving shows "Tap to resume" |
| Demo disclaimer | Shows on every fresh load; "I understand" reveals the gate; it does not return on resume |
| Menu | 13 rows numbered in order; every preview is this project's |
| Tower | All frames load; all three lights change, with the wash, ring and dome following the building |
| Residences | Every floor outline sits on its floor, from first to top |
| Floor plans | Every floor opens; every home outline and room size is in place; north is right |
| Unit finder | Counts add up to the sales list |
| Map | Tower on its plot, facing the right way; every route follows roads |
| Screens | 1920 × 1080, 4K, laptop, tablet, phone portrait, phone landscape |
| Reduced motion | Everything readable, nothing hidden |
| Legal | RERA number, QR scan, disclaimer, "Architect's impression" labels, carpet areas approved |
| Assets | No `public/placeholder`; search `PLACEHOLDER` and `TODO(client)` |

### Step 9. Deploy
Any Node 20.9+ host: `npm run build`, then `npm start`. No environment variables. For a sales gallery it also runs on a local machine; only map tiles need internet. Before a public launch, remove `robots: { index: false }` in `app/layout.tsx`, and consider long cache headers for `/orbit`, `/panorama` and `/film` in `next.config.ts` (none are set).

---

## Part 7: Values tied to Hill Galaxy

Everything below is in code rather than content, or assumes this building. **Moving these into `content/` first would make every later project a content swap.**

### 7.1 Text inside components

| File | Text |
|---|---|
| `shell/site-header.tsx` | `aria-label="Hill Galaxy, home"` |
| `shell/site-menu.tsx` | "Explore Hill Galaxy", "MahaRERA Reg. No.", `maharera.maharashtra.gov.in`. Outside Maharashtra the authority changes |
| `screens/home.tsx` | "Enter and explore Hill Galaxy" |
| `screens/about.tsx` | Tab hints, "About RR Builders", "Map of Mumbai…" |
| `screens/galaxy-life.tsx` | Logo title, "The Galaxy life…" labels |
| `screens/tower.tsx`, `screens/residences.tsx` | Orbit labels; "podium and amenities below" |
| `screens/gallery.tsx`, `screens/e-brochure.tsx` | Subtitles |
| `screens/views.tsx` | "115 m", captions, "sample view" lines |
| `location/live-map.tsx` | Map label "Hill / Galaxy / Phase II", `aria-label` |
| `app/*/page.tsx` | Titles and descriptions (13 files) |

### 7.2 Assumptions about the building

| Assumption | Where | Change when |
|---|---|---|
| Every home is "1 BHK" | `floor-plans.tsx` (7 places), `unit-finder.tsx`, `residences.ts` | There is any other configuration |
| One typical plan has homes; the plan id is `"typical"` | `residences.ts`, `unit-finder.tsx`, `unit-plans.ts` | There are wings, or several home layouts. Outlines then need keying by plan as well as by home |
| Plan ids are a fixed set of five | `FloorType["id"]` in `project.ts` | Floors are organised differently |
| Home ids are single digits | Sorting uses text order, so "10" comes before "2" | 10 or more homes a floor |
| Floors start at 1 | `floor-plans.tsx`, `elevation-floors.ts` | A ground floor must be shown |
| Default floor is 6 | `floor-plans.tsx` | Floor 6 is not a home floor |
| Refuge floors are every fifth | `isRefuge` in `elevation-floors.ts` | They differ |
| Corner homes are 1, 2, 4, 5; every home has two toilets | `residences.ts` | Always |
| Plan crop and "north is to the right" | `KEY_BOX`, `KeyPlan` in `floor-plans.tsx` | Always |
| One 3D view, shown on every floor including parking | `floor-plans.tsx` | There is more than one configuration |
| Exactly 8 figures | `figureBorders` in `about.tsx` | There are more or fewer |
| City map ratio 0.676 | `ProjectsMap` in `about.tsx`; must equal width ÷ height of `map.box` | The map changes |
| Layout ids are `podium` and `amenities` | `layouts.ts`, and `layoutViews` in `site.ts` | Layouts differ; ids must match in both |
| Film ids | `films` in `project.ts`, `filmViews` in `site.ts` | Films differ; ids must match in both |
| Brochure pages share page 1's shape; PDF size is typed by hand | `e-brochure.tsx`, `project.ts` | Always |
| Logo parts are `hill`, `galaxy`, `phase`; the symbol is 360 units wide | `logos.tsx` | Always |
| The menu's logo preview always draws the developer logo | `site-menu.tsx` | Another route uses `previewLogo` |
| The map switch sits 15.5rem from the gutter, clear of the developer logo | `location.tsx` | The logo is wider |

### 7.3 Script traps

- `trace_logos.py` has an absolute path, `f:/Projects/HIll-Galaxy-synovative/...`, and splits the logos at fixed pixel rows.
- `process_inputs.py` reads images out of the PDF by object number. Any re-export of the PDF changes those numbers.
- `build-tower-model.mjs` recognises parts by mesh and material names from one artist's scene.
- `build-orbit-mattes.mjs` requires the `NewLevelSequence.NNNN.png` names, and treats dark green pixels below 18.2 m as trees.
- `elevation-cutout.webp` is scaled to fit 1400 × 2200; the floor outlines depend on that exact result.

### 7.4 Unused, safe to leave behind

`public/brand/hill-galaxy-logo.png`, `public/brand/skyler-logo.png`, `public/placeholder/fonts/myriad-pro.woff2`; `RenderSlot` and `Stat` (`page-title.tsx`), `ChevronUp` (`icons.tsx`), `setsFor` (`orbit.ts`), and `facts`, `configurations`, `connectivityGroups`, `mapEmbedUrl`, `mapLinkUrl`, `developer.phones` and `developer.partner` (`project.ts`).

---

## Part 8: Rules that keep the structure the same

1. Keep the 13 sections, their order and the route ids. Rename labels and paths freely.
2. Keep the shell, reveal system, easing curves and timings. They are the product.
3. Put new copy and data in `content/`, never in a component.
4. Keep token names; change values.
5. Label every render "Architect's impression", and every sample figure as indicative.
6. Never invent areas, prices, distances or registration numbers. Mark gaps `TODO(client)`.
7. Read the bundled Next.js guides before touching framework code.
8. After each section: type-check, lint, and look at it on a desktop and a phone.
