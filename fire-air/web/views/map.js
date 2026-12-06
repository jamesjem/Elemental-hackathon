// Leaflet helpers. leaflet.js is a classic script that defines the global L.
// If it did not load, createMap() says so in the map box and returns null,
// and every other helper does nothing when given that null map.
import { sectorPolygon } from '../lib/geo.js';
import { el } from './ui.js';

const OSM_TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
// The one markup string we hand to a library. It is a constant, so no data can get into it.
const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

const FIRE_STYLE = { radius: 4, color: '#7F1D1D', weight: 1, fillColor: '#B91C1C', fillOpacity: 0.85 };
const SMOKE_RANGE_STYLE = { color: '#1B5E20', weight: 2, fill: false };
const UPWIND_STYLE = { color: '#D97706', fillColor: '#D97706', fillOpacity: 0.15, weight: 1 };

const latLng = (p) => [p.lat, p.lon];

export function createMap(container, center, zoom) {
  if (typeof L === 'undefined') {
    container.textContent = 'แผนที่โหลดไม่ได้';
    return null;
  }
  const map = L.map(container, { preferCanvas: true }).setView(latLng(center), zoom);
  L.tileLayer(OSM_TILES, { maxZoom: 19, attribution: OSM_ATTRIBUTION }).addTo(map);
  return map;
}

export function drawFires(map, fires) {
  if (!map) return null;
  const group = L.layerGroup();
  for (const f of fires ?? []) L.circleMarker([f.lat, f.lon], FIRE_STYLE).addTo(group);
  return group.addTo(map);
}

// The smoke-check circle around a school and, unless the wind is calm, the upwind
// wedge that smoke would come from. The pin is decoration, so it takes no taps or focus.
export function drawSchoolArea(map, place, settings, wind) {
  if (!map) return null;
  const group = L.layerGroup();
  L.circle(latLng(place), { ...SMOKE_RANGE_STYLE, radius: settings.radiusKm * 1000 }).addTo(group);
  if (wind && wind.speedKmh >= settings.calmKmh) {
    const wedge = sectorPolygon(place, wind.fromDeg, settings.sectorDeg, settings.radiusKm);
    L.polygon(wedge.map(latLng), UPWIND_STYLE).addTo(group);
  }
  // A marker element can only sit in one place, so each call builds a new span.
  const icon = L.divIcon({ className: 'school-pin', html: el('span', {}, '🏫'), iconSize: [32, 32] });
  L.marker(latLng(place), { icon, interactive: false, keyboard: false }).addTo(group);
  return group.addTo(map);
}

export function onMapTap(map, handler) {
  if (!map) return;
  map.on('click', (e) => handler({ lat: e.latlng.lat, lon: e.latlng.lng }));
}
