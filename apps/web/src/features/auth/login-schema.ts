import { type LoginRequest } from '@edtech/shared';
import { z } from 'zod';

/** Mirrors `LoginRequest` from shared. */
export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
}) satisfies z.ZodType<LoginRequest>;

export type LoginFormValues = z.infer<typeof loginSchema>;
