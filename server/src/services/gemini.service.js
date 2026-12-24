const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');

const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
const REQUEST_TIMEOUT_MS = 20000;

function isConfigured() {
  return Boolean(env.gemini.apiKey && env.gemini.model);
}

const RETRY_DELAYS_MS = [1500, 3000, 6000];

function callGemini(prompt) {
  return fetch(`${GEMINI_BASE_URL}/${encodeURIComponent(env.gemini.model)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.gemini.apiKey },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.4, responseMimeType: 'application/json' },
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
}

async function generateJson(prompt) {
  if (!isConfigured()) {
    throw new ApiError(503, 'AI features are not set up on this server yet.');
  }

  let response;
  try {
    response = await callGemini(prompt);
    for (const delay of RETRY_DELAYS_MS) {
      if (response.status !== 503) break;
      await new Promise((resolve) => setTimeout(resolve, delay));
      response = await callGemini(prompt);
    }
  } catch (err) {
    logger.error('Gemini request failed:', { message: err.message });
    throw new ApiError(502, 'The AI service could not be reached. Please try again.');
  }

  if (response.status === 429) {
    throw new ApiError(429, 'The AI service is busy right now. Please try again in a minute.');
  }
  if (!response.ok) {
    logger.error('Gemini returned an error status:', { status: response.status });
    throw new ApiError(502, 'The AI service is unavailable right now. Please try again later.');
  }

  const data = await response.json().catch(() => null);
  const text = (data?.candidates?.[0]?.content?.parts || []).map((part) => part.text || '').join('');
  try {
    return JSON.parse(text);
  } catch (err) {
    logger.warn('Gemini returned a response that is not valid JSON');
    throw new ApiError(502, 'The AI service gave an unexpected answer. Please try again.');
  }
}

module.exports = { generateJson, isConfigured };
