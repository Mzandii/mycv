// src/auth/refresh-token.service.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, IsNull, MoreThan } from 'typeorm';
import { RefreshTokens } from './entities/refresh-token.entity.js';
import * as bcrypt from 'bcrypt';

@Injectable()
export class RefreshTokenService {
  constructor(
    @InjectRepository(RefreshTokens)
    private readonly repo: Repository<RefreshTokens>,
  ) {}

  // ── ISSUE ────────────────────────────────────────────────────────────────
  async issue(input: {
    userId: string;
    jti: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<RefreshTokens> {
    const row = this.repo.create({
      userId: input.userId,
      jti: input.jti,
      tokenHash: input.tokenHash,
      expiresAt: input.expiresAt,
      revokedAt: null,
    });
    return this.repo.save(row);
  }

  // ── LOOKUP ───────────────────────────────────────────────────────────────
  async findByJti(jti: string): Promise<RefreshTokens | null> {
    return this.repo.findOne({ where: { jti } });
  }

  async findValid(jti: string): Promise<RefreshTokens | null> {
    return this.repo.findOne({
      where: {
        jti,
        revokedAt: IsNull(),
        expiresAt: MoreThan(new Date()),
      },
    });
  }

  async verifyToken(
    jti: string,
    rawToken: string,
  ): Promise<RefreshTokens | null> {
    const row = await this.findValid(jti);
    if (!row) return null;
    const ok = await bcrypt.compare(rawToken, row.tokenHash);
    return ok ? row : null;
  }

  // ── LOGOUT ───────────────────────────────────────────────────────────────
  /** Revoke one session by jti (idempotent — no-op if already revoked). */
  async revokeByJti(jti: string): Promise<void> {
    await this.repo.update(
      { jti, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }

  /** Revoke every active session for a user ("log out everywhere"). */
  async revokeAllForUser(userId: string): Promise<void> {
    await this.repo.update(
      { userId, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }

  // ── MAINTENANCE ──────────────────────────────────────────────────────────
  async purgeExpired(): Promise<void> {
    await this.repo.delete({ expiresAt: LessThan(new Date()) });
  }

  // ── ROTATE ───────────────────────────────────────────────────────────────
  async rotate(input: {
    oldJti: string;
    userId: string;
    newJti: string;
    newTokenHash: string;
    newExpiresAt: Date;
  }): Promise<RefreshTokens> {
    return this.repo.manager.transaction(async (em) => {
      const old = await em.findOne(RefreshTokens, {
        where: { jti: input.oldJti },
      });
      if (!old) throw new Error('Refresh token not found');

      // Reuse of an already-revoked token → likely theft; nuke all sessions.
      if (old.revokedAt) {
        await em.update(
          RefreshTokens,
          { userId: old.userId, revokedAt: IsNull() },
          { revokedAt: new Date() },
        );
        throw new Error('Refresh token reuse detected');
      }

      if (old.expiresAt < new Date()) {
        old.revokedAt = new Date();
        await em.save(old);
        throw new Error('Refresh token expired');
      }

      old.revokedAt = new Date();
      await em.save(old);

      const next = em.create(RefreshTokens, {
        userId: input.userId,
        jti: input.newJti,
        tokenHash: input.newTokenHash,
        expiresAt: input.newExpiresAt,
        revokedAt: null,
      });
      return em.save(next);
    });
  }
}
