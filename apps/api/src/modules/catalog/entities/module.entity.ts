import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

import { CourseEntity } from './course.entity';
import { LessonEntity } from './lesson.entity';

/** A course module (section). Named `ModuleEntity` to avoid confusion with Nest modules. */
@Entity('modules')
@Unique('uq_modules_course_id_position', ['courseId', 'position'])
export class ModuleEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  courseId!: string;

  @ManyToOne(() => CourseEntity, (course) => course.modules, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'course_id' })
  course?: CourseEntity;

  @Column({ type: 'varchar', length: 200 })
  title!: string;

  @Column({ type: 'int' })
  position!: number;

  @OneToMany(() => LessonEntity, (lesson) => lesson.module)
  lessons?: LessonEntity[];
}
