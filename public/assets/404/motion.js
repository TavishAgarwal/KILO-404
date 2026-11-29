// One place to ask "may we animate?". Reduced-motion users get instant, static versions of everything.
const mq = matchMedia('(prefers-reduced-motion: reduce)');
export const reduced = () => mq.matches;
export const wait = (ms) => (reduced() ? Promise.resolve() : new Promise((r) => setTimeout(r, ms)));
