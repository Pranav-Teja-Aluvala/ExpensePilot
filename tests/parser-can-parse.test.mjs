import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ParserBase } from '../utils/parsers/parserBase.js';

test('matches global sender regex consistently across repeated calls', () => {
    const parser = new ParserBase('Test', [/bank/g]);
    const sender = 'alerts@bank.com';

    assert.equal(parser.canParse(sender, ''), true);
    assert.equal(parser.canParse(sender, ''), true);
});

test('matches regex patterns against email subjects', () => {
    const parser = new ParserBase('Test', [/payment/g]);

    assert.equal(
        parser.canParse('notifications@example.com', 'Payment received'),
        true
    );
});
