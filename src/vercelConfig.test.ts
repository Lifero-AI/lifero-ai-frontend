import { describe, expect, it } from 'vitest';
import rawConfig from '../vercel.json?raw';

const config = JSON.parse(rawConfig) as {
  rewrites: { source: string; destination: string }[];
  headers: { source: string; headers: { key: string; value: string }[] }[];
};

describe('vercel.json', () => {
  it('sends every unknown address to the single-page application, so deep links and e-mail links never give a 404', () => {
    expect(config.rewrites).toContainEqual({ source: '/(.*)', destination: '/index.html' });

    const pattern = new RegExp(`^${config.rewrites[0].source}$`);
    for (const path of ['/verify-email', '/reset-password', '/app/chat/abc', '/app/wallet/recharge/result']) {
      expect(pattern.test(path), path).toBe(true);
    }
  });

  it('adds safe security headers without a content security policy that could break the API calls', () => {
    const keys = config.headers.flatMap((rule) => rule.headers.map((header) => header.key));

    expect(keys).toEqual(expect.arrayContaining(['X-Content-Type-Options', 'Referrer-Policy', 'X-Frame-Options']));
    expect(keys).not.toContain('Content-Security-Policy');
  });
});
