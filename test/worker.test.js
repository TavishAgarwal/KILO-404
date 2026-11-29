// blaze C8/C9: POST /api/intercepts fails closed without the salt, and the rate limit is atomic.
// The fake D1 below models only what matters here: a UNIQUE(ip_hash, minute) index.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';
import { readNote } from '../src/moderate.js';

function fakeDB() {
  const rows = [];
  const tick = () => new Promise((r) => setTimeout(r, 0)); // let parallel requests interleave
  return {
    rows,
    prepare(sql) {
      return {
        bind(...a) {
          return {
            async first() { await tick(); return /^SELECT 1/.test(sql) && rows.some((r) => r.hash === a[0] && r.at > a[1]) ? { 1: 1 } : null; },
            async run() {
              await tick();
              const [path, preset, slot, lang, at, hash, minute] = a;
              if (/ON CONFLICT DO NOTHING/.test(sql) && rows.some((r) => r.hash === hash && r.minute === minute)) return { meta: { changes: 0 } };
              rows.push({ path, preset, slot, lang, at, hash, minute });
              return { meta: { changes: 1 } };
            },
          };
        },
      };
    },
  };
}
const post = (env, body = { preset: 0 }) => worker.fetch(new Request('https://k/api/intercepts', {
  method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.7' }, body: JSON.stringify(body),
}), env);

describe('worker POST', () => {
  it('fails closed (503) when IP_HASH_SALT is missing', async () => {
    const env = { DB: fakeDB() };
    assert.equal((await post(env)).status, 503);
    assert.equal(env.DB.rows.length, 0);
  });
  it('5 parallel posts from one IP: exactly 1 accepted', async () => {
    const env = { DB: fakeDB(), IP_HASH_SALT: 'test-salt' };
    const codes = (await Promise.all([1, 2, 3, 4, 5].map(() => post(env)))).map((r) => r.status).sort();
    assert.deepEqual(codes, [201, 429, 429, 429, 429]);
    assert.equal(env.DB.rows.length, 1);
  });
  it('stores an unkind path as null, never as text', async () => {
    const env = { DB: fakeDB(), IP_HASH_SALT: 'test-salt' };
    assert.equal((await post(env, { preset: 0, path: '/fuck-you' })).status, 201);
    assert.equal(env.DB.rows[0].path, null);
  });
});

describe('readNote', () => {
  it('415 / 413 / 400 / 422 / ok', () => {
    assert.equal(readNote('text/plain', '{}').status, 415);
    assert.equal(readNote('application/json', 'x'.repeat(2000)).status, 413);
    assert.equal(readNote('application/json', '{').status, 400);
    assert.equal(readNote('application/json', '{"preset":99}').status, 422);
    assert.equal(readNote('application/json', '{"preset":1}').value.preset, 1);
  });
});
