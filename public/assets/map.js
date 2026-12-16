import { request, settings, requireLocation, describeTime } from './api.js';
import { addIllustrations, addGeography, zachIcon } from './illustrations.js';

const status = document.querySelector('#location-status');
const title = document.querySelector('#location-title');
const time = document.querySelector('#location-time');
const warning = document.querySelector('#map-warning');
const follow = document.querySelector('#follow-zach');
const find = document.querySelector('#find-zach');
const retry = document.querySelector('#retry');
const dot = document.querySelector('#live-dot');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let map;
let marker;
let previous = null;
let config;
let timer;
let activeRequest;
let disposed = false;
let resizeObserver;

function showLocation(location) {
  if (location === null) {
    if (marker) map.removeLayer(marker);
    marker = undefined;
    previous = null;
    find.disabled = true;
    title.textContent = 'The adventure awaits.';
    status.textContent = "No check-in yet. Zach's Z will appear right here when he sends one.";
    time.hidden = true;
    dot.className = 'live-dot';
    return;
  }
  requireLocation(location);
  const moved = !previous || location.latitude !== previous.latitude || location.longitude !== previous.longitude;
  const point = [location.latitude, location.longitude];
  if (!marker) {
    marker = L.marker(point, {
      icon: L.divIcon({ className: 'zach-marker', html: zachIcon, iconSize: [92, 100], iconAnchor: [79, 97] }),
      title: "Zach's latest reported location",
      alt: "Zach's latest reported location",
      zIndexOffset: 1000,
      keyboard: true,
    }).addTo(map);
  } else if (moved) {
    marker.setLatLng(point);
  }
  if (moved && follow.checked) map.panTo(point, { animate: !reducedMotion.matches, duration: 0.8 });
  previous = location;
  find.disabled = false;
  title.textContent = 'There you are, Zach!';
  status.textContent = `${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}`;
  time.hidden = false;
  time.dateTime = location.timestamp;
  time.textContent = `Checked in ${describeTime(location.timestamp)}`;
  dot.className = 'live-dot connected';
}

async function poll() {
  clearTimeout(timer);
  if (disposed || document.hidden || activeRequest) return;
  const controller = new AbortController();
  activeRequest = controller;
  try {
    const location = await request('/api/location', { signal: controller.signal });
    if (!controller.signal.aborted) showLocation(location);
  } catch (error) {
    if (!controller.signal.aborted) {
      title.textContent = previous ? 'Last known whereabouts' : 'A bump in the road.';
      status.textContent = `${previous ? 'Updates paused. Keeping the last good check-in. ' : ''}${error.message}`;
      dot.className = 'live-dot offline';
    }
  } finally {
    activeRequest = undefined;
    if (!disposed && !document.hidden) timer = setTimeout(poll, controller.signal.aborted ? 0 : config.pollIntervalMs);
  }
}

async function initialize() {
  retry.hidden = true;
  try {
    config = await settings();
    if (!globalThis.L) throw new Error('The map library did not load. Please reload the page.');
    document.querySelector('#trip-name').textContent = config.tripName;
    map = L.map('map', { zoomControl: false, minZoom: 3, maxZoom: 19, zoomAnimation: !reducedMotion.matches })
      .setView(config.center, config.initialZoom);
    L.control.zoom({ position: 'topright' }).addTo(map);
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
      className: 'storybook-tiles',
    });
    let tileFailed = false;
    tiles.on('loading', () => { tileFailed = false; });
    tiles.on('tileerror', () => {
      tileFailed = true;
      warning.textContent = 'Some map tiles could not load. Check your connection; check-ins can still update.';
      warning.hidden = false;
    });
    tiles.on('load', () => {
      if (!tileFailed && warning.dataset.kind !== 'geography') warning.hidden = true;
    });
    tiles.addTo(map);
    addIllustrations(map);
    request('/assets/little-rock.geojson').then((geography) => {
      if (disposed) return;
      if (geography?.type !== 'FeatureCollection' || !Array.isArray(geography.features)) throw new Error('Illustrated road data is invalid.');
      addGeography(map, geography);
    }).catch((error) => {
      if (disposed) return;
      warning.dataset.kind = 'geography';
      warning.textContent = `Illustrated roads are unavailable. ${error.message}`;
      warning.hidden = false;
    });
    map.on('dragstart', () => { follow.checked = false; });
    map.getContainer().addEventListener('keydown', (event) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) follow.checked = false;
    });
    resizeObserver = new ResizeObserver(() => map.invalidateSize({ pan: false }));
    resizeObserver.observe(document.querySelector('#map'));
    await poll();
  } catch (error) {
    title.textContent = 'The map needs a hand.';
    status.textContent = error.message;
    retry.hidden = false;
  }
}

function centerOnZach() {
  if (!marker) return;
  follow.checked = true;
  map.panTo(marker.getLatLng(), { animate: !reducedMotion.matches });
}

find.addEventListener('click', centerOnZach);
follow.addEventListener('change', () => { if (follow.checked) centerOnZach(); });
retry.addEventListener('click', () => location.reload());
document.addEventListener('visibilitychange', () => {
  clearTimeout(timer);
  if (document.hidden) activeRequest?.abort();
  else if (map) void poll();
});
addEventListener('pagehide', () => {
  disposed = true;
  clearTimeout(timer);
  activeRequest?.abort();
  resizeObserver?.disconnect();
  map?.remove();
});
addEventListener('pageshow', (event) => { if (event.persisted) location.reload(); });
void initialize();
