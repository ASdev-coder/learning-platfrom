import { ANNOUNCEMENT, type CreateAnnouncementRequest } from '@edtech/shared';
import { z } from 'zod';

/** Form values; the two date fields are `datetime-local` strings (browser time zone) or empty. */
export const announcementSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Title is required')
      .max(ANNOUNCEMENT.titleMaxLength, `At most ${ANNOUNCEMENT.titleMaxLength} characters`),
    body: z
      .string()
      .trim()
      .min(1, 'Text is required')
      .max(ANNOUNCEMENT.bodyMaxLength, `At most ${ANNOUNCEMENT.bodyMaxLength} characters`),
    publishAt: z.string(),
    expiresAt: z.string(),
  })
  .superRefine(({ publishAt, expiresAt }, ctx) => {
    if (publishAt && expiresAt && new Date(expiresAt) <= new Date(publishAt)) {
      ctx.addIssue({
        code: 'custom',
        path: ['expiresAt'],
        message: 'Must be later than the publish time',
      });
    }
  });

export type AnnouncementFormValues = z.infer<typeof announcementSchema>;

/** Dates become UTC ISO strings, empty ones are omitted. */
export function toCreateRequest(values: AnnouncementFormValues): CreateAnnouncementRequest {
  return {
    title: values.title,
    body: values.body,
    publishAt: values.publishAt ? new Date(values.publishAt).toISOString() : undefined,
    expiresAt: values.expiresAt ? new Date(values.expiresAt).toISOString() : undefined,
  };
}
