import maplibregl, { type Map as MapLibre, type Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";
import { places, site } from "@/content/location";
import { routes } from "@/content/routes";
import { prefersReducedMotion } from "@/lib/gsap";
import { towerLayer } from "./tower-layer";

/*
 * The live map: OpenFreeMap's Positron, recoloured to the site's cream and
 * navy, with the tower's model standing at the site and a pin for each place.
 * A chosen place draws its route along the roads (content/routes.ts).
 */
const STYLE = "https://tiles.openfreemap.org/styles/positron";
const TOWER_HEIGHT = 89; // metres, the model's height
const TOWER_FACING = 90; // the front is the plan's bottom edge: east, by the compass on the brochure's typical floor plan
// TODO(client): the plot boundary. The tower is set back north of the road at the site pin.
const TOWER_SETBACK = { heading: 10, metres: 24 };
const VIEW_3D = { pitch: 58, bearing: -24, zoom: 16.6 };
const VIEW_2D = { pitch: 0, bearing: 0, zoom: 13.6 };

/** Where the middle of the podium stands, set back from the pin. */
function towerPoint([lng, lat]: [number, number]): [number, number] {
  const heading = (TOWER_SETBACK.heading * Math.PI) / 180;
  return [
    lng + (TOWER_SETBACK.metres * Math.sin(heading)) / (111_320 * Math.cos((lat * Math.PI) / 180)),
    lat + (TOWER_SETBACK.metres * Math.cos(heading)) / 111_320,
  ];
}

/** A footprint about 20 x 28 m around the tower's point. */
function towerFootprint([lng, lat]: [number, number]) {
  const dLat = 14 / 111_320;
  const dLng = 10 / (111_320 * Math.cos((lat * Math.PI) / 180));
  return {
    type: "Feature" as const,
    properties: {},
    geometry: {
      type: "Polygon" as const,
      coordinates: [
        [
          [lng - dLng, lat - dLat],
          [lng + dLng, lat - dLat],
          [lng + dLng, lat + dLat],
          [lng - dLng, lat + dLat],
          [lng - dLng, lat - dLat],
        ],
      ],
    },
  };
}

/** A span with text, inline style and class, for marker contents. */
function span(text: string, style = "", className = "") {
  const el = document.createElement("span");
  el.textContent = text;
  if (style) el.style.cssText = style;
  if (className) el.className = className;
  return el;
}

/** Repaint the base style in the presentation's palette. */
function recolour(map: MapLibre) {
  for (const layer of map.getStyle().layers ?? []) {
    const id = layer.id;
    try {
      if (layer.type === "background") map.setPaintProperty(id, "background-color", "#f3ede1");
      else if (/water/.test(id) && layer.type === "fill") map.setPaintProperty(id, "fill-color", "#c9d5d0");
      else if (/park|landcover|landuse/.test(id) && layer.type === "fill") map.setPaintProperty(id, "fill-color", "#e9e1d1");
      else if (/building/.test(id) && layer.type === "fill") map.setPaintProperty(id, "fill-color", "#ecdfc5");
      else if (layer.type === "symbol") map.setPaintProperty(id, "text-color", "#3f4e80");
    } catch {
      // Some layers use expressions we leave alone.
    }
  }
}

type Props = { mode: "3d" | "2d"; active: string | null; onPick: (id: string) => void; panelWidth: number };

export default function LiveMap({ mode, active, onPick, panelWidth }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibre | null>(null);
  const pins = useRef(new Map<string, Marker>());
  const start = useRef<Marker | null>(null);
  const ready = useRef(false);
  const onPickRef = useRef(onPick);
  useEffect(() => {
    onPickRef.current = onPick;
  });

  useEffect(() => {
    const m = new maplibregl.Map({
      container: box.current!,
      style: STYLE,
      center: site.lngLat,
      ...VIEW_3D,
      maxPitch: 75,
      attributionControl: { compact: true },
      cooperativeGestures: false,
      canvasContextAttributes: { antialias: true },
    });
    map.current = m;
    const tower = towerPoint(site.lngLat);
    m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "bottom-left");

    m.on("load", () => {
      recolour(m);
      // Neighbouring buildings, raised in 3D.
      if (m.getSource("openmaptiles"))
        m.addLayer({
          id: "hg-buildings-3d",
          type: "fill-extrusion",
          source: "openmaptiles",
          "source-layer": "building",
          minzoom: 13,
          paint: {
            "fill-extrusion-color": "#e6d9be",
            "fill-extrusion-height": ["coalesce", ["get", "render_height"], 9],
            "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
            "fill-extrusion-opacity": 0.75,
          },
        });
      // The route goes in before the tower, so it runs out from under the tower's base.
      const round = { "line-cap": "round", "line-join": "round" } as const;
      m.addSource("hg-route", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "hg-route-halo", type: "line", source: "hg-route", layout: round, paint: { "line-color": "#fbf8f2", "line-width": 7, "line-opacity": 0.8 } });
      m.addLayer({ id: "hg-route", type: "line", source: "hg-route", layout: round, paint: { "line-color": "#2b3762", "line-width": 3 } });
      m.addLayer(
        towerLayer({
          id: "hg-tower",
          lngLat: tower,
          facing: TOWER_FACING,
          height: TOWER_HEIGHT,
          // The label keeps to the tower's top as the map moves.
          onTop: ({ x, y }) => {
            const foot = m.project(tower);
            siteMarker.setOffset([x - foot.x, y - foot.y]);
          },
          onError: () => {
            m.addSource("hg-tower-block", { type: "geojson", data: towerFootprint(tower) });
            m.addLayer({
              id: "hg-tower-block",
              type: "fill-extrusion",
              source: "hg-tower-block",
              paint: { "fill-extrusion-color": "#bfa277", "fill-extrusion-height": TOWER_HEIGHT, "fill-extrusion-base": 0, "fill-extrusion-opacity": 0.95 },
            });
          },
        }),
      );
      ready.current = true;
      m.fire("hg-ready");
    });

    // The site's label, standing above the tower.
    const label = document.createElement("div");
    label.className = "map-site";
    const name = span("Hill ", "", "map-site-name");
    name.append(span("Galaxy"));
    label.append(name, span("Phase II", "", "map-site-phase"));
    const siteMarker = new maplibregl.Marker({ element: label, anchor: "bottom", opacityWhenCovered: "1" }).setLngLat(tower).addTo(m);
    // Where the chosen route sets out, shown while one is drawn.
    start.current = new maplibregl.Marker({ element: span("", "", "map-route-start"), opacityWhenCovered: "1" }).setLngLat(site.lngLat);

    for (const p of places) {
      if (!p.lngLat) continue;
      const el = document.createElement("button");
      el.type = "button";
      el.className = "map-pin";
      el.setAttribute("aria-label", `${p.name}, ${p.distance}`);
      el.append(span("", "", "map-pin-dot"), span(`${p.name} · ${p.distance}`, "", "map-pin-label"));
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        onPickRef.current(p.id);
      });
      pins.current.set(p.id, new maplibregl.Marker({ element: el, opacityWhenCovered: "1" }).setLngLat(p.lngLat).addTo(m));
    }
    const markers = pins.current;
    return () => {
      ready.current = false;
      markers.clear();
      start.current = null;
      m.remove();
      map.current = null;
    };
  }, []);

  // 3D tilts the map and raises the buildings; 2D lays it flat.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const apply = () => {
      if (m.getLayer("hg-buildings-3d")) m.setLayoutProperty("hg-buildings-3d", "visibility", mode === "3d" ? "visible" : "none");
      m.easeTo({ ...(mode === "3d" ? VIEW_3D : VIEW_2D), center: site.lngLat, duration: prefersReducedMotion() ? 0 : 1600 });
    };
    if (ready.current) apply();
    else m.once("hg-ready", apply);
  }, [mode]);

  // A chosen place: its pin lifts, its route runs to it along the roads, and the whole route fits in view.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const apply = () => {
      pins.current.forEach((marker, id) => marker.getElement().setAttribute("data-state", id === active ? "active" : ""));
      const place = places.find((p) => p.id === active);
      const source = m.getSource("hg-route") as maplibregl.GeoJSONSource | undefined;
      if (!place?.lngLat) {
        source?.setData({ type: "FeatureCollection", features: [] });
        start.current?.remove();
        return;
      }
      // A place without a fetched route falls back to a straight line.
      const path = routes[place.id]?.path ?? [site.lngLat, place.lngLat];
      source?.setData({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: path } });
      start.current?.setLngLat(path[0]).addTo(m);
      const bounds = path.reduce((b, c) => b.extend(c), new maplibregl.LngLatBounds(path[0], path[0]));
      m.fitBounds(bounds, {
        padding: { top: 140, bottom: 120, left: 120, right: panelWidth + 80 },
        maxZoom: 17,
        pitch: mode === "3d" ? 45 : 0,
        duration: prefersReducedMotion() ? 0 : 1400,
      });
    };
    if (ready.current) apply();
    else m.once("hg-ready", apply);
  }, [active, mode, panelWidth]);

  // MapLibre makes its container position: relative, so it fills a positioned wrapper.
  return (
    <div className="location-map absolute inset-0">
      <div ref={box} className="size-full" role="application" aria-label="Map of Hill Galaxy Phase II and the places around it" />
    </div>
  );
}
