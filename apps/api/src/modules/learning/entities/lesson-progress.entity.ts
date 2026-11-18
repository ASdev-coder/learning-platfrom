import { ProgressState } from '@edtech/shared';
import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';

import { LessonEntity } from '../../catalog/entities/lesson.entity';
import { EnrollmentEntity } from '../../enrollments/entities/enrollment.entity';

@Entity('lesson_progress')
@Unique('uq_lesson_progress_enrollment_id_lesson_id', ['enrollmentId', 'lessonId'])
export class LessonProgressEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  enrollmentId!: string;

  @ManyToOne(() => EnrollmentEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'enrollment_id' })
  enrollment?: EnrollmentEntity;

  @Column({ type: 'uuid' })
  lessonId!: string;

  @ManyToOne(() => LessonEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'lesson_id' })
  lesson?: LessonEntity;

  @Column({
    type: 'enum',
    enum: ProgressState,
    enumName: 'progress_state',
    default: ProgressState.NotStarted,
  })
  state!: ProgressState;

  @Column({ type: 'timestamptz', nullable: true })
  completedAt!: Date | null;
}
