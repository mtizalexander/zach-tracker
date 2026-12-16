import { Controller, Get, Res } from '@nestjs/common';
import type { Response } from 'express';
import { join } from 'node:path';
import { Configuration } from './config/configuration';
import { LocationService } from './location/location.service';

@Controller()
export class AppController {
  constructor(private readonly config: Configuration, private readonly locations: LocationService) {}

  @Get()
  home(@Res() response: Response): void {
    response.sendFile(join(__dirname, 'public', 'index.html'));
  }

  @Get('admin')
  admin(@Res() response: Response): void {
    response.sendFile(join(__dirname, 'public', 'admin.html'));
  }

  @Get('api/config')
  settings() {
    return this.config.publicSettings;
  }

  @Get('api/location')
  location(@Res() response: Response): void {
    response.json(this.locations.current());
  }
}
