import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { pageOffset, type PageRequest } from '../../common/pagination/paginate';
import { AnnouncementEntity } from './entities/announcement.entity';

export type NewAnnouncement = Pick<
  AnnouncementEntity,
  'courseId' | 'title' | 'body' | 'publishAt' | 'expiresAt' | 'createdAt'
>;

@Injectable()
export class AnnouncementsRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  private get repo() {
    return this.dataSource.getRepository(AnnouncementEntity);
  }

  insert(announcement: NewAnnouncement): Promise<AnnouncementEntity> {
    return this.repo.save(this.repo.create(announcement));
  }

  /** Newest first. With `visibleAt` only announcements that are published and not expired then. */
  findPageForCourse(
    courseId: string,
    page: PageRequest,
    visibleAt?: Date,
  ): Promise<[AnnouncementEntity[], number]> {
    const qb = this.repo
      .createQueryBuilder('announcement')
      .where('announcement.courseId = :courseId', { courseId });
    if (visibleAt) {
      qb.andWhere('announcement.publishAt <= :visibleAt', { visibleAt }).andWhere(
        '(announcement.expiresAt IS NULL OR announcement.expiresAt > :visibleAt)',
        { visibleAt },
      );
    }
    return qb
      .orderBy('announcement.publishAt', 'DESC')
      .addOrderBy('announcement.id', 'ASC')
      .skip(pageOffset(page))
      .take(page.pageSize)
      .getManyAndCount();
  }
}
