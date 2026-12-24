import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateInvoiceTotal } from '../src/legacy-billing.js';

test('characterization: standard invoice without discount', () => {
  const res = calculateInvoiceTotal([
    { qty: 2, unitPriceCents: 1500 },
    { qty: 1, unitPriceCents: 500 }
  ]);
  assert.deepEqual(res, {
    subtotalCents: 3500,
    discountCents: 0,
    totalCents: 3500,
    currency: 'CNY'
  });
});

test('characterization: percentage discount rounds cleanly in cents', () => {
  const res = calculateInvoiceTotal([{ qty: 1, unitPriceCents: 1999 }], { discountRate: 0.15 });
  assert.equal(res.subtotalCents, 1999);
  assert.equal(res.discountCents, 300);
  assert.equal(res.totalCents, 1699);
});

test('regression: rejects invalid negative discountRate or negative price', () => {
  assert.throws(() => calculateInvoiceTotal([{ qty: 1, unitPriceCents: 100 }], { discountRate: -0.2 }), RangeError);
  assert.throws(() => calculateInvoiceTotal([{ qty: 1, unitPriceCents: 100 }], { discountRate: 1.5 }), RangeError);
  assert.throws(() => calculateInvoiceTotal([{ qty: 1, unitPriceCents: -100 }]), RangeError);
});
