// blaze C7: public/_headers and src/headers.js must say the same thing.
import { it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SECURITY_HEADERS } from '../src/headers.js';

it('_headers matches SECURITY_HEADERS', () => {
  const lines = readFileSync(new URL('../public/_headers', import.meta.url), 'utf8').split('\n').filter((l) => /^\s+\S+:/.test(l));
  const parsed = Object.fromEntries(lines.map((l) => { const i = l.indexOf(':'); return [l.slice(0, i).trim().toLowerCase(), l.slice(i + 1).trim()]; }));
  assert.deepEqual(parsed, SECURITY_HEADERS);
});
