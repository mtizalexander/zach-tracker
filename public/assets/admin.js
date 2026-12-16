import { request, settings, requireLocation, describeTime } from './api.js';

const $ = (selector) => document.querySelector(selector);
let token = null;
let config;
let candidate = null;
let busy = false;

function announce(message, error = false) {
  $('#admin-status').textContent = message;
  $('#admin-status').classList.toggle('error', error);
}

function invalidatePreview() {
  candidate = null;
  $('#preview-details').hidden = true;
  $('#preview-empty').hidden = false;
  $('#publish').disabled = true;
}

function setBusy(value) {
  busy = value;
  $('#candidate-fields').disabled = value;
  $('#login-button').disabled = value;
  $('#secret').disabled = value;
  $('#logout').disabled = value;
  $('#publish').disabled = value || !candidate;
  $('#workspace').setAttribute('aria-busy', String(value));
  if (!value && !token) $('#secret').focus();
}

function showLogin() {
  token = null;
  invalidatePreview();
  $('#workspace').hidden = true;
  $('#login-panel').hidden = false;
  $('#secret').value = '';
  $('#secret').focus();
}

function handleError(error) {
  if (error.status === 401 && token) showLogin();
  announce(error.message, true);
}

function showActive(location) {
  if (location === null) {
    $('#active-location').textContent = 'No check-in yet. The map is waiting for its Z.';
    $('#active-time').textContent = '';
    $('#active-time').removeAttribute('datetime');
    return;
  }
  requireLocation(location);
  $('#active-location').textContent = `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}`;
  $('#active-time').dateTime = location.timestamp;
  $('#active-time').textContent = describeTime(location.timestamp);
}

function changeMethod() {
  invalidatePreview();
  const method = $('#method').value;
  for (const name of ['manual', 'file', 'paste']) {
    const panel = $(`#${name}-fields`);
    panel.hidden = name !== method;
    for (const input of panel.querySelectorAll('input, textarea')) input.disabled = name !== method;
  }
  $('#tracking-file').required = method === 'file';
  $('#tracking-json').required = method === 'paste';
  $('#import-help').hidden = method === 'manual';
}

async function readCandidate() {
  const method = $('#method').value;
  if (method === 'manual') {
    const latitude = $('#latitude').value.trim();
    const longitude = $('#longitude').value.trim();
    if (!latitude || !longitude) throw new Error('Enter both latitude and longitude.');
    const body = { latitude: Number(latitude), longitude: Number(longitude) };
    const timestamp = $('#timestamp').value.trim();
    if (timestamp) body.timestamp = timestamp;
    return { path: '/api/admin/location', body };
  }
  let text;
  if (method === 'file') {
    const file = $('#tracking-file').files[0];
    if (!file) throw new Error('Choose a tracking JSON file first.');
    if (file.size > config.maxImportBytes) throw new Error('The file is too large. Choose a JSON file no larger than 5 MiB.');
    text = await file.text();
  } else {
    text = $('#tracking-json').value;
    if (new Blob([text]).size > config.maxImportBytes) throw new Error('The pasted JSON is too large. The limit is 5 MiB.');
  }
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    throw new Error('That is not valid JSON. Check the file or pasted text and try again.');
  }
  return { path: '/api/admin/location/import', body };
}

$('#login-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (busy) return;
  const secret = $('#secret').value;
  setBusy(true);
  announce('Checking the secret...');
  try {
    config ??= await settings();
    const session = await request('/api/admin/login', { method: 'POST', body: { secret } });
    if (typeof session?.token !== 'string' || !/^[a-f0-9]{64}$/.test(session.token)) throw new Error('The server returned an invalid session.');
    token = session.token;
    $('#secret').value = '';
    $('#login-panel').hidden = true;
    $('#workspace').hidden = false;
    showActive(await request('/api/location'));
    announce('You are in. Preview a spot before sending the Z.');
  } catch (error) {
    handleError(error);
  } finally {
    setBusy(false);
    if (token) $('#method').focus();
  }
});

$('#logout').addEventListener('click', async () => {
  if (busy) return;
  setBusy(true);
  try {
    await request('/api/admin/logout', { method: 'POST', token });
    showLogin();
    announce('Logged out. Your Z is still on the map.');
  } catch (error) {
    handleError(error);
  } finally {
    setBusy(false);
  }
});

$('#method').addEventListener('change', changeMethod);
$('#candidate-form').addEventListener('input', invalidatePreview);
$('#tracking-file').addEventListener('change', invalidatePreview);

$('#candidate-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (busy) return;
  invalidatePreview();
  setBusy(true);
  announce('Finding the newest valid check-in...');
  try {
    const input = await readCandidate();
    const location = requireLocation(await request(`${input.path}?preview=true`, { method: 'POST', body: input.body, token }));
    candidate = {
      ...input,
      // Freeze server receipt time so manual preview and publication are identical.
      body: input.path.endsWith('/import') ? input.body : location,
      location,
    };
    $('#preview-lat').textContent = String(location.latitude);
    $('#preview-lng').textContent = String(location.longitude);
    $('#preview-time').dateTime = location.timestamp;
    $('#preview-time').textContent = describeTime(location.timestamp);
    $('#preview-details').hidden = false;
    $('#preview-empty').hidden = true;
    announce('Preview ready. The map has not changed yet.');
  } catch (error) {
    handleError(error);
  } finally {
    setBusy(false);
    if (candidate) $('#publish').focus();
  }
});

$('#publish').addEventListener('click', async () => {
  if (busy || !candidate) return;
  setBusy(true);
  announce('Sending the Z...');
  try {
    const location = requireLocation(await request(candidate.path, { method: 'POST', body: candidate.body, token }));
    showActive(location);
    invalidatePreview();
    announce(`Check-in sent! Zach is at ${location.latitude}, ${location.longitude}, observed ${describeTime(location.timestamp)}. The public map refreshes within 10 seconds.`);
  } catch (error) {
    handleError(error);
  } finally {
    setBusy(false);
  }
});

changeMethod();
settings().then((value) => {
  config = value;
  if (!busy && !token) announce('A secret handshake, then you are on your way.');
}).catch(handleError);
addEventListener('pagehide', () => { token = null; candidate = null; });
addEventListener('pageshow', (event) => { if (event.persisted) location.reload(); });
