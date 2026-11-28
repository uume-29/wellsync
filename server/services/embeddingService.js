const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

let GoogleGenerativeAI = null;
try {
  const genaiModule = require('@google/generative-ai');
  GoogleGenerativeAI = genaiModule.GoogleGenerativeAI;
} catch (e) {
  try {
    const rootGenai = require(path.join(__dirname, '../../node_modules/@google/generative-ai'));
    GoogleGenerativeAI = rootGenai.GoogleGenerativeAI;
  } catch (err2) {
    // Gracefully handle if package is missing
  }
}

const DEFAULT_EMBEDDING_MODEL = process.env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-001';
const DEFAULT_DIMENSIONS = parseInt(process.env.GEMINI_EMBEDDING_DIMENSIONS, 10) || 768;

// In-memory query embedding cache (caps at 200 entries to prevent memory growth)
const embeddingCache = new Map();
const MAX_CACHE_SIZE = 200;

/**
 * Sanitizes errors so API keys and secrets are never leaked
 */
const sanitizeError = (errMsg) => {
  if (!errMsg) return 'Embedding service error occurred';
  return errMsg
    .replace(/key=[^&\s]+/gi, 'key=***')
    .replace(/AIza[0-9A-Za-z_-]{35}/g, '***');
};

/**
 * Validates and normalizes text for embedding
 */
const validateText = (text) => {
  if (typeof text !== 'string' || !text.trim()) {
    throw new Error('Embedding input text must be a non-empty string');
  }
  // Trim and cap maximum character length to prevent buffer overruns
  const cleaned = text.trim();
  if (cleaned.length > 8000) {
    return cleaned.slice(0, 8000);
  }
  return cleaned;
};

/**
 * Generates an embedding vector for a single text string using Gemini API
 * 
 * @param {string} text - Text to embed
 * @param {object} options - Optional configuration { model, dimensions, useCache }
 * @returns {Promise<number[]>} Array of floating-point numbers
 */
const generateEmbedding = async (text, options = {}) => {
  const cleanedText = validateText(text);
  const modelName = options.model || DEFAULT_EMBEDDING_MODEL;
  const dimensions = options.dimensions || DEFAULT_DIMENSIONS;
  const useCache = options.useCache !== false;

  const cacheKey = `${modelName}:${dimensions}:${cleanedText.slice(0, 200)}:${cleanedText.length}`;
  if (useCache && embeddingCache.has(cacheKey)) {
    return embeddingCache.get(cacheKey);
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment variables.');
  }

  if (!GoogleGenerativeAI) {
    throw new Error('@google/generative-ai package is not available.');
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: modelName });

    const response = await model.embedContent({
      content: { parts: [{ text: cleanedText }] },
      outputDimensionality: dimensions,
    });

    if (!response || !response.embedding || !Array.isArray(response.embedding.values)) {
      throw new Error(`Embedding response format invalid from model ${modelName}`);
    }

    const vector = response.embedding.values;

    if (vector.length !== dimensions) {
      console.warn(`[EmbeddingService] Dimension mismatch: expected ${dimensions}, received ${vector.length}.`);
    }

    // Cache successful vector
    if (useCache) {
      if (embeddingCache.size >= MAX_CACHE_SIZE) {
        const firstKey = embeddingCache.keys().next().value;
        embeddingCache.delete(firstKey);
      }
      embeddingCache.set(cacheKey, vector);
    }

    return vector;
  } catch (error) {
    const safeMsg = sanitizeError(error.message);
    console.error(`[EmbeddingService Error] Failed to generate embedding with model ${modelName}: ${safeMsg}`);
    throw new Error(`Failed to generate embedding: ${safeMsg}`);
  }
};

/**
 * Generates embeddings for an array of texts with concurrency control
 * 
 * @param {string[]} texts - Array of strings
 * @param {object} options - { concurrency, model, dimensions }
 * @returns {Promise<Array<number[]>>}
 */
const generateBatchEmbeddings = async (texts, options = {}) => {
  if (!Array.isArray(texts) || texts.length === 0) {
    return [];
  }

  const concurrency = options.concurrency || 3;
  const results = new Array(texts.length);

  for (let i = 0; i < texts.length; i += concurrency) {
    const batch = texts.slice(i, i + concurrency);
    const batchPromises = batch.map(async (text, batchIndex) => {
      const actualIndex = i + batchIndex;
      try {
        const vector = await generateEmbedding(text, options);
        results[actualIndex] = vector;
      } catch (err) {
        throw new Error(`Batch embedding failed at index ${actualIndex}: ${err.message}`);
      }
    });

    await Promise.all(batchPromises);
    // Slight pause between batches to respect rate limits
    if (i + concurrency < texts.length) {
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
  }

  return results;
};

module.exports = {
  generateEmbedding,
  generateBatchEmbeddings,
  DEFAULT_EMBEDDING_MODEL,
  DEFAULT_DIMENSIONS,
};
