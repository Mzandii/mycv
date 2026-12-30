// src/auth/auth.service.ts
import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'node:crypto';
import { UsersService } from '#src/users/users.service.js';
import { RefreshTokenService } from './refresh-token.service.js';
import { RegisterDto } from './dto/register.dto.js';
import type { AuthenticatedUser } from '#src/users/schemas/user.auth.interface.js';
import {
  ACCESS_TOKEN_TTL,
  REFRESH_TOKEN_TTL,
  REFRESH_TOKEN_TTL_MS,
} from './auth.constants.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly refreshTokenService: RefreshTokenService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  // ─────────────────────────────────────────────────────────────────────────
  // REGISTER: step one ()
  // ─────────────────────────────────────────────────────────────────────────
  async register(dto: RegisterDto) {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) throw new ConflictException('USER EXISTS ALREADY');

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.usersService.create({
      email: dto.email,
      username: dto.username ?? null,
      passwordHash,
    });

    // never return the hash
    const { passwordHash: _ph, ...safeUser } = user as any;
    return safeUser;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // LOGIN
  // ─────────────────────────────────────────────────────────────────────────
  async login(user: AuthenticatedUser) {
    const jti = randomUUID();
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      jti,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: ACCESS_TOKEN_TTL,
      }),
      this.jwtService.signAsync(payload, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: REFRESH_TOKEN_TTL,
      }),
    ]);

    const refreshTokenHash = await bcrypt.hash(refreshToken, 10);

    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL);

    await this.refreshTokenService.issue({
      userId: user.id,
      jti,
      tokenHash: refreshTokenHash,
      expiresAt,
    });

    return { accessToken, refreshToken, user };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // REFRESH (rotate)
  // ─────────────────────────────────────────────────────────────────────────
  async refresh(rawToken: string | undefined) {
    if (!rawToken) throw new UnauthorizedException('No refresh token');

    let payload: { sub: string; email: string; role: string; jti: string };
    try {
      payload = await this.jwtService.verifyAsync(rawToken, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Look up row by jti and verify the raw token against the stored hash.
    const row = await this.refreshTokenService.verifyToken(
      payload.jti,
      rawToken,
    );
    if (!row)
      throw new UnauthorizedException('Refresh token revoked or expired');

    // Rotate: new jti, new JWT, new hash, revoke old row (transactional).
    const newJti = randomUUID();
    const newPayload = {
      sub: payload.sub,
      email: payload.email,
      role: payload.role,
      jti: newJti,
    };

    const [newAccessToken, newRefreshToken] = await Promise.all([
      this.jwtService.signAsync(newPayload, {
        secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: ACCESS_TOKEN_TTL,
      }),
      this.jwtService.signAsync(newPayload, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: REFRESH_TOKEN_TTL,
      }),
    ]);

    const newHash = await bcrypt.hash(newRefreshToken, 10);
    const newExpiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

    try {
      await this.refreshTokenService.rotate({
        oldJti: payload.jti,
        userId: payload.sub,
        newJti,
        newTokenHash: newHash,
        newExpiresAt,
      });
    } catch (err) {
      // rotate() throws on reuse/expired/not-found — map to 401
      throw new UnauthorizedException(
        err instanceof Error ? err.message : 'Refresh failed',
      );
    }

    return { accessToken: newAccessToken, refreshToken: newRefreshToken };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // LOGOUT — revoke current session only
  // ─────────────────────────────────────────────────────────────────────────
  async logout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) return; // idempotent: nothing to revoke

    // Verify signature only — we need the jti even if the row is already
    // revoked or expired, so revocation is idempotent.
    try {
      const payload = await this.jwtService.verifyAsync<{ jti?: string }>(
        rawToken,
        { secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET') },
      );
      if (payload?.jti) {
        await this.refreshTokenService.revokeByJti(payload.jti);
      }
    } catch {
      // invalid / expired token → nothing to revoke; caller still clears cookie
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // LOGOUT EVERYWHERE — revoke all sessions for a user
  // ─────────────────────────────────────────────────────────────────────────
  async logoutAll(userId: string): Promise<void> {
    await this.refreshTokenService.revokeAllForUser(userId);
  }
  async validateUser(
    identifier: string,
    password: string,
  ): Promise<AuthenticatedUser | null> {
    // findByEmailOrUsername uses .addSelect('user.passwordHash')
    const user = await this.usersService.findByEmailOrUsername(identifier);
    if (!user) return null;

    if (!user.passwordHash) return null; // e.g. OAuth-only account

    const passwordOk = await bcrypt.compare(password, user.passwordHash);
    if (!passwordOk) return null;

    if (!user.isActive) {
      throw new ForbiddenException('Account is disabled');
    }

    // Strip passwordHash before it becomes req.user
    return {
      id: user.id,
      email: user.email,
      username: user.username,
      role: user.role,
    };
  }
}
