import { Module } from '@nestjs/common';
import { UsersModule } from './users/users.module.js';
import { ReportsModule } from './reports/reports.module.js';

@Module({
  imports: [UsersModule, ReportsModule],
  controllers: [],
  providers: [],
})
export class AppModule {}
