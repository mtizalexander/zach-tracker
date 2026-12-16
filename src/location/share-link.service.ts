import { ConflictException, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Configuration } from '../config/configuration';
import { ActiveLocation, normalizeLocation } from './active-location';
import { LocationService } from './location.service';

const POLL_INTERVAL_MS = 60_000;
const REQUEST_TIMEOUT_MS = 15_000;
const MAX_RESPONSE_BYTES = 256 * 1024;

interface ShareIds {
  userId: string;
  token: string;
}

// Reads the public Google Maps location-sharing page's own (unofficial) batchexecute RPC.
@Injectable()
export class ShareLinkService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ShareLinkService.name);
  private timer: NodeJS.Timeout | null = null;
  private ids: ShareIds | null = null;
  private lastError = '';

  constructor(private readonly config: Configuration, private readonly locations: LocationService) {}

  onModuleInit(): void {
    if (!this.config.shareLink) return;
    void this.poll();
    this.timer = setInterval(() => void this.poll(), POLL_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private async poll(): Promise<void> {
    try {
      this.ids ??= await this.resolveIds(this.config.shareLink!);
      const candidate = await this.fetchLocation(this.ids);
      this.locations.update(candidate, false);
      this.lastError = '';
    } catch (error) {
      if (error instanceof ConflictException) return;
      this.ids = null;
      const message = error instanceof Error ? error.message : String(error);
      if (message !== this.lastError) this.logger.warn(`Share link poll failed: ${message}`);
      this.lastError = message;
    }
  }

  private async resolveIds(link: string): Promise<ShareIds> {
    let target = link;
    if (new URL(link).hostname === 'maps.app.goo.gl') {
      const response = await fetch(link, { redirect: 'manual', signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
      const location = response.headers.get('location');
      if (!location) throw new Error('The share link did not redirect to a Google Maps location page.');
      target = new URL(location, link).href;
    }
    const match = /!1s(\d+)!2s([^!?]+)/.exec(decodeURIComponent(target));
    if (!match?.[1] || !match[2]) throw new Error('The share link does not contain a location-sharing identity.');
    return { userId: match[1], token: match[2] };
  }

  private async fetchLocation(ids: ShareIds): Promise<ActiveLocation> {
    const inner = JSON.stringify([1, [null], [[ids.userId, ids.token]]]);
    const request = JSON.stringify([[['Qt4aBe', inner, null, 'generic']]]);
    const response = await fetch('https://www.google.com/maps/_/MapsWizUi/data/batchexecute?rpcids=Qt4aBe&hl=en&rt=c', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded;charset=utf-8', 'x-same-domain': '1' },
      body: `f.req=${encodeURIComponent(request)}&`,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`Google responded with HTTP ${response.status}.`);
    const text = await response.text();
    if (text.length > MAX_RESPONSE_BYTES) throw new Error('Google response was unexpectedly large.');
    return this.parse(text);
  }

  private parse(text: string): ActiveLocation {
    const line = text.split('\n').find((candidate) => candidate.startsWith('[['));
    if (!line) throw new Error('Google response did not contain location data.');
    const envelope: unknown = JSON.parse(line);
    const payload = Array.isArray(envelope) && Array.isArray(envelope[0]) ? envelope[0][2] : null;
    if (typeof payload !== 'string') throw new Error('Google response had an unexpected shape.');
    const people: unknown = JSON.parse(payload);
    const person = Array.isArray(people) && Array.isArray(people[0]) ? people[0][0] : null;
    const info: unknown = Array.isArray(person) ? person[1] : null;
    const point: unknown = Array.isArray(info) ? info[1] : null;
    const millis: unknown = Array.isArray(info) ? info[2] : null;
    if (!Array.isArray(point) || typeof millis !== 'number' || !Number.isFinite(millis)) {
      throw new Error('Google response did not include a current location.');
    }
    const candidate = normalizeLocation(point[2], point[1], new Date(millis).toISOString());
    if (!candidate) throw new Error('Google returned an invalid location.');
    return candidate;
  }
}
