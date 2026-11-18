import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { pageOffset, type PageRequest } from '../../common/pagination/paginate';
import { AttendanceEntity } from './entities/attendance.entity';
import { LiveSessionEntity } from './entities/live-session.entity';

export interface SessionAttendance {
  attendeeCount: number;
  attended: boolean;
}

@Injectable()
export class LiveSessionsRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  findById(id: string): Promise<LiveSessionEntity | null> {
    return this.dataSource.getRepository(LiveSessionEntity).findOneBy({ id });
  }

  findPageForCourse(
    courseId: string,
    page: PageRequest,
    direction: 'ASC' | 'DESC',
  ): Promise<[LiveSessionEntity[], number]> {
    return this.dataSource
      .getRepository(LiveSessionEntity)
      .createQueryBuilder('session')
      .where('session.courseId = :courseId', { courseId })
      .orderBy('session.startsAt', direction)
      .addOrderBy('session.id', 'ASC')
      .skip(pageOffset(page))
      .take(page.pageSize)
      .getManyAndCount();
  }

  /** How many users joined the session and whether `userId` is one of them. */
  async findAttendance(sessionId: string, userId: string): Promise<SessionAttendance> {
    const row = await this.dataSource
      .getRepository(AttendanceEntity)
      .createQueryBuilder('attendance')
      .select('COUNT(*)::int', 'attendeeCount')
      .addSelect('COALESCE(BOOL_OR(attendance.userId = :userId), false)', 'attended')
      .where('attendance.sessionId = :sessionId', { sessionId, userId })
      .getRawOne<SessionAttendance>();
    return row ?? { attendeeCount: 0, attended: false };
  }

  /** Records attendance once: a repeated join keeps the first row (`ON CONFLICT DO NOTHING`). */
  async recordAttendance(sessionId: string, userId: string): Promise<AttendanceEntity> {
    const repo = this.dataSource.getRepository(AttendanceEntity);
    await repo
      .createQueryBuilder()
      .insert()
      .into(AttendanceEntity)
      .values({ sessionId, userId })
      .orIgnore()
      .execute();
    return repo.findOneByOrFail({ sessionId, userId });
  }
}
