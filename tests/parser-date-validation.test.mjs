
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ParserBase } from '../utils/parsers/parserBase.js';

const parser = new ParserBase('Test', []);

const fallback = '2025-01-01T00:00:00.000Z';

test('accepts valid leap-year date', () => {
  assert.equal(
    parser.parseIndianDate('29/02/2024', fallback),
    '2024-02-29T06:30:00.000Z'
  );
});

test('rejects impossible February date', () => {
  assert.equal(
    parser.parseIndianDate('31/02/2024', fallback),
    fallback
  );
});

test('rejects day greater than 31', () => {
  assert.equal(
    parser.parseIndianDate('32/01/2025', fallback),
    fallback
  );
});

test('accepts valid date in DD/MM/YYYY format', () => {
  assert.equal(
    parser.parseIndianDate('15/08/2025', fallback),
    '2025-08-15T06:30:00.000Z'
  );
});

test('accepts valid date in DD-Mon-YYYY format', () => {
  assert.equal(
    parser.parseIndianDate('15-Aug-2025', fallback),
    '2025-08-15T06:30:00.000Z'
  );
});

test('rejects invalid date in DD-Mon-YYYY format', () => {
  assert.equal(
    parser.parseIndianDate('31-Feb-2025', fallback),
    fallback
  );
});

test('rejects February 29 in a non-leap year', () => {
  assert.equal(
    parser.parseIndianDate('29/02/2025', fallback),
    fallback
  );
});

test('rejects invalid month', () => {
  assert.equal(
    parser.parseIndianDate('15/13/2025', fallback),
    fallback
  );
});
