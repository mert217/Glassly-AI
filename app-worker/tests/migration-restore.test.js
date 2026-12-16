import test from 'node:test';
import assert from 'node:assert/strict';
import { backup, DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import routes from '../../routes.js';
import app from '../src/index.js';
import { openDB } from '../src/db.js';

function d1(sql) {
  function prepare(q, params = []) {
    return {
      bind: (...p) => prepare(q, p),
      run: async () => ({ meta: sql.prepare(q).run(...params) }),
      first: async () => sql.prepare(q).get(...params),
      all: async () => ({ results: sql.prepare(q).all(...params) }),
    };
  }
  return {
    prepare,
    async batch(stmts) {
      sql.exec('BEGIN');
      try {
        const out = [];
        for (const stmt of stmts) out.push(await stmt.run());
        sql.exec('COMMIT');
        return out;
      } catch (err) {
        sql.exec('ROLLBACK');
        throw err;
      }
    },
  };
}

test('restored synthetic data preserves account access and chat history via the apex', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'glassly-restore-'));
  const old = new DatabaseSync(':memory:');
  let restored;
  t.after(() => { restored?.close(); old.close(); rmSync(dir, { recursive: true, force: true }); });
  const oldDb = openDB(d1(old));
  await oldDb.setting('restore-test');
  const now = Date.now();
  await oldDb.run('INSERT INTO users (id,email,name,provider,created,email_verified) VALUES (?,?,?,?,?,1)', 'synthetic-user', 'u@example.test', 'Example', 'google', now);
  const token = 'gly_synthetic_local_fixture_only';
  await oldDb.run('INSERT INTO sessions (h,uid,exp) VALUES (?,?,?)', createHash('sha256').update(token).digest('hex'), 'synthetic-user', now + 60000);
  await oldDb.run('INSERT INTO chats (id,uid,title,created,updated) VALUES (?,?,?,?,?)', 'restored-chat', 'synthetic-user', 'Example chat', now, now);
  await oldDb.run('INSERT INTO messages (chat_id,role,content,t) VALUES (?,?,?,?)', 'restored-chat', 'assistant', 'Synthetic previous reply', now);
  const copy = join(dir, 'restored.sqlite');
  await backup(old, copy);
  restored = new DatabaseSync(copy);
  const env = { DB: d1(restored), GLASSLY_CONFIG_JSON: '{"upstreams":[]}' };
  const appLink = { fetch: req => app.fetch(req, env, { waitUntil() {} }) };
  const get = (path, options = {}, authorized = true) => routes.fetch(
    new Request('https://glassly.biz' + path, { ...options, headers: {
      ...(authorized ? { authorization: 'Bearer ' + token } : {}),
      ...(options.body ? { 'content-type': 'application/json' } : {}),
    } }), { APP: appLink });
  assert.equal((await get('/api/chats', {}, false)).status, 401);
  assert.equal((await (await get('/api/chats')).json()).chats[0].title, 'Example chat');
  assert.equal((await (await get('/api/chats/restored-chat')).json()).messages[0].content, 'Synthetic previous reply');
  assert.equal((await get('/api/chats/restored-chat', { method: 'PATCH', body: '{"title":"Updated after restore"}' })).status, 200);
  assert.equal(restored.prepare('SELECT title FROM chats').get().title, 'Updated after restore');
  assert.equal(old.prepare('SELECT title FROM chats').get().title, 'Example chat');
});
