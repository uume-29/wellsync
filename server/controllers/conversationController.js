const mongoose = require('mongoose');
const Conversation = require('../models/Conversation');
const { generateConversationTitle, sanitizeTitle } = require('../services/conversationService');

/**
 * Escapes special regex characters in a search string
 */
const escapeRegex = (str) => {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

/**
 * @desc    List all conversations for the authenticated user
 * @route   GET /api/rag/conversations
 * @access  Private
 */
const listConversations = async (req, res) => {
  try {
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    const { search, limit = 50, skip = 0 } = req.query;
    const filter = { userId };

    if (search && typeof search === 'string' && search.trim()) {
      const cleanSearch = escapeRegex(search.trim());
      filter.$or = [
        { title: { $regex: cleanSearch, $options: 'i' } },
        { 'messages.text': { $regex: cleanSearch, $options: 'i' } },
      ];
    }

    const conversations = await Conversation.find(filter)
      .sort({ updatedAt: -1 })
      .skip(Math.max(0, parseInt(skip, 10) || 0))
      .limit(Math.min(100, Math.max(1, parseInt(limit, 10) || 50)))
      .select('_id title createdAt updatedAt messages')
      .lean();

    // Map summary so sidebar load is fast and lightweight
    const summaries = conversations.map((conv) => {
      const msgs = conv.messages || [];
      const lastMsg = msgs.length > 0 ? msgs[msgs.length - 1] : null;
      return {
        _id: conv._id,
        title: conv.title,
        messageCount: msgs.length,
        lastMessagePreview: lastMsg ? lastMsg.text.slice(0, 80) : null,
        createdAt: conv.createdAt,
        updatedAt: conv.updatedAt,
      };
    });

    return res.status(200).json({
      success: true,
      count: summaries.length,
      conversations: summaries,
    });
  } catch (error) {
    console.error('[Conversation Controller Error] List error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve conversations',
    });
  }
};

/**
 * @desc    Create a new empty conversation or conversation with initial message
 * @route   POST /api/rag/conversations
 * @access  Private
 */
const createConversation = async (req, res) => {
  try {
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    const { title, initialMessage } = req.body;
    let convTitle = sanitizeTitle(title || 'New Conversation');

    const messages = [];
    if (initialMessage && initialMessage.text) {
      messages.push({
        messageId: initialMessage.messageId || `msg-${Date.now()}`,
        sender: initialMessage.sender === 'user' ? 'user' : 'assistant',
        text: String(initialMessage.text).slice(0, 4000),
        timestamp: initialMessage.timestamp ? new Date(initialMessage.timestamp) : new Date(),
        grounded: Boolean(initialMessage.grounded),
        citations: Array.isArray(initialMessage.citations) ? initialMessage.citations : [],
        retrieval: initialMessage.retrieval || null,
        modelUsed: initialMessage.modelUsed || null,
      });

      if (!title) {
        convTitle = generateConversationTitle(initialMessage.text);
      }
    }

    const newConversation = await Conversation.create({
      userId,
      title: convTitle,
      messages,
    });

    return res.status(201).json({
      success: true,
      conversation: newConversation,
    });
  } catch (error) {
    console.error('[Conversation Controller Error] Create error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to create conversation',
    });
  }
};

/**
 * @desc    Get a single conversation by ID (tenant isolated)
 * @route   GET /api/rag/conversations/:id
 * @access  Private
 */
const getConversation = async (req, res) => {
  try {
    const userId = req.user?._id;
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found',
      });
    }

    const conversation = await Conversation.findOne({
      _id: id,
      userId,
    }).lean();

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found',
      });
    }

    return res.status(200).json({
      success: true,
      conversation,
    });
  } catch (error) {
    console.error('[Conversation Controller Error] Get error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve conversation',
    });
  }
};

/**
 * @desc    Rename a conversation (tenant isolated)
 * @route   PATCH /api/rag/conversations/:id
 * @access  Private
 */
const renameConversation = async (req, res) => {
  try {
    const userId = req.user?._id;
    const { id } = req.params;
    const { title } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found',
      });
    }

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'A non-empty title string is required',
      });
    }

    const cleanTitle = sanitizeTitle(title);

    const updated = await Conversation.findOneAndUpdate(
      { _id: id, userId },
      { $set: { title: cleanTitle } },
      { returnDocument: 'after' }
    ).lean();

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found',
      });
    }

    return res.status(200).json({
      success: true,
      conversation: updated,
    });
  } catch (error) {
    console.error('[Conversation Controller Error] Rename error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to rename conversation',
    });
  }
};

/**
 * @desc    Delete a single conversation (tenant isolated)
 * @route   DELETE /api/rag/conversations/:id
 * @access  Private
 */
const deleteConversation = async (req, res) => {
  try {
    const userId = req.user?._id;
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found',
      });
    }

    const deleted = await Conversation.findOneAndDelete({
      _id: id,
      userId,
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Conversation deleted successfully',
      deletedId: id,
    });
  } catch (error) {
    console.error('[Conversation Controller Error] Delete error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete conversation',
    });
  }
};

/**
 * @desc    Clear all conversations for the authenticated user
 * @route   DELETE /api/rag/conversations
 * @access  Private
 */
const clearAllConversations = async (req, res) => {
  try {
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    const result = await Conversation.deleteMany({ userId });

    return res.status(200).json({
      success: true,
      message: 'All conversations cleared successfully',
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    console.error('[Conversation Controller Error] Clear all error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to clear conversations',
    });
  }
};

module.exports = {
  listConversations,
  createConversation,
  getConversation,
  renameConversation,
  deleteConversation,
  clearAllConversations,
};
