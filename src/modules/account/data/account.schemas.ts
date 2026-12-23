import { z } from 'zod';

const noControl = (s: string) => !/[\p{Cc}]/u.test(s);
// Messages are i18n keys under account:validation.*.
const optionalName = z
  .string()
  .trim()
  .max(60, 'tooLong')
  .refine(noControl, 'invalidChars');

export const profileFormSchema = z.object({
  displayName: optionalName,
  firstName: optionalName,
  lastName: optionalName,
});
export type ProfileForm = z.infer<typeof profileFormSchema>;

export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 72;
export const passwordFormSchema = z
  .object({
    password: z.string().min(PASSWORD_MIN, 'passwordShort').max(PASSWORD_MAX, 'passwordLong'),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'passwordMismatch' });

export const profileRowSchema = z.object({
  display_name: z.string().nullable(),
  first_name: z.string().nullable(),
  last_name: z.string().nullable(),
  avatar_type: z.enum(['preset', 'upload']).nullable().catch(null),
  avatar_preset: z.string().nullable(),
  avatar_path: z.string().nullable(),
});

export interface Profile {
  displayName: string;
  firstName: string;
  lastName: string;
  avatarType: 'preset' | 'upload' | null;
  avatarPreset: string | null;
  avatarPath: string | null;
}

export const EMPTY_PROFILE: Profile = {
  displayName: '',
  firstName: '',
  lastName: '',
  avatarType: null,
  avatarPreset: null,
  avatarPath: null,
};

export const toProfile = (row: unknown): Profile => {
  const p = profileRowSchema.safeParse(row);
  if (!p.success) return EMPTY_PROFILE;
  const r = p.data;
  return {
    displayName: r.display_name ?? '',
    firstName: r.first_name ?? '',
    lastName: r.last_name ?? '',
    avatarType: r.avatar_type,
    avatarPreset: r.avatar_preset,
    avatarPath: r.avatar_path,
  };
};

export const fieldErrors = (error: z.ZodError): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const f = String(issue.path[0] ?? '');
    if (f && !(f in out)) out[f] = issue.message;
  }
  return out;
};
