import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CatalogModule } from '../catalog/catalog.module';
import { EnrollmentsModule } from '../enrollments/enrollments.module';
import { UsersModule } from '../users/users.module';
import { AttendanceEntity } from './entities/attendance.entity';
import { LiveSessionEntity } from './entities/live-session.entity';
import { LiveSessionsController } from './live-sessions.controller';
import { LiveSessionsRepository } from './live-sessions.repository';
import { LiveSessionsService } from './live-sessions.service';
import { FakeLiveSessionProvider } from './providers/fake-live-session.provider';
import { LIVE_SESSION_PROVIDER } from './providers/live-session.provider';

@Module({
  imports: [
    CatalogModule,
    EnrollmentsModule,
    UsersModule,
    TypeOrmModule.forFeature([LiveSessionEntity, AttendanceEntity]),
  ],
  controllers: [LiveSessionsController],
  providers: [
    LiveSessionsRepository,
    LiveSessionsService,
    { provide: LIVE_SESSION_PROVIDER, useClass: FakeLiveSessionProvider },
  ],
})
export class LiveSessionsModule {}
