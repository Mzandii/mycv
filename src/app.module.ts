import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from './users/users.module.js';
import { ReportsModule } from './reports/reports.module.js';
import { Users } from './users/entities/users.entity.js';
import { Reports } from './reports/entities/report.entity.js';
import { AuthModule } from './auth/auth.module.js';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'better-sqlite3',
      database: 'db.sqlite',
      entities: [Users, Reports],
      autoLoadEntities: true,
      synchronize: false,
      // ssl: { rejectUnauthorized: false },
    }),
    UsersModule,
    ReportsModule,
    AuthModule,
  ],

  controllers: [],
  providers: [],
})
export class AppModule {}
