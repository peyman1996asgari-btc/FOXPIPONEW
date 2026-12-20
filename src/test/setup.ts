import { beforeEach } from 'vitest';
import { resetSessionForTests } from '@/core/session/store';

// Every test starts with the same signed-in ordinary user; tests that need another state write it themselves.
beforeEach(() => resetSessionForTests());
