// Guestbook limits shared by the browser (log.js, i18n.js) and the server (src/moderate.js), so the
// two can't drift. test/limits.test.js checks every language has exactly PRESET_COUNT presets.
export const PRESET_COUNT = 4;
export const SLOT_MAX = 40;
export const LANG_CODES = ['en', 'hi', 'es'];
