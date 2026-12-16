export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.status = status;
  }
}

export async function request(path, { body, token, signal, method = 'GET' } = {}) {
  const timeout = AbortSignal.timeout(15_000);
  let response;
  try {
    response = await fetch(path, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError(timeout.aborted ? 'The server took too long to respond. Please try again.' : 'Cannot reach the server. Check your connection and try again.');
  }
  if (response.status === 204) return null;
  let data;
  try {
    data = await response.json();
  } catch {
    throw new ApiError(`The server returned an unreadable response (${response.status}).`, response.status);
  }
  if (!response.ok) {
    const message = Array.isArray(data?.message) ? data.message.join(' ') : data?.message;
    throw new ApiError(typeof message === 'string' ? message : `Request failed (${response.status}).`, response.status);
  }
  return data;
}

export function isLocation(value) {
  return value !== null && typeof value === 'object' &&
    typeof value.latitude === 'number' && Number.isFinite(value.latitude) && Math.abs(value.latitude) <= 90 &&
    typeof value.longitude === 'number' && Number.isFinite(value.longitude) && Math.abs(value.longitude) <= 180 &&
    typeof value.timestamp === 'string' && Number.isFinite(Date.parse(value.timestamp));
}

export function requireLocation(value) {
  if (!isLocation(value)) throw new ApiError('The server returned an invalid location.');
  return value;
}

export function describeTime(time) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium', timeStyle: 'long',
  }).format(new Date(time));
}

export async function settings() {
  const data = await request('/api/config');
  if (!Array.isArray(data?.center) || data.center.length !== 2 ||
      !isLocation({ latitude: data.center[0], longitude: data.center[1], timestamp: '2000-01-01T00:00:00Z' }) ||
      !Number.isInteger(data.initialZoom) || data.initialZoom < 3 || data.initialZoom > 19 ||
      typeof data.tripName !== 'string' ||
      !Number.isInteger(data.pollIntervalMs) || data.pollIntervalMs < 1000 ||
      !Number.isInteger(data.maxImportBytes) || data.maxImportBytes < 1) {
    throw new ApiError('The server returned invalid map settings.');
  }
  return data;
}
