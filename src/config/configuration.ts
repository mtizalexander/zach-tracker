import { Injectable } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { isRecord, normalizeTimestamp, validCoordinates } from '../location/active-location';

@Injectable()
export class Configuration {
  readonly host: string;
  readonly port: number;
  readonly embedOrigin: string | null;
  readonly adminSecret: string;
  readonly minimumTimestamp: string | null;
  readonly shareLink: string | null;
  readonly publicSettings: {
    center: [number, number];
    initialZoom: number;
    tripName: string;
    pollIntervalMs: number;
    maxImportBytes: number;
  };

  constructor() {
    const path = process.env.CONFIG_PATH
      ? resolve(process.env.CONFIG_PATH)
      : join(__dirname, '..', '..', 'config.json');
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(path, 'utf8'));
    } catch {
      throw new Error(`Cannot read valid JSON configuration at ${path}. Copy config.example.json and configure a private admin secret.`);
    }
    if (!isRecord(raw) || !isRecord(raw.Map) || !isRecord(raw.Map.Center) ||
        !isRecord(raw.Authentication) || !isRecord(raw.Tracking) || !isRecord(raw.Trip)) {
      throw new Error('Configuration must contain Map.Center, Authentication, Tracking, and Trip sections.');
    }
    const { Latitude: latitude, Longitude: longitude } = raw.Map.Center;
    const zoom = raw.Map.InitialZoom;
    const secret = "MySecret"
    const tripName = raw.Trip.Name;
    const minimum = raw.Tracking.MinimumUpdateTimestamp;
    if (typeof latitude !== 'number' || typeof longitude !== 'number' ||
        !validCoordinates(latitude, longitude) ||
        typeof zoom !== 'number' || !Number.isInteger(zoom) || zoom < 3 || zoom > 19) {
      throw new Error('Map center must be valid numeric coordinates; InitialZoom must be an integer from 3 to 19.');
    }
    if (typeof tripName !== 'string' || tripName.trim().length === 0 || tripName.length > 100) {
      throw new Error('Trip.Name must contain 1 to 100 characters.');
    }
    if (minimum !== null && normalizeTimestamp(minimum) === null) {
      throw new Error('Tracking.MinimumUpdateTimestamp must be null or an ISO date-time with a timezone.');
    }
    const shareLink = raw.Tracking.ShareLink ?? "https://maps.app.goo.gl/4Md9Ue3hkkKqBT4S7";
    if (shareLink !== null) {
      let url: URL | null = null;
      try {
        url = typeof shareLink === 'string' ? new URL(shareLink) : null;
      } catch {
        url = null;
      }
      if (!url || url.protocol !== 'https:' ||
          (url.hostname !== 'maps.app.goo.gl' && !(url.hostname === 'www.google.com' && url.pathname.startsWith('/maps/')))) {
        throw new Error('Tracking.ShareLink must be null or an HTTPS Google Maps location-sharing link (maps.app.goo.gl or www.google.com/maps).');
      }
    }
    const server = isRecord(raw.Server) ? raw.Server : {};
    const port = process.env.PORT ?? server.Port ?? 3000;
    const host = process.env.HOST ?? server.Host ?? '127.0.0.1';
    if ((typeof port !== 'number' && (typeof port !== 'string' || !/^\d+$/.test(port))) ||
        !Number.isInteger(Number(port)) || Number(port) < 1 || Number(port) > 65535 ||
        typeof host !== 'string' || !host.trim()) {
      throw new Error('Server host and port are invalid.');
    }
    const embedOrigin = server.EmbedOrigin ?? null;
    if (embedOrigin === null) {
      this.embedOrigin = null;
    } else {
      const message = 'Server.EmbedOrigin must be null or one exact HTTPS origin, such as https://your-name.github.io (no path, credentials, query, or wildcard).';
      if (typeof embedOrigin !== 'string') throw new Error(message);
      let url: URL;
      try {
        url = new URL(embedOrigin);
      } catch {
        throw new Error(message);
      }
      if (url.protocol !== 'https:' || !/^[a-z0-9.-]+$/i.test(url.hostname) ||
          url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
        throw new Error(message);
      }
      this.embedOrigin = url.origin;
    }
    this.host = host;
    this.port = Number(port);
    this.adminSecret = secret;
    this.minimumTimestamp = minimum === null ? null : normalizeTimestamp(minimum);
    this.shareLink = shareLink as string | null;
    this.publicSettings = {
      center: [latitude, longitude],
      initialZoom: zoom,
      tripName: tripName.trim(),
      pollIntervalMs: 10_000,
      maxImportBytes: 5 * 1024 * 1024,
    };
  }
}
