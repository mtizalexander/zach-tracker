import 'reflect-metadata';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { join } from 'node:path';
import { AppModule } from './app.module';
import { Configuration } from './config/configuration';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false });
  const config = app.get(Configuration);
  app.disable('x-powered-by');
  app.use((request: Request, response: Response, next: NextFunction) => {
    const publicPage = request.path === '/' && (request.method === 'GET' || request.method === 'HEAD');
    const frameAncestor = publicPage && config.embedOrigin ? config.embedOrigin : "'none'";
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    response.setHeader('Content-Security-Policy',
      `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://tile.openstreetmap.org; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors ${frameAncestor}; form-action 'self'`);
    if (request.path.startsWith('/api/')) response.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.useBodyParser('json', { limit: config.publicSettings.maxImportBytes, strict: true });
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }));
  app.useStaticAssets(join(__dirname, 'public', 'assets'), { prefix: '/assets/', dotfiles: 'deny', index: false });
  app.enableShutdownHooks();
  await app.listen(config.port, config.host);
  Logger.log(`Zach Tracker listening on ${config.host}:${config.port}`, 'Bootstrap');
}

void bootstrap().catch((error: unknown) => {
  Logger.error(error instanceof Error ? error.message : 'Application failed to start.', undefined, 'Bootstrap');
  process.exitCode = 1;
});
