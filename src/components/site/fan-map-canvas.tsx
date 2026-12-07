import { useEffect, useRef, useState } from "react";
import { Map as MapLibreMap, NavigationControl, Popup, setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { placeName, type PinGroup } from "@/lib/fan-location";

// Free, keyless dark map style from OpenFreeMap (OpenStreetMap data). Its credit shows in the map corner.
const STYLE = "https://tiles.openfreemap.org/styles/dark";

export default function FanMapCanvas({ groups }: { groups: PinGroup[] }) {
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = container.current;
    if (!el) return;
    let map: MapLibreMap;
    try {
      setWorkerUrl(workerUrl);
      // Mouse and trackpad: the page keeps scrolling over the map and Ctrl/⌘ + wheel zooms it.
      // Touch screens: the map owns every touch on it, so a pinch is never interrupted by the page starting to scroll
      // (sharing touches with the page made pinch zoom stutter); the page scrolls from the heading panel around it.
      const touch = window.matchMedia("(pointer: coarse)").matches;
      map = new MapLibreMap({
        container: el, style: STYLE, center: [10, 15], zoom: 1.2, maxZoom: 9,
        cooperativeGestures: !touch, dragRotate: false, pitchWithRotate: false, touchPitch: false,
      });
      // A flat, north-up map: two fingers only zoom and move, they never twist or tilt it.
      map.touchZoomRotate.disableRotation();
      map.keyboard.disableRotation();
    } catch {
      setFailed(true);
      return;
    }
    // Centre the world in the part of the screen the page's header and heading panel leave free,
    // so pins do not start out hidden behind them.
    const stage = el.closest(".page-stage");
    const header = stage?.querySelector("[data-stage-header]")?.getBoundingClientRect();
    const panel = stage?.querySelector("[data-stage-panel]")?.getBoundingClientRect();
    if (stage && panel) {
      const box = stage.getBoundingClientRect();
      const beside = panel.right < box.width * 0.6; // panel sits in a corner on wide screens, across the bottom on phones
      map.setPadding({
        top: Math.round((header?.height ?? 0) * 0.6),
        bottom: beside ? 0 : Math.round(box.bottom - panel.top),
        left: beside ? Math.round(panel.right - box.left) : 0,
        right: 0,
      });
    }
    map.addControl(new NavigationControl({ showCompass: false }), "top-right");
    // On narrow screens the map credit is a small "i" button; start it closed so it does not cover the page.
    const credit = el.querySelector(".maplibregl-ctrl-attrib.maplibregl-compact");
    credit?.classList.remove("maplibregl-compact-show");
    credit?.removeAttribute("open");
    map.on("load", () => {
      map.addSource("fans", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: groups.map((group) => ({
            type: "Feature" as const,
            geometry: { type: "Point" as const, coordinates: [group.longitude, group.latitude] },
            properties: { place: placeName(group), count: group.count },
          })),
        },
      });
      map.addLayer({
        id: "fan-glow", type: "circle", source: "fans",
        paint: { "circle-radius": ["interpolate", ["linear"], ["get", "count"], 1, 14, 50, 34], "circle-color": "#ffffff", "circle-opacity": 0.14 },
      });
      map.addLayer({
        id: "fan-pins", type: "circle", source: "fans",
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["get", "count"], 1, 6, 50, 18],
          "circle-color": "#ffffff", "circle-stroke-color": "#000000", "circle-stroke-width": 1.5,
        },
      });
      map.on("click", "fan-pins", (event) => {
        const feature = event.features?.[0];
        if (!feature) return;
        const count = Number(feature.properties["count"]);
        // setText, not setHTML: place names are shown as plain text.
        new Popup({ closeButton: false }).setLngLat(event.lngLat)
          .setText(`${String(feature.properties["place"])} · ${count} ${count === 1 ? "fan" : "fans"}`).addTo(map);
      });
      map.on("mouseenter", "fan-pins", () => { map.getCanvas().style.cursor = "pointer"; });
      map.on("mouseleave", "fan-pins", () => { map.getCanvas().style.cursor = ""; });
    });
    return () => map.remove();
  }, [groups]);

  if (failed) return <p className="grid h-full place-items-center px-6 text-center text-muted-foreground">The map cannot be shown in this browser. The list below shows where fans are.</p>;
  return <div ref={container} className="h-full w-full" role="region" aria-label="World map of fan locations" />;
}
