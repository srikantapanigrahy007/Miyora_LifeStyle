const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { getSearchWords } = require('../src/services/product.service');

describe('search words', () => {
  const cases = [
    ['smart phone', ['smartphone']],
    ['phones', ['smartphone']],
    ['laptops', ['laptop']],
    ['headphones', ['headphone']],
  ];
  for (const [search, expected] of cases) {
    it(`turns "${search}" into ${expected}`, () => assert.deepEqual(getSearchWords(search), expected));
  }
});
