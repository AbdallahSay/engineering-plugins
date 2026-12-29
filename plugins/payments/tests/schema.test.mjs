// Tests schema.postgres.sql against a real, EMPTY, disposable PostgreSQL database.
// Set PAYMENTS_TEST_DB to its connection string, and PSQL to the psql path if it isn't on PATH. Skipped otherwise.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const url = process.env.PAYMENTS_TEST_DB;
const schema = fileURLToPath(new URL('../skills/design/assets/schema.postgres.sql', import.meta.url));

const psql = args => new Promise((resolve, reject) =>
  execFile(process.env.PSQL || 'psql', [url, '-qAt', '-v', 'ON_ERROR_STOP=1', ...args],
    (err, out, stderr) => err ? reject(new Error(stderr || err.message)) : resolve(out.replaceAll("\r", "").trim())));
const q = sql => psql(['-c', sql]);
const refuses = (sql, re) => assert.rejects(q(sql), re);

const id = n => `'00000000-0000-0000-0000-${String(n).padStart(12, '0')}'`;
const pay = (n, order) => `insert into payment(id,order_id,amount_minor,currency) values(${id(n)},'${order}',10000,'EGP');`;
const attempt = (n, p) => `insert into payment_attempt(id,payment_id,provider) values(${id(n)},${id(p)},'x');`;
const capture = (n, amount) => `update payment_attempt set status='SUCCEEDED',captured_minor=${amount} where id=${id(n)};`;
const attemptIs = (n, s) => `update payment_attempt set status='${s}' where id=${id(n)};`;
const paymentIs = (n, s) => `update payment set status='${s}' where id=${id(n)};`;
const refund = (n, a, amount, tail = '') => `insert into refund(id,attempt_id,amount_minor,reason,requested_by) values(${id(n)},${id(a)},${amount},'r','me') ${tail};`;
const state = n => q(`select status,captured_total_minor,needs_review,released from payment where id=${id(n)}`);
const post = (n, ref, credit) => `begin;
  insert into ledger_transaction(id,reference,description,occurred_at) values(${id(n)},'${ref}','d',now());
  insert into ledger_entry(transaction_id,account_id,direction,amount_minor,currency) values(${id(n)},1,'D',5,'EGP'),(${id(n)},2,'C',${credit},'EGP');
  commit;`;

test('payment schema', { skip: !url && 'set PAYMENTS_TEST_DB to an empty database' }, async t => {
  await psql(['-f', schema]);

  await t.test('one live payment, one open attempt, no fake capture', async () => {
    await q(pay(1, 'o1'));
    await refuses(pay(2, 'o1'), /one_live/);
    await q(attempt(11, 1));
    assert.equal(await state(1), 'PENDING|0|f|f');
    await refuses(attempt(12, 1), /may still succeed/);
    await refuses(paymentIs(1, 'CAPTURED'), /check constraint/);
    await refuses(`update payment set amount_minor=1 where id=${id(1)}`, /immutable/);
  });

  await t.test('two attempts both charge: recorded, flagged, refunded separately', async () => {
    await q(attemptIs(11, 'FAILED') + attempt(12, 1) + capture(12, 10000));
    assert.equal(await state(1), 'CAPTURED|10000|f|f');
    await q(capture(11, 10000));
    assert.equal(await state(1), 'CAPTURED|20000|t|f');
    await q(refund(21, 11, 10000));
    await q(refund(22, 12, 4000));
    await refuses(refund(23, 12, 6001), /exceeds/);
    await refuses(attempt(13, 1), /does not accept/);
    await refuses(attemptIs(12, 'FAILED'), /check constraint/);
    await refuses('delete from refund', /never deleted/);
  });

  await t.test('a refund skipped by ON CONFLICT reserves nothing; a failed one releases', async () => {
    await q(refund(22, 12, 4000, 'on conflict do nothing'));
    assert.equal(await q(`select refund_reserved_minor from payment_attempt where id=${id(12)}`), '4000');
    await q(`update refund set status='FAILED' where id=${id(22)}`);
    assert.equal(await q(`select refund_reserved_minor from payment_attempt where id=${id(12)}`), '0');
    await q(`update refund set status='SUCCEEDED' where id=${id(22)}`);
  });

  await t.test('disputed money cannot also be refunded', async () => {
    await q(`insert into dispute(id,attempt_id,provider_reference,amount_minor) values(${id(31)},${id(12)},'d1',6000)`);
    await refuses(refund(24, 12, 1), /exceeds/);
    await q(`update dispute set status='WON' where id=${id(31)}`);
    await q(refund(24, 12, 6000));
    await q(`insert into dispute(id,attempt_id,provider_reference,amount_minor) values(${id(32)},${id(12)},'d2',10000)`);
  });

  await t.test('late money is always recorded', async () => {
    await q(pay(3, 'o3') + attempt(41, 3) + paymentIs(3, 'EXPIRED') + capture(41, 10000));
    assert.equal(await state(3), 'CAPTURED|10000|t|f');
    await refuses(pay(4, 'o3'), /one_live/);
    await q(pay(5, 'o5') + attempt(51, 5) + paymentIs(5, 'EXPIRED') + pay(6, 'o5') + attempt(61, 6) + capture(61, 10000) + capture(51, 10000));
    assert.equal(await state(5), 'CAPTURED|10000|t|t');
    await q(pay(7, 'o7') + attempt(71, 7) + paymentIs(7, 'EXPIRED') + attemptIs(71, 'AUTHORIZED'));
    assert.equal(await state(7), 'AUTHORIZED|0|t|f');
    await q(attemptIs(71, 'VOIDED') + paymentIs(7, 'VOIDED'));
  });

  await t.test('released order can be paid again; partial captures add up', async () => {
    await q(`update payment set released=true where id=${id(1)};` + pay(8, 'o1'));
    await q(pay(9, 'o9') + attempt(91, 9) + attemptIs(91, 'AUTHORIZED') + capture(91, 4000) + capture(91, 9000));
    assert.equal(await state(9), 'CAPTURED|9000|f|f');
  });

  await t.test('ledger: balanced, single posting, closed after commit', async () => {
    await q(`insert into ledger_account(code,type,currency) values('r','ASSET','EGP'),('v','REVENUE','EGP')`);
    await q(post(81, 'c1', 5));
    await refuses(post(82, 'c2', 4), /not balanced/);
    await refuses(post(83, 'c1', 5), /unique constraint/);
    await refuses(`insert into ledger_entry(transaction_id,account_id,direction,amount_minor,currency) values(${id(81)},1,'D',5,'EGP'),(${id(81)},2,'C',5,'EGP')`, /already posted/);
    await refuses('update ledger_entry set amount_minor=1', /append-only/);
    assert.equal(await q('select balance_minor from ledger_balance order by code'), '5\n5');
  });

  for (const [i, level] of ['read committed', 'repeatable read', 'serializable'].entries()) {
    await t.test(`concurrency at ${level}`, async () => {
      const p = 100 + i, a = 150 + i, p2 = 120 + i;
      const race = sql => Promise.allSettled(Array.from({ length: 8 }, () =>
        q(`begin isolation level ${level}; select count(*) from payment; select pg_sleep(0.2); ${sql} commit;`)));
      await q(pay(p, `z${i}`) + attempt(a, p) + capture(a, 10000));
      await race(`insert into refund(id,attempt_id,amount_minor,reason,requested_by) values(gen_random_uuid(),${id(a)},3000,'r','me');`);
      const [sum, reserved] = (await q(`select coalesce(sum(amount_minor),0),(select refund_reserved_minor from payment_attempt where id=${id(a)}) from refund where attempt_id=${id(a)}`)).split('|').map(Number);
      assert.ok(sum > 0 && sum <= 10000, `refunded ${sum} of 10000`);
      assert.equal(sum, reserved);
      await q(pay(p2, `y${i}`));
      await race(`insert into payment_attempt(id,payment_id,provider) values(gen_random_uuid(),${id(p2)},'x');`);
      assert.equal(await q(`select count(*) from payment_attempt where payment_id=${id(p2)}`), '1');
    });
  }
});
