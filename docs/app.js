import { ABOUT, FAILURES, GROUPS, STAGES, STARTS } from './content.js';
import { CATALOG } from './catalog.js';

const REPO = 'https://github.com/AbdallahSay/engineering-plugins';
const $ = (id) => document.getElementById(id);
// Builds elements without HTML strings, so text can never become markup.
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k in node && k !== 'list' ? (node[k] = v) : node.setAttribute(k, v);
  node.append(...children.flat().filter((c) => c !== null && c !== undefined));
  return node;
}
const list = (items) => el('ul', {}, items.map((x) => el('li', {}, x)));
const link = (name) => el('a', { href: `plugins.html#${name}` }, el('code', { textContent: name }));
const names = (all) => el('div', { className: 'names' }, all.map(link));

function copyBox(text, code) {
  const button = el('button', { type: 'button', className: 'copy', textContent: 'نسخ' });
  button.setAttribute('aria-label', `نسخ: ${text}`);
  button.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(text); button.textContent = 'اتنسخ'; } catch { button.textContent = 'انسخه يدوي'; }
    setTimeout(() => { button.textContent = 'نسخ'; }, 2000);
  });
  return el('div', { className: 'say' }, code ? el('code', { textContent: text }) : el('span', { textContent: text }), button);
}

function route(host, onPick) {
  const buttons = STAGES.map((s, n) => {
    const b = el(onPick ? 'button' : 'div', { className: 'stop' }, el('span', { className: 'dot', textContent: String(n) }), el('span', { className: 'label', textContent: s.name }), el('span', { className: 'state', hidden: true }));
    if (onPick) { b.type = 'button'; b.addEventListener('click', () => onPick(n)); }
    return b;
  });
  host.append(...buttons.map((b) => el('li', {}, b)));
  return buttons;
}
const press = (all, chosen) => all.forEach((b, i) => b.setAttribute('aria-pressed', String(i === chosen)));

function journey() {
  const buttons = route($('route'), (n) => {
    show(n);
    history.replaceState(null, '', `#stage-${n}`);
    if (matchMedia('(max-width: 56rem)').matches) $('detail').scrollIntoView({ block: 'start' });
  });
  function show(n) {
    const s = STAGES[n];
    press(buttons, n);
    $('detail').replaceChildren(
      el('div', {}, el('div', {}, el('h2', { textContent: s.name }), el('p', { textContent: s.result })), el('div', {}, el('h3', { textContent: 'الـ plugins' }), names(s.plugins)),
        el('p', { textContent: s.you ? 'المرحلة دي محتاجة موافقتك قبل ما نعدّي.' : 'بتعدّي بالدليل، من غير ما توقفك.' })),
      el('div', {}, el('h3', { textContent: 'مانعديش غير لما' }), list(s.gate)));
  }
  const from = /^#stage-([0-7])$/.exec(location.hash);
  show(from ? Number(from[1]) : 0);

  const line = route($('failure-route'), null);
  const choices = FAILURES.map((f, i) => el('button', { type: 'button', className: 'choice', textContent: f.title, onclick: () => fail(i) }));
  $('failures').append(...choices);
  function fail(i) {
    const f = FAILURES[i];
    press(choices, i);
    line.forEach((b, n) => {
      const state = n === f.cause ? 'cause' : n === f.at ? 'fail' : f.recheck.includes(n) ? 'recheck' : n < f.at ? 'pass' : '';
      b.dataset.state = state;
      const label = b.querySelector('.state');
      label.hidden = !state;
      label.textContent = { cause: 'نرجع هنا', fail: 'ظهرت هنا', recheck: 'نعيد فحصها', pass: 'سليمة' }[state] ?? '';
    });
    $('failure').replaceChildren(el('h3', { textContent: `السبب في مرحلة ${STAGES[f.cause].name}` }), el('p', { textContent: f.why }), el('p', { textContent: f.fix }));
  }
  fail(0);

  const starts = STARTS.map((s, i) => el('button', { type: 'button', className: 'choice', textContent: s.label, onclick: () => start(i) }));
  $('starts').append(...starts);
  function start(i) {
    const s = STARTS[i];
    press(starts, i);
    $('start').replaceChildren(el('h3', { textContent: s.stage === null ? 'المرحلة تتحدد من الدليل' : `هتبدأ من مرحلة ${STAGES[s.stage].name}` }), el('p', { textContent: s.note ?? STAGES[s.stage].result }), el('p', { textContent: 'اكتب لـ Claude:' }), copyBox(s.say));
  }
  start(0);
}

function plugins() {
  const items = [];
  const groups = GROUPS.map((g) => {
    const rows = g.plugins.filter((n) => CATALOG[n]).map((name) => {
      const p = CATALOG[name];
      const body = el('div', { className: 'body' }, copyBox(`/plugin install ${name}@engineering-plugins`, true),
        el('div', {}, el('h3', { textContent: 'المهارات' }), el('div', { className: 'names' }, p.skills.map((s) => el('a', { href: `${REPO}/blob/main/plugins/${name}/skills/${s}/SKILL.md` }, el('code', { textContent: s }))))),
        p.scripts.length ? el('div', {}, el('h3', { textContent: 'أدوات الفحص' }), el('div', { className: 'names' }, p.scripts.map((s) => el('a', { href: `${REPO}/blob/main/plugins/${name}/scripts/${s}` }, el('code', { textContent: s }))))) : null,
        p.from.length ? el('div', {}, el('h3', { textContent: 'يستلم من' }), names(p.from)) : null,
        p.to.length ? el('div', {}, el('h3', { textContent: 'يسلّم لـ' }), names(p.to)) : null,
        p.mcp.length ? el('div', {}, el('h3', { textContent: 'MCP servers بتشتغل معاه' }), el('p', {}, el('code', { textContent: p.mcp.join(', ') }))) : null,
        el('p', {}, el('a', { href: `${REPO}/blob/main/plugins/${name}/${p.arabic ? 'README.ar.md' : 'README.md'}` }, `تعليمات وشروط ${name}`)));
      const row = el('details', { className: 'item', id: name }, el('summary', {}, el('code', { textContent: name }), el('span', { textContent: ABOUT[name] })), body);
      row.addEventListener('toggle', () => { if (row.open) history.replaceState(null, '', `#${name}`); });
      items.push({ row, words: `${name} ${ABOUT[name]} ${p.skills.join(' ')}`.toLowerCase() });
      return row;
    });
    return el('section', { className: 'group', style: 'padding:0' }, el('h2', { textContent: g.name }), el('div', {}, rows));
  });
  $('catalog').replaceChildren(...groups);
  $('search').addEventListener('input', (e) => {
    const words = e.target.value.trim().toLowerCase().split(/\s+/);
    let found = 0;
    for (const i of items) { i.row.hidden = !words.every((w) => i.words.includes(w)); if (!i.row.hidden) found++; }
    for (const g of groups) g.hidden = !g.querySelector('.item:not([hidden])');
    $('none').hidden = found > 0;
  });
  const open = () => { const row = items.find((i) => `#${i.row.id}` === location.hash)?.row; if (row) { row.open = true; row.scrollIntoView(); } };
  addEventListener('hashchange', open);
  open();
}

document.querySelectorAll('[data-copy]').forEach((n) => n.replaceWith(copyBox(n.dataset.copy, n.dataset.kind !== 'text')));
if ($('route')) journey();
if ($('catalog')) plugins();
