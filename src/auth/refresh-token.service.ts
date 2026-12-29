// src/auth/refresh-token.service.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, IsNull, MoreThan } from 'typeorm';
import { RefreshToken } from './entities/refresh-token.entity.js';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';

@Injectable()
export class RefreshTokenService {
  constructor(
    @InjectRepository(RefreshToken)
    private readonly repo: Repository<RefreshToken>,
  ) {}

  async issue(userId: string, expiresAt: Date): Promise<{ jti: string }> {
    const jti = randomUUID();

    const tokenHash = await bcrypt.hash(jti, 10);

    const row = this.repo.create({
      userId,
      jti,
      tokenHash,
      expiresAt,
      revokedAt: null,
    });

    await this.repo.save(row);
    return { jti };
  }

  async findByJti(jti: string): Promise<RefreshToken | null> {
    return this.repo.findOne({ where: { jti } });
  }

  async findValid(jti: string): Promise<RefreshToken | null> {
    return this.repo.findOne({
      where: {
        jti,
        revokedAt: IsNull(),
        expiresAt: MoreThan(new Date()),
      },
    });
  }

  /** Revoke by jti (precise revocation). */
  async revokeByJti(jti: string): Promise<void> {
    await this.repo.update({ jti }, { revokedAt: new Date() });
  }

  /**
   * Revoke by the raw refresh token string (as stored in the cookie).
   * You decode the JWT, read its jti, then revoke that row.
   */
  async revokeByToken(rawToken: string): Promise<void> {
    // Extract jti from the JWT without verifying signature is NOT safe;
    // verify it properly in the caller, or pass the verified jti instead.
    // This method assumes the caller already extracted/verified the jti.
    throw new Error('Use revokeByJti after verifying the token');
  }

  /** Revoke all tokens for a user (e.g. "logout everywhere"). */
  async revokeAllForUser(userId: string): Promise<void> {
    await this.repo.update(
      { userId, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }

  /** Optional: purge expired rows (cron / maintenance). */
  async purgeExpired(): Promise<void> {
    await this.repo.delete({ expiresAt: LessThan(new Date()) });
  }
}
