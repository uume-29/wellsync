const KnowledgeChunk = require('../models/KnowledgeChunk');
const { generateEmbedding } = require('./embeddingService');

/**
 * Calculates cosine similarity between two numeric vectors
 * cosSim(A, B) = dot(A, B) / (norm(A) * norm(B))
 */
const cosineSimilarity = (vecA, vecB) => {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  if (denominator === 0) return 0;
  return dotProduct / denominator;
};

/**
 * Checks Atlas Vector Search index status
 */
const checkVectorSearchStatus = async () => {
  try {
    const coll = KnowledgeChunk.collection;
    const indexes = await coll.listSearchIndexes().toArray();
    const vectorIndex = indexes.find(
      (idx) => idx.name === 'vector_index' || idx.type === 'vectorSearch'
    );

    if (!vectorIndex) {
      return {
        status: 'NOT_FOUND',
        queryable: false,
        message: 'Atlas Vector Search index "vector_index" does not exist yet.',
      };
    }

    return {
      status: vectorIndex.status || (vectorIndex.queryable ? 'READY' : 'BUILDING'),
      queryable: Boolean(vectorIndex.queryable),
      indexName: vectorIndex.name,
      id: vectorIndex.id,
      definition: vectorIndex.latestDefinition,
    };
  } catch (err) {
    return {
      status: 'UNAVAILABLE',
      queryable: false,
      message: err.message,
    };
  }
};

/**
 * Executes cosine similarity search in application memory as a reliable fallback
 * when Atlas Vector Search index is PENDING or building
 */
const fallbackVectorSearch = async (queryVector, { limit = 5, category, documentType, minScore = 0.4 }) => {
  const scoreThreshold = minScore !== undefined && !isNaN(parseFloat(minScore)) ? parseFloat(minScore) : 0.4;
  const filter = {};
  if (category) filter.category = category;
  if (documentType) filter.documentType = documentType;

  // Retrieve candidate chunks with their stored embeddings
  const chunks = await KnowledgeChunk.find(filter)
    .select('documentId chunkIndex totalChunks title content sourceUrl sourceTitle publishedDate category documentType tags embedding')
    .lean();

  if (!chunks || chunks.length === 0) {
    return [];
  }

  // Calculate similarity for every candidate chunk
  const scored = chunks.map((chunk) => {
    const score = cosineSimilarity(queryVector, chunk.embedding);
    const { embedding, ...chunkWithoutEmbedding } = chunk;
    return {
      ...chunkWithoutEmbedding,
      score: parseFloat(score.toFixed(4)),
    };
  });

  // Sort descending by similarity score
  scored.sort((a, b) => b.score - a.score);

  // Filter by minScore and take top limit
  return scored.filter((item) => item.score >= scoreThreshold).slice(0, limit);
};

/**
 * Core Retrieval-Augmented Generation retrieval function.
 * 
 * Flow:
 * 1. Validate and clean user query
 * 2. Generate vector embedding using Gemini API
 * 3. Execute MongoDB Atlas Vector Search ($vectorSearch)
 * 4. Fall back seamlessly to memory-based cosine similarity if Atlas index is PENDING
 * 5. Apply score threshold and format clean results
 * 
 * @param {object} params - { query, limit = 5, category, documentType, minScore = 0.45 }
 * @returns {Promise<object>} { success, query, count, results, engine, totalRetrieved }
 */
const retrieveRelevantChunks = async ({
  query,
  limit = 5,
  category = null,
  documentType = null,
  minScore = 0.45,
}) => {
  // 1. Query Validation
  if (!query || typeof query !== 'string' || !query.trim()) {
    throw new Error('A valid, non-empty query string is required for retrieval.');
  }

  const cleanedQuery = query.trim();
  if (cleanedQuery.length > 500) {
    throw new Error('Query string exceeds maximum permitted length of 500 characters.');
  }

  const retrievalLimit = Math.max(1, Math.min(parseInt(limit, 10) || 5, 20));
  const scoreThreshold = minScore !== undefined && !isNaN(parseFloat(minScore)) ? parseFloat(minScore) : 0.45;

  // 2. Generate Query Embedding
  const queryVector = await generateEmbedding(cleanedQuery);

  // 3. Build Vector Search Filter if requested
  const filter = {};
  if (category) filter.category = category;
  if (documentType) filter.documentType = documentType;
  const hasFilter = Object.keys(filter).length > 0;

  let results = [];
  let retrievalEngine = 'atlas_vector_search';
  let fallbackReason = null;

  try {
    const pipeline = [
      {
        $vectorSearch: {
          index: 'vector_index',
          path: 'embedding',
          queryVector: queryVector,
          numCandidates: Math.max(retrievalLimit * 10, 50),
          limit: retrievalLimit,
          ...(hasFilter ? { filter } : {}),
        },
      },
      {
        $project: {
          documentId: 1,
          chunkIndex: 1,
          totalChunks: 1,
          title: 1,
          content: 1,
          sourceUrl: 1,
          sourceTitle: 1,
          publishedDate: 1,
          category: 1,
          documentType: 1,
          tags: 1,
          score: { $meta: 'vectorSearchScore' },
        },
      },
    ];

    const atlasResults = await KnowledgeChunk.aggregate(pipeline);

    // Apply minimum score threshold
    results = atlasResults
      .filter((doc) => doc.score >= scoreThreshold)
      .map((doc) => ({
        id: doc._id,
        documentId: doc.documentId,
        chunkIndex: doc.chunkIndex,
        totalChunks: doc.totalChunks,
        title: doc.title,
        content: doc.content,
        sourceUrl: doc.sourceUrl,
        sourceTitle: doc.sourceTitle,
        publishedDate: doc.publishedDate,
        category: doc.category,
        documentType: doc.documentType,
        tags: doc.tags,
        score: parseFloat(doc.score.toFixed(4)),
      }));
  } catch (vectorSearchError) {
    // Atlas Vector Search error handling (index pending, not found, or cluster building)
    retrievalEngine = 'vector_cosine_fallback';
    fallbackReason = vectorSearchError.message;
    console.warn(
      `[RAG Retrieval Notice] Atlas $vectorSearch unavailable (${vectorSearchError.message}). Executing accurate cosine similarity fallback.`
    );

    results = await fallbackVectorSearch(queryVector, {
      limit: retrievalLimit,
      category,
      documentType,
      minScore: scoreThreshold,
    });
  }

  return {
    success: true,
    query: cleanedQuery,
    count: results.length,
    results,
    engine: retrievalEngine,
    ...(fallbackReason ? { fallbackReason } : {}),
  };
};

module.exports = {
  retrieveRelevantChunks,
  cosineSimilarity,
  checkVectorSearchStatus,
  fallbackVectorSearch,
};
