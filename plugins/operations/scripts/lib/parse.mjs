// Small readers for the formats lint-ops checks. They cover what such files normally contain, not the whole grammar.

export const unquote = (s) => s.trim().replace(/^(["'])(.*)\1$/s, '$2');

/** Indentation tree of a YAML file: [{ key, value, line, items }]. List items have key '-'. Flow values stay text. */
export function yaml(text) {
  const root = { key: '', value: '', line: 0, indent: -1, items: [] };
  const stack = [root];
  const anchors = new Map();
  const lines = text.replace(/\r/g, '').split('\n');
  const add = (indent, key, value, line) => {
    while (stack.at(-1).indent >= indent) stack.pop();
    const node = { key, value, line, indent, items: [] };
    const anchor = value.match(/^&([\w.-]+)\s*/);
    if (anchor) { anchors.set(anchor[1], node); node.value = value.slice(anchor[0].length); }
    stack.at(-1).items.push(node);
    stack.push(node);
    return node;
  };
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    if (!raw.trim() || /^\s*#/.test(raw) || /^(---|\.\.\.)\s*$/.test(raw)) continue;
    let indent = raw.search(/\S/);
    let rest = raw.slice(indent);
    while (/^-(\s|$)/.test(rest)) {
      const skip = rest.match(/^-\s*/)[0].length;
      const inner = rest.slice(skip);
      const isMap = /^(?:"[^"]*"|'[^']*'|[^\s"'#{[&*!|>][^:#]*?)\s*:(\s|$)/.test(inner) || /^-(\s|$)/.test(inner);
      const node = add(indent, '-', isMap ? '' : clean(inner), i + 1);
      if (!isMap) { rest = ''; i = block(node, lines, i, indent); break; }
      indent += skip;
      rest = inner;
    }
    const m = rest.match(/^("[^"]*"|'[^']*'|[^\s"'#][^:#]*?|<<)\s*:(?:\s+(.*))?$/);
    if (!m) continue;
    const node = add(indent, unquote(m[1]), clean(m[2] ?? ''), i + 1);
    i = block(node, lines, i, indent);
  }
  merge(root, anchors, 0);
  return root;
}
const clean = (v) => (/^["'].*["']$/.test(v.trim()) ? v.trim() : v.replace(/(^|\s)#.*$/, '').trim());
/** Fills node.items from a flow value: [a, {b: c}] or {a: b}. Joins following lines until the brackets match. */
function flow(node, lines, i) {
  const depth = (t) => { const bare = t.replace(/"[^"]*"|'[^']*'/g, ''); return (bare.match(/[[{]/g)?.length ?? 0) - (bare.match(/[\]}]/g)?.length ?? 0); };
  let v = node.value;
  while (depth(v) > 0 && i + 1 < lines.length) v += ` ${clean(lines[++i])}`;
  node.value = v;
  const tokens = v.match(/"[^"]*"|'[^']*'|[[\]{},]|:(?=\s|$)|(?:[^[\]{},:"']|:(?!\s|$))+/g)?.map((t) => t.trim()).filter(Boolean) ?? [];
  let k = 0;
  const read = (into, level) => {
    const open = tokens[k++];
    while (k < tokens.length && !/^[\]}]$/.test(tokens[k])) {
      if (tokens[k] === ',') { k++; continue; }
      const c = { key: '-', value: '', line: node.line, indent: node.indent + level, items: [] };
      if (open === '{') { c.key = unquote(tokens[k++]); if (tokens[k] === ':') k++; }
      if (/^[[{]$/.test(tokens[k] ?? '') && level < 20) read(c, level + 1);
      else if (tokens[k] && !/^[\]},]$/.test(tokens[k])) c.value = tokens[k++];
      else if (open === '[') k++;
      into.items.push(c);
    }
    k++;
  };
  read(node, 1);
  return i;
}
function block(node, lines, i, indent) {
  if (/^(?:\[|\{(?!\{))/.test(node.value)) return flow(node, lines, i);
  if (!/^(?:![\w!]+\s*)?[|>][+-]?\d*$/.test(node.value)) return i;
  const body = [];
  let j = i + 1;
  for (; j < lines.length; j++) {
    if (lines[j].trim() && lines[j].search(/\S/) <= indent) break;
    body.push(lines[j]);
  }
  node.value = body.join('\n');
  node.blockStart = i + 2;
  return j - 1;
}
function merge(node, anchors, depth) {
  if (depth > 50) return;
  for (const m of node.items.filter((c) => c.key === '<<')) {
    for (const name of m.value.match(/\*([\w.-]+)/g) ?? []) {
      for (const child of anchors.get(name.slice(1))?.items ?? []) if (!node.items.some((c) => c.key === child.key)) node.items.push(child);
    }
  }
  for (const c of node.items) {
    const alias = c.value.match(/^\*([\w.-]+)$/);
    if (alias && anchors.has(alias[1])) c.items = anchors.get(alias[1]).items;
    else merge(c, anchors, depth + 1);
  }
}
export const child = (node, ...path) => path.reduce((n, k) => n?.items.find((c) => c.key === k), node);
export const text = (node) => (node ? unquote(node.value) : '');
/** Values of a list written as "- a" lines or as [a, b]. */
export const list = (node) => {
  if (!node) return [];
  if (node.items.length) return node.items.filter((c) => c.key === '-').map((c) => text(c));
  return node.value && !/^[[{]/.test(node.value) ? [text(node)] : [];
};

/** Nginx: [{ name, args, line, items }]; throws with .line when braces or quotes do not match. */
export function nginx(source) {
  const src = source.replace(/\r/g, '');
  const root = { name: '', args: [], line: 0, items: [], parent: null };
  let node = root, words = [], line = 1, start = 1;
  const fail = (message) => { throw Object.assign(new Error(message), { line }); };
  for (let i = 0; i < src.length;) {
    const c = src[i];
    if (c === '\n') { line++; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (c === '#') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (!words.length) start = line;
    if (c === ';') { if (words.length) node.items.push({ name: words[0], args: words.slice(1), line: start, items: [], parent: node }); words = []; i++; continue; }
    if (c === '{') {
      const b = { name: words[0] ?? '', args: words.slice(1), line: start, items: [], parent: node, block: true };
      if (/_by_lua_block$/.test(b.name)) { // code, not directives
        let depth = 1; i++;
        while (i < src.length && depth) { if (src[i] === '{') depth++; if (src[i] === '}') depth--; if (src[i] === '\n') line++; i++; }
        words = []; continue;
      }
      node.items.push(b); node = b; words = []; i++; continue;
    }
    if (c === '}') {
      if (words.length) fail(`"${words[0]}" has no semicolon before the closing brace`);
      if (!node.parent) fail('closing brace without an opening one');
      node = node.parent; i++; continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < src.length && src[j] !== c) { if (src[j] === '\\') j++; if (src[j] === '\n') line++; j++; }
      if (j >= src.length) fail('quote that never closes');
      words.push(src.slice(i + 1, j)); i = j + 1; continue;
    }
    let j = i; // as in Nginx: a brace ends a word unless it belongs to ${name}
    while (j < src.length && !/[\s;]/.test(src[j]) && !(src[j] === '{' && src[j - 1] !== '$')) j++;
    words.push(src.slice(i, j)); i = j;
  }
  if (node !== root) fail(`block "${node.name}" is never closed`);
  if (words.length) fail(`"${words[0]}" has no semicolon`);
  return root;
}

/** systemd unit: [{ section, key, value, line }]. */
export function unit(source) {
  const out = [];
  let section = '';
  const lines = source.replace(/\r/g, '').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const at = i + 1;
    let l = lines[i].trim();
    if (!l || /^[#;]/.test(l)) continue;
    const s = l.match(/^\[(.+)\]$/);
    if (s) { section = s[1]; continue; }
    while (l.endsWith('\\') && i + 1 < lines.length) l = `${l.slice(0, -1)} ${lines[++i].trim()}`;
    const eq = l.indexOf('=');
    if (eq > 0) out.push({ section, key: l.slice(0, eq).trim(), value: l.slice(eq + 1).trim(), line: at });
  }
  return out;
}
/** "1min 30s", "500ms", "90" in seconds; Infinity for infinity; NaN when unknown. */
export function seconds(v) {
  if (/^infinity$/i.test(v)) return Infinity;
  const U = { us: 1e-6, ms: 1e-3, s: 1, sec: 1, second: 1, seconds: 1, m: 60, min: 60, minute: 60, minutes: 60, h: 3600, hr: 3600, hour: 3600, hours: 3600, d: 86400, day: 86400, days: 86400 };
  let total = 0, rest = v.trim();
  if (!rest) return NaN;
  while (rest) {
    const m = rest.match(/^(\d+(?:\.\d+)?)\s*([a-z]*)\s*/i);
    if (!m || (m[2] && !(m[2] in U))) return NaN;
    total += +m[1] * (U[m[2]] ?? 1);
    rest = rest.slice(m[0].length);
  }
  return total;
}
