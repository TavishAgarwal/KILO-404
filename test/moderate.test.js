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
