const mongoose = require('mongoose');
const { retrieveRelevantChunks, checkVectorSearchStatus } = require('../services/ragRetrievalService');
const {
  ingestAllDocuments,
  getKnowledgeStats,
  deleteDocument,
} = require('../services/ragIngestionService');
const { generateGroundedAnswer } = require('../services/ragAnswerService');
const { DEFAULT_EMBEDDING_MODEL, DEFAULT_DIMENSIONS } = require('../services/embeddingService');
const Conversation = require('../models/Conversation');
const { generateConversationTitle } = require('../services/conversationService');
const curatedKnowledgeBase = require('../data/knowledgeBaseData');

// In-memory sliding window rate limiter (configurable per minute)
const rateLimitMap = new Map();
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = parseInt(process.env.RAG_RATE_LIMIT_PER_MINUTE, 10) || 60;

const isRateLimited = (identifier) => {
  const now = Date.now();
  const userTimestamps = rateLimitMap.get(identifier) || [];
  // Filter out timestamps older than the window
  const activeTimestamps = userTimestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);

  if (activeTimestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    rateLimitMap.set(identifier, activeTimestamps);
    return true;
  }

  activeTimestamps.push(now);
  rateLimitMap.set(identifier, activeTimestamps);

  // Periodically clean stale entries from map
  if (rateLimitMap.size > 1000) {
    for (const [key, timestamps] of rateLimitMap.entries()) {
      if (timestamps.every((t) => now - t >= RATE_LIMIT_WINDOW_MS)) {
        rateLimitMap.delete(key);
      }
    }
  }

  return false;
};

/**
 * @desc    Generate a grounded wellness answer using RAG
 * @route   POST /api/rag/answer
 * @access  Private
 */
const answerQuestion = async (req, res) => {
  try {
    const rawQuery = req.body.query || req.body.question;
    const { limit, category, minScore, conversationHistory, conversationId } = req.body;

    // Rate Limiting Check
    const userIdentifier = req.user?._id?.toString() || req.ip || 'anonymous';
    if (isRateLimited(userIdentifier)) {
      return res.status(429).json({
        success: false,
        message: 'Query rate limit exceeded. Please wait a moment before asking another question.',
      });
    }

    if (!rawQuery || typeof rawQuery !== 'string' || !rawQuery.trim()) {
      return res.status(400).json({
        success: false,
        message: 'A non-empty "query" or "question" string is required.',
      });
    }

    if (rawQuery.trim().length > 500) {
      return res.status(400).json({
        success: false,
        message: 'Query length must not exceed 500 characters.',
      });
    }

    if (conversationHistory !== undefined && !Array.isArray(conversationHistory)) {
      return res.status(400).json({
        success: false,
        message: 'conversationHistory must be an array of messages if provided.',
      });
    }

    // Retrieve active conversation if conversationId is provided
    let conversation = null;
    if (conversationId) {
      if (!mongoose.isValidObjectId(conversationId)) {
        return res.status(404).json({
          success: false,
          message: 'Conversation not found',
        });
      }
      conversation = await Conversation.findOne({
        _id: conversationId,
        userId: req.user?._id,
      });
      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: 'Conversation not found',
        });
      }
    }

    // Derive effective conversation history from database messages or fallback to client payload
    let effectiveHistory = [];
    if (conversation && Array.isArray(conversation.messages) && conversation.messages.length > 0) {
      effectiveHistory = conversation.messages
        .filter((m) => m && m.text)
        .slice(-6)
        .map((m) => ({
          sender: m.sender === 'user' ? 'user' : 'assistant',
          text: String(m.text).slice(0, 1000),
        }));
    } else if (Array.isArray(conversationHistory)) {
      effectiveHistory = conversationHistory;
    }

    const result = await generateGroundedAnswer(rawQuery.trim(), {
      limit: limit ? parseInt(limit, 10) : 3,
      category: category || null,
      minScore: minScore !== undefined ? parseFloat(minScore) : 0.55,
      conversationHistory: effectiveHistory,
    });

    if (!result.success) {
      return res.status(503).json(result);
    }

    // Persist messages to MongoDB Atlas conversation
    const userMsg = {
      messageId: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      sender: 'user',
      text: rawQuery.trim(),
      timestamp: new Date(),
    };

    const assistantMsg = {
      messageId: `asst-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      sender: 'assistant',
      text: result.answer,
      timestamp: new Date(),
      grounded: Boolean(result.grounded),
      citations: Array.isArray(result.citations) ? result.citations : [],
      retrieval: result.retrieval || null,
      modelUsed: result.modelUsed || null,
    };

    if (conversation) {
      if (conversation.title === 'New Conversation' || conversation.messages.length === 0) {
        conversation.title = generateConversationTitle(rawQuery.trim());
      }
      conversation.messages.push(userMsg, assistantMsg);
      await conversation.save();
      result.conversationId = conversation._id;
      result.conversationTitle = conversation.title;
    } else if (req.user?._id) {
      const newConv = new Conversation({
        userId: req.user._id,
        title: generateConversationTitle(rawQuery.trim()),
        messages: [userMsg, assistantMsg],
      });
      await newConv.save();
      result.conversationId = newConv._id;
      result.conversationTitle = newConv.title;
    }

    return res.status(200).json(result);
  } catch (error) {
    console.error('[RAG Controller Error] Answer generation error:', error.message);
    return res.status(500).json({
      success: false,
      message: error.message || 'Error generating grounded answer',
    });
  }
};

/**
 * @desc    Retrieve relevant knowledge chunks via vector similarity
 * @route   POST /api/rag/retrieve
 * @access  Private
 */
const retrieveKnowledge = async (req, res) => {
  try {
    const { query, limit, category, documentType, minScore } = req.body;

    if (!query || typeof query !== 'string' || !query.trim()) {
      return res.status(400).json({
        success: false,
        message: 'A non-empty "query" string is required.',
      });
    }

    if (query.trim().length > 500) {
      return res.status(400).json({
        success: false,
        message: 'Query length must not exceed 500 characters.',
      });
    }

    const retrievalResult = await retrieveRelevantChunks({
      query: query.trim(),
      limit: limit ? parseInt(limit, 10) : 5,
      category: category || null,
      documentType: documentType || null,
      minScore: minScore !== undefined ? parseFloat(minScore) : 0.45,
    });

    return res.status(200).json(retrievalResult);
  } catch (error) {
    console.error('[RAG Controller Error] Retrieve error:', error.message);
    return res.status(500).json({
      success: false,
      message: error.message || 'Error executing knowledge retrieval',
    });
  }
};

/**
 * @desc    Ingest curated reference documents into vector store
 * @route   POST /api/rag/ingest
 * @access  Private (Admin only for custom documents; re-seeding curated KB allowed)
 */
const ingestKnowledge = async (req, res) => {
  try {
    const { documents, overwrite = false } = req.body;

    // Security Check: Only administrators are authorized to inject custom documents
    if (Array.isArray(documents) && documents.length > 0 && req.user?.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Only administrators are authorized to inject custom knowledge base documents.',
      });
    }

    const docsToIngest = req.user?.role === 'admin' && Array.isArray(documents) && documents.length > 0
      ? documents
      : curatedKnowledgeBase;

    const result = await ingestAllDocuments(docsToIngest, { overwrite: Boolean(overwrite) });

    return res.status(200).json(result);
  } catch (error) {
    console.error('[RAG Controller Error] Ingestion error:', error.message);
    return res.status(500).json({
      success: false,
      message: error.message || 'Error executing knowledge ingestion',
    });
  }
};

/**
 * @desc    Get RAG subsystem status, index health, and knowledge statistics
 * @route   GET /api/rag/status
 * @access  Private
 */
const getRagStatus = async (req, res) => {
  try {
    const [knowledgeStats, vectorStatus] = await Promise.all([
      getKnowledgeStats(),
      checkVectorSearchStatus(),
    ]);

    return res.status(200).json({
      success: true,
      service: 'WellSync RAG Retrieval Subsystem',
      embeddingConfig: {
        model: DEFAULT_EMBEDDING_MODEL,
        dimensions: DEFAULT_DIMENSIONS,
      },
      vectorSearchIndex: vectorStatus,
      knowledgeBase: knowledgeStats,
    });
  } catch (error) {
    console.error('[RAG Controller Error] Status error:', error.message);
    return res.status(500).json({
      success: false,
      message: error.message || 'Error checking RAG status',
    });
  }
};

module.exports = {
  answerQuestion,
  retrieveKnowledge,
  ingestKnowledge,
  getRagStatus,
};
