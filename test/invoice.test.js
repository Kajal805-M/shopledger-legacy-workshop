'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function orderFor(items, coupon) {
  const checkout = pricing.computeTotals(items, coupon);
  return {
    id: 1001,
    date: '01/11/2026',
    customer: 'Walk-in',
    paymentMode: 'cash',
    status: 'completed',
    items,
    coupon,
    subtotal: checkout.subtotal,
    discount: checkout.discount,
    tax: checkout.tax,
    total: checkout.total
  };
}

test('invoice GST and total match checkout for order #1002 items and coupon', () => {
  const order = orderFor([
    { id: 1, sku: 'GRN-001', name: 'Indrayani Basmati Rice 5kg', hsn: '1006', price: 640, qty: 1 },
    { id: 4, sku: 'OIL-001', name: 'Cold-Pressed Sunflower Oil 1L', hsn: '1512', price: 190, qty: 2 }
  ], 'SAVE10');
  const printed = invoice.computeInvoiceFigures(order);

  assert.deepEqual(
    { tax: printed.tax, total: printed.total },
    { tax: order.tax, total: order.total }
  );
});

test('invoice uses the checkout HSN slab', () => {
  const order = orderFor([
    { id: 1, sku: 'GRN-001', name: 'Rice', hsn: '1006', price: 100, qty: 1 }
  ], '');
  const printed = invoice.computeInvoiceFigures(order);

  assert.equal(order.tax, 5);
  assert.equal(order.total, 105);
  assert.equal(printed.rows[0].gstPercent, 5);
  assert.equal(printed.tax, 5);
  assert.equal(printed.total, 105);
  assert.doesNotMatch(invoice.render(order), /Accountant Reconciliation Notice/);
});

test('invoice respects the checkout coupon cap and post-discount GST', () => {
  const order = orderFor([
    { id: 1, sku: 'GRN-001', name: 'Rice', hsn: '1006', price: 2000, qty: 1 }
  ], 'SAVE10');
  const printed = invoice.computeInvoiceFigures(order);

  assert.deepEqual(
    { discount: order.discount, tax: order.tax, total: order.total },
    { discount: 150, tax: 92.5, total: 1942.5 }
  );
  assert.deepEqual(
    { discount: printed.discount, tax: printed.tax, total: printed.total },
    { discount: 150, tax: 92.5, total: 1942.5 }
  );
});

test('invoice applies a flat coupon before calculating GST', () => {
  const order = orderFor([
    { id: 2, sku: 'TEA-001', name: 'Tea', hsn: '0902', price: 400, qty: 1 }
  ], 'FLAT50');
  const printed = invoice.computeInvoiceFigures(order);

  assert.deepEqual(
    { discount: order.discount, tax: order.tax, total: order.total },
    { discount: 50, tax: 63, total: 413 }
  );
  assert.deepEqual(
    { discount: printed.discount, tax: printed.tax, total: printed.total },
    { discount: 50, tax: 63, total: 413 }
  );
  assert.doesNotMatch(invoice.render(order), /Accountant Reconciliation Notice/);
});

test('invoice GST and discount agree even when the grand total already matched', () => {
  const order = orderFor([
    { id: 2, sku: 'TEA-001', name: 'Tea', hsn: '0902', price: 1000, qty: 1 }
  ], 'WELCOME');
  const checkout = pricing.computeTotals(order.items, order.coupon);
  const printed = invoice.computeInvoiceFigures(order);

  assert.deepEqual(
    { discount: checkout.discount, tax: checkout.tax, cgst: checkout.cgst, sgst: checkout.sgst, total: checkout.total },
    { discount: 50, tax: 171, cgst: 85.5, sgst: 85.5, total: 1121 }
  );
  assert.deepEqual(
    { discount: printed.discount, tax: printed.tax, cgst: printed.cgst, sgst: printed.sgst, total: printed.total },
    { discount: 50, tax: 171, cgst: 85.5, sgst: 85.5, total: 1121 }
  );
  assert.doesNotMatch(invoice.render(order), /Accountant Reconciliation Notice/);
});

test('invoice matches checkout GST for mixed HSN rates and a coupon', () => {
  const order = orderFor([
    { id: 1, sku: 'RICE-001', name: 'Rice', hsn: '1006', price: 100, qty: 1 },
    { id: 2, sku: 'GHEE-001', name: 'Ghee', hsn: '0405', price: 100, qty: 1 },
    { id: 3, sku: 'TEA-001', name: 'Tea', hsn: '0902', price: 100, qty: 1 }
  ], 'WELCOME');
  const checkout = pricing.computeTotals(order.items, order.coupon);
  const printed = invoice.computeInvoiceFigures(order);

  assert.deepEqual(checkout.lines.map(line => [line.gstPercent, line.tax]), [
    [5, 4.75], [12, 11.4], [18, 17.1]
  ]);
  assert.deepEqual(
    { tax: checkout.tax, cgst: checkout.cgst, sgst: checkout.sgst, total: checkout.total },
    { tax: 33.25, cgst: 16.63, sgst: 16.62, total: 318.25 }
  );
  assert.deepEqual(printed.rows.map(row => [row.gstPercent, row.lineTax]), [
    [5, 4.75], [12, 11.4], [18, 17.1]
  ]);
  assert.deepEqual(
    { discount: printed.discount, tax: printed.tax, cgst: printed.cgst, sgst: printed.sgst, total: printed.total },
    { discount: 15, tax: 33.25, cgst: 16.63, sgst: 16.62, total: 318.25 }
  );
});
