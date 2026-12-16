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
  for (const p of ['/app/', '/app/app.js', '/app/assets/glass.css', '/', '/robots.txt', '/ads.txt', '/rehber/metin-bolucu/']) {
    const r = new Request('https://glassly.biz'+p);
    assert.equal(routes.fetch(r, {ASSETS:{fetch:req=>req}}),r);
  }
});
test('All old API and OAuth endpoints preserve the original request', async () => {
  for (const p of ['/api/chat', '/auth/learn/exchange', '/connect/google/callback', '/admin/stats', '/v1/chat/completions', '/health']) {
    const r = new Request('https://glassly.biz'+p,{method:'POST',headers:{authorization:'Bearer fixture'},body:'fixture'});
    assert.equal(routes.fetch(r,{APP:{fetch:req=>req}}),r);
    assert.equal(await r.text(),'fixture');
  }
});
