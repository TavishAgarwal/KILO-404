import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validateNote, safePath, isUnkind } from '../src/moderate.js';

describe('validateNote', () => {
  const ok = (b) => validateNote({ preset: 0, lang: 'en', ...b });
  it('accepts a preset with no slot', () => assert.equal(ok({}).ok, true));
  it('accepts kind short text', () => assert.equal(ok({ slot: 'the logbook' }).ok, true));
  it('rejects honeypot', () => assert.equal(ok({ website: 'x' }).ok, false));
  it('rejects bad preset', () => { for (const p of [-1, 4, 1.5, 'x']) assert.equal(validateNote({ preset: p }).ok, false); });
  it('rejects > 40 chars', () => assert.equal(ok({ slot: 'a'.repeat(41) }).ok, false));
  it('rejects links, emails, html, phone numbers', () => {
    for (const s of ['see http://x', 'www.spam', 'buy now dot.com', 'me@mail', '<b>hi</b>', 'call 9876543210']) assert.equal(ok({ slot: s }).ok, false, s);
  });
  it('rejects profanity incl. leetspeak and spacing', () => {
    for (const s of ['sh1t', 'f u c k', 'SHIIIT', 'puta']) assert.equal(ok({ slot: s }).ok, false, s);
  });
  it('does not flag normal words', () => { for (const s of ['scunthorpe', 'class act', 'assess', 'skill', 'hello listener', 'the logbook']) assert.equal(isUnkind(s), false, s); });
  it('unknown lang falls back to en', () => assert.equal(ok({ lang: 'fr' }).value.lang, 'en'));
});

describe('safePath', () => {
  it('keeps boring paths', () => assert.equal(safePath('/blog/2024/helo'), '/blog/2024/helo'));
  it('drops query strings', () => assert.equal(safePath('/x?token=abc'), '/x'));
  it('drops emails, long or odd paths', () => {
    for (const p of ['/me@mail.com', '/' + 'a'.repeat(45), '/%20x', '/a.b']) assert.equal(safePath(p), null, p);
  });
});

// blaze C1: adversarial fixture. Look-alike letters, invisible characters, fullwidth forms and the
// lost path (shown publicly in the log) must not smuggle abuse past the filter.
describe('moderation: adversarial', () => {
  const ok = (b) => validateNote({ preset: 0, lang: 'en', ...b });
  const ZW = '​';
  const slots = [
    'fuсk you',           // Cyrillic es
    'ѕhit',               // Cyrillic dze
    'bitсh',              // Cyrillic es
    'nаzi',               // Cyrillic a
    'pоrn',               // Cyrillic o
    'рussy',              // Cyrillic er
    'dіck',               // Ukrainian i
    'ρorn',               // Greek rho
    'cοck',               // Greek omicron
    'ｆｕｃｋ', // fullwidth
    `fu${ZW}ck`,               // zero-width space
    `sh‍it`,              // zero-width joiner
    `cu⁠nt`,              // word joiner
    `wh﻿ore`,             // BOM
    'f‮uck',              // bidi override
    'f.u.c.k',
    'ʂhit',                    // Latin s with hook
    '𝐟𝐮𝐜𝐤',                    // mathematical bold
  ];
  for (const s of slots) it(`rejects slot ${JSON.stringify(s)}`, () => assert.equal(ok({ slot: s }).ok, false));
  for (const p of ['/fuck-you', '/blog/shit', '/you_are_a_bitch', '/fu\u0441k']) {
    it(`never publishes unkind path ${p}`, () => assert.equal(ok({ path: p }).value.path, null));
  }
  it('a false-positive path still lets the note through (path dropped)', () => {
    const v = ok({ path: '/cocktails' });
    assert.equal(v.ok, true);
    assert.equal(v.value.path, null);
  });
  it('still accepts normal paths', () => assert.equal(ok({ path: '/blog/2024/helo' }).ok, true));
  it('still accepts accented and Hindi words', () => {
    for (const s of ['café', 'señal perdida', 'नमस्ते', 'mañana']) assert.equal(ok({ slot: s }).ok, true, s);
  });
});
