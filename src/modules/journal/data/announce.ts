import { bus } from '@/core/events/bus';

/** Tells the rest of the app that an entry was saved for the first time (the alerts module writes the notice). */
export function announceCreated(entryId: string): void {
  bus.emit('journal.entry.created', { entryId });
  bus.emit('alert.requested', {
    messageKey: 'journal:alerts.created',
    severity: 'info',
    sourceModule: 'journal',
    dedupeKey: `journal.entry:${entryId}`,
  });
}
