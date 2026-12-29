import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FILE_RULES, RULES, scan } from '../scripts/scan-payments.mjs';
import { verifyAdyen, verifyMyfatoorahEvent, verifyPaymobToken, verifyPaytabsReturn, verifyTap } from '../scripts/verify-webhook.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const run = (f, args, env = {}) => spawnSync(process.execPath, [join(root, 'scripts', f), ...args], { encoding: 'utf8', env: { ...process.env, ...env } });
const h = (a, k, d, e) => createHmac(a, k).update(d).digest(e);
const temp = fn => { const d = mkdtempSync(join(tmpdir(), 'pay ments ')); try { fn(d); } finally { rmSync(d, { recursive: true, force: true }); } };

// rule: [bad forms, good forms, file name]
const CASES = {
  SECRET: [['k = "sk_live_' + 'a'.repeat(24) + '"'], ['k = "sk_test_' + 'a'.repeat(24) + '"', 'process.env.STRIPE_KEY']],
  CARD_DATA: [['public string Cvv { get; set; }', 'card_number varchar(19)'], ['card_last4 varchar(4)', 'public string CardBrand { get; set; }']],
  FLOAT_MONEY: [['public double Amount { get; set; }', 'float total = 0;'], ['public decimal Amount { get; set; }', 'double latitude = 1;']],
  REDIRECT_TRUST: [["if (searchParams.get('status') === 'paid')"], ["searchParams.get('orderId')", 'order.status']],
  CLIENT_AMOUNT: [['charge(req.body.amount)', 'Charge(dto.TotalAmount)'], ['charge(order.amount)', 'req.body.productId']],
  UNSAFE_COMPARE: [['if (expected == signature)', 'return hmac.Equals(x);'], ['FixedTimeEquals(a, signature)', 'if (signature === undefined)']],
  FRESH_KEY: [['idempotencyKey: uuid()', 'IdempotencyKey = Guid.NewGuid().ToString()'], ['idempotencyKey: attempt.id', 'IdempotencyKey = attempt.Id']],
  LEDGER_MUTATION: [['DELETE FROM journal_lines WHERE id = 1'], ['INSERT INTO ledger_entry (amount) VALUES (1)', 'UPDATE payment SET status = 2']],
  REPARSED_BODY: [["createHmac('sha256', s).update(JSON.stringify(req.body))", 'stripe.webhooks.constructEvent(JSON.stringify(event), sig, secret)', 'var x = hmac.ComputeHash(Encoding.UTF8.GetBytes(JsonSerializer.Serialize(dto)));'],
    ["createHmac('sha256', s).update(rawBody)", 'res.send(JSON.stringify(req.body))', 'await cache.SetAsync(key, JsonSerializer.Serialize(dto));']],
  SECRET_FALLBACK: [["const s = process.env.WEBHOOK_SECRET || '';", 'var s = config["Paymob:HmacSecret"] ?? "";', 'var k = _webhookSecret ?? string.Empty;'],
    ['var s = config["Paymob:HmacSecret"] ?? throw new InvalidOperationException();', "const name = shop.name || '';"]],
  VERIFY_OFF: [['"SkipSignatureCheck": true', 'verifyWebhook: false', 'DISABLE_HMAC=true'], ['"SkipSignatureCheck": false', 'verifyWebhook: true', 'const valid = verifySignature(body);']],
  TIMES_100: [['const cents = amount * 100;', 'Amount = (long)(order.Total * 100m)', 'unit_amount: price * 100'], ['const pct = paidTotal * 100 / total;', 'toMinor(amount, currency)', 'amount * 1000', 'total * 100.5']],
  DEFAULT_ROUNDING: [['var x = Math.Round(amount * rate, 2);', 'decimal.Round(vat, 2)'], ['Math.Round(amount * rate, 2, MidpointRounding.AwayFromZero)', 'Math.Round(latitude, 2)', 'decimal.Round(request.Price, 2) == request.Price']],
  CHECK_THEN_INSERT: [['if (await db.Events.AnyAsync(e => e.EventId == id)) return;', 'if (repo.existsByTransactionId(id))'], ['await db.Users.AnyAsync(u => u.Email == mail)', 'WHERE NOT EXISTS (SELECT 1 FROM refund r WHERE r.transaction_id = t.id)']],
  SWALLOWED_WEBHOOK: [['catch (Exception ex)\n{\n  log.LogError(ex, "x");\n  return Ok();\n}', "} catch (e) {\n  console.error(e);\n  res.status(200).send('ok');\n}", 'catch { return Results.Ok(); }'],
    ['catch (Exception ex)\n{\n  log.LogError(ex, "x");\n  throw;\n}\nreturn Ok();', '} catch (e) {\n  res.status(500).end();\n}'], 'PaymobWebhook.cs'],
  RETRIES_POST: [['services.AddHttpClient<PaymobClient>()\n  .AddStandardResilienceHandler();'], ['services.AddHttpClient<PaymobClient>()\n  .AddStandardResilienceHandler(o => o.Retry.DisableForUnsafeHttpMethods());']],
  REMOVED_FIELD: [['// Stripe\nuser.paidUntil = subscription.current_period_end;', 'using Stripe;\nvar pi = invoice.PaymentIntentId;'], ['using Stripe;\nvar e = subscription.Items.Data[0].CurrentPeriodEnd;', 'var e = subscription.CurrentPeriodEnd;']],
  MONTH_CHAIN: [['sub.NextBillingDate = sub.NextBillingDate.AddMonths(1);', '// renewal\nd.setMonth(d.getMonth() + 1);'], ['sub.NextBillingDate = sub.Anchor.AddMonths(sub.PeriodNumber);', 'calendar.setMonth(d.getMonth() + 1);'], 'x.cs'],
};
test('every rule has a bad form it finds and a good form it leaves alone', () => {
  const rules = new Map([...RULES.map(r => [r[0], r[3]]), ...FILE_RULES.map(r => [r[0], r[4]])]);
  assert.deepEqual(Object.keys(CASES).sort(), [...rules.keys()].sort());
  for (const [id, [bad, good, name]] of Object.entries(CASES)) {
    for (const t of bad) assert.ok(scan(t, name).some(x => x.id === id && x.pa === rules.get(id)), `${id} missed: ${t}`);
    for (const t of good) assert.ok(!scan(t, name).some(x => x.id === id), `${id} false alarm: ${t}`);
  }
});
test('scanner: folders, exit codes, and it says what it skipped', () => temp(d => {
  mkdirSync(join(d, 'src')); mkdirSync(join(d, 'node_modules'));
  writeFileSync(join(d, 'src', 'a.cs'), 'class A {}\npublic double Amount;\n'); writeFileSync(join(d, 'node_modules', 'b.js'), 'charge(req.body.amount)'); writeFileSync(join(d, 'note.txt'), 'x');
  const r = run('scan-payments.mjs', [d]);
  assert.equal(r.status, 1); assert.match(r.stdout, /FLOAT_MONEY PA-29 .*a\.cs:2/); assert.match(r.stdout, /skipped: .*node_modules/); assert.match(r.stdout, /not read: 1 files/); assert.match(r.stdout, /1 files, 1 leads/);
  writeFileSync(join(d, 'src', 'a.cs'), 'class A {}'); assert.equal(run('scan-payments.mjs', [d]).status, 0);
  for (const bad of [[], [join(d, 'none')], ['--what']]) assert.equal(run('scan-payments.mjs', bad).status, 2);
}));
test('adyen and paytabs return page: the examples printed in their documentation', () => {
  const item = { additionalData: { hmacSignature: 'coqCmt/IZ4E3CzPvMY8zTjQVL5hYJUiBRg8UU+iCWo0=' }, amount: { value: 1130, currency: 'EUR' }, pspReference: '7914073381342284', eventCode: 'AUTHORISATION', merchantAccountCode: 'TestMerchant', merchantReference: 'TestPayment-1407325143704', success: 'true' };
  const key = '44782DEF547AAA06C910C43932B1EB0C71FC68D9D0C057550C48EC2ACF6BA056';
  assert.equal(verifyAdyen(item, key), true);
  assert.equal(verifyAdyen({ ...item, amount: { value: 1, currency: 'EUR' } }, key), false);
  assert.equal(verifyAdyen({ ...item, additionalData: undefined }, key), false);
  assert.throws(() => verifyAdyen(item, 'not hex'), /hexadecimal/);
  const form = 'tranRef=TST2215201242166&cartId=cart_11111&customerEmail=email%40domain.com&token=&respCode=G84718&respMessage=Authorised&respStatus=A&signature=7a181a32c768621eb6966107752ee70205a01f1c4403a3d13c0ff604f591f988';
  assert.equal(verifyPaytabsReturn(form, 'SGJNZ96JLG-JDMKHGRWT9-RWRK2KJNRJ'), true);
  assert.equal(verifyPaytabsReturn(form.replace('respStatus=A', 'respStatus=D'), 'SGJNZ96JLG-JDMKHGRWT9-RWRK2KJNRJ'), false);
});
test('paymob saved card, myfatoorah V2, tap', () => {
  const obj = { card_subtype: 'Visa', created_at: '2026-01-01', email: 'a@example.com', id: 5, masked_pan: 'xxxx-1', merchant_id: 7, order_id: 9, token: 't' };
  const sig = h('sha512', 's', 'Visa2026-01-01a@example.com5xxxx-179t', 'hex');
  assert.equal(verifyPaymobToken(JSON.stringify({ type: 'TOKEN', obj }), sig, 's'), true);
  assert.equal(verifyPaymobToken(JSON.stringify({ type: 'TOKEN', obj: { ...obj, token: 'u' } }), sig, 's'), false);
  const ev = { Event: { Name: 'REFUND_STATUS_CHANGED' }, Data: { Refund: { Id: '111147', Status: 'REFUNDED' }, Amount: { ValueInBaseCurrency: '30' }, ReferencedInvoice: { Id: '5620277' } } };
  assert.equal(verifyMyfatoorahEvent(JSON.stringify(ev), h('sha256', 'k', 'Refund.Id=111147,Refund.Status=REFUNDED,Amount.ValueInBaseCurrency=30,ReferencedInvoice.Id=5620277', 'base64'), 'k'), true);
  assert.throws(() => verifyMyfatoorahEvent('{"Event":{"Name":"X"},"Data":{}}', 'x', 'k'), /supported/);
  const c = { object: 'charge', id: 'chg_1', amount: 1, currency: 'KWD', reference: { payment: 'p' }, status: 'CAPTURED', transaction: { created: '17' } };
  assert.equal(verifyTap(JSON.stringify(c), h('sha256', 'k', 'x_idchg_1x_amount1.000x_currencyKWDx_gateway_referencex_payment_referencepx_statusCAPTUREDx_created17', 'hex'), 'k'), true);
  assert.equal(verifyTap(JSON.stringify({ ...c, amount: 2 }), 'x', 'k'), false);
});
test('command line: help, a folder with spaces, valid and invalid', () => temp(d => {
  for (const f of ['scan-payments.mjs', 'verify-webhook.mjs', 'reconcile.mjs']) { const r = run(f, ['--help']); assert.equal(r.status, 0); assert.match(r.stdout, /usage:/); }
  const f = join(d, 'body.json'); writeFileSync(f, '{}');
  const env = { PAYMENT_WEBHOOK_SECRET: 'k' }, args = ['paytabs', '--body', f, '--signature'];
  assert.equal(run('verify-webhook.mjs', [...args, h('sha256', 'k', '{}', 'hex')], env).status, 0);
  assert.equal(run('verify-webhook.mjs', [...args, 'bad'], env).status, 1);
  assert.equal(run('verify-webhook.mjs', [...args, 'bad'], { PAYMENT_WEBHOOK_SECRET: '' }).status, 2);
  assert.equal(run('verify-webhook.mjs', ['nope', '--body', f, '--signature', 'x'], env).status, 2);
}));
test('scripts do not write or use the network', () => {
  for (const f of readdirSync(join(root, 'scripts'))) assert.doesNotMatch(readFileSync(join(root, 'scripts', f), 'utf8'), /(?<!['\w.\\])fetch\(|node:https?|writeFile|unlink|rmSync/, f);
});
test('plugin: short note, valid descriptions, live references, catalogue covers every rule', () => {
  assert.ok(run('session-context.mjs', []).stdout.trim().split(/\s+/).length <= 70, 'session note too long');
  const files = readdirSync(root, { recursive: true }).map(f => join(root, String(f))).filter(f => f.endsWith('.md'));
  for (const f of files) {
    const text = readFileSync(f, 'utf8');
    for (const m of text.matchAll(/`((?:\.\.\/)*(?:[\w-]+\/)*(?:references|assets)\/[\w.-]+)`/g)) assert.ok([dirname(f), root, join(root, 'skills'), join(f, '..', '..')].some(b => existsSync(join(b, m[1]))), `${f}: ${m[1]}`);
    for (const m of text.matchAll(/\$\{CLAUDE_PLUGIN_ROOT\}\/([\w./-]+)/g)) assert.ok(existsSync(join(root, m[1])), `${f}: ${m[1]}`);
    if (f.endsWith('SKILL.md')) {
      const d = text.match(/^description: (.*)$/m)[1]; assert.ok(d.length <= 350, `${f}: description ${d.length}`);
      assert.match(text, /^## Prove it/m, f); assert.ok(text.split(/\s+/).length <= 720, `${f}: too long`);
    } else if (f.includes('references')) assert.ok(text.split(/\s+/).length <= 1200, `${f}: too long`);
  }
  const pit = join(root, 'skills', 'ai-pitfalls', 'references'), read = f => readFileSync(join(pit, f), 'utf8');
  const defined = readdirSync(pit).filter(f => f !== 'coverage.md').flatMap(f => [...read(f).matchAll(/^### (PA-\d\d)/gm)].map(m => m[1])).sort();
  assert.equal(new Set(defined).size, defined.length); assert.ok(defined.length >= 30);
  assert.deepEqual([...read('coverage.md').matchAll(/^\| (PA-\d\d) /gm)].map(m => m[1]), defined);
  for (const f of files) for (const m of readFileSync(f, 'utf8').matchAll(/PA-\d\d/g)) assert.ok(defined.includes(m[0]), `${f}: ${m[0]}`);
  for (const pa of [...RULES.map(r => r[3]), ...FILE_RULES.map(r => r[4])]) assert.ok(defined.includes(pa), pa);
  const cases = JSON.parse(readFileSync(join(root, 'evals', 'cases.json'), 'utf8')).cases;
  assert.equal(cases.length, 10); assert.ok(cases.filter(c => c.trap).length >= 3);
  for (const c of cases) { assert.ok(c.pass.length && c.fail.length); for (const i of c.probes) assert.ok(defined.includes(i), `${c.id}: ${i}`); }
});
