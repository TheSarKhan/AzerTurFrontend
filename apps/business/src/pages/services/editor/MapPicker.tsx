import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';

export type Point = { latitude: number; longitude: number };

/** OpenStreetMap with one pin: click anywhere to put it there. */
export function MapPicker({ value, center, onChange }: { value: Point | null; center: Point; onChange: (p: Point) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const pin = useRef<L.CircleMarker | null>(null);
  const change = useRef(onChange);
  change.current = onChange;

  useEffect(() => {
    if (!box.current) return;
    const m = L.map(box.current).setView([center.latitude, center.longitude], 11);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m);
    m.on('click', (e: L.LeafletMouseEvent) => change.current({ latitude: Number(e.latlng.lat.toFixed(6)), longitude: Number(e.latlng.wrap().lng.toFixed(6)) }));
    map.current = m;
    // the dialog is still animating in when the map is created
    const t = setTimeout(() => m.invalidateSize(), 250);
    return () => {
      clearTimeout(t);
      m.remove();
      map.current = null;
      pin.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (!value) {
      pin.current?.remove();
      pin.current = null;
      m.setView([center.latitude, center.longitude], 11);
      return;
    }
    const at: L.LatLngTuple = [value.latitude, value.longitude];
    if (pin.current) pin.current.setLatLng(at);
    else pin.current = L.circleMarker(at, { radius: 10, color: '#ffffff', weight: 3, fillColor: '#c2410c', fillOpacity: 1 }).addTo(m);
    m.setView(at, Math.max(m.getZoom(), 15));
  }, [value?.latitude, value?.longitude, center.latitude, center.longitude]);

  // `isolate` keeps the map's own z-indexes from covering the rest of the dialog
  return <div ref={box} className="isolate h-64 w-full overflow-hidden rounded-card border border-line" />;
}
