import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import routes from './routes.js';
import app from './app-worker/src/index.js';

test('API, OAuth and legacy clients pass the original authenticated POST through', async () => {
  for (const path of ['/api/chat', '/auth/me', '/auth/google/redirect', '/auth/learn/exchange', '/connect/google/callback', '/admin/stats', '/v1', '/v1/chat/completions', '/health']) {
    const request = new Request('https://glassly.biz' + path, {
      method: 'POST', body: 'test',
      headers: { authorization: 'Bearer test', cookie: 'test=1', accept: 'text/event-stream' },
    });
    const streamed = new Response('event: done\n\n', { headers: { 'Content-Type': 'text/event-stream' } });
    const result = routes.fetch(request, { APP: { fetch: async r => {
      assert.equal(r, request);
      assert.equal(r.headers.get('authorization'), 'Bearer test');
      assert.equal(r.headers.get('cookie'), 'test=1');
      assert.equal(await r.text(), 'test');
      return streamed;
    } } });
    assert.equal(await result, streamed);
  }
});

test('Bare /app normalizes on the apex with the query intact', () => {
  const res = routes.fetch(new Request('https://glassly.biz/app?mode=learn&q=a%20b'), {});
  assert.equal(res.status, 308);
  assert.equal(res.headers.get('location'), 'https://glassly.biz/app/?mode=learn&q=a%20b');
});

test('App shell, assets and verification are forwarded without changing URL or origin', () => {
  for (const path of ['/app/?q=example', '/app/learn/', '/app/google/?ch=sample', '/app/assets/glass.css', '/app/manifest.webmanifest', '/desktop-verify/']) {
    const request = new Request('https://glassly.biz' + path);
    assert.equal(routes.fetch(request, { APP: { fetch: r => r } }), request);
  }
});

test('Marketing, AdSense and SEO assets stay on the site worker', () => {
  for (const path of ['/', '/en/', '/gizlilik', '/application', '/api-docs', '/assets/logo.svg', '/ads.txt', '/robots.txt', '/sitemap.xml']) {
    assert.equal(routes.fetch(new Request('https://glassly.biz' + path), { ASSETS: { fetch: () => 'site' } }), 'site');
  }
});

test('All direct app-shell assets exist in the replacement worker', () => {
  for (const file of ['app/index.html', 'app/learn/index.html', 'app/google/index.html', 'desktop-verify/index.html']) {
    const html = readFileSync(new URL('app-worker/public/' + file, import.meta.url), 'utf8');
    for (const [, path] of html.matchAll(/(?:href|src)="(\/app\/[^"?#]+\.(?:js|css|svg|png|woff2|webmanifest))"/g)) {
      assert.ok(existsSync(new URL('app-worker/public' + path, import.meta.url)), path);
    }
  }
  const json = file => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'));
  assert.equal(json('mobile/capacitor.config.json').server.url, 'https://glassly.biz/app/');
  assert.equal(json('desktop/resources/cloud.json').url, 'https://glassly.biz/v1');
  assert.equal(json('app-worker/public/app/manifest.webmanifest').start_url, '/app/');
});

test('Legacy host assets and launch URLs retain the old origin during compatibility', async () => {
  for (const [path, expected] of [['/?q=stay', '/app/?q=stay'], ['/assets/glass.css', '/app/assets/glass.css'], ['/manifest.webmanifest', '/app/manifest.webmanifest']]) {
    const env = { DB: {}, ASSETS: { fetch: r => new Response(r.url) } };
    const res = await app.fetch(new Request('https://ai.glassly.biz' + path), env, {});
    assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow');
    assert.equal(await res.text(), 'https://ai.glassly.biz' + expected);
  }
});
