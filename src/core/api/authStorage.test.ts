import { describe, expect, it } from 'vitest';
import { inDeviceTime } from './authStorage';

const server = JSON.stringify({ access_token: 'a', expires_in: 3600, expires_at: 1000 + 3600 });
const at = (text: string) => (JSON.parse(text) as { expires_at: number }).expires_at;

describe('login token times', () => {
  it('a new token is valid for its whole lifetime on a device that is two hours ahead', () => {
    const deviceNow = 1000 + 7200;
    const saved = inDeviceTime(server, null, deviceNow);
    expect(at(saved) - deviceNow).toBe(3600);
  });

  it('saving the same token again does not extend it', () => {
    const first = inDeviceTime(server, null, 5000);
    expect(at(inDeviceTime(server, first, 6000))).toBe(5000 + 3600);
  });

  it('other stored values are left alone', () => {
    expect(inDeviceTime('plain-code-verifier', null, 5000)).toBe('plain-code-verifier');
    expect(inDeviceTime('{"a":1}', null, 5000)).toBe('{"a":1}');
  });
});
