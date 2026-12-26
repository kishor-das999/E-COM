import assert from 'node:assert/strict';
import test from 'node:test';
import { formatMoney } from '../client/src/format.js';

test('money defaults to Bangladeshi taka', () => {
  const formatted = formatMoney(49.99);

  assert.match(formatted, /^BDT 49\.99$/);
  assert.match(formatted, /[0-9]/);
  assert.doesNotMatch(formatted, /[০-৯]/);
  assert.doesNotMatch(formatted, /[৳$]/);
});
