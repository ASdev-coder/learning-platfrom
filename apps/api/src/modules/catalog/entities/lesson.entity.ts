import { LessonType } from '@edtech/shared';
import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';

import { ModuleEntity } from './module.entity';

@Entity('lessons')
@Unique('uq_lessons_module_id_position', ['moduleId', 'position'])
export class LessonEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  moduleId!: string;

  @ManyToOne(() => ModuleEntity, (module) => module.lessons, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'module_id' })
  module?: ModuleEntity;

  @Column({ type: 'varchar', length: 200 })
  title!: string;

  @Column({ type: 'enum', enum: LessonType, enumName: 'lesson_type' })
  type!: LessonType;

  @Column({ type: 'text' })
  content!: string;

  @Column({ type: 'int' })
  position!: number;

  @Column({ type: 'int' })
  durationMin!: number;
}
