#!/usr/bin/env node
// Offline webhook signature check for sandbox debugging. The secret comes from PAYMENT_WEBHOOK_SECRET.
// Sources for each scheme: skills/integrate/references/providers.md
import { createHmac, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';

const mac = (alg, key, data, enc) => createHmac(alg, key).update(data).digest(enc);
const same = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b ?? ''));
  return x.length === y.length && timingSafeEqual(x, y);
};
const need = secret => { if (!secret) throw new Error('empty secret: refusing to verify'); };

const PAYMOB = ['amount_cents', 'created_at', 'currency', 'error_occured', 'has_parent_transaction', 'id',
  'integration_id', 'is_3d_secure', 'is_auth', 'is_capture', 'is_refunded', 'is_standalone_payment', 'is_voided',
  'order.id', 'owner', 'pending', 'source_data.pan', 'source_data.sub_type', 'source_data.type', 'success'];

export const paymobString = obj => PAYMOB
  .map(p => p.split('.').reduce((o, k) => o?.[k], obj) ?? '').map(String).join('');

export function verifyPaymob(raw, signature, secret) {
  need(secret);
  const body = JSON.parse(raw);
  if (body?.type !== 'TRANSACTION' || !body.obj) throw new Error('only Paymob TRANSACTION callbacks are supported');
  return same(mac('sha512', secret, paymobString(body.obj), 'hex'), String(signature ?? '').toLowerCase());
}

export function verifyStripe(raw, header, secret, { now = Date.now() / 1000, tolerance = 300 } = {}) {
  need(secret);
  const parts = String(header ?? '').split(',').map(p => { const i = p.indexOf('='); return [p.slice(0, i).trim(), p.slice(i + 1)]; });
  const t = parts.find(([k]) => k === 't')?.[1];
  if (!/^\d+$/.test(t ?? '') || Math.abs(now - Number(t)) > tolerance) return false;
  const expected = createHmac('sha256', secret).update(`${t}.`).update(raw).digest('hex');
  return parts.some(([k, v]) => k === 'v1' && same(expected, v));
}

export function verifyPaytabs(raw, signature, secret) {
  need(secret);
  return same(mac('sha256', secret, raw, 'hex'), String(signature ?? '').toLowerCase());
}

// fields: ordered [name, value] pairs, in the order documented for the event type
export function verifyMyfatoorah(fields, signature, secret) {
  need(secret);
  return same(mac('sha256', secret, fields.map(([k, v]) => `${k}=${v ?? ''}`).join(','), 'base64'), signature);
}

// Paymob signs the saved-card callback over these fields, not over the 20 of a transaction.
export function verifyPaymobToken(raw, signature, secret) {
  need(secret);
  const { type, obj } = JSON.parse(raw) ?? {};
  if (type !== 'TOKEN' || !obj) throw new Error('not a Paymob TOKEN callback');
  const text = ['card_subtype', 'created_at', 'email', 'id', 'masked_pan', 'merchant_id', 'order_id', 'token'].map(k => obj[k] ?? '').join('');
  return same(mac('sha512', secret, text, 'hex'), String(signature ?? '').toLowerCase());
}

// The browser's return from PayTabs: a form body with its own signature field. Display only; the server callback is the proof.
export function verifyPaytabsReturn(form, secret) {
  need(secret);
  const fields = [...new URLSearchParams(String(form).trim())], sig = fields.find(([k]) => k === 'signature')?.[1];
  const kept = fields.filter(([k, v]) => k !== 'signature' && v !== '').sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return same(mac('sha256', secret, new URLSearchParams(kept).toString().replaceAll('*', '%2A'), 'hex'), String(sig ?? '').toLowerCase());
}

const MYFATOORAH = {
  PAYMENT_STATUS_CHANGED: ['Invoice.Id', 'Invoice.Status', 'Transaction.Status', 'Transaction.PaymentId', 'Invoice.ExternalIdentifier'],
  REFUND_STATUS_CHANGED: ['Refund.Id', 'Refund.Status', 'Amount.ValueInBaseCurrency', 'ReferencedInvoice.Id'],
};
export function verifyMyfatoorahEvent(raw, signature, secret) {
  const { Event, Data } = JSON.parse(raw) ?? {}, order = MYFATOORAH[Event?.Name];
  if (!order || !Data) throw new Error('supported MyFatoorah V2 events: ' + Object.keys(MYFATOORAH).join(', '));
  return verifyMyfatoorah(order.map(p => [p, p.split('.').reduce((o, k) => o?.[k], Data)]), signature, secret);
}

// item: one NotificationRequestItem of a standard webhook. The key is hexadecimal text and is decoded first.
export function verifyAdyen(item, hexKey) {
  need(hexKey);
  if (!/^(?:[0-9a-f]{2})+$/i.test(hexKey)) throw new Error('the Adyen HMAC key must be hexadecimal');
  const v = [item.pspReference, item.originalReference, item.merchantAccountCode, item.merchantReference, item.amount?.value, item.amount?.currency, item.eventCode, item.success];
  return same(mac('sha256', Buffer.from(hexKey, 'hex'), v.map(x => x ?? '').join(':'), 'base64'), item.additionalData?.hmacSignature);
}

const DECIMALS = { BHD: 3, IQD: 3, JOD: 3, KWD: 3, LYD: 3, OMR: 3, TND: 3, JPY: 0, KRW: 0 };
// Charges, authorizations and refunds. An invoice signs other fields.
export function verifyTap(raw, hashstring, secret) {
  need(secret);
  const o = JSON.parse(raw);
  if (!['charge', 'authorize', 'refund'].includes(o?.object)) throw new Error('supported Tap objects: charge, authorize, refund');
  const text = 'x_id' + o.id + 'x_amount' + Number(o.amount).toFixed(DECIMALS[o.currency] ?? 2) + 'x_currency' + o.currency
    + 'x_gateway_reference' + (o.reference?.gateway ?? '') + 'x_payment_reference' + (o.reference?.payment ?? '')
    + 'x_status' + o.status + 'x_created' + (o.transaction?.created ?? o.created ?? '');
  return same(mac('sha256', secret, text, 'hex'), String(hashstring ?? '').toLowerCase());
}

if (process.argv[1]?.endsWith('verify-webhook.mjs')) {
  const usage = `usage: PAYMENT_WEBHOOK_SECRET=... verify-webhook.mjs <scheme> --body <raw-body-file> [--signature <value>] [--ignore-age]
schemes: stripe, paymob, paymob-token, paytabs, myfatoorah, tap   need --signature
         paytabs-return, adyen                                    carry the signature in the body
Reads the file, and the secret from the environment. Sends nothing.
exit 0 = valid, 1 = invalid, 2 = bad input`;
  const a = process.argv.slice(2), opt = n => { const i = a.indexOf(n); return i < 0 ? undefined : a[i + 1]; };
  if (a.includes('--help')) console.log(usage);
  else try {
    const sig = opt('--signature'), secret = process.env.PAYMENT_WEBHOOK_SECRET, inBody = ['paytabs-return', 'adyen'].includes(a[0]);
    if (!opt('--body') || (!sig && !inBody)) throw new Error(usage);
    const raw = readFileSync(opt('--body'));
    const fn = {
      stripe: () => verifyStripe(raw, sig, secret, a.includes('--ignore-age') ? { tolerance: Infinity } : {}),
      paymob: () => verifyPaymob(raw, sig, secret),
      'paymob-token': () => verifyPaymobToken(raw, sig, secret),
      paytabs: () => verifyPaytabs(raw, sig, secret),
      'paytabs-return': () => verifyPaytabsReturn(raw, secret),
      myfatoorah: () => verifyMyfatoorahEvent(raw, sig, secret),
      tap: () => verifyTap(raw, sig, secret),
      adyen: () => {
        const items = JSON.parse(raw).notificationItems?.map(i => i.NotificationRequestItem);
        if (!items?.length) throw new Error('no notificationItems: only Adyen standard webhooks are supported');
        return items.every(i => verifyAdyen(i, secret));
      },
    }[a[0]];
    if (!fn) throw new Error(usage);
    const ok = fn();
    console.log(ok ? 'VALID signature' : 'INVALID signature');
    process.exitCode = ok ? 0 : 1;
  } catch (e) { console.error(e.message); process.exitCode = 2; }
}
