import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { nowProvider } from '../../common/time/now.provider';
import { CatalogModule } from '../catalog/catalog.module';
import { EnrollmentsModule } from '../enrollments/enrollments.module';
import { AnnouncementsController } from './announcements.controller';
import { AnnouncementsRepository } from './announcements.repository';
import { AnnouncementsService } from './announcements.service';
import { AnnouncementEntity } from './entities/announcement.entity';

@Module({
  imports: [CatalogModule, EnrollmentsModule, TypeOrmModule.forFeature([AnnouncementEntity])],
  controllers: [AnnouncementsController],
  providers: [nowProvider, AnnouncementsRepository, AnnouncementsService],
})
export class AnnouncementsModule {}
