import { HttpException, HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { Configuration } from '../config/configuration';

function digest(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}

@Injectable()
export class AdminService {
  private tokenDigest: Buffer | null = null;
  private expiresAt = 0;
  private attempts = 0;
  private attemptWindow = 0;

  constructor(private readonly config: Configuration) {}

  login(secret: string): { token: string; expiresAt: string } {
    const now = Date.now();
    if (now >= this.attemptWindow) {
      this.attempts = 0;
      this.attemptWindow = now + 60_000;
    }
    if (++this.attempts > 10) {
      throw new HttpException('Too many login attempts. Wait one minute and try again.', HttpStatus.TOO_MANY_REQUESTS);
    }
    if (!timingSafeEqual(digest(secret), digest(this.config.adminSecret))) {
      throw new UnauthorizedException('Incorrect admin secret.');
    }
    const token = randomBytes(32).toString('hex');
    this.tokenDigest = digest(token);
    this.expiresAt = now + 8 * 60 * 60 * 1000;
    return { token, expiresAt: new Date(this.expiresAt).toISOString() };
  }

  authorize(authorization: string | undefined): void {
    const match = /^Bearer ([a-f0-9]{64})$/.exec(authorization ?? '');
    if (!match?.[1] || !this.tokenDigest || Date.now() >= this.expiresAt ||
        !timingSafeEqual(digest(match[1]), this.tokenDigest)) {
      throw new UnauthorizedException('Your admin session has ended. Please log in again.');
    }
  }

  logout(): void {
    this.tokenDigest = null;
    this.expiresAt = 0;
  }
}
