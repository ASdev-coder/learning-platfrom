import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

import { CourseEntity } from '../../catalog/entities/course.entity';

@Entity('announcements')
@Index('idx_announcements_course_id_publish_at', ['courseId', 'publishAt'])
export class AnnouncementEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  courseId!: string;

  @ManyToOne(() => CourseEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'course_id' })
  course?: CourseEntity;

  @Column({ type: 'varchar', length: 200 })
  title!: string;

  @Column({ type: 'text' })
  body!: string;

  /** When students start to see the announcement; in the future for a scheduled one. */
  @Column({ type: 'timestamptz' })
  publishAt!: Date;

  /** After this moment the announcement is hidden from students; `null` means never. */
  @Column({ type: 'timestamptz', nullable: true })
  expiresAt!: Date | null;

  @Column({ type: 'timestamptz' })
  createdAt!: Date;
}
