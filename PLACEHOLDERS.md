# Placeholders to replace before going live

The showcase uses some files taken from the reference presentation, plus sample data. None of it may ship on the live site.

## Files from the reference presentation (`public/placeholder/`)

| Path | Used on | Replace with |
|---|---|---|
| `fonts/gotham-*.woff2`, `fonts/avenir-lt-std-black.woff2`, `fonts/swiss721-*.woff2` | Whole site | Licensed copies of Gotham, Avenir LT Std and Swiss 721 (commercial typefaces), or free alternatives such as Montserrat |
| `fonts/billie-eilish.woff2` | Headings, chapter type art | A display face the client has rights to; then re-run `scripts/make_type_art.py` |
| `views/day`, `views/evening`, `views/night` | Views | Drone 360° panoramas shot at Hill Galaxy, as Marzipano cube tiles (these show another location) |
| `about/legacy-skyline-*.webp`, `about/landmarks-hands-*.webp` | About Us | RR Builders photography |
| `about/mumbai-map.svg` | About Us, projects map | Fine to keep if licensed, or redraw |

## Sample or indicative data

| Where | What | Needed from the client |
|---|---|---|
| `content/residences.ts` | Unit list built from the typical floor plan; areas are sums of room sizes, not RERA carpet | Sales inventory: unit, configuration, RERA carpet, availability, every floor |
| `content/map-points.json` | Site pin is indicative, so the map's routes start from it | Exact Google Maps pin or plot coordinates; then re-run `node scripts/fetch-routes.mjs` |
| `components/location/live-map.tsx` | The tower faces east by the brochure's compass; its setback from the road is a guess (`TOWER_SETBACK`) | A site plan with the plot boundary |
| `content/about.ts` | Figures are Hill Galaxy facts, not company figures | Years in business, homes delivered, full project list, logos |
| `content/specifications.ts` | From the brochure only | Room-by-room specification sheet |
| `components/tower/orbit-view.tsx` | Night is graded from the evening renders | Night renders of the same 91-frame orbit |
| `components/shell/experience.tsx` | Agency credit | The agency's own logo |
