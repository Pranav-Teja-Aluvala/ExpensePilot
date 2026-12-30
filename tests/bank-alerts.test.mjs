import assert from 'node:assert/strict';
import test from 'node:test';
import { parseEmail } from '../utils/parsers/registry.js';
import { isDuplicate } from '../utils/duplicateDetector.js';

const examples = [
  ['alerts@sbi.co.in', 'SBI', 'Debit', 'Available balance: Rs. 900. Your card was debited Rs. 140 at CITY BOOKS.'],
  ['alerts@hdfcbank.net', 'HDFC', 'Credit', 'Rs. 140 credited on 23-11-2026. Book refund.'],
  ['alerts@icicibank.com', 'ICICI', 'Debit', 'Debited for INR 140 on 23-11-2026; CITY BOOKS.'],
  ['alerts@axisbank.com', 'Axis', 'Debit', 'Debited with INR 140 on 23-11-2026 towards CITY BOOKS.'],
  ['alerts@kotak.com', 'Kotak', 'Debit', 'Rs. 140 has been debited towards CITY BOOKS on 23/11/2026.'],
  ['alerts@unionbankofindia.co.in', 'Union Bank', 'Debit', 'Debited INR 140 on 23-11-2026 by CITY BOOKS.'],
];

for (const [sender, bank, type, body] of examples) {
  test(`${bank} synthetic alert and repeated import`, () => {
    const parse = () => parseEmail(sender, 'Transaction alert', body, '2026-11-23T00:00:00Z');
    const transaction = parse();
    assert.equal(transaction?.bank, bank);
    assert.equal(transaction.type, type);
    assert.equal(transaction.amount, 140);
    assert.equal(isDuplicate(parse(), [transaction]), true);
  });
}
