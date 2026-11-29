// Acceptance cases from docs/SPEC.md F4/F5. Run: npm test
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { prng, hash, groups, checkerboardEncode, checkerboardDecode, padAdd, padSub, sanitize } from '../public/assets/404/cipher.js';
import { buildBroadcast, spellPath } from '../public/assets/404/broadcast.js';

describe('determinism', () => {
  it('same path -> same hash and prng', () => {
    assert.equal(hash('/ghost'), hash('/ghost'));
    assert.notEqual(hash('/ghost'), hash('/deep/lost/page'));
    const a = prng(42), b = prng(42);
    for (let i = 0; i < 10; i++) assert.equal(a(), b());
  });
  it('groups of 5, last padded', () => assert.deepEqual(groups('123456'), ['12345', '60000']));
});

describe('checkerboard', () => {
  for (const m of ['TO 7.215 · PAGE /GHOST NEVER WRITTEN', 'NEAREST SIGNAL /BLOG/2024/HELLO', 'K4', "IT'S OK, REALLY?!", ''])
    it(`round trip: "${m}"`, () => assert.equal(checkerboardDecode(checkerboardEncode(m)), m));
  it('every alphabet symbol round-trips', () => {
    const all = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789/.-:,\'?!·';
    assert.equal(checkerboardDecode(checkerboardEncode(all)), all);
  });
  it('unknown characters become ?', () => assert.equal(sanitize('a~b'), 'A?B'));
  it('trailing pad zeros decode to nothing harmful', () => {
    const d = checkerboardEncode('K4');
    assert.equal(checkerboardDecode(d + '0000').startsWith('K4'), true);
  });
});

describe('pad', () => {
  it('add/sub are inverse on 1000 random strings', () => {
    const r = prng(404);
    for (let n = 0; n < 1000; n++) {
      const len = 1 + Math.floor(r() * 60);
      const d = Array.from({ length: len }, () => Math.floor(r() * 10)).join('');
      const k = Array.from({ length: len }, () => Math.floor(r() * 10)).join('');
      assert.equal(padSub(padAdd(d, k), k), d);
    }
  });
});

describe('broadcast', () => {
  const match = { path: '/logbook', title: 'The Logbook', confident: true };
  it('decrypting the broadcast gives back the plaintext with the match', () => {
    const b = buildBroadcast('/logbok', match);
    const plain = checkerboardDecode(padSub(b.cipherGroups.join(''), b.pad));
    assert.ok(plain.startsWith(b.plaintext), plain);
    assert.ok(b.plaintext.includes('/LOGBOOK'));
  });
  it('one block per segment', () => {
    assert.equal(buildBroadcast('/ghost').blocks.length, 1);
    assert.equal(buildBroadcast('/deep/lost/page').blocks.length, 3);
  });
  it('same path, same broadcast; different path, different broadcast', () => {
    assert.deepEqual(buildBroadcast('/ghost'), buildBroadcast('/ghost'));
    assert.notEqual(buildBroadcast('/ghost').freq, buildBroadcast('/deep/lost/page').freq);
  });
  it('no confident match -> sends visitor home', () => {
    assert.ok(buildBroadcast('/ghost', null).plaintext.includes('GO HOME /'));
  });
  it('frequency stays in 7.000-7.999 and never 40.4', () => {
    for (const p of ['/a', '/b', '/ghost', '/x/y']) {
      const f = buildBroadcast(p).freq;
      assert.ok(f >= 7 && f < 8);
    }
  });
});

describe('spellPath', () => {
  it('reads the typo in the radio alphabet', () => assert.deepEqual(spellPath('/ghost'), ['STROKE', 'GOLF', 'HOTEL', 'OSCAR', 'SIERRA', 'TANGO']));
  it('digits use radio pronunciation', () => assert.deepEqual(spellPath('/9-3'), ['STROKE', 'NINER', 'DASH', 'TREE']));
  it('long paths are cut with an ellipsis', () => assert.equal(spellPath('/' + 'a'.repeat(40)).at(-1), '…'));
});
