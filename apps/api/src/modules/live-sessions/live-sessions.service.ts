import {
  type JoinLiveSessionResponse,
  type LiveSessionDto,
  LiveSessionStatus,
  type Paginated,
} from '@edtech/shared';
import { ConflictException, Inject, Injectable } from '@nestjs/common';

import { notFound } from '../../common/http/not-found';
import { parseSort, toPaginated } from '../../common/pagination/paginate';
import { type AuthUser } from '../../common/types/auth-user';
import { CatalogService } from '../catalog/catalog.service';
import { EnrollmentsService } from '../enrollments/enrollments.service';
import { UsersService } from '../users/users.service';
import { type LiveSessionListQueryDto } from './dto/live-session-list-query.dto';
import { toLiveSessionDto } from './live-sessions.mapper';
import { LiveSessionsRepository } from './live-sessions.repository';
import { LIVE_SESSION_PROVIDER, type LiveSessionProvider } from './providers/live-session.provider';

const NOT_JOINABLE = new Set<LiveSessionStatus>([
  LiveSessionStatus.Completed,
  LiveSessionStatus.Cancelled,
]);

@Injectable()
export class LiveSessionsService {
  constructor(
    private readonly repository: LiveSessionsRepository,
    private readonly catalog: CatalogService,
    private readonly enrollments: EnrollmentsService,
    private readonly users: UsersService,
    @Inject(LIVE_SESSION_PROVIDER) private readonly provider: LiveSessionProvider,
  ) {}

  async listForCourse(
    user: AuthUser,
    courseId: string,
    query: LiveSessionListQueryDto,
  ): Promise<Paginated<LiveSessionDto>> {
    const course = await this.catalog.findCourse(courseId);
    if (!course) throw notFound('Course');
    await this.enrollments.assertContentAccess(user, course);

    const { direction } = parseSort(query.sort, 'startsAt');
    const [sessions, total] = await this.repository.findPageForCourse(courseId, query, direction);
    const items = await Promise.all(
      sessions.map(async (session) =>
        toLiveSessionDto(session, await this.repository.findAttendance(session.id, user.id)),
      ),
    );
    return toPaginated(items, total, query);
  }

  /** Records Attendance (once per user) and returns a join URL from the live provider. */
  async join(user: AuthUser, sessionId: string): Promise<JoinLiveSessionResponse> {
    const session = await this.repository.findById(sessionId);
    const course = session ? await this.catalog.findCourse(session.courseId) : null;
    if (!session || !course) throw notFound('Live session');
    await this.enrollments.assertContentAccess(user, course, 'Live session');

    if (NOT_JOINABLE.has(session.status)) {
      throw new ConflictException(`Live session is ${session.status} and cannot be joined`);
    }

    const profile = await this.users.findById(user.id);
    if (!profile) throw notFound('User');
    const attendance = await this.repository.recordAttendance(session.id, user.id);
    const joinUrl = await this.provider.getJoinUrl({
      roomId: session.providerRoomId,
      userId: user.id,
      displayName: profile.fullName,
      role: user.role,
    });
    return { sessionId: session.id, joinUrl, joinedAt: attendance.joinedAt.toISOString() };
  }
}
