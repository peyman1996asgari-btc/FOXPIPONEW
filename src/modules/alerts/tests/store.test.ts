import { beforeEach, expect, test, vi } from 'vitest';
import { clearBusForTests, bus } from '@/core/events/bus';
import { writeSession } from '@/core/session/store';

const repo = vi.hoisted(() => ({
  listAlerts: vi.fn(),
  listAnnouncements: vi.fn(),
  listReadAnnouncementIds: vi.fn(),
  loadAlertPrefs: vi.fn(),
  markAlertsRead: vi.fn(),
  markAnnouncementsRead: vi.fn(),
  saveAlertPrefs: vi.fn(),
  insertAlert: vi.fn(),
}));
vi.mock('../data/alerts.repository', () => repo);
const chime = vi.hoisted(() => vi.fn());
vi.mock('../lib/sound', async (orig) => ({
  ...(await orig<typeof import('../lib/sound')>()),
  playChime: chime,
}));

import { getAlertsState, markItemsRead, refreshAlerts, resetAlerts, savePrefs } from '../alerts.store';
import { startAlerts } from '../alerts.activate';

const row = (id: string, severity = 'info', read: string | null = null) => ({
  id,
  severity,
  message_key: 'x:y',
  params: {},
  created_at: `2026-12-2${id}T00:00:00Z`,
  read_at: read,
});

beforeEach(() => {
  vi.clearAllMocks();
  clearBusForTests();
  resetAlerts();
  writeSession({ status: 'authenticated', user: { id: 'u1', email: 'a@b.c' }, roles: [] });
  repo.listAnnouncements.mockResolvedValue([]);
  repo.listReadAnnouncementIds.mockResolvedValue([]);
  repo.loadAlertPrefs.mockResolvedValue({ sound: 'off', badge: true });
});

test('first load: ready, unread counted, no sound for what was already there', async () => {
  repo.loadAlertPrefs.mockResolvedValue({ sound: 'all', badge: true });
  repo.listAlerts.mockResolvedValue([row('1'), row('2', 'info', '2026-12-21T00:00:00Z')]);
  await refreshAlerts();
  expect(getAlertsState()).toMatchObject({ phase: 'ready', unread: 1 });
  expect(chime).not.toHaveBeenCalled();
});

test('a new alert after the first load makes a sound only when the setting allows it', async () => {
  repo.loadAlertPrefs.mockResolvedValue({ sound: 'critical', badge: true });
  repo.listAlerts.mockResolvedValue([row('1')]);
  await refreshAlerts();
  repo.listAlerts.mockResolvedValue([row('2'), row('1')]);
  await refreshAlerts();
  expect(chime).not.toHaveBeenCalled(); // info does not ring in "critical"
  repo.listAlerts.mockResolvedValue([row('3', 'critical'), row('2'), row('1')]);
  await refreshAlerts();
  expect(chime).toHaveBeenCalledWith('critical', { sound: 'deep' });
});

test('with sound off nothing ever rings', async () => {
  repo.listAlerts.mockResolvedValue([row('1')]);
  await refreshAlerts();
  repo.listAlerts.mockResolvedValue([row('2', 'critical'), row('1')]);
  await refreshAlerts();
  expect(chime).not.toHaveBeenCalled();
});

test('a failed first load is an error state; a failed later load keeps the old list', async () => {
  repo.listAlerts.mockRejectedValue(new Error('down'));
  await refreshAlerts();
  expect(getAlertsState().phase).toBe('failed');
  repo.listAlerts.mockResolvedValue([row('1')]);
  await refreshAlerts();
  expect(getAlertsState().phase).toBe('ready');
  repo.listAlerts.mockRejectedValue(new Error('down'));
  await refreshAlerts();
  expect(getAlertsState()).toMatchObject({ phase: 'ready', unread: 1 });
});

test('mark read changes the screen only after the server confirms', async () => {
  repo.listAlerts.mockResolvedValue([row('1')]);
  await refreshAlerts();
  repo.markAlertsRead.mockRejectedValueOnce(new Error('no'));
  await expect(markItemsRead(getAlertsState().items)).rejects.toThrow();
  expect(getAlertsState().unread).toBe(1);
  repo.markAlertsRead.mockResolvedValueOnce(undefined);
  await markItemsRead(getAlertsState().items);
  expect(getAlertsState().unread).toBe(0);
});

test('saving settings updates the state only after the server accepted them', async () => {
  repo.saveAlertPrefs.mockRejectedValueOnce(new Error('no'));
  await expect(savePrefs({ sound: 'all', badge: false })).rejects.toThrow();
  expect(getAlertsState().prefs.sound).toBe('off');
  repo.saveAlertPrefs.mockResolvedValueOnce(undefined);
  await savePrefs({ sound: 'all', badge: false });
  expect(getAlertsState().prefs).toEqual({ sound: 'all', badge: false });
});

test('alert.requested is validated, written once, and dropped when signed out', async () => {
  repo.listAlerts.mockResolvedValue([]);
  repo.insertAlert.mockResolvedValue(undefined);
  const stop = startAlerts();
  bus.emit('alert.requested', { messageKey: 'Bad Key', severity: 'info', sourceModule: 'journal' });
  expect(repo.insertAlert).not.toHaveBeenCalled();
  bus.emit('alert.requested', {
    messageKey: 'journal:due',
    severity: 'info',
    sourceModule: 'journal',
    dedupeKey: 'd:1',
  });
  expect(repo.insertAlert).toHaveBeenCalledWith({
    moduleId: 'journal',
    severity: 'info',
    messageKey: 'journal:due',
    params: {},
    dedupeKey: 'd:1',
  });
  writeSession({ status: 'anonymous' });
  bus.emit('alert.requested', { messageKey: 'journal:due', severity: 'info', sourceModule: 'journal' });
  expect(repo.insertAlert).toHaveBeenCalledTimes(1);
  stop();
});

test('signing out clears the list', async () => {
  repo.listAlerts.mockResolvedValue([row('1')]);
  const stop = startAlerts();
  await refreshAlerts();
  expect(getAlertsState().items).toHaveLength(1);
  writeSession({ status: 'anonymous' });
  expect(getAlertsState().items).toHaveLength(0);
  stop();
});
