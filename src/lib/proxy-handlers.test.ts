import { afterEach, describe, expect, it } from 'vitest';
import { handleLiveStreamRequest, handleProxyRequest, isM3u8TargetUrl, parseProxyEnvInt } from './proxy-handlers';
import { SESSION_COOKIE, signSession } from './auth';

afterEach(() => {
  delete process.env.ENABLE_VIDEO_PROXY;
});

describe('parseProxyEnvInt', () => {
  it('accepts valid integer env values', () => {
    expect(parseProxyEnvInt('8000', 1234, 1, 120_000)).toBe(8000);
    expect(parseProxyEnvInt('0', 1, 0, 10)).toBe(0);
  });

  it('falls back for empty, malformed and out-of-range values', () => {
    expect(parseProxyEnvInt(undefined, 8000, 1, 120_000)).toBe(8000);
    expect(parseProxyEnvInt('', 8000, 1, 120_000)).toBe(8000);
    expect(parseProxyEnvInt('abc', 8000, 1, 120_000)).toBe(8000);
    expect(parseProxyEnvInt('8abc', 8000, 1, 120_000)).toBe(8000);
    expect(parseProxyEnvInt('-1', 8000, 1, 120_000)).toBe(8000);
    expect(parseProxyEnvInt('999999', 8000, 1, 120_000)).toBe(8000);
  });
});

describe('isM3u8TargetUrl', () => {
  it('ignores query string and fragment when detecting m3u8', () => {
    expect(isM3u8TargetUrl('https://cdn.example.com/index.m3u8?token=abc')).toBe(true);
    expect(isM3u8TargetUrl('https://cdn.example.com/index.m3u8#frag')).toBe(true);
    expect(isM3u8TargetUrl('https://cdn.example.com/INDEX.M3U8?x=1')).toBe(true);
    expect(isM3u8TargetUrl('https://cdn.example.com/index.ts?token=abc')).toBe(false);
  });
});

describe('video proxy cost guard', () => {
  it('rejects authenticated video proxy requests while relay is disabled', async () => {
    process.env.PASSWORD = 'test-password';
    delete process.env.ENABLE_VIDEO_PROXY;
    const { token } = signSession();
    const req = new Request('https://local.test/api/proxy', {
      headers: { cookie: `${SESSION_COOKIE}=${token}` },
    });
    const res = await handleProxyRequest(req, 'https://cdn.example.com/movie.mp4');
    expect(res.status).toBe(403);
  });

  it('rejects the live stream relay while video proxy is disabled', async () => {
    process.env.PASSWORD = 'test-password';
    delete process.env.ENABLE_VIDEO_PROXY;
    const { token } = signSession();
    const req = new Request('https://local.test/api/live/stream', {
      headers: { cookie: `${SESSION_COOKIE}=${token}` },
    });
    const res = await handleLiveStreamRequest(req, 'https://cdn.example.com/live.m3u8');
    expect(res.status).toBe(403);
  });
});
