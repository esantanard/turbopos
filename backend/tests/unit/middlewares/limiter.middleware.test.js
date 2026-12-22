import { describe, it, expect } from 'vitest';
import { getMobileAwareKey } from '../../../src/middlewares/limiter.middleware.js';

function createReq({ ip = '203.0.113.10', platform, deviceId } = {}) {
  return {
    ip,
    get(header) {
      const lower = header.toLowerCase();
      if (lower === 'x-client-platform') return platform;
      if (lower === 'x-device-id') return deviceId;
      return undefined;
    },
  };
}

describe('limiter.middleware getMobileAwareKey', () => {
  it('scopes key by IP and valid device ID for mobile clients', () => {
    const reqA = createReq({ platform: 'mobile', deviceId: 'device_001' });
    const reqB = createReq({ platform: 'MOBILE', deviceId: 'device_002' });

    expect(getMobileAwareKey(reqA)).toBe('203.0.113.10:dev:device_001');
    expect(getMobileAwareKey(reqB)).toBe('203.0.113.10:dev:device_002');
    expect(getMobileAwareKey(reqA)).not.toBe(getMobileAwareKey(reqB));
  });

  it('falls back to IP-only key for non-mobile clients or missing/invalid device IDs', () => {
    expect(getMobileAwareKey(createReq({ platform: 'web', deviceId: 'device_001' }))).toBe(
      '203.0.113.10'
    );
    expect(getMobileAwareKey(createReq({ platform: 'mobile' }))).toBe('203.0.113.10');
    expect(getMobileAwareKey(createReq({ platform: 'mobile', deviceId: 'short' }))).toBe(
      '203.0.113.10'
    );
    expect(getMobileAwareKey(createReq({ platform: 'mobile', deviceId: 'bad device id!' }))).toBe(
      '203.0.113.10'
    );
  });
});
