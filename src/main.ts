import { NestFactory } from '@nestjs/core';
import { AppModule as ApplicationModule } from './app.module.js'; // alias to avoid name clash
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express'; // type-only: Express APIs
import cookieParser from 'cookie-parser';
import helmet from 'helmet';

// ─────────────────────────────────────────────────────────────────────────────
// BOOTSTRAP
// ─────────────────────────────────────────────────────────────────────────────
async function bootstrap() {
  // ── PART 1: App Creation ───────────────────────────────────────────────────
  // Create Nest app w/ Express adapter; rawBody keeps raw payload (webhooks).
  const app = await NestFactory.create<NestExpressApplication>(
    ApplicationModule,
    {
      rawBody: true,
    },
  );

  // ── PART 2: Config & Instance Retrieval ────────────────────────────────────
  // Get ConfigService + logger; getOrThrow fails fast if env vars missing.
  const config = app.get(ConfigService);
  const logger = new Logger('Bootstrap');
  const cookieSecret = config.getOrThrow<string>('COOKIE_SECRET');
  const port = config.getOrThrow<number>('PORT');

  // ── PART 3: Express-level Hardening ────────────────────────────────────────
  // trust 1 proxy hop (real client IP); hide X-Powered-By header.
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // ── PART 4: Security Headers (Helmet) ──────────────────────────────────────
  // Default security headers; CSP off (handled elsewhere); same-site CORP.
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'same-site' },
    }),
  );

  // ── PART 5: CORS ───────────────────────────────────────────────────────────
  // Origins from comma-separated CORS_ORIGINS; credentials w/ explicit origins;
  // cache preflight 10 min.
  app.enableCors({
    origin: config
      .getOrThrow<string>('CORS_ORIGINS')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  });

  // ── PART 6: Cookie Parsing ─────────────────────────────────────────────────
  // Parse cookies; secret enables signed cookies.
  app.use(cookieParser(cookieSecret));

  // ── PART 7: Global Route Prefix ────────────────────────────────────────────
  // Prefix /api/v1; "health" excluded for LB probes.
  app.setGlobalPrefix('api/v1', {
    exclude: ['health'],
  });

  // ── PART 8: Global Validation Pipe ─────────────────────────────────────────
  // whitelist: strip unknowns; forbidNonWhitelisted: reject unknowns;
  // transform + implicit conversion: DTO instances & type coercion.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // ── PART 9: Graceful Shutdown ──────────────────────────────────────────────
  // Run destroy/shutdown hooks on SIGTERM/SIGINT.
  app.enableShutdownHooks();

  // ── PART 10: Start Listening ───────────────────────────────────────────────
  // Bind 0.0.0.0 (Docker-reachable); log URL + env.
  await app.listen(port, '0.0.0.0');

  logger.log(
    `Application running on ${await app.getUrl()} (env: ${config.get('NODE_ENV') ?? 'development'})`,
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PART 11: Fatal Error Handling
// ─────────────────────────────────────────────────────────────────────────────
// Log + exit(1) so orchestrator knows startup failed.
bootstrap().catch((err) => {
  console.error('Fatal error during application bootstrap:', err);
  process.exit(1);
});
