import { BadRequestException, Body, Controller, HttpCode, Post, Query, UseGuards } from '@nestjs/common';
import { IsIn, IsNumber, IsString, Max, MaxLength, Min, MinLength, ValidateIf } from 'class-validator';
import { normalizeLocation } from '../location/active-location';
import { LocationParser } from '../location/location-parser.service';
import { LocationService } from '../location/location.service';
import { AdminAuthGuard } from './admin-auth.guard';
import { AdminService } from './admin.service';

class LoginDto {
  @IsString()
  @MinLength(1)
  @MaxLength(1024)
  secret!: string;
}

class PreviewQuery {
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsIn(['true', 'false'])
  preview?: string;
}

class ManualLocationDto {
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(-90)
  @Max(90)
  latitude!: number;

  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(-180)
  @Max(180)
  longitude!: number;

  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsString()
  timestamp?: string;
}

@Controller('api/admin')
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly locations: LocationService,
    private readonly parser: LocationParser,
  ) {}

  @Post('login')
  @HttpCode(200)
  login(@Body() body: LoginDto) {
    return this.admin.login(body.secret);
  }

  @Post('logout')
  @HttpCode(204)
  @UseGuards(AdminAuthGuard)
  logout(): void {
    this.admin.logout();
  }

  @Post('location')
  @HttpCode(200)
  @UseGuards(AdminAuthGuard)
  manual(@Body() body: ManualLocationDto, @Query() query: PreviewQuery) {
    const candidate = normalizeLocation(body.latitude, body.longitude, body.timestamp ?? new Date().toISOString());
    if (!candidate) throw new BadRequestException('Invalid coordinates or timestamp. Use an ISO date-time with an explicit timezone.');
    return this.locations.update(candidate, query.preview === 'true');
  }

  @Post('location/import')
  @HttpCode(200)
  @UseGuards(AdminAuthGuard)
  import(@Body() body: unknown, @Query() query: PreviewQuery) {
    return this.locations.update(this.parser.parse(body), query.preview === 'true');
  }
}
