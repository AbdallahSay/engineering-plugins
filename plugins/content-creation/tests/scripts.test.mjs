import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { check as captions } from '../scripts/check-captions.mjs';
import { checkRow, dimensions, parseRights } from '../scripts/check-media.mjs';
import { checkBatch, checkPiece, compareVersions, parse, parseClaimIds } from '../scripts/check-text.mjs';
import { findBrowser, onPath, parseSafe, parseSize } from '../scripts/render.mjs';
import { parseKeep, plan, readLoudness, toAss, toSeconds } from '../scripts/video.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'cc test '));
after(() => rmSync(dir, { recursive: true, force: true }));
const run = (s, ...a) => { const r = spawnSync(process.execPath, [join(root, 'scripts', s), ...a], { encoding: 'utf8' }); return { code: r.status, out: r.stdout, err: r.stderr }; };
const file = (n, s) => { const p = join(dir, n); writeFileSync(p, s); return p; };
const ids = (text, meta = 'language: english', o) => checkPiece(parse(`## p\n${meta}\n\n${text}\n`)[0], o).map(l => l[0]);
const has = (id, text, meta, o) => assert.ok(ids(text, meta, o).includes(id), `${id} expected: ${text} → ${ids(text, meta, o)}`);
const not = (id, text, meta, o) => assert.ok(!ids(text, meta, o).includes(id), `${id} not expected: ${text}`);
const EG = 'language: egyptian', GU = 'language: gulf', MS = 'language: msa', PAGE = 'type: page\nlanguage: english';

test('CC-02 worn openings', () => {
  has('CC-02', "In today's fast-paced world, menus matter."); has('CC-02', 'هل تعلم أن الصور مهمة؟', MS);
  not('CC-02', 'The new price is on the wall.'); not('CC-02', 'السعر زاد النهارده.', EG);
});
test('CC-03 overfull slide', () => {
  has('CC-03', `### slide 1\n${'word '.repeat(40)}`); not('CC-03', '### slide 1\nOne short line.');
});
test('CC-06 quotes and CC-25 numbers, absolutes', () => {
  has('CC-06', 'She said: "this menu changed my whole business".'); not('CC-06', 'Guests ask: "Can I change the price myself?"'); not('CC-06', 'She said: "this menu changed my whole business". [C1]');
  has('CC-25', 'Restaurants save 30% with it.'); has('CC-25', 'بـ ١٢٠ جنيه بس.', EG); has('CC-25', 'The best menu in town.');
  has('CC-25', 'خمسميت عميل جربوا الأكل.', EG); has('CC-25', 'Five hundred customers tried it.'); not('CC-25', 'خمسميت عميل جربوا الأكل. [C1]', EG); not('CC-25', 'كل عميل بيجرب الأول.', EG);
  has('CC-25', 'المنيو الأول في مصر.', EG);
  not('CC-25', 'الفرن بيولع الساعة 11.', EG); has('CC-25', 'عندنا 11 فرع.', EG);
  not('CC-25', 'Restaurants save 30% with it. [C2]'); not('CC-25', 'Open the menu and look.'); not('CC-25', 'Open since 2019, call at 9:30.');
  not('CC-25', 'It costs 120 EGP.', 'language: english\nclaims: C1');
  has('CC-25', 'It works. [C9]', undefined, { claims: new Set(['C1']) }); not('CC-25', 'It works. [C1]', undefined, { claims: new Set(['C1']) });
});
test('CC-09, CC-11, CC-12, CC-13 machine voice', () => {
  has('CC-09', 'A seamless game changer.'); has('CC-09', 'تجربة فريدة لضيوفك.', MS); not('CC-09', 'Mark the dish as sold out.');
  has('CC-11', "It's not just a menu, it's an experience."); not('CC-11', 'The menu opens in one tap.');
  has('CC-11', 'Fast, simple, and reliable. It is clean, clear, and calm.'); not('CC-11', 'We sell bread, milk, and eggs.');
  has('CC-12', 'New menu 🚀🔥✨'); not('CC-12', 'Open till late 🌙');
  has('CC-13', 'مش هتصدق اللي حصل', EG); has('CC-13', 'Wow!!'); not('CC-13', 'We open at nine!');
});
test('CC-14 several actions, CC-15 leftovers', () => {
  has('CC-14', 'New menu. Call us, follow us and share this.'); has('CC-14', 'المنيو نزل. احجز وكلمنا وتابعنا.', EG); not('CC-14', 'New menu. Call us.');
  has('CC-15', 'Hello {name}, welcome.'); has('CC-15', 'Price: [insert price]'); not('CC-15', 'Hello, welcome.');
});
test('CC-18 to CC-20 Arabic register', () => {
  has('CC-18', 'عايز تعدّل السعر؟ سوف يمكنك فعل ذلك الآن.', EG); not('CC-18', 'عايز تعدّل السعر؟ افتح الموبايل وعدّله.', EG);
  const eg = 'الكيك بيتخبز الصبح وبيوصل لحد باب البيت، اختار الطعم وقول لنا الميعاد، والباقي علينا من أول العلبة لحد الشمع والكارت الصغير فوقها';
  not('CC-18', eg, EG); has('CC-18', 'نقوم بخبز الكيك في الصباح ويصل إلى باب المنزل، اختر الطعم وأخبرنا بالموعد، والباقي علينا من العلبة إلى الشمع والبطاقة الصغيرة فوقها تمامًا كما طلبت', EG);
  has('CC-19', 'مش محتاج تطبع، الحين تقدر تعدّل.', EG); has('CC-19', 'السعر متاح دلوقتي للجميع.', MS); not('CC-19', 'السعر الجديد متاح للجميع.', MS);
  not('CC-19', 'تغيّر السعر؟ تبي تعدّله الحين؟', GU); has('CC-18', 'تبي تعدّل السعر؟ سوف نساعدك.', GU);
  has('CC-20', 'خذ مطعمك إلى المستوى التالي.', MS); has('CC-20', 'لا تتردد في التواصل.', MS); not('CC-20', 'خذ القائمة معك.', MS);
});
test('CC-21, CC-22 digits and letters, CC-51 missing language', () => {
  has('CC-21', 'عندنا ١٢ صنف و 15 طبق.', EG); not('CC-21', 'عندنا ١٢ صنف و ١٥ طبق. [C1]', EG); not('CC-21', 'عندنا ١٢ صنف. https://example.com/15', EG);
  has('CC-22', 'ﺍﻟﺴﻌﺮ اتغيّر', EG); has('CC-22', 'ا ل س ع ر', EG); not('CC-22', 'السعر اتغيّر', EG);
  has('CC-51', 'السعر اتغيّر', 'platform: reel'); not('CC-51', 'السعر اتغيّر', EG);
});
test('CC-34 and CC-40 spoken text', () => {
  const s = `${EG}\ntype: script\nseconds: 5`;
  has('CC-34', `### voice\n${'كلمة '.repeat(20)}`, s); not('CC-34', '### voice\nالسعر اتغيّر النهارده.', s);
  has('CC-40', '### voice\nبقى 120 جنيه.', s); not('CC-40', '### voice\nبقى مية وعشرين جنيه. [C1]', s);
  not('CC-34', `### voice\n${'كلمة '.repeat(9)}\n### shots\n${'shot '.repeat(80)}`, s);
});
const batch = t => checkBatch(parse(t)).map(l => l[0]);
const LONG = 'Mark the dish as finished on your phone and the next guest who opens the menu sees it at once.';
test('CC-10 and CC-16 across a batch', () => {
  assert.ok(batch('## a\nThe new menu is here.\n## b\nThe new price is here.\n').includes('CC-10'));
  assert.ok(batch(`## a\nHello. ${LONG}\n## b\nGood evening. ${LONG}\n`).includes('CC-16'));
  assert.deepEqual(batch(`## a\n${LONG}\n## b\nPaper menus never need charging, so keep a few beside the till.\n`), []);
});
test('CC-52 page phrases that fit every company', () => {
  has('CC-09', 'Your trusted partner in repairs.', PAGE); has('CC-09', 'نوفر حلولاً متكاملة لصيانة المكيفات.', 'type: page\nlanguage: msa'); has('CC-02', 'في عالم يتسارع فيه إيقاع الحياة، نصلح.', 'type: page\nlanguage: msa'); has('CC-09', 'نقدم لكم أشهى الأطباق.', 'type: page\nlanguage: msa'); not('CC-09', 'الفراخ متبّلة من بالليل.', `type: page\n${EG}`);
});
test('CC-53 even paragraphs and closing summary', () => {
  const para = n => Array.from({ length: n }, (_, i) => `w${i}`).join(' ') + '.';
  has('CC-53', [para(30), para(31), para(29), para(30)].join('\n\n'), PAGE); not('CC-53', [para(18), para(60), para(29), para(40)].join('\n\n'), PAGE);
  has('CC-53', 'One.\n\nTwo is here.\n\nIn conclusion, we are good.', PAGE); has('CC-53', 'أول.\n\nتاني.\n\nفي الختام، شكراً.', PAGE); not('CC-53', 'One.\n\nTwo is here.\n\nBring the old key.', PAGE);
  not('CC-53', [para(30), para(31), para(29), para(30)].join('\n\n'));
});
test('CC-54 same sentence and same page with another town', () => {
  const page = (n, t) => `## ${n}\ntype: page\n\n${t}\n`;
  assert.ok(batch(page('a', `First. ${LONG}`) + page('b', `Second. ${LONG}`)).includes('CC-54'));
  const town = x => `Looking for air conditioner repair in ${x}? The team in ${x} repairs split units, cleans filters, checks gas pressure, replaces capacitors and writes down the price before starting. Call the number above.`;
  assert.ok(batch(page('a', town('Maadi')) + page('b', town('Dokki'))).filter(x => x === 'CC-54').length);
  assert.ok(!batch(page('a', `First. ${LONG}`) + page('b', 'Paper menus never need charging, so keep a few beside the till for guests.')).includes('CC-54'));
  assert.ok(!batch(`## a\nFirst. ${LONG}\n## b\nSecond. ${LONG}\n`).includes('CC-54'));
});
test('CC-55 repeated search phrase, CC-56 empty headings, CC-57 about us', () => {
  has('CC-55', 'AC repair is easy. Our AC repair is fast. Choose AC repair today. Good AC repair here.', PAGE); not('CC-55', 'AC repair at home. The technician calls first. Inspection is deducted. Bring nothing.', PAGE);
  has('CC-56', '#### Why choose us\nText here.', PAGE); has('CC-56', '#### مميزاتنا\nكلام.', PAGE); not('CC-56', '#### You see the old part first\nText here.', PAGE);
  has('CC-57', 'We offer repairs. We care. Our team is here. Phones too. We strive.', PAGE); not('CC-57', 'Bring the phone. You see the part. Then you pay. We call you. Done by six.', PAGE);
});
test('CC-17 facts lost by an edit', () => {
  const d = (a, b) => compareVersions(parse(`## p\n${a}`), parse(`## p\n${b}`)).map(l => l[0]);
  assert.deepEqual(d('From 200 a month. [C1]', 'From 250 a month.'), ['CC-17', 'CC-17']);
  assert.deepEqual(d('بـ ٢٠٠ جنيه في الشهر.', '200 جنيه.'), []);
  assert.equal(compareVersions(parse('## a\nx'), parse('## b\nx')).length, 1);
});
test('head of the file, comments and marketing fields are not text', () => {
  const [p] = parse('lang: ar-EG\n\n## W1\nhours: 1.5\nasset: a.jpg; alt=علبة\n\nالسعر زاد. <!-- 99% -->\n');
  assert.equal(p.text, 'السعر زاد.'); assert.equal(p.meta.language, 'ar-eg');
  assert.equal(parse('## a\n\nprice: 20 EGP\n')[0].text, 'price: 20 EGP');
  assert.deepEqual([...parseClaimIds('| id | x |\n|---|---|\n| C1 | a |\n')], ['C1']);
});

const srt = (...c) => c.map(([a, b, t], i) => `${i + 1}\n${a} --> ${b}\n${t}\n`).join('\n');
const cap = (s, o) => captions(s, o).leads.map(l => l[0]);
test('captions: good file is quiet, SRT and VTT', () => {
  const g = srt(['00:00:00,000', '00:00:02,500', 'السعر اتغيّر النهارده.'], ['00:00:02,500', '00:00:05,000', 'عدّله من الموبايل.']);
  assert.deepEqual(cap(g, { length: 5, script: 'السعر اتغير النهارده. عدله من الموبايل' }), []);
  assert.deepEqual(cap(`WEBVTT\n\n${g.replaceAll(',000', '.000').replaceAll(',500', '.500')}`), []);
  assert.deepEqual(cap(g.replaceAll('\n', '\r\n')), []);
});
test('CC-36 captions: times, speed, lines', () => {
  for (const c of [['00:00:02,000', '00:00:01,000', 'x'], ['00:00:00,000', '00:00:00,300', 'x'], ['00:00:00,000', '00:00:09,000', 'x'], ['00:00:00,000', '00:00:01,000', 'a very long line for one second'], ['00:00:00,000', '00:00:06,000', 'a\nb\nc'], ['00:00:00,000', '00:00:06,000', 'x'.repeat(43)]]) assert.ok(cap(srt(c)).includes('CC-36'), c.join(' '));
  assert.ok(cap(srt(['00:00:00,000', '00:00:03,000', 'one'], ['00:00:02,000', '00:00:04,000', 'two'])).includes('CC-36'));
  assert.ok(cap('').includes('CC-36')); assert.ok(cap('1\n00:00:01 --> 00:00:02\nx\n').includes('CC-36'));
});
test('CC-22, CC-24, CC-35 captions: letters, direction, script', () => {
  const one = t => srt(['00:00:00,000', '00:00:03,000', t]);
  assert.ok(cap(one('QR على الترابيزة')).includes('CC-24')); assert.ok(!cap(one('\u200FQR على الترابيزة')).includes('CC-24')); assert.ok(!cap(one('الـ QR على الترابيزة')).includes('CC-24'));
  assert.ok(cap(one('ﺍﻟﺴﻌﺮ')).includes('CC-22')); assert.ok(cap(one('a\uFFFDb')).includes('CC-22'));
  assert.ok(cap(one('السعر زاد'), { script: 'السعر نزل' }).includes('CC-35')); assert.ok(cap(one('x'), { length: 2 }).includes('CC-35'));
});

test('media record: good row quiet, each fault reported', () => {
  const good = { source: 'phone', licence: 'own', link: '', use: '', people: 'none', consent: '', ai: 'none', label: '', 'shows product': 'yes', alt: 'A plate of rice' };
  const r = (o, f = 'a.png') => checkRow(f, { ...good, ...o }).map(l => l[0]);
  assert.deepEqual(r({}), []);
  assert.deepEqual(r({ licence: 'CC BY 4.0', link: 'https://example.com', use: 'credit in caption' }), []);
  for (const licence of ['CC BY-NC 4.0', 'CC BY-ND 4.0', 'CC BY-SA 4.0', 'free', 'royalty free']) assert.ok(r({ licence, link: 'https://example.com', use: 'credit' }).includes('CC-29'), licence);
  assert.ok(r({ licence: 'Pexels licence' }).includes('CC-29')); assert.ok(r({ source: '' }).includes('CC-29'));
  assert.ok(r({ people: 'the cook' }).includes('CC-28')); assert.deepEqual(r({ people: 'the cook', consent: 'consent/cook.pdf' }), []);
  assert.ok(r({ ai: 'made, tool X' }).includes('CC-31')); assert.ok(r({ ai: 'made', label: 'switch on' }).includes('CC-27'));
  assert.ok(r({ alt: '' }).includes('CC-42')); assert.deepEqual(r({ alt: '' }, 'a.mp3'), []);
});
const png = (w, h) => { const b = Buffer.alloc(40); b.writeUInt32BE(0x89504e47, 0); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); return b; };
const jpeg = gps => { // SOI, APP1 Exif with one GPS pointer, SOF0 100x50
  const t = Buffer.alloc(60); t.write('II', 0, 'latin1'); t.writeUInt16LE(42, 2); t.writeUInt32LE(8, 4); t.writeUInt16LE(1, 8); t.writeUInt16LE(gps ? 0x8825 : 0x0100, 10); t.writeUInt32LE(30, 18); t.writeUInt16LE(4, 30);
  const app = Buffer.alloc(10); app.writeUInt16BE(0xffe1, 0); app.writeUInt16BE(68, 2); app.write('Exif', 4, 'latin1');
  const sof = Buffer.from([0xff, 0xc0, 0, 11, 8, 0, 50, 0, 100, 1, 1, 0x11, 0, 0, 0]);
  return Buffer.concat([Buffer.from([0xff, 0xd8]), app, t, sof]);
};
test('CC-32, CC-42 picture files', () => {
  assert.deepEqual(dimensions(png(1080, 1350)), { w: 1080, h: 1350, type: 'png' });
  assert.equal(dimensions(jpeg(true)).gps, true); assert.equal(dimensions(jpeg(false)).gps, false); assert.equal(dimensions(jpeg(true)).w, 100);
  const m = join(dir, 'my media'); mkdirSync(m); writeFileSync(join(m, 'a-1.png'), png(1080, 1350)); writeFileSync(join(m, 'a-2.png'), png(1080, 1080)); writeFileSync(join(m, 'b.jpg'), jpeg(true));
  let r = run('check-media.mjs', m, '--size', '1080x1350'); assert.equal(r.code, 1);
  for (const x of ['CC-29', 'CC-32 b.jpg', 'CC-42 a-2.png: 1080x1080', 'different ratios']) assert.ok(r.out.includes(x), x);
  const row = f => `| ${f} | picture | here | own | | | none | | none | | no | Words |\n`, head = `| file | kind | source | licence | link | use | people | consent | ai | label | shows product | alt |\n|${'---|'.repeat(12)}\n`;
  rmSync(join(m, 'a-2.png')); rmSync(join(m, 'b.jpg')); writeFileSync(join(m, 'claims-and-rights.md'), head + row('a-1.png'));
  r = run('check-media.mjs', m, '--size', '1080x1350'); assert.equal(r.code, 0, r.out);
  writeFileSync(join(m, 'claims-and-rights.md'), head + row('a-1.png') + row('gone.png')); assert.ok(run('check-media.mjs', m).out.includes('gone.png'));
  assert.equal(parseRights(head + row('{x}')).size, 0);
});

test('video: times, ranges, plans', () => {
  assert.equal(toSeconds('1:02.5'), 62.5); assert.equal(toSeconds('1:00:01'), 3601); assert.equal(toSeconds('7'), 7);
  for (const x of ['', 'a', '1:2:3:4', '-1']) assert.throws(() => toSeconds(x));
  assert.deepEqual(parseKeep('0:01-0:02,5-6'), [[1, 2], [5, 6]]); assert.throws(() => parseKeep('5-4')); assert.throws(() => parseKeep('5'));
  const a = plan('burn', ['in.mp4'], { captions: 'x', out: 'o.mp4' })[0].args; assert.ok(a.includes('ass=captions.ass'));
  for (const [j, f, o] of [['cut', ['a'], { keep: '0-1' }], ['vertical', ['a'], {}], ['stills', ['a', 'b'], {}], ['join', ['a', 'b'], {}], ['thumb', ['a'], {}], ['burn', ['a'], { captions: 'c' }]]) { const x = plan(j, f, { ...o, out: 'o' })[0].args; assert.equal(x[x.indexOf('-map_metadata') + 1], '-1', `CC-32 ${j}`); assert.equal(x.at(-1), 'o'); }
  assert.throws(() => plan('vertical', ['a'], { focus: '200' })); assert.throws(() => plan('nope', ['a'], {})); assert.throws(() => plan('cutout', ['a'], { key: 'red' })); assert.throws(() => plan('photo', ['a'], { ratio: '4/5' }));
  assert.equal(readLoudness('noise'), null); assert.equal(readLoudness('{"input_i":"-inf"}'), null);
});
test('CC-37 own caption style: automatic direction, no injected commands', () => {
  const s = toAss([{ start: 0, end: 1.5, text: 'السعر (120).\n{\\an8}QR' }]);
  assert.match(s, /^Style: .*,-1$/m); assert.ok(s.includes('0:00:00.00,0:00:01.50')); assert.ok(!s.includes('{\\an8}')); assert.ok(s.includes('\\N'));
  assert.throws(() => toAss([], { font: 'a,b' }));
});
test('render: options', () => {
  assert.throws(() => parseSize('big')); assert.throws(() => parseSafe('1,2'));
});

test('command line: help, bad input, spaces in paths, JSON', () => {
  for (const s of ['render.mjs', 'video.mjs', 'check-text.mjs', 'check-captions.mjs', 'check-media.mjs']) {
    assert.equal(run(s, '--help').code, 0, s); assert.equal(run(s).code, 2, s); assert.equal(run(s, join(dir, 'missing file')).code, 2, s); assert.equal(run(s, 'x', '--nonsense').code, 2, s);
  }
  const p = file('good piece.md', '## a\nlanguage: english\n\nMark the dish as finished on your phone.\n');
  assert.equal(run('check-text.mjs', p).code, 0); assert.equal(JSON.parse(run('check-text.mjs', p, '--json').out).pieces.length, 1);
  assert.equal(run('check-text.mjs', file('none.md', 'text')).code, 2); assert.equal(run('check-text.mjs', p, '--wps', '0').code, 2);
  assert.equal(run('check-captions.mjs', p, '--cps', 'x').code, 2);
});
test('session note: fixed text, at most 70 words', () => {
  const r = run('session-context.mjs'); assert.equal(r.code, 0); assert.ok(r.out.trim().split(/\s+/).length <= 70);
});

const ff = onPath(['ffmpeg']) && onPath(['ffprobe']);
test('CC-45 video: dry run writes nothing, existing files are refused, a real burn works', { skip: !ff && 'ffmpeg is not installed' }, () => {
  const v = join(dir, 'in clip.mp4'), c = file('c.srt', srt(['00:00:00,000', '00:00:01,000', 'السعر (120 جنيه).'])), o = join(dir, 'out clip.mp4');
  assert.equal(spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=blue:s=180x320:d=1', '-metadata', 'location=+30+31/', v]).status, 0);
  assert.equal(run('video.mjs', 'burn', v, '--captions', c, '--out', o).code, 0); assert.ok(!existsSync(o));
  assert.equal(run('video.mjs', 'burn', v, '--captions', c, '--out', v, '--run').code, 2);
  const r = run('video.mjs', 'burn', v, '--captions', c, '--out', o, '--run'); assert.equal(r.code, 0, r.err); assert.ok(existsSync(o));
  assert.equal(run('video.mjs', 'thumb', o, '--out', o, '--run').code, 2);
});
test('render: leads for bad Arabic, quiet for good, output never replaced', { skip: !findBrowser() && 'no browser installed' }, () => {
  const page = (attrs, css, text) => `<!doctype html><html ${attrs}><meta charset="utf-8"><style>body{margin:0}.slide{width:400px;height:500px;background:#fff;color:#111;font:40px sans-serif;padding:30px;box-sizing:border-box;${css}}</style><div class="slide">${text}</div></html>`;
  const bad = file('bad page.html', page('', 'letter-spacing:4px', 'السعر اتغيّر <small style="font-size:9px">صغير</small><img src="https://example.com/x.png">'));
  const good = file('good page.html', page('lang="ar" dir="rtl"', '', 'السعر اتغيّر النهارده، عدّله من الموبايل'));
  const plan0 = run('render.mjs', good, '--size', '400x500', '--out', join(dir, 'o0')); assert.equal(plan0.code, 0); assert.ok(!existsSync(join(dir, 'o0')));
  const b = run('render.mjs', bad, '--size', '400x500', '--out', join(dir, 'o 1'), '--run'); assert.equal(b.code, 1, b.err);
  for (const id of ['CC-23', 'CC-24', 'CC-29', 'CC-39']) assert.ok(b.out.includes(id), `${id}\n${b.out}`);
  const over = t => run('render.mjs', file(`${t.length}.html`, page('lang="ar" dir="rtl"', '', `<div style="position:relative">السعر اتغيّر النهارده${t}</div>`)), '--size', '400x500', '--out', join(dir, `ov${t.length}`), '--run').out;
  assert.match(over('<div style="position:absolute;inset:0;background:#c00"></div>'), /lies over the text/); assert.doesNotMatch(over('<div style="position:absolute;inset:0;background:rgba(0,0,0,.1)"></div>'), /lies over/);
  const g = run('render.mjs', good, '--size', '400x500', '--out', join(dir, 'o 2'), '--run'); assert.equal(g.code, 0, g.out + g.err); assert.equal(readdirSync(join(dir, 'o 2')).length, 1);
  assert.equal(run('render.mjs', good, '--size', '400x500', '--out', join(dir, 'o 2'), '--run').code, 2);
});
test('CC-38 text under the app on 9:16', { skip: !findBrowser() && 'no browser installed' }, () => {
  const page = top => `<!doctype html><html lang="en"><meta charset="utf-8"><style>body{margin:0;background:#fff}p{position:absolute;top:${top}px;left:60px;font:bold 60px sans-serif;margin:0}</style><p>Order before two</p></html>`;
  const go = (n, top) => run('render.mjs', file(`${n}.html`, page(top)), '--size', '540x960', '--out', join(dir, n), '--run').out;
  assert.ok(go('low', 800).includes('CC-38')); assert.ok(!go('high', 200).includes('CC-38'));
});

test('catalogue: every ID has an entry, a row and an existing case', () => {
  const r = join(root, 'skills/ai-pitfalls/references'), read = f => readFileSync(join(r, f), 'utf8');
  const entries = readdirSync(r).filter(f => f !== 'coverage.md').flatMap(f => [...read(f).matchAll(/^\*\*(CC-\d\d) /gm)].map(m => m[1])).sort();
  assert.equal(entries.length, 59); assert.equal(new Set(entries).size, 59);
  const rows = [...read('coverage.md').matchAll(/^\| (CC-\d\d) \|.*\| (\w+\.md) \| ([^|]+) \|$/gm)]; assert.deepEqual(rows.map(x => x[1]).sort(), entries);
  const cases = JSON.parse(readFileSync(join(root, 'evals/cases.json'), 'utf8')).cases;
  for (const [, id, f, c] of rows) { assert.ok(read(f).includes(`**${id} `), id); for (const e of c.split(', ')) assert.ok(cases.find(x => x.id === e)?.failures.includes(id), `${id} not in ${e}`); }
});

test('every worn phrase in a piece is listed, not only the first', () => {
  const [piece] = parse('## x\nlanguage: egyptian\n\nنقدم لكم تجربة فريدة وحلول متكاملة لإدارة مطعمك بكل سهولة ويسر.\n');
  const { length } = checkPiece(piece).filter(([id]) => id === 'CC-09');
  assert.equal(length, 4);
});
