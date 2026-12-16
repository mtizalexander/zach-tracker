const frame = (drawing) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true"><g stroke="#393049" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${drawing}</g></svg>`;

const drawings = {
  tree: '<path fill="none" d="M49 90Q58 56 42 26M51 66 28 50M53 52 72 31"/><path fill="#86c85c" d="M13 43Q1 17 28 19Q30-3 48 14Q71-3 73 19Q101 17 85 45Q80 68 58 55Q28 72 13 43Z"/><path fill="none" stroke="#4c8644" d="m29 34 7 6m26-13 7 7m-21 8 8-7"/><path fill="#f4c94c" d="M34 91q20-12 38 0Z"/>',
  house: '<path fill="#ffb57f" d="m25 42 49-4 6 49-55 4Z"/><path fill="#ee706a" d="M11 45 44 11 88 40Z"/><path fill="#8863ab" d="m63 27 2-21 10 3-2 25"/><path fill="#61c8ca" d="m34 49 14-1 2 16-14 2zm24-3 11-1 2 13-13 2Z"/><path fill="#f5d159" d="m53 88-3-17 15-1 3 18Z"/><path fill="none" d="m42 50 1 13m-7-6 12-1"/><path fill="#9acb66" d="m11 94 2-17 8 8 7-15 1 20m50 3 10-18 2 17"/>',
  mountain: '<path fill="#baa1d4" d="M7 85 40 20 57 49 69 8 96 86Z"/><path fill="#fff9e7" d="m27 46 13-26 15 26-11-8-7 12Zm29-5L69 8l13 35-13-11-6 11Z"/><path fill="#8bbf62" d="M3 90q21-25 45-8 27-17 49 6Z"/><path fill="none" d="m21 70 8-12m43 7 3-12"/>',
  cave: '<path fill="#b49bc8" d="M6 84 15 43 34 34 40 17 71 26 92 61 89 85Z"/><path fill="#393049" d="M28 85q-2-51 24-46 26-5 23 46Z"/><path fill="#fff0c4" d="m36 41 3 17 8-18m10 0 5 18 6-12"/><path fill="none" d="m18 60 6-10m46-17 9 9"/><path fill="#84c563" d="m6 87 3-12 9 7 3-14 6 19m50 0 10-12 4 12"/>',
  water: '<path fill="#68d2d4" d="M8 46q13-28 31-12 28-30 48 2 24 27-8 38-16 22-41 5Q0 87 8 46Z"/><path fill="none" stroke="#fff9df" d="M19 53q10 9 20 0t20 0t20 0M28 66q10 9 20 0t20 0"/><path fill="#ffd55c" d="m45 38 8-29 12 29Z"/><path fill="#f4776d" d="M39 40h31l-8 9H46Z"/>',
  capitol: '<path fill="#ffe8b8" d="M16 48h67v39H16Z"/><path fill="#ed8b85" d="m8 49 42-21 43 21Z"/><path fill="#a394c8" d="M33 32q0-29 17-29t17 29Z"/><path fill="none" d="M50 3v-3M10 91h82M29 58v22m14-22v22m14-22v22m14-22v22"/><path fill="#ffda69" d="M26 85h49v8H26Z"/>',
  beaver: '<circle cx="27" cy="34" r="11" fill="#9c6a3f"/><circle cx="73" cy="34" r="11" fill="#9c6a3f"/><path fill="#b7794a" d="M16 58Q16 28 50 28t34 30Q84 86 50 88 16 86 16 58Z"/><path fill="#f3d3a3" d="M32 64Q50 50 68 64 68 80 50 80 32 80 32 64Z"/><path fill="#fff" d="M43 71h7v15h-7Zm7 0h7v15h-7Z"/><path fill="#393049" d="M43 60Q50 54 57 60 50 67 43 60Z"/><circle cx="37" cy="48" r="5" fill="#fff"/><circle cx="63" cy="48" r="5" fill="#fff"/><path fill="#ee4b4b" d="M20 36Q50-4 80 36Q50 26 20 36Z"/><path fill="#ffd54a" d="M14 94h72v-6H14Z"/>',
  diamond: '<path fill="#9be7f0" d="M20 38 34 18h32l14 20-30 46Z"/><path fill="none" d="M20 38h60M34 18l16 20 16-20M50 38v46"/><path fill="#8bbf62" d="M8 94q42-16 84 0Z"/>',
  melon: '<path fill="#6dbb4f" d="M8 40a42 42 0 0 0 84 0Z"/><path fill="#ee706a" d="M16 40a34 34 0 0 0 68 0Z"/><path fill="none" stroke="#fff9e7" d="M20 40a30 30 0 0 0 60 0"/><path fill="none" d="m36 52 2 6m14-2 2 6m12-8 2 6"/><path fill="#8bbf62" d="m47 40 4-14 10-4"/>',
};

export const zachIcon = frame('<path fill="#8862a8" d="m24 22 66-8-5 22-33 32 34-6 2 23-70 8 4-23 33-31-34 7Z"/><path fill="#ffd54a" d="m16 14 66-8-5 22-33 32 34-6 2 23-70 8 4-23 33-31-34 7Z"/><path fill="none" stroke="#fff5d6" stroke-width="4" d="m23 21 48-6M20 73l48-7"/><path fill="#f5736a" d="m77 88 8 9 8-16Z"/>');

// Point illustrations mark named real places, not building footprints.
const landmarks = [
  { name: 'Pinnacle Mountain', at: [34.8364, -92.4828], kind: 'mountain', min: 9, max: 15 },
  { name: 'Lake Maumelle', at: [34.871, -92.577], kind: 'water', min: 9, max: 14 },
  { name: 'Petit Jean Mountain', at: [35.128, -92.924], kind: 'mountain', min: 7, max: 13 },
  { name: 'Blanchard Springs Caverns', at: [35.9623, -92.1781], kind: 'cave', min: 7, max: 14 },
  { name: 'Ozark National Forest', at: [35.691, -93.309], kind: 'tree', min: 7, max: 12 },
  { name: 'Hot Springs National Park', at: [34.521, -93.043], kind: 'tree', min: 7, max: 13 },
  { name: 'Arkansas State Capitol', at: [34.7466, -92.2896], kind: 'capitol', min: 11, max: 19 },
  { name: 'Old State House', at: [34.7484, -92.2725], kind: 'house', min: 14, max: 19 },
  { name: 'Riverfront Park', at: [34.7482, -92.266], kind: 'tree', min: 15, max: 19 },
  { name: 'The Old Mill', at: [34.7912, -92.2503], kind: 'house', min: 11, max: 18 },
  { name: 'Allsopp Park', at: [34.7666, -92.3178], kind: 'tree', min: 12, max: 17 },
  { name: 'Murray Park', at: [34.8008, -92.3395], kind: 'tree', min: 11, max: 17 },
  { name: 'Mineola Nature Preserve', at: [32.6192, -95.4639], kind: 'tree', min: 8, max: 15 },
  { name: 'Lake Bob Sandlin', at: [33.0557, -95.0923], kind: 'water', min: 8, max: 14 },
  { name: 'Daingerfield State Park', at: [33.0096, -94.6951], kind: 'tree', min: 8, max: 14 },
  { name: 'Spring Lake Park', at: [33.4638, -94.0574], kind: 'tree', min: 11, max: 16 },
  { name: 'Texarkana Federal Building', at: [33.4251, -94.0431], kind: 'capitol', min: 8, max: 19 },
  { name: 'Perot Theatre', at: [33.4215, -94.0448], kind: 'house', min: 14, max: 19 },
  { name: 'Clinton Birthplace, Hope', at: [33.6676, -93.5964], kind: 'melon', min: 8, max: 15 },
  { name: 'Crater of Diamonds', at: [34.0325, -93.674], kind: 'diamond', min: 8, max: 14 },
  { name: 'DeGray Lake', at: [34.2457, -93.1479], kind: 'water', min: 8, max: 14 },
  { name: "Buc-ee's", at: [34.5499, -92.6278], kind: 'beaver', min: 7, max: 19 },
];

export function addIllustrations(map) {
  const pane = map.createPane('illustrations');
  pane.style.zIndex = '450';
  pane.style.pointerEvents = 'none';
  const markers = landmarks.map((place) => {
    const label = document.createElement('span');
    label.textContent = place.name;
    const marker = L.marker(place.at, {
      pane: 'illustrations',
      interactive: false,
      keyboard: false,
      icon: L.divIcon({ className: 'landmark', html: frame(drawings[place.kind]), iconSize: [78, 78], iconAnchor: [39, 72] }),
    }).bindTooltip(label, { permanent: true, direction: 'bottom', offset: [0, 1], className: 'storybook-label', pane: 'illustrations' });
    return { marker, place };
  });
  const update = () => {
    const zoom = map.getZoom();
    for (const { marker, place } of markers) {
      const visible = zoom >= place.min && zoom <= place.max;
      if (visible && !map.hasLayer(marker)) marker.addTo(map);
      if (!visible && map.hasLayer(marker)) map.removeLayer(marker);
    }
  };
  map.on('zoomend', update);
  update();
}

export function addGeography(map, data) {
  const pane = map.createPane('storybook-roads');
  pane.style.zIndex = '410';
  pane.style.pointerEvents = 'none';
  const roads = data.features.filter((feature) => feature.geometry.type === 'LineString');
  const parks = data.features.filter((feature) => feature.geometry.type === 'Polygon' && feature.properties.kind !== 'water');
  const water = data.features.filter((feature) => feature.properties.kind === 'water');
  const options = { pane: 'storybook-roads', interactive: false, smoothFactor: 0.6 };
  L.geoJSON(water, { ...options, style: { color: '#429da5', weight: 2, fillColor: '#6ecfd1', fillOpacity: 0.72 } }).addTo(map);
  L.geoJSON(parks, { ...options, style: { color: '#62814e', weight: 2, dashArray: '5 6', fillColor: '#a8d878', fillOpacity: 0.7 } }).addTo(map);
  const outline = L.geoJSON(roads, { ...options, style: { color: '#715747', weight: 7, opacity: 0.85 } }).addTo(map);
  const color = L.geoJSON(roads, { ...options, style: { color: '#f6c85b', weight: 4, opacity: 1 } }).addTo(map);
  const center = L.geoJSON(roads, { ...options, style: { color: '#fff7cf', weight: 1, dashArray: '3 8' } }).addTo(map);
  const labelNames = new Set();
  const labels = L.geoJSON(roads, {
    ...options,
    style: { opacity: 0 },
    onEachFeature(feature, layer) {
      if (labelNames.has(feature.properties.name) || !['West Markham Street', 'President Clinton Avenue', 'South Broadway Street', 'East Capitol Avenue'].includes(feature.properties.name)) return;
      labelNames.add(feature.properties.name);
      const label = document.createElement('span');
      label.textContent = feature.properties.name;
      layer.bindTooltip(label, { permanent: true, direction: 'center', className: 'road-label', pane: 'storybook-roads' });
    },
  });
  const update = () => {
    const detailed = map.getZoom() >= 14;
    outline.setStyle({ weight: detailed ? 10 : 5 });
    color.setStyle({ weight: detailed ? 7 : 3 });
    center.setStyle({ weight: detailed ? 2 : 1 });
    if (detailed && !map.hasLayer(labels)) labels.addTo(map);
    if (!detailed && map.hasLayer(labels)) map.removeLayer(labels);
  };
  map.on('zoomend', update);
  update();
}
