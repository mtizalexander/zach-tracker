import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AdminController } from './admin/admin.controller';
import { AdminService } from './admin/admin.service';
import { AdminAuthGuard } from './admin/admin-auth.guard';
import { Configuration } from './config/configuration';
import { LocationParser } from './location/location-parser.service';
import { LocationService } from './location/location.service';
import { ShareLinkService } from './location/share-link.service';

@Module({
  controllers: [AppController, AdminController],
  providers: [Configuration, LocationService, LocationParser, ShareLinkService, AdminService, AdminAuthGuard],
})
export class AppModule {}
