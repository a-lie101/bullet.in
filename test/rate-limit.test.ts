import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { perAccountLimit } from '../src/http/rate-limit.js';

// Stands in for the session: the account comes from a header.
function appWithRoutes(...routes: Array<[path: string, limit: number]>) {
  const app = express();
  app.use((req, _res, next) => {
    Object.assign(req, { session: { userId: req.get('x-user') } });
    next();
  });
  for (const [path, limit] of routes) {
    app.get(path, perAccountLimit(limit, 'Slow down.'), (_req, res) => {
      res.json({ ok: true });
    });
  }
  return app;
}

describe('perAccountLimit', () => {
  it('counts each account separately and answers with the given message', async () => {
    const app = appWithRoutes(['/', 2]);
    await request(app).get('/').set('x-user', 'a').expect(200);
    await request(app).get('/').set('x-user', 'a').expect(200);
    const limited = await request(app).get('/').set('x-user', 'a').expect(429);
    expect(limited.body).toEqual({ error: 'Slow down.' });
    // The standard headers tell clients the limit and the one-minute window.
    expect(limited.headers['ratelimit-policy']).toMatch(/q=2; w=60/);
    await request(app).get('/').set('x-user', 'b').expect(200);
  });

  it('gives each route its own count', async () => {
    const app = appWithRoutes(['/first', 1], ['/second', 1]);
    await request(app).get('/first').set('x-user', 'a').expect(200);
    await request(app).get('/first').set('x-user', 'a').expect(429);
    await request(app).get('/second').set('x-user', 'a').expect(200);
  });
});
