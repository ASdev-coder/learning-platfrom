import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CatalogModule } from '../catalog/catalog.module';
import { EnrollmentsModule } from '../enrollments/enrollments.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { LessonProgressEntity } from './entities/lesson-progress.entity';
import { LearningController } from './learning.controller';
import { LearningService } from './learning.service';

@Module({
  imports: [
    CatalogModule,
    EnrollmentsModule,
    NotificationsModule,
    TypeOrmModule.forFeature([LessonProgressEntity]),
  ],
  controllers: [LearningController],
  providers: [LearningService],
})
export class LearningModule {}
