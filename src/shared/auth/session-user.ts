import { z } from 'zod';

export type UserRole = 'patient' | 'doctor';

/** What the app knows about the signed-in person. */
export type SessionUser = { id: string; name: string; role: UserRole; isDemo: boolean };

const sessionUserSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  role: z.enum(['patient', 'doctor']),
  isDemo: z.boolean(),
});

/** Reads the user from a Better Auth session. Anything unexpected counts as signed out. */
export function toSessionUser(user: unknown): SessionUser | null {
  const result = sessionUserSchema.safeParse(user);
  return result.success ? result.data : null;
}

/** Where each role starts after signing in, and where a wrong-role visit is sent. */
export function getHomePath(role: UserRole): '/doctors' | '/doctor' {
  return role === 'doctor' ? '/doctor' : '/doctors';
}
