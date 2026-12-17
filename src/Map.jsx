import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Plus, Minus, LocateFixed, Search, Maximize } from "lucide-react";

const marker = L.divIcon({
  className: "pin",
  iconSize: [38, 38],
  iconAnchor: [19, 43],
  html: '<svg viewBox="0 0 24 24"><path fill="white" d="M21 5.5a7 7 0 0 1-8.5 8.7L5.7 21a2.5 2.5 0 0 1-3.5-3.5L9 10.7a7 7 0 0 1 8.6-8.5l-4.5 4.5 1 3 3 1z"/></svg>',
});
export default function ShopMap({ center, shops, select, change, hover }) {
  const node = useRef(),
    map = useRef(),
    pins = useRef({}),
    [moved, setMoved] = useState(false),
    [failed, setFailed] = useState(false);
  useEffect(() => {
    const m = (map.current = L.map(node.current, {
      zoomControl: false,
      attributionControl: false,
    }));
    L.control.attribution({ prefix: false }).addTo(m);
    const layer = L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        maxZoom: 19,
        attribution:
          '© <a href="https://openstreetmap.org/copyright">OpenStreetMap</a>',
      },
    ).addTo(m);
    let loaded = false;
    layer
      .on("tileload", () => {
        loaded = true;
        setFailed(false);
      })
      .on("load", () => setFailed(!loaded));
    m.on("dragend", () => setMoved(true));
    const observer = new ResizeObserver(() => m.invalidateSize());
    observer.observe(node.current);
    return () => {
      observer.disconnect();
      m.remove();
    };
  }, []);
  useEffect(() => {
    const m = map.current,
      position = center.slice(1);
    m.setView(position, node.current.clientWidth < 500 ? 13 : 14, {
      animate: false,
    });
    const dot = L.marker(position, {
      icon: L.divIcon({ className: "position", iconSize: [20, 20] }),
      title: center[0],
      interactive: false,
      keyboard: false,
      zIndexOffset: -1000,
    }).addTo(m);
    setMoved(false);
    return () => dot.remove();
  }, [center]);
  useEffect(() => {
    const g = L.layerGroup().addTo(map.current);
    pins.current = {};
    for (const s of shops)
      pins.current[s.id] = L.marker([s.lat, s.lng], {
        icon: marker,
        title: s.name,
        riseOnHover: true,
      })
        .addTo(g)
        .on("click", () => select(s));
    return () => g.remove();
  }, [shops, select]);
  useEffect(() => {
    const p = pins.current[hover];
    if (!p) return;
    const el = p.getElement();
    el.classList.add("focus");
    return () => el.classList.remove("focus");
  }, [hover, shops]);
  return (
    <section className="map">
      <div ref={node} className="canvas" />
      {failed && <span className="float">Map unavailable · Use list view</span>}
      {moved && !failed && (
        <button
          className="float"
          onClick={() => {
            const { lat, lng } = map.current.getCenter();
            change(["Map location", lat, lng]);
          }}
        >
          <Search />
          Search this area
        </button>
      )}
      <div className="controls">
        <button
          title="Show all results"
          onClick={() => {
            map.current.fitBounds(
              [center.slice(1), ...shops.map((s) => [s.lat, s.lng])],
              {
                paddingTopLeft: [35, 55],
                paddingBottomRight: [72, 28],
                maxZoom: 16,
              },
            );
            setMoved(true);
          }}
        >
          <Maximize />
        </button>
        <button
          title="Recenter"
          onClick={() => {
            map.current.setView(
              center.slice(1),
              node.current.clientWidth < 500 ? 13 : 14,
            );
            setMoved(false);
          }}
        >
          <LocateFixed />
        </button>
        <div>
          <button title="Zoom in" onClick={() => map.current.zoomIn()}>
            <Plus />
          </button>
          <button title="Zoom out" onClick={() => map.current.zoomOut()}>
            <Minus />
          </button>
        </div>
      </div>
    </section>
  );
}
