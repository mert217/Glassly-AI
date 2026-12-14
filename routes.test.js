import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import routes from './routes.js';

test('Eski API yollarını istek gövdesini değiştirmeden uygulamaya iletir', async () => {
  for (const path of ['/api/chat', '/auth/me', '/connect/google/callback', '/admin/stats', '/v1', '/v1/chat/completions', '/health']) {
    const req = new Request('https://glassly.biz' + path, { method: 'POST', body: 'test' });
    const result = await routes.fetch(req, { APP: { fetch: r => r } });
    assert.equal(result, req);
    assert.equal(await result.text(), 'test');
  }
});

test('Eski web bağlantıları sorguyu ve alt yolları korur', () => {
  for (const [path, dest] of [['/app', '/'], ['/app/?x=1', '/?x=1'], ['/app/learn/', '/app/learn/']]) {
    const res = routes.fetch(new Request('https://glassly.biz' + path), {});
    assert.equal(res.headers.get('location'), 'https://ai.glassly.biz' + dest);
  }
});

test('Tanıtım ve bulunamayan sayfalar statik dosya hizmetine gider', () => {
  for (const path of ['/', '/en/', '/gizlilik', '/application', '/api-docs']) {
    assert.equal(routes.fetch(new Request('https://glassly.biz' + path), { ASSETS: { fetch: () => 'site' } }), 'site');
  }
});

test('Uygulamalar doğrudan yeni adrese bağlanır', () => {
  const json = file => JSON.parse(readFileSync(file, 'utf8'));
  assert.equal(json('mobile/capacitor.config.json').server.url, 'https://ai.glassly.biz/');
  assert.equal(json('desktop/resources/cloud.json').url, 'https://ai.glassly.biz/v1');
});
