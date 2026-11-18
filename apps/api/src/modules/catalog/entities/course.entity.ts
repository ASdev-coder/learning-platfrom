import { CourseStatus } from '@edtech/shared';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { UserEntity } from '../../users/entities/user.entity';
import { ModuleEntity } from './module.entity';

@Entity('courses')
@Index('idx_courses_instructor_id', ['instructorId'])
@Index('idx_courses_status', ['status'])
export class CourseEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 200 })
  title!: string;

  @Column({ type: 'text' })
  description!: string;

  @Column({
    type: 'enum',
    enum: CourseStatus,
    enumName: 'course_status',
    default: CourseStatus.Draft,
  })
  status!: CourseStatus;

  @Column({ type: 'uuid' })
  instructorId!: string;

  @ManyToOne(() => UserEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'instructor_id' })
  instructor?: UserEntity;

  @OneToMany(() => ModuleEntity, (module) => module.course)
  modules?: ModuleEntity[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}
