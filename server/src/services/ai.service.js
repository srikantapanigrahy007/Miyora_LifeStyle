const crypto = require('crypto');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Brand = require('../models/Brand');
const Review = require('../models/Review');
const Order = require('../models/Order');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');
const { generateJson } = require('./gemini.service');
const {
  productDescriptionPrompt,
  reviewSummaryPrompt,
  shoppingAssistantPrompt,
} = require('../prompts/ai.prompts');

const MIN_REVIEWS_FOR_SUMMARY = 3;
const MAX_REVIEWS_IN_PROMPT = 40;
const MAX_ASSISTANT_PRODUCTS = 12;
const MAX_PRODUCTS_PER_NAME_WORD = 3;
const MAX_ASSISTANT_ORDERS = 3;

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'are', 'you', 'have', 'any', 'can', 'show', 'need', 'want',
  'looking', 'find', 'something', 'some', 'good', 'best', 'buy', 'please', 'what', 'which', 'under', 'below',
  'less', 'than', 'within', 'upto', 'price', 'budget', 'rupees', 'rs', 'inr', 'from', 'about', 'suggest',
  'recommend', 'give', 'get', 'me', 'my', 'is', 'there', 'do', 'does', 'cheap', 'around', 'max', 'maximum',
  'lakh', 'lakhs', 'lac', 'lacs',
  'has', 'had', 'was', 'were', 'how', 'why', 'who', 'when', 'where', 'will', 'would', 'should', 'could', 'its',
]);

const PHONE_WORDS = ['phone', 'mobile', 'smartphone'];
const PHONE_ACCESSORY_WORDS = ['case', 'cover', 'stand', 'mount', 'charger', 'cable', 'holder'];
const PHONE_TAG = 'smartphone';

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function generateProductDescription({ name, category, brand, specifications }) {
  const result = await generateJson(productDescriptionPrompt({ name, category, brand, specifications }));
  const description = typeof result?.description === 'string' ? result.description.trim() : '';
  const shortDescription = typeof result?.shortDescription === 'string' ? result.shortDescription.trim() : '';
  if (!description) {
    throw new ApiError(502, 'The AI service gave an unexpected answer. Please try again.');
  }
  return { description, shortDescription: shortDescription.slice(0, 300) };
}

function buildReviewsKey(reviews) {
  const fingerprint = reviews.map((review) => `${review._id}:${new Date(review.updatedAt).getTime()}`).join('|');
  return crypto.createHash('sha256').update(fingerprint).digest('hex');
}

async function getReviewSummary(productId) {
  const product = await Product.findOne({ _id: productId, isActive: true }).select('+reviewSummary');
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  const reviews = await Review.find({ product: product._id, isApproved: true })
    .sort({ createdAt: -1 })
    .select('rating title comment updatedAt');
  if (reviews.length < MIN_REVIEWS_FOR_SUMMARY) {
    return { summary: null };
  }

  const reviewsKey = buildReviewsKey(reviews);
  if (product.reviewSummary?.text && product.reviewSummary.reviewsKey === reviewsKey) {
    return { summary: product.reviewSummary.text };
  }

  try {
    const promptReviews = reviews
      .slice(0, MAX_REVIEWS_IN_PROMPT)
      .map((review) => ({ rating: review.rating, title: review.title, comment: review.comment }));
    const result = await generateJson(reviewSummaryPrompt(promptReviews));
    const text = typeof result?.summary === 'string' ? result.summary.trim() : '';
    if (!text) return { summary: null };

    await Product.updateOne(
      { _id: product._id },
      { $set: { reviewSummary: { text, reviewsKey, generatedAt: new Date() } } }
    );
    return { summary: text };
  } catch (err) {
    logger.warn(`Review summary skipped for product ${product._id}: ${err.message}`);
    return { summary: null };
  }
}

const PRICE_UNITS = { k: 1000, lakh: 100000, lakhs: 100000, lac: 100000, lacs: 100000 };

const PRICE_LIMIT_PATTERN =
  /(?:under|below|less than|within|upto|up to|max(?:imum)?|budget(?: of)?|cheaper than|<)\s*(?:rs\.?|inr|₹)?\s*(\d[\d,]*(?:\.\d+)?)\s*(k|lakhs?|lacs?)?\b/i;

function parsePriceLimit(question) {
  const match = question.match(PRICE_LIMIT_PATTERN);
  if (!match) return null;
  const amount = Number(match[1].replace(/,/g, ''));
  const unit = match[2] ? PRICE_UNITS[match[2].toLowerCase()] : 1;
  return Math.round(amount * unit);
}

function extractKeywords(question) {
  return question
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length >= 3 && !STOP_WORDS.has(word) && !/^\d+$/.test(word))
    .slice(0, 8);
}

function singular(word) {
  return word.length > 3 && word.endsWith('s') ? word.slice(0, -1) : word;
}

async function findMatchingCategoryIds(keywords) {
  if (keywords.length === 0) return [];
  const categories = await Category.find({ isActive: true }).select('name');
  const wanted = new Set(keywords.map(singular));
  return categories
    .filter((category) => category.name.toLowerCase().split(/\s+/).some((word) => wanted.has(singular(word))))
    .map((category) => category._id);
}

function isProductActive(product) {
  return Boolean(product.isActive && product.brand?.isActive !== false && product.category?.isActive !== false);
}

function toNameWords(text) {
  const words = text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word && !STOP_WORDS.has(word));
  return new Set(words.map(singular));
}

function isPhoneQuestion(question) {
  const words = toNameWords(question);
  return PHONE_WORDS.some((word) => words.has(word)) && !PHONE_ACCESSORY_WORDS.some((word) => words.has(word));
}

async function findNamedProducts(question, priceLimit, phonesOnly) {
  const questionWords = [...toNameWords(question.replace(PRICE_LIMIT_PATTERN, ' '))].filter(
    (word) => !phonesOnly || !PHONE_WORDS.includes(word)
  );
  const products = await Product.find({ isActive: true })
    .select('name price brand category tags isActive')
    .populate('brand', 'name isActive')
    .populate('category', 'name isActive')
    .lean();

  const candidates = products.filter(isProductActive).map((product) => {
    const nameWords = toNameWords(`${product.brand?.name || ''} ${product.name}`);
    return { product, matched: questionWords.filter((word) => nameWords.has(word)) };
  });

  const wordCounts = {};
  candidates.forEach(({ matched }) => {
    matched.forEach((word) => {
      wordCounts[word] = (wordCounts[word] || 0) + 1;
    });
  });
  candidates.forEach((candidate) => {
    candidate.score = candidate.matched.reduce((sum, word) => sum + 1 / wordCounts[word], 0);
  });

  const named = new Set();
  questionWords
    .filter((word) => wordCounts[word] && !/^\d+$/.test(word))
    .forEach((word) => {
      const matches = candidates.filter(({ matched }) => matched.includes(word));
      const bestScore = Math.max(...matches.map(({ score }) => score));
      const best = matches.filter(({ score }) => score === bestScore);
      if (best.length <= MAX_PRODUCTS_PER_NAME_WORD) best.forEach((candidate) => named.add(candidate));
    });

  const ids = [...named]
    .filter(({ product, matched }) => !priceLimit || product.price <= priceLimit || matched.length >= 2)
    .filter(({ product, matched }) => !phonesOnly || product.tags?.includes(PHONE_TAG) || matched.length >= 2)
    .sort((a, b) => b.score - a.score || a.product.name.length - b.product.name.length)
    .slice(0, MAX_ASSISTANT_PRODUCTS)
    .map(({ product }) => String(product._id));

  const fullProducts = await Product.find({ _id: { $in: ids } })
    .populate('brand', 'name isActive')
    .populate('category', 'name isActive');
  return fullProducts.sort((a, b) => ids.indexOf(String(a._id)) - ids.indexOf(String(b._id)));
}

function getBatteryMah(product) {
  const battery = product.specifications.find(({ key }) => key.toLowerCase() === 'battery');
  const match = battery?.value.match(/(\d[\d,]*)\s*mah/i);
  return match ? Number(match[1].replace(/,/g, '')) : 0;
}

function sortPhones(phones, question) {
  if (/\bbattery\b/i.test(question)) return phones.sort((a, b) => getBatteryMah(b) - getBatteryMah(a));
  if (/\b(cheapest|lowest price)\b/i.test(question)) return phones.sort((a, b) => a.price - b.price);
  if (/\b(most expensive|costliest)\b/i.test(question)) return phones.sort((a, b) => b.price - a.price);
  return phones;
}

async function findNamedPhoneBrandIds(question) {
  const text = question.replace(/\biphones?\b/gi, 'apple').replace(/\bredmi\b/gi, 'xiaomi');
  const phoneBrandIds = await Product.distinct('brand', { isActive: true, tags: PHONE_TAG });
  const brands = await Brand.find({ _id: { $in: phoneBrandIds } }).select('name');
  return brands
    .filter((brand) => new RegExp(`\\b${escapeRegex(brand.name)}\\b`, 'i').test(text))
    .map((brand) => brand._id);
}

async function findProductsForQuestion(question) {
  const priceLimit = parsePriceLimit(question);
  const keywords = extractKeywords(question);
  const categoryIds = await findMatchingCategoryIds(keywords);
  const phonesOnly = isPhoneQuestion(question);
  const namedProducts = await findNamedProducts(question, priceLimit, phonesOnly);

  const filter = { isActive: true };
  if (priceLimit) filter.price = { $lte: priceLimit };

  const conditions = [];
  keywords.forEach((word) => {
    const re = { $regex: escapeRegex(singular(word)), $options: 'i' };
    conditions.push({ name: re }, { tags: re }, { shortDescription: re });
  });
  if (categoryIds.length > 0) {
    conditions.push({ category: { $in: categoryIds } }, { subcategory: { $in: categoryIds } });
  }
  if (phonesOnly) {
    filter.tags = PHONE_TAG;
    const brandIds = await findNamedPhoneBrandIds(question);
    if (brandIds.length > 0) filter.brand = { $in: brandIds };
  } else if (conditions.length > 0) {
    filter.$or = conditions;
  }
  if (conditions.length === 0 && !priceLimit && !phonesOnly) return namedProducts;

  const products = await Product.find(filter)
    .sort({ rating: -1, createdAt: -1 })
    .limit(phonesOnly ? 0 : 30)
    .populate('brand', 'name isActive')
    .populate('category', 'name isActive');

  const namedIds = new Set(namedProducts.map((product) => String(product._id)));
  const otherProducts = products.filter((product) => isProductActive(product) && !namedIds.has(String(product._id)));
  if (phonesOnly) sortPhones(otherProducts, question);
  return [...namedProducts, ...otherProducts].slice(0, MAX_ASSISTANT_PRODUCTS);
}

function toSpecificationText(specifications = []) {
  return specifications.map(({ key, value }) => `${key}: ${value}`).join('; ');
}

function toProductLink(product) {
  return {
    _id: product._id,
    name: product.name,
    slug: product.slug,
    price: product.price,
    image: product.images?.[0]?.url || '',
  };
}

const ORDER_NUMBER_PATTERN = /\bMYR-?([A-Z0-9]{6,})\b/i;
const ORDER_QUESTION_PATTERNS = [
  /\bmy\s+(?:(?:most|last|latest|recent|previous|past|current|pending|first|\d+)\s+)*orders?\b(?!\s+of\b)/i,
  /\bmy\s+(?:package|parcel|shipment|refund)\b/i,
  /\btrack(?:ing)?\s+(?:(?:the|an?)\s+)?(?:orders?|package|parcel|shipment)\b/i,
  /\border\s+(?:status|tracking|history)\b/i,
  /\b(?:status\s+of|where\s+is|where's)\s+(?:the\s+)?order\b/i,
];

function isOrderQuestion(question) {
  return ORDER_NUMBER_PATTERN.test(question) || ORDER_QUESTION_PATTERNS.some((pattern) => pattern.test(question));
}

function toOrderCard(order) {
  const card = {
    _id: order._id,
    orderNumber: order.orderNumber,
    date: order.createdAt,
    items: order.items.map((item) => item.productName),
    totalAmount: order.totalAmount,
    orderStatus: order.orderStatus,
    paymentStatus: order.paymentStatus,
  };
  if (order.returnStatus && order.returnStatus !== 'NONE') card.returnStatus = order.returnStatus;
  if (order.refundStatus && order.refundStatus !== 'NONE') card.refundStatus = order.refundStatus;
  return card;
}

async function answerOrderQuestion(question, user, hasAuthHeader) {
  if (!user) {
    if (hasAuthHeader) throw new ApiError(401, 'Invalid or expired token');
    return { answer: 'Please log in to see your orders, then ask me again.', products: [], orders: [] };
  }

  const match = question.match(ORDER_NUMBER_PATTERN);
  if (match) {
    const orderNumber = `MYR-${match[1].toUpperCase()}`;
    const order = await Order.findOne({ user: user._id, orderNumber });
    if (!order) {
      return { answer: `I couldn't find order ${orderNumber} in your account.`, products: [], orders: [] };
    }
    return { answer: 'Here is your order:', products: [], orders: [toOrderCard(order)] };
  }

  const orders = await Order.find({ user: user._id }).sort({ createdAt: -1 }).limit(MAX_ASSISTANT_ORDERS);
  if (orders.length === 0) {
    return { answer: "You haven't placed any orders yet.", products: [], orders: [] };
  }
  const answer = orders.length === 1 ? 'Here is your latest order:' : 'Here are your latest orders:';
  return { answer, products: [], orders: orders.map(toOrderCard) };
}

async function askShoppingAssistant(question, user, hasAuthHeader) {
  if (isOrderQuestion(question)) return answerOrderQuestion(question, user, hasAuthHeader);

  const products = await findProductsForQuestion(question);
  if (products.length === 0) {
    return {
      answer: "Sorry, I couldn't find any products in our store that match that. Try different words or a higher budget.",
      products: [],
    };
  }

  const promptProducts = products.map((product) => ({
    id: String(product._id),
    name: product.name,
    brand: product.brand?.name || '',
    category: product.category?.name || '',
    price: product.price,
    rating: product.rating,
    inStock: product.stock > 0,
    summary: (product.shortDescription || '').slice(0, 200),
    specifications: toSpecificationText(product.specifications),
  }));

  try {
    const result = await generateJson(shoppingAssistantPrompt(question, promptProducts));
    const answer = typeof result?.answer === 'string' ? result.answer.trim() : '';
    const pickedIds = new Set(Array.isArray(result?.productIds) ? result.productIds.map(String) : []);
    const picked = products.filter((product) => pickedIds.has(String(product._id)));
    if (!answer) throw new ApiError(502, 'Empty answer');
    return { answer, products: picked.map(toProductLink) };
  } catch (err) {
    logger.warn(`Shopping assistant fell back to plain search: ${err.message}`);
    return {
      answer: 'The AI assistant is unavailable right now, but these products match your search:',
      products: products.map(toProductLink),
    };
  }
}

module.exports = {
  generateProductDescription,
  getReviewSummary,
  askShoppingAssistant,
  isOrderQuestion,
  parsePriceLimit,
  getBatteryMah,
};
