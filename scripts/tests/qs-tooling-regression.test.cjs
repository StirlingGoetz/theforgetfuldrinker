const assert = require('node:assert/strict');
const { test } = require('node:test');
const old = require(process.env.QS_BASELINE_PATH);
const next = require(process.env.QS_CANDIDATE_PATH);
test('isBuffer hostile query round-trip: baseline fails, candidate survives', () => {
  for (const opts of [{ plainObjects: true }, { allowPrototypes: true }]) {
    const input = 'x%5Bconstructor%5D%5BisBuffer%5D=y';
    assert.throws(() => old.stringify(old.parse(input, opts)), TypeError);
    assert.doesNotThrow(() => next.stringify(next.parse(input, opts)));
  }
});
test('bracketed comma array respects configured limit', () => {
  const opts = { comma: true, arrayLimit: 3, throwOnLimitExceeded: true };
  assert.equal(old.parse('a[]=1,2,3,4', opts).a[0].length, 4);
  assert.throws(() => next.parse('a[]=1,2,3,4', opts), RangeError);
  for (const qs of [old, next]) assert.throws(() => qs.parse('a=1,2,3,4', opts), RangeError);
});
test('ordinary parsing, stringifying and Buffer values remain compatible', () => {
  for (const input of ['a=hello&b=world', 'a[]=1&a[]=2', 'outer[a.b]=1', 'a=hello%20world']) {
    assert.deepEqual(next.parse(input), old.parse(input));
    assert.equal(next.stringify(next.parse(input)), old.stringify(old.parse(input)));
  }
  assert.equal(next.stringify({ bytes: Buffer.from('hello') }), old.stringify({ bytes: Buffer.from('hello') }));
});
test('issue617 is a pre-existing allowDots limitation, defaults preserve the key', () => {
  const input = 'outer[a.b]=1';
  assert.deepEqual(next.parse(input, { allowDots: true }), old.parse(input, { allowDots: true }));
  assert.notDeepEqual(next.parse(input, { allowDots: true }), { outer: { 'a.b': '1' } });
  for (const qs of [old, next]) assert.deepEqual(qs.parse(input), { outer: { 'a.b': '1' } });
});
