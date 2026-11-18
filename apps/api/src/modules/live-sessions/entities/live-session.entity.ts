import { LiveSessionStatus } from '@edtech/shared';
import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

import { CourseEntity } from '../../catalog/entities/course.entity';

@Entity('live_sessions')
@Index('idx_live_sessions_course_id_starts_at', ['courseId', 'startsAt'])
export class LiveSessionEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  courseId!: string;

  @ManyToOne(() => CourseEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'course_id' })
  course?: CourseEntity;

  @Column({ type: 'varchar', length: 200 })
  title!: string;

  @Column({ type: 'timestamptz' })
  startsAt!: Date;

  @Column({ type: 'timestamptz' })
  endsAt!: Date;

  @Column({
    type: 'enum',
    enum: LiveSessionStatus,
    enumName: 'live_session_status',
    default: LiveSessionStatus.Scheduled,
  })
  status!: LiveSessionStatus;

  /** Room id at the live provider; `LiveSessionProvider` turns it into a join URL. */
  @Column({ type: 'varchar', length: 200 })
  providerRoomId!: string;
}
