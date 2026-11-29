// blaze C11: one definition of the guestbook limits, checked against every language's strings.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { PRESET_COUNT, LANG_CODES } from '../public/assets/404/limits.js';
import { LANGS, t, presetCount } from '../public/assets/404/i18n.js';

describe('shared limits', () => {
  it('languages match', () => assert.deepEqual(Object.keys(LANGS), LANG_CODES));
  it('every language has PRESET_COUNT presets', () => {
    for (const l of LANG_CODES) assert.equal(t(l, 'presets').length, PRESET_COUNT, l);
    assert.equal(presetCount, PRESET_COUNT);
  });
});
