import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import worker from '../src/index.js';
import { openDB } from '../src/db.js';
import { createAccounts } from '../src/auth.js';

function d1Adapter(sql) {
  const statement = (query, args = []) => ({
    bind: (...values) => statement(query, values),
    run: async () => ({ meta: sql.prepare(query).run(...args) }),
    first: async () => sql.prepare(query).get(...args),
  });
  return {
    prepare: statement,
    async batch(statements) {
      sql.exec('BEGIN');
      try {
        const results = [];
        for (const stmt of statements) results.push(await stmt.run());
        sql.exec('COMMIT');
        return results;
      } catch (error) {
        sql.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

test('cold start preserves several active developer keys and restores auth and public settings', async (t) => {
  const sqlite = new DatabaseSync(':memory:');
  try {
    // Existing database from after the key policy was split: developers may have several active keys.
    sqlite.exec(`
      CREATE TABLE api_keys (id TEXT PRIMARY KEY, h TEXT UNIQUE NOT NULL, uid TEXT NOT NULL,
        revoked INTEGER NOT NULL DEFAULT 0, admin INTEGER NOT NULL DEFAULT 0);
      CREATE UNIQUE INDEX api_key_active_user ON api_keys(uid) WHERE revoked = 0 AND admin = 0;
      INSERT INTO api_keys VALUES ('dev-1','dev-hash-1','developer',0,1), ('dev-2','dev-hash-2','developer',0,1),
        ('user-1','user-hash-1','member',0,0);
    `);
    const binding = d1Adapter(sqlite);
    const db = openDB(binding);
    const accounts = createAccounts(db, { TURNSTILE_SECRET_KEY: 'test', RESEND_API_KEY: 'test', EMAIL_FROM: 'test@example.test' });
    let code;
    t.mock.method(globalThis, 'fetch', async (url, options) => {
      if (url.startsWith('https://oauth2.googleapis.com/tokeninfo?')) return Response.json({ email: 'google@example.test', email_verified: true, name: 'Google User' });
      const body = JSON.parse(options.body);
      if (url.endsWith('/siteverify')) return Response.json({ success: ['valid','login-token','apex-token'].includes(body.response), hostname: body.response === 'apex-token' ? 'glassly.biz' : 'ai.glassly.biz', action: body.response === 'login-token' ? 'login' : 'signup' });
      assert.equal(url, 'https://api.resend.com/emails');
      code = body.text.match(/\d{6}/)[0];
      return Response.json({ id: 'mock' });
    });
    assert.equal(await accounts.registrationOpen(), true);
    const json = (status, body) => Response.json(body, { status });
    const helpers = { json, fail: (status, message) => json(status, { error: { message } }), readJSON: req => req.json() };
    const email = 'test@example.test';
    const post = (path, data, ip = 'test-ip') => accounts.auth(new Request('https://ai.glassly.biz' + path, {
      method: 'POST', body: JSON.stringify({ email, ...data }),
    }), path, ip, helpers);
    assert.equal((await post('/auth/google', {})).status, 400);
    const redirect = new Request('https://ai.glassly.biz/auth/google/redirect', {
      method: 'POST', headers: { cookie: 'g_csrf_token=test; glassly_ch=' + 'a'.repeat(43) },
      body: new URLSearchParams({ g_csrf_token: 'test' }),
    });
    const denied = await accounts.auth(redirect, '/auth/google/redirect', 'redirect-ip', helpers);
    assert.match(decodeURIComponent(denied.headers.get('location')), /Robot kontrolünü/);
    const data = { name: 'Test User', password: 'test-only-password' };
    assert.equal((await post('/auth/register', data)).status, 400);
    assert.equal((await post('/auth/register/code', { turnstileToken: 'bad' })).status, 400);
    const apexPost = (token, origin = 'https://glassly.biz', ip = 'apex-ip') =>
      accounts.auth(new Request(origin + '/auth/register/code', {
        method: 'POST', body: JSON.stringify({ email, turnstileToken: token }),
      }), '/auth/register/code', ip, helpers);
    assert.equal((await apexPost('valid')).status, 400, 'Legacy token cannot verify an apex request');
    assert.equal((await apexPost('apex-token', 'https://example.test')).status, 400, 'Unrelated hosts are denied');
    assert.equal((await apexPost('apex-token', 'https://ai.glassly.biz')).status, 400, 'Apex token cannot verify a legacy request');
    const { challenge } = await (await apexPost('apex-token')).json();
    assert.ok(challenge && code);
    assert.equal((await post('/auth/register/code', { turnstileToken: 'valid' })).status, 429);
    assert.equal((await post('/auth/register', { ...data, challenge, code: code === '000000' ? '111111' : '000000' })).status, 400);
    assert.equal(sqlite.prepare('SELECT count(*) n FROM users').get().n, 0);
    const register = await accounts.auth(new Request('https://ai.glassly.biz/auth/register', {
      method: 'POST', body: JSON.stringify({ ...data, email, challenge, code }),
    }), '/auth/register', 'test-ip', helpers);
    assert.equal(register.status, 200);
    assert.equal((await post('/auth/register', { ...data, challenge, code })).status, 400);
    assert.equal((await post('/auth/login', data)).status, 400);
    assert.equal((await post('/auth/login', { ...data, turnstileToken: 'valid' })).status, 400);
    const login = await accounts.auth(new Request('https://ai.glassly.biz/auth/login', {
      method: 'POST', body: JSON.stringify({ email: 'test@example.test', turnstileToken: 'login-token', password: 'test-only-password' }),
    }), '/auth/login', 'test-ip', helpers);
    assert.equal(login.status, 200);
    const oldToken = (await login.json()).token;
    assert.match(oldToken, /^gly_/);
    sqlite.prepare('UPDATE users SET email_verified = 0 WHERE email = ?').run(email);
    const oldRequest = new Request('https://ai.glassly.biz/auth/me', { headers: { authorization: 'Bearer ' + oldToken } });
    assert.equal(await accounts.userOf(oldRequest), null);
    const legacy = { password: data.password, emailCodeLogin: true, turnstileToken: 'login-token' };
    const pending = await (await post('/auth/login', legacy)).json();
    assert.ok(pending.challenge && !pending.token);
    assert.equal((await post('/auth/login', { ...legacy, challenge: pending.challenge, code: 'invalid' })).status, 400);
    assert.match((await (await post('/auth/login', { ...legacy, challenge: pending.challenge, code })).json()).token, /^gly_/);
    assert.equal(await accounts.userOf(oldRequest), null);
    assert.match((await (await post('/auth/login', legacy)).json()).token, /^gly_/);
    const google = await post('/auth/google', { credential: 'test-google-token', turnstileToken: 'login-token' }, 'google-ip');
    const googlePending = await google.json();
    assert.ok(googlePending.challenge && !googlePending.token);
    assert.equal(sqlite.prepare("SELECT count(*) AS n FROM users WHERE provider = 'google'").get().n, 0);
    const verify = code => post('/auth/google/verify', { challenge: googlePending.challenge, code }, 'google-ip');
    assert.equal((await verify('bad')).status, 400);
    assert.match((await (await verify(code)).json()).token, /^gly_/);
    assert.equal((await verify(code)).status, 400);
    const repeat = await post('/auth/google', { credential: 'test-google-token', turnstileToken: 'login-token', challenge: 'x'.repeat(43) }, 'google-ip');
    const next = await repeat.json();
    assert.ok(next.code && !next.challenge && !next.token);
    sqlite.prepare('UPDATE users SET email_verified_at = ?').run(Date.now() - 21 * 86400000);
    const repeatExpired = await post('/auth/google', { credential: 'test-google-token', turnstileToken: 'login-token', challenge: 'x'.repeat(43) }, 'google-ip');
    const expired = await repeatExpired.json();
    const googleCode = code;
    assert.ok((await (await post('/auth/login', legacy, 'expired-ip')).json()).challenge);
    assert.ok(expired.challenge && expired.challenge !== googlePending.challenge && !expired.token && !expired.code);
    const handoff = await post('/auth/google/verify', { challenge: expired.challenge, code: googleCode }, 'google-ip');
    assert.ok((await handoff.json()).code);

    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM api_keys WHERE uid = ? AND revoked = 0').get('developer').n, 2);
    assert.throws(() => sqlite.exec("INSERT INTO api_keys (id,h,uid,revoked,admin) VALUES ('user-2','user-hash-2','member',0,0)"), /UNIQUE/);

    await t.test('TEDEM access is per account and can only be changed by a developer', async () => {
      const adminEmail = 'google@example.test';
      const env = { DB: binding, GLASSLY_ADMINS: adminEmail, GLASSLY_CONFIG_JSON: '{"upstreams":[]}' };
      const session = (email, token) => {
        const { id } = sqlite.prepare('SELECT id FROM users WHERE email = ?').get(email);
        sqlite.prepare('INSERT INTO sessions (h, uid, exp) VALUES (?, ?, ?)').run(createHash('sha256').update(token).digest('hex'), id, Date.now() + 60000);
        return token;
      };
      const adminToken = session(adminEmail, 'gly_tedem_developer');
      const memberToken = session(email, 'gly_tedem_member');
      const request = (path, token, method = 'GET', data) => worker.fetch(new Request('https://ai.glassly.biz' + path, {
        method, headers: token ? { authorization: 'Bearer ' + token } : {}, body: data === undefined ? undefined : JSON.stringify(data),
      }), env, {});
      const change = (token, data) => request('/admin/users/tedem', token, 'PUT', data);
      const status = token => request('/api/tedem/status', token);
      const me = async token => (await (await request('/auth/me', token)).json()).user.tedemAccess;
      assert.equal(await me(memberToken), false);
      assert.equal((await status()).status, 401);
      for (const [path, method] of [
        ['/api/tedem/status', 'GET'], ['/api/tedem/login', 'POST'], ['/api/tedem/logout', 'POST'],
        ['/api/tedem/homework', 'GET'], ['/api/tedem/homework/1', 'GET'], ['/api/hint', 'POST'],
      ]) {
        const denied = await request(path, memberToken, method);
        assert.equal(denied.status, 403, path);
        assert.equal((await denied.json()).error.type, 'tedem_access');
      }
      assert.equal((await change(memberToken, { email, enabled: true })).status, 403);
      assert.equal((await change(adminToken, { email, enabled: 'true' })).status, 400);
      assert.equal((await change(adminToken, { email: 'missing@example.test', enabled: true })).status, 404);
      const granted = await change(adminToken, { email: ' ' + email.toUpperCase() + ' ', enabled: true });
      assert.deepEqual(await granted.json(), { email, tedemAccess: true });
      assert.equal(await me(memberToken), true);
      assert.equal((await status(memberToken)).status, 200);
      assert.equal((await status(adminToken)).status, 403);
      assert.equal((await change(adminToken, { email, enabled: false })).status, 200);
      assert.equal(await me(memberToken), false);
      assert.equal((await status(memberToken)).status, 403);
    });
  } finally {
    sqlite.close();
  }
});
