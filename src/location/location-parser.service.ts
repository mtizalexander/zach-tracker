import { BadRequestException, Injectable } from '@nestjs/common';
import { ActiveLocation, isRecord, normalizeLocation } from './active-location';

function epochMilliseconds(value: unknown): string | null {
  if (typeof value !== 'number' && (typeof value !== 'string' || !/^-?\d+$/.test(value))) return null;
  const milliseconds = Number(value);
  if (!Number.isSafeInteger(milliseconds) || Math.abs(milliseconds) > 8.64e15) return null;
  return new Date(milliseconds).toISOString();
}

@Injectable()
export class LocationParser {
  parse(input: unknown): ActiveLocation {
    if (!isRecord(input) || !Array.isArray(input.locations)) {
      throw new BadRequestException('Expected an object with a locations array (Google Takeout Records.json or the documented decimal format).');
    }
    let latest: ActiveLocation | null = null;
    let latestTime = -Infinity;
    for (const point of input.locations) {
      if (!isRecord(point)) continue;
      let candidate: ActiveLocation | null;
      if ('latitudeE7' in point || 'longitudeE7' in point) {
        if (typeof point.latitudeE7 !== 'number' || !Number.isInteger(point.latitudeE7) ||
            typeof point.longitudeE7 !== 'number' || !Number.isInteger(point.longitudeE7)) continue;
        candidate = normalizeLocation(
          point.latitudeE7 / 10_000_000,
          point.longitudeE7 / 10_000_000,
          'timestamp' in point ? point.timestamp : epochMilliseconds(point.timestampMs),
        );
      } else {
        candidate = normalizeLocation(point.latitude, point.longitude, point.timestamp);
      }
      if (candidate && Date.parse(candidate.timestamp) > latestTime) {
        latest = candidate;
        latestTime = Date.parse(candidate.timestamp);
      }
    }
    if (!latest) {
      throw new BadRequestException('No valid dated locations found. Check coordinate ranges and ISO timestamps (with timezone), or E7 coordinates and timestampMs.');
    }
    return latest;
  }
}
