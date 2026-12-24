process.env.MONGODB_URI = 'mongodb://test.invalid/test';
process.env.JWT_SECRET = 'test-secret';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
process.env.GEMINI_API_KEY = '';
process.env.GEMINI_MODEL = '';

const { describe, it, beforeEach, afterEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const Order = require('../src/models/Order');
const {
  askShoppingAssistant,
  isOrderQuestion,
  parsePriceLimit,
  getBatteryMah,
} = require('../src/services/ai.service');

const owner = { _id: 'user-1' };
const otherUser = { _id: 'user-2' };
const savedOrder = {
  _id: 'order-1',
  user: owner._id,
  orderNumber: 'MYR-ABC12345678901',
  createdAt: new Date('2026-12-01'),
  items: [{ productName: 'Test Phone' }],
  totalAmount: 9999,
  orderStatus: 'SHIPPED',
  paymentStatus: 'PAID',
  returnStatus: 'NONE',
  refundStatus: 'NONE',
  shippingAddress: { phone: '0000000000' },
  razorpayPaymentId: 'pay_test',
};

let findOne;
let find;
let fetchMock;

beforeEach(() => {
  const matches = (filter) =>
    filter.user === savedOrder.user && (!filter.orderNumber || filter.orderNumber === savedOrder.orderNumber);
  findOne = mock.method(Order, 'findOne', async (filter) => (matches(filter) ? savedOrder : null));
  find = mock.method(Order, 'find', (filter) => ({
    sort: () => ({ limit: async () => (matches(filter) ? [savedOrder] : []) }),
  }));
  fetchMock = mock.method(globalThis, 'fetch', async () => {
    throw new Error('Network calls are not allowed in tests');
  });
});

afterEach(() => {
  assert.equal(fetchMock.mock.callCount(), 0);
  mock.restoreAll();
});

describe('order privacy', () => {
  it('looks up an order number for the logged-in user only', async () => {
    const result = await askShoppingAssistant(`where is ${savedOrder.orderNumber}`, owner, true);
    assert.deepEqual(findOne.mock.calls[0].arguments[0], { user: owner._id, orderNumber: savedOrder.orderNumber });
    assert.equal(result.orders[0].orderNumber, savedOrder.orderNumber);
  });

  it('says not found for an order number of another user', async () => {
    const result = await askShoppingAssistant(`where is ${savedOrder.orderNumber}`, otherUser, true);
    assert.equal(findOne.mock.calls[0].arguments[0].user, otherUser._id);
    assert.equal(result.answer, `I couldn't find order ${savedOrder.orderNumber} in your account.`);
    assert.deepEqual(result.orders, []);
  });

  it('lists the latest orders of the logged-in user only', async () => {
    const mine = await askShoppingAssistant('where is my order', owner, true);
    const theirs = await askShoppingAssistant('where is my order', otherUser, true);
    assert.deepEqual(find.mock.calls[0].arguments[0], { user: owner._id });
    assert.deepEqual(find.mock.calls[1].arguments[0], { user: otherUser._id });
    assert.equal(mine.orders.length, 1);
    assert.deepEqual(theirs.orders, []);
  });

  it('returns only the allowed order fields', async () => {
    const result = await askShoppingAssistant('where is my order', owner, true);
    assert.deepEqual(Object.keys(result.orders[0]).sort(), [
      '_id',
      'date',
      'items',
      'orderNumber',
      'orderStatus',
      'paymentStatus',
      'totalAmount',
    ]);
  });
});

describe('order questions without a valid user', () => {
  it('asks a logged-out shopper to log in', async () => {
    const result = await askShoppingAssistant('where is my order', undefined, false);
    assert.equal(result.answer, 'Please log in to see your orders, then ask me again.');
    assert.equal(find.mock.callCount(), 0);
  });

  it('throws 401 when the Authorization header has no valid user', async () => {
    await assert.rejects(askShoppingAssistant('where is my order', undefined, true), { statusCode: 401 });
    assert.equal(find.mock.callCount(), 0);
  });
});

describe('order question detection', () => {
  for (const question of ['where is my order', 'track my order']) {
    it(`matches "${question}"`, () => assert.equal(isOrderQuestion(question), true));
  }
  for (const question of ['show phones in order of price', 'can I order this phone']) {
    it(`does not match "${question}"`, () => assert.equal(isOrderQuestion(question), false));
  }
});

describe('price limit', () => {
  const cases = [
    ['shoes under 3000', 3000],
    ['phone below 20k', 20000],
    ['laptop under 1.5 lakh', 150000],
    ['show me some phones', null],
  ];
  for (const [question, expected] of cases) {
    it(`reads ${expected} from "${question}"`, () => assert.equal(parsePriceLimit(question), expected));
  }
});

describe('battery mAh', () => {
  const cases = [
    ['5000mAh', 5000],
    ['6,000 mAh', 6000],
    ['Up to 20 hours video playback', 0],
  ];
  for (const [value, expected] of cases) {
    it(`reads ${expected} from "${value}"`, () => {
      assert.equal(getBatteryMah({ specifications: [{ key: 'Battery', value }] }), expected);
    });
  }

  it('counts a missing battery as 0', () => {
    assert.equal(getBatteryMah({ specifications: [{ key: 'RAM', value: '8 GB' }] }), 0);
  });
});
