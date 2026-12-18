import assert from 'node:assert/strict';
import test from 'node:test';
import routes from './routes.js';
test('Apex serves the app at the canonical path and keeps the query', () => {
  const req = new Request('https://glassly.biz/app?q=a%20b');
  const res = routes.fetch(req, {});
  assert.equal(res.status, 308);
  assert.equal(res.headers.get('location'), 'https://glassly.biz/app/?q=a%20b');
});
test('Site shell, assets and guides stay at the apex', () => {
  for (const p of ['/app/', '/app/app.js', '/app/assets/glass.css', '/', '/robots.txt', '/sitemap.xml', '/ads.txt', '/rehber/metin-bolucu/']) {
    const r = new Request('https://glassly.biz'+p);
    assert.equal(routes.fetch(r, {ASSETS:{fetch:req=>req}}),r);
  }
});
test('API and OAuth routes reach the bundled backend without a service binding', async () => {
  for (const p of ['/api/chat', '/auth/learn/exchange', '/connect/google/callback', '/admin/stats', '/v1/chat/completions', '/health']) {
    const request = new Request('https://glassly.biz' + p, { method: 'OPTIONS' });
    const response = await routes.fetch(request, {});
    assert.equal(response.status, 204);
  }
});
