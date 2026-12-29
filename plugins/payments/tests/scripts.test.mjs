import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { paymobString, verifyPaymob, verifyStripe, verifyPaytabs, verifyMyfatoorah } from '../scripts/verify-webhook.mjs';
import { parseCsv, reconcile } from '../scripts/reconcile.mjs';
import { scan } from '../scripts/scan-payments.mjs';

const h = (a, k, d, e) => createHmac(a, k).update(d).digest(e);
// Signed fields and expected string from Paymob's official HMAC page.
const obj = {
  id: 192036465, pending: false, amount_cents: 100000, success: true, is_auth: false, is_capture: false,
  is_standalone_payment: true, is_voided: false, is_refunded: false, is_3d_secure: true, integration_id: 4097558,
  has_parent_transaction: false, order: { id: 217503754 }, created_at: '2024-06-13T11:33:44.592345', currency: 'EGP',
  source_data: { pan: '2346', type: 'card', sub_type: 'MasterCard' }, error_occured: false, owner: 302852,
};
const documented = '1000002024-06-13T11:33:44.592345EGPfalsefalse1920364654097558truefalsefalsefalsetruefalse217503754302852false2346MasterCardcardtrue';

test('paymob: concatenation equals the documented sample', () => assert.equal(paymobString(obj), documented));
test('paymob: accepts valid, rejects tampered, missing and wrong secret', () => {
  const raw = JSON.stringify({ type: 'TRANSACTION', obj }), sig = h('sha512', 's', documented, 'hex');
  assert.equal(verifyPaymob(raw, sig, 's'), true);
  assert.equal(verifyPaymob(raw.replace('100000', '100'), sig, 's'), false);
  assert.equal(verifyPaymob(raw, undefined, 's'), false);
  assert.equal(verifyPaymob(raw, sig, 'x'), false);
  assert.throws(() => verifyPaymob(raw, sig, ''), /empty secret/);
  assert.throws(() => verifyPaymob('{"type":"TOKEN","obj":{}}', sig, 's'), /TRANSACTION/);
});
test('stripe: signature, tolerance, several v1', () => {
  const raw = Buffer.from('{"id":"evt_1"}'), v1 = h('sha256', 's', '1000.' + raw, 'hex');
  assert.equal(verifyStripe(raw, `t=1000,v1=${v1}`, 's', { now: 1100 }), true);
  assert.equal(verifyStripe(raw, `t=1000,v1=${'0'.repeat(64)},v1=${v1},x=1`, 's', { now: 1000 }), true);
  assert.equal(verifyStripe(raw, `t=1000,v1=${v1}`, 's', { now: 1301 }), false);
  assert.equal(verifyStripe(raw, `t=1000,v0=${v1}`, 's', { now: 1000 }), false);
  assert.equal(verifyStripe('{"id": "evt_1"}', `t=1000,v1=${v1}`, 's', { now: 1000 }), false);
  assert.equal(verifyStripe(raw, undefined, 's'), false);
});
test('paytabs and myfatoorah', () => {
  assert.equal(verifyPaytabs('{}', h('sha256', 'k', '{}', 'hex'), 'k'), true);
  assert.equal(verifyPaytabs('{ }', h('sha256', 'k', '{}', 'hex'), 'k'), false);
  const f = [['CreatedDate', '04032021211555'], ['CustomerEmail', null], ['CustomerMobile', '96512345678']];
  assert.equal(verifyMyfatoorah(f, h('sha256', 'k', 'CreatedDate=04032021211555,CustomerEmail=,CustomerMobile=96512345678', 'base64'), 'k'), true);
});
test('reconcile: every kind of exception', () => {
  const H = 'reference,type,amount_minor,currency\n';
  const r = reconcile(
    parseCsv(H + 'a,payment,100,EGP\nb,payment,200,EGP\nc,payment,5,KWD\nd,payment,1,EGP\na,refund,50,EGP\n'),
    parseCsv('\uFEFFcurrency,type,reference,amount_minor,note\r\nEGP,Payment,a,100,"x, ""y"""\r\nEGP,payment,b,199,\r\nBHD,payment,c,5,\r\nEGP,payment,e,7,\r\nEGP,payment,e,7,\r\nEGP,refund,a,50,\r\n'));
  assert.equal(r.matched, 2);
  assert.deepEqual(r.exceptions.map(e => e.kind + ':' + e.reference).sort(),
    ['AMOUNT_MISMATCH:b', 'CURRENCY_MISMATCH:c', 'DUPLICATE_PROVIDER:e', 'MISSING_AT_PROVIDER:d', 'MISSING_IN_OURS:e']);
  assert.throws(() => parseCsv(H + 'a,payment,1.5,EGP'), /integer/);
  assert.throws(() => parseCsv('a,b\n1,2'), /missing column/);
  assert.throws(() => parseCsv(H), /no records/);
  assert.throws(() => parseCsv('reference,type,currency,amount_minor\na,payment,EGP,1,000'), /unquoted comma/);
});
test('scanner: finds bad lines, ignores good ones', () => {
  const ids = s => scan(s).map(x => x.id);
  for (const [line, id] of [
    ['const k = "sk_live_' + 'a'.repeat(24) + '"', 'SECRET'],
    ['public double TotalAmount { get; set; }', 'FLOAT_MONEY'], ['price float NOT NULL,', 'FLOAT_MONEY'], ['const x = parseFloat(body.amount)', 'FLOAT_MONEY'],
    ['public string CardNumber { get; set; }', 'CARD_DATA'], ['if (req.query.success === "true") markPaid()', 'REDIRECT_TRUST'],
    ['charge(req.body.amount)', 'CLIENT_AMOUNT'], ['if (computedHmac == hmac) ok()', 'UNSAFE_COMPARE'],
    ['"Idempotency-Key": crypto.randomUUID()', 'FRESH_KEY'], ['UPDATE ledger_entry SET amount = 1', 'LEDGER_MUTATION'],
    ['DELETE FROM accounting.ledger_transaction', 'LEDGER_MUTATION'], ['UPDATE "public"."ledger_entry" SET x = 1', 'LEDGER_MUTATION'],
    ['key: egy_sk_live_' + 'a'.repeat(24), 'SECRET'], ['x'.repeat(3000) + ' sk_live_' + 'a'.repeat(24), 'SECRET'],
    ['if (computed.Equals(signature)) Ok();', 'UNSAFE_COMPARE'], ['string.Equals(hmac, computed)', 'UNSAFE_COMPARE'],
    ['var ok = Request.Query["success"];', 'REDIRECT_TRUST'], ["searchParams.get('status')", 'REDIRECT_TRUST'],
  ]) assert.ok(ids(line).includes(id), `${id}: ${line} -> ${ids(line)}`);
  for (const line of ['public long AmountMinor { get; set; }', 'amount_minor bigint NOT NULL', 'if (signature == null) return;',
    'timingSafeEqual(expected, signature)', 'price numeric(12,2)', '// public double Amount', 'const status = order.status', "await db.query(\"UPDATE orders SET status='x'\")", 'if (a.Equals(b))'])
    assert.deepEqual(ids(line), [], line);
});
