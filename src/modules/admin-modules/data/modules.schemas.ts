import { z } from 'zod';

export const STATUSES = ['enabled', 'disabled', 'updating'] as const;
export type Status = (typeof STATUSES)[number];

export const moduleRowSchema = z.object({
  module_id: z.string(),
  status: z.enum(STATUSES),
  message: z
    .object({ fa: z.string().catch(''), en: z.string().catch('') })
    .nullable()
    .catch(null),
  eta: z.string().nullable(),
  updated_at: z.string(),
});
export type ModuleRow = z.infer<typeof moduleRowSchema>;

/** Limits equal the database constraint module_state_message_shape (280 characters per language). */
export const MESSAGE_MAX = 280;

export const changeSchema = z
  .object({
    status: z.enum(STATUSES),
    messageFa: z.string().trim().max(MESSAGE_MAX),
    messageEn: z.string().trim().max(MESSAGE_MAX),
    /** ISO string or null. */
    eta: z.string().nullable(),
  })
  .refine((v) => v.eta === null || !Number.isNaN(new Date(v.eta).getTime()), { path: ['eta'] });
export type ModuleChange = z.infer<typeof changeSchema>;

/** Statuses that take a section away from ordinary users need an explicit confirmation. */
export const needsConfirmation = (status: Status): boolean => status !== 'enabled';

export const toMessage = (v: Pick<ModuleChange, 'messageFa' | 'messageEn'>) =>
  v.messageFa === '' && v.messageEn === '' ? null : { fa: v.messageFa, en: v.messageEn };
