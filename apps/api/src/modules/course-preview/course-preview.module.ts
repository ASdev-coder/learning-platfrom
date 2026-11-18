import { Module } from '@nestjs/common';

import { CoursePreviewController } from './course-preview.controller';
import { CoursePreviewRepository } from './course-preview.repository';
import { CoursePreviewService } from './course-preview.service';

@Module({
  controllers: [CoursePreviewController],
  providers: [CoursePreviewRepository, CoursePreviewService],
})
export class CoursePreviewModule {}
