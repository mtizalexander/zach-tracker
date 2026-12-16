import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { Configuration } from '../config/configuration';
import { ActiveLocation } from './active-location';

@Injectable()
export class LocationService {
  private active: ActiveLocation | null = null;

  constructor(private readonly config: Configuration) {}

  current(): ActiveLocation | null {
    return this.active ? { ...this.active } : null;
  }

  update(candidate: ActiveLocation, preview: boolean): ActiveLocation {
    const time = Date.parse(candidate.timestamp);
    if (this.config.minimumTimestamp && time < Date.parse(this.config.minimumTimestamp)) {
      throw new BadRequestException('The observation predates the configured minimum update timestamp.');
    }
    if (this.active && time <= Date.parse(this.active.timestamp)) {
      throw new ConflictException('The observation must be newer than the active location. No change was made.');
    }
    if (!preview) this.active = { ...candidate };
    return { ...candidate };
  }
}
