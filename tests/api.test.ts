import { describe, expect, it } from 'vitest';
import { fastify, PORT } from '../src/api.ts';

const local = { host: `127.0.0.1:${PORT}` };

describe('render API validation', () => {
  it('rejects invalid render requests before launching the renderer', async () => {
    const response = await fastify.inject({
      method: 'POST',
      url: '/render',
      headers: local,
      payload: {
        code: 'function setup() {}',
        width: 100,
        height: 100,
        frameRate: 30,
        durationSeconds: 1,
        quality: 101
      }
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      error: 'quality must be between 0 and 100.'
    });
  });

  it('does not accept local p5 script paths through the HTTP API', async () => {
    const response = await fastify.inject({
      method: 'POST',
      url: '/render',
      headers: local,
      payload: {
        code: 'function setup() {}',
        width: 100,
        height: 100,
        frameRate: 30,
        durationSeconds: 1,
        p5ScriptPath: '/tmp/p5.min.js'
      }
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      error: 'Unsupported render option: p5ScriptPath'
    });
  });

  it('does not let other websites call it from a browser', async () => {
    const preflight = await fastify.inject({
      method: 'OPTIONS',
      url: '/render',
      headers: {
        ...local,
        origin: 'https://example.com',
        'access-control-request-method': 'POST',
        'access-control-request-headers': 'content-type'
      }
    });
    const health = await fastify.inject({
      method: 'GET',
      url: '/health',
      headers: { ...local, origin: 'https://example.com' }
    });

    expect(preflight.headers['access-control-allow-origin']).toBeUndefined();
    expect(health.statusCode).toBe(200);
    expect(health.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('answers only requests addressed to this machine on its port', async () => {
    const statusFor = async (host: string) =>
      (
        await fastify.inject({
          method: 'GET',
          url: '/health',
          headers: { host }
        })
      ).statusCode;

    expect(await statusFor(`localhost:${PORT}`)).toBe(200);
    expect(await statusFor(`[::1]:${PORT}`)).toBe(200);
    // A rebinding page uses its own domain, which now resolves to 127.0.0.1.
    expect(await statusFor(`evil.example:${PORT}`)).toBe(403);
    expect(await statusFor('127.0.0.1')).toBe(403);
    expect(await statusFor(`127.0.0.1:${PORT + 1}`)).toBe(403);
  });
});
