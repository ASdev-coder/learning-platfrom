import {
  AnnouncementState,
  CourseStatus,
  EnrollmentStatus,
  LiveSessionStatus,
  ProgressState,
} from '@edtech/shared';

import { Badge } from '@/components/ui/badge';

type Variant = 'soft' | 'soft-success' | 'soft-warning' | 'live' | 'muted' | 'outline';

const COURSE: Record<CourseStatus, [string, Variant]> = {
  [CourseStatus.Draft]: ['Draft', 'soft-warning'],
  [CourseStatus.Published]: ['Published', 'soft-success'],
  [CourseStatus.Archived]: ['Archived', 'muted'],
};

const ENROLLMENT: Record<EnrollmentStatus, [string, Variant]> = {
  [EnrollmentStatus.Active]: ['In progress', 'soft'],
  [EnrollmentStatus.Completed]: ['Completed', 'soft-success'],
  [EnrollmentStatus.Cancelled]: ['Cancelled', 'muted'],
};

const SESSION: Record<LiveSessionStatus, [string, Variant]> = {
  [LiveSessionStatus.Scheduled]: ['Scheduled', 'soft'],
  [LiveSessionStatus.Live]: ['Live now', 'live'],
  [LiveSessionStatus.Completed]: ['Finished', 'muted'],
  [LiveSessionStatus.Cancelled]: ['Cancelled', 'outline'],
};

const PROGRESS: Record<ProgressState, [string, Variant]> = {
  [ProgressState.NotStarted]: ['Not started', 'muted'],
  [ProgressState.InProgress]: ['In progress', 'soft'],
  [ProgressState.Completed]: ['Completed', 'soft-success'],
};

const ANNOUNCEMENT: Record<AnnouncementState, [string, Variant]> = {
  [AnnouncementState.Scheduled]: ['Scheduled', 'soft-warning'],
  [AnnouncementState.Active]: ['Published', 'soft-success'],
  [AnnouncementState.Expired]: ['Expired', 'muted'],
};

function render([label, variant]: [string, Variant]) {
  return (
    <Badge variant={variant}>
      {variant === 'live' && (
        <span className="relative flex size-2" aria-hidden>
          <span className="bg-live absolute inline-flex size-full animate-ping rounded-full opacity-75" />
          <span className="bg-live relative inline-flex size-2 rounded-full" />
        </span>
      )}
      {label}
    </Badge>
  );
}

export const CourseStatusBadge = ({ status }: { status: CourseStatus }) => render(COURSE[status]);
export const EnrollmentStatusBadge = ({ status }: { status: EnrollmentStatus }) =>
  render(ENROLLMENT[status]);
export const LiveSessionStatusBadge = ({ status }: { status: LiveSessionStatus }) =>
  render(SESSION[status]);
export const ProgressStateBadge = ({ state }: { state: ProgressState }) => render(PROGRESS[state]);
export const AnnouncementStateBadge = ({ state }: { state: AnnouncementState }) =>
  render(ANNOUNCEMENT[state]);
