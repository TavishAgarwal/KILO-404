// Acceptance cases from docs/SPEC.md F3. Run: npm test (node:test, no dependencies).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { normalizePath, bestMatches, distance } from '../public/assets/404/matcher.js';
import { readFileSync } from 'node:fs';

const SITEMAP = JSON.parse(readFileSync(new URL('../public/assets/sitemap.json', import.meta.url)));

describe('normalizePath', () => {
  for (const [raw, want] of [
    ['/SCHEDULE.html', '/schedule'],
    ['/logbook/', '/logbook'],
    ['/the_operator', '/the-operator'],
    ['/x?token=abc#y', '/x'],
    ['/', '/'],
    ['//double//slash/', '/double/slash'],
    ['/%E0%A4%A', '/%e0%a4%a'], // malformed escape must not throw
  ]) it(`${raw} -> ${want}`, () => assert.equal(normalizePath(raw), want));
});

describe('distance', () => {
  it('identical is 0', () => assert.equal(distance('logbook', 'logbook'), 0));
  it('adjacent key is cheaper than a far key', () => assert.ok(distance('logbook', 'logbiok') < distance('logbook', 'logbzok')));
  it('transposition is cheap', () => assert.equal(distance('lgobook', 'logbook'), 0.5));
});

describe('bestMatches', () => {
  for (const [typo, want] of [
    ['/logbok', '/logbook'],
    ['/schedule', '/schedule'],
    ['/shcedule', '/schedule'],
    ['/freqencies', '/frequencies'],
    ['/operater', '/operator'],
    ['/blog/2024/helo', '/blog/2024/hello'],
    ['/lgobook', '/logbook'],
    ['/LOGBOOK.html', '/logbook'],
    ['/frequency', '/frequencies'],
  ]) it(`${typo} -> ${want} (confident)`, () => {
    const [top] = bestMatches(normalizePath(typo), SITEMAP);
    assert.equal(top?.path, want);
    assert.equal(top?.confident, true, `score ${top?.score}`);
  });

  it('garbage is never a confident answer', () => {
    for (const g of ['/zzqx', '/deep/lost/page', '/ghost', '/a/b/c/d/e', '/wp-admin', '/x']) {
      const [top] = bestMatches(normalizePath(g), SITEMAP);
      assert.equal(top?.confident ?? false, false, `${g} -> ${top?.path} ${top?.score}`);
    }
  });

  it('returns at most 3, best first, never Home', () => {
    const r = bestMatches('/log', SITEMAP);
    assert.ok(r.length <= 3);
    for (let i = 1; i < r.length; i++) assert.ok(r[i - 1].score >= r[i].score);
    assert.ok(r.every((x) => x.path !== '/'));
  });

  it('empty sitemap is safe', () => assert.deepEqual(bestMatches('/x', []), []));
});
