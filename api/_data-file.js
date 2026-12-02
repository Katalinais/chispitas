// Read and patch js/data.js without touching its comments or formatting.
//
// data.js is a list of `const NAME = <literal>;` where literals are plain objects,
// arrays, double-quoted strings, numbers and booleans. This tiny parser records the
// exact source span of every string value together with its path
// (e.g. ["SONGS", 0, "why"]), so edits can be spliced back in place.

const IDENT = /[A-Za-z_$][\w$]*/y;
const NUMBER = /-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/iy;

export function parseStrings(src) {
  let i = 0;
  const out = [];

  const fail = (msg) => { throw new Error(`data.js parse error at ${i}: ${msg}`); };
  function skip() {
    for (;;) {
      if (/\s/.test(src[i])) i++;
      else if (src.startsWith("//", i)) { const n = src.indexOf("\n", i); i = n < 0 ? src.length : n + 1; }
      else if (src.startsWith("/*", i)) { const n = src.indexOf("*/", i + 2); if (n < 0) fail("unclosed comment"); i = n + 2; }
      else return;
    }
  }
  function word(re) { re.lastIndex = i; const m = re.exec(src); if (!m) return null; i = re.lastIndex; return m[0]; }
  function string() {
    const start = i++;
    while (i < src.length && src[i] !== '"') i += src[i] === "\\" ? 2 : 1;
    if (src[i] !== '"') fail("unclosed string");
    i++;
    return { start, end: i, value: JSON.parse(src.slice(start, i)) };
  }
  function value(path) {
    skip();
    const ch = src[i];
    if (ch === '"') { const s = string(); out.push({ path, ...s }); return; }
    if (ch === "{") {
      i++;
      for (;;) {
        skip();
        if (src[i] === "}") { i++; return; }
        const key = src[i] === '"' ? string().value : word(IDENT);
        if (key == null) fail("expected key");
        skip(); if (src[i++] !== ":") fail("expected ':'");
        value([...path, key]);
        skip(); if (src[i] === ",") i++;
      }
    }
    if (ch === "[") {
      i++;
      for (let k = 0; ; k++) {
        skip();
        if (src[i] === "]") { i++; return; }
        value([...path, k]);
        skip(); if (src[i] === ",") i++;
      }
    }
    if (word(NUMBER) != null) return;
    if (word(/true|false|null/y) != null) return;
    fail(`unexpected ${JSON.stringify(src.slice(i, i + 12))}`);
  }

  for (;;) {
    skip();
    if (i >= src.length) break;
    if (word(/const\b/y) == null) fail("expected const");
    skip();
    const name = word(IDENT);
    skip(); if (src[i++] !== "=") fail("expected '='");
    value([name]);
    skip(); if (src[i] === ";") i++;
  }
  return out;
}

const key = (path) => JSON.stringify(path);

// changes: [{ path, value }] — only paths that already hold a string can be edited
export function patchStrings(src, changes) {
  const spans = new Map(parseStrings(src).map((s) => [key(s.path), s]));
  const edits = changes.map((c) => {
    const s = spans.get(key(c.path));
    if (!s) throw new Error(`unknown field ${c.path.join(".")}`);
    if (typeof c.value !== "string") throw new Error(`value for ${c.path.join(".")} must be text`);
    return { ...s, text: JSON.stringify(c.value) };
  });
  edits.sort((a, b) => b.start - a.start);
  let outSrc = src;
  for (const e of edits) outSrc = outSrc.slice(0, e.start) + e.text + outSrc.slice(e.end);
  parseStrings(outSrc); // sanity check: the result must still parse
  return outSrc;
}
