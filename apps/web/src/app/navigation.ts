import { ACCESS, type Role } from '@edtech/shared';
import { Bell, BookOpen, GraduationCap, type LucideIcon } from 'lucide-react';
import { type ComponentType } from 'react';

import { PATHS } from '@/app/paths';
import { UnreadBadge } from '@/features/notifications/unread-badge';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Roles that see the item, taken from `ACCESS`. */
  allowed: readonly Role[];
  /** Rendered after the label, e.g. a counter. */
  badge?: ComponentType;
}

export const NAV_ITEMS: readonly NavItem[] = [
  {
    to: PATHS.myCourses,
    label: 'My courses',
    icon: GraduationCap,
    allowed: ACCESS.enrollments.listMine,
  },
  { to: PATHS.courses, label: 'Catalog', icon: BookOpen, allowed: ACCESS.courses.list },
  {
    to: PATHS.notifications,
    label: 'Notifications',
    icon: Bell,
    allowed: ACCESS.notifications.list,
    badge: UnreadBadge,
  },
];
