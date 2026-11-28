const crypto = require('crypto');
const KnowledgeChunk = require('../models/KnowledgeChunk');
const { generateBatchEmbeddings, generateEmbedding } = require('./embeddingService');

/**
 * Text normalization utility
 */
const normalizeText = (text) => {
  if (typeof text !== 'string') return '';
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[\u2018\u2019]/g, "'") // curly single quotes
    .replace(/[\u201C\u201D]/g, '"') // curly double quotes
    .replace(/[\u2013\u2014]/g, '-') // en-dash and em-dash
    .replace(/[ \t]+/g, ' ') // multiple spaces/tabs to single space
    .replace(/\n{3,}/g, '\n\n') // maximum 2 consecutive newlines
    .trim();
};

/**
 * Approximate token count calculator (~4 characters per English token)
 */
const estimateTokenCount = (text) => {
  if (!text) return 0;
  return Math.ceil(text.length / 4);
};

/**
 * Generates deterministic SHA-256 hash for chunk deduplication
 */
const computeContentHash = (documentId, chunkIndex, content) => {
  return crypto
    .createHash('sha256')
    .update(`${documentId}:${chunkIndex}:${content.trim()}`)
    .digest('hex');
};

/**
 * Splits document text into chunks preserving natural boundaries
 * 
 * Strategy Rationale:
 * Nutrition & clinical guidance documents contain connected assertions (e.g., RDA values,
 * bio-availability pairings like iron + Vitamin C, temperature rules).
 * Splitting strictly by character count cuts numbers or warnings in half.
 * This chunker splits hierarchically:
 * 1. Double newlines (paragraphs)
 * 2. Single newlines
 * 3. Sentence boundaries ('. ', '? ', '! ')
 * 4. Word boundaries
 * 
 * Target size: 1600-2200 characters (~400-500 tokens).
 * Overlap: 200 characters to maintain context across adjacent chunks.
 *
 * @param {string} text - Cleaned document text
 * @param {object} options - { chunkSize = 1800, overlap = 200 }
 * @returns {string[]} Array of chunk text strings
 */
const chunkText = (text, options = {}) => {
  const normalized = normalizeText(text);
  if (!normalized) return [];

  const chunkSize = options.chunkSize || 1800;
  const overlap = options.overlap || 200;

  // If text fits in a single chunk, return it immediately
  if (normalized.length <= chunkSize) {
    return [normalized];
  }

  // Split into structural paragraphs first
  const paragraphs = normalized.split(/\n\n+/);
  const chunks = [];
  let currentChunk = '';

  for (let pIndex = 0; pIndex < paragraphs.length; pIndex++) {
    const paragraph = paragraphs[pIndex].trim();
    if (!paragraph) continue;

    // If paragraph itself exceeds chunkSize, split it by sentence
    if (paragraph.length > chunkSize) {
      const sentences = paragraph.match(/[^.!?]+[.!?]+(\s+|$)|[^.!?]+$/g) || [paragraph];

      for (const sentence of sentences) {
        const trimmedSentence = sentence.trim();
        if (!trimmedSentence) continue;

        if (currentChunk.length + trimmedSentence.length + 1 <= chunkSize) {
          currentChunk = currentChunk ? `${currentChunk} ${trimmedSentence}` : trimmedSentence;
        } else {
          if (currentChunk) {
            chunks.push(currentChunk);
            // Retain overlap from end of previous chunk
            const overlapText = currentChunk.slice(Math.max(0, currentChunk.length - overlap));
            currentChunk = `${overlapText} ${trimmedSentence}`.trim();
          } else {
            // Very long sentence exceeds chunkSize: push directly
            chunks.push(trimmedSentence);
            currentChunk = '';
          }
        }
      }
    } else {
      // Normal paragraph
      if (currentChunk.length + paragraph.length + 2 <= chunkSize) {
        currentChunk = currentChunk ? `${currentChunk}\n\n${paragraph}` : paragraph;
      } else {
        chunks.push(currentChunk);
        const overlapText = currentChunk.slice(Math.max(0, currentChunk.length - overlap));
        currentChunk = `${overlapText}\n\n${paragraph}`.trim();
      }
    }
  }

  if (currentChunk && !chunks.includes(currentChunk)) {
    chunks.push(currentChunk);
  }

  return chunks;
};

/**
 * Ingests a single document, chunks it, generates embeddings, and saves to MongoDB.
 * Completely idempotent: chunks with matching contentHash are preserved, not duplicated.
 * 
 * @param {object} doc - Document object matching knowledge base structure
 * @param {object} options - { overwrite: boolean, chunkSize: number, overlap: number }
 * @returns {Promise<object>} Summary of ingested document
 */
const ingestDocument = async (doc, options = {}) => {
  if (!doc || !doc.documentId || !doc.content || !doc.title) {
    throw new Error('Document must have documentId, title, and content');
  }

  const chunks = chunkText(doc.content, options);
  const totalChunks = chunks.length;
  let createdCount = 0;
  let skippedCount = 0;
  let updatedCount = 0;

  // If overwrite is requested, clear existing chunks for this documentId
  if (options.overwrite) {
    await KnowledgeChunk.deleteMany({ documentId: doc.documentId });
  }

  for (let i = 0; i < chunks.length; i++) {
    const chunkContent = chunks[i];
    const contentHash = computeContentHash(doc.documentId, i, chunkContent);

    // Check if chunk with identical hash already exists
    const existing = await KnowledgeChunk.findOne({ contentHash });
    if (existing && !options.overwrite) {
      skippedCount++;
      continue;
    }

    // Generate real vector embedding
    const embedding = await generateEmbedding(chunkContent);

    const chunkDoc = {
      documentId: doc.documentId,
      chunkIndex: i,
      totalChunks,
      title: doc.title,
      content: chunkContent,
      contentHash,
      sourceUrl: doc.sourceUrl || '',
      sourceTitle: doc.sourceTitle || doc.title,
      publishedDate: doc.publishedDate || '',
      category: doc.category || 'general_nutrition',
      documentType: doc.documentType || 'curated_reference',
      tags: Array.isArray(doc.tags) ? doc.tags : [],
      embedding,
      tokenCount: estimateTokenCount(chunkContent),
    };

    if (existing && options.overwrite) {
      await KnowledgeChunk.updateOne({ contentHash }, { $set: chunkDoc });
      updatedCount++;
    } else {
      await KnowledgeChunk.create(chunkDoc);
      createdCount++;
    }
  }

  return {
    documentId: doc.documentId,
    totalChunks,
    createdCount,
    skippedCount,
    updatedCount,
  };
};

/**
 * Ingests a list of knowledge base documents idempotently
 * 
 * @param {Array<object>} documents - Array of document definitions
 * @param {object} options - Ingestion options
 * @returns {Promise<object>} Batch ingestion summary
 */
const ingestAllDocuments = async (documents, options = {}) => {
  if (!Array.isArray(documents) || documents.length === 0) {
    return { success: true, processedDocuments: 0, totalChunksCreated: 0 };
  }

  const results = [];
  let totalCreated = 0;
  let totalSkipped = 0;

  for (const doc of documents) {
    try {
      const summary = await ingestDocument(doc, options);
      results.push(summary);
      totalCreated += summary.createdCount;
      totalSkipped += summary.skippedCount;
    } catch (err) {
      console.error(`[Ingestion Error] Failed to ingest ${doc.documentId}:`, err.message);
      results.push({
        documentId: doc.documentId,
        error: err.message,
      });
    }
  }

  return {
    success: true,
    processedDocuments: documents.length,
    totalCreated,
    totalSkipped,
    details: results,
  };
};

/**
 * Deletes all chunks associated with a documentId
 */
const deleteDocument = async (documentId) => {
  if (!documentId) throw new Error('documentId is required');
  const result = await KnowledgeChunk.deleteMany({ documentId });
  return {
    success: true,
    documentId,
    deletedCount: result.deletedCount,
  };
};

/**
 * Retrieves statistics about indexed knowledge base chunks
 */
const getKnowledgeStats = async () => {
  const totalChunks = await KnowledgeChunk.countDocuments();
  const categories = await KnowledgeChunk.aggregate([
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
  const documents = await KnowledgeChunk.aggregate([
    { $group: { _id: '$documentId', count: { $sum: 1 }, title: { $first: '$title' } } },
    { $sort: { _id: 1 } },
  ]);

  return {
    totalChunks,
    categoryBreakdown: categories.map((c) => ({ category: c._id, count: c.count })),
    documentBreakdown: documents.map((d) => ({ documentId: d._id, title: d.title, chunkCount: d.count })),
  };
};

module.exports = {
  normalizeText,
  estimateTokenCount,
  computeContentHash,
  chunkText,
  ingestDocument,
  ingestAllDocuments,
  deleteDocument,
  getKnowledgeStats,
};
