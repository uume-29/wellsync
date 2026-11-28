const express = require('express');
const router = express.Router();
const {
  answerQuestion,
  retrieveKnowledge,
  ingestKnowledge,
  getRagStatus,
} = require('../controllers/ragController');
const {
  listConversations,
  createConversation,
  getConversation,
  renameConversation,
  deleteConversation,
  clearAllConversations,
} = require('../controllers/conversationController');
const { protect } = require('../middleware/authMiddleware');

// All RAG routes require authentication
router.use(protect);

router.post('/answer', answerQuestion);
router.post('/retrieve', retrieveKnowledge);
router.post('/ingest', ingestKnowledge);
router.get('/status', getRagStatus);

// Conversation History Routes
router.get('/conversations', listConversations);
router.post('/conversations', createConversation);
router.delete('/conversations', clearAllConversations);
router.get('/conversations/:id', getConversation);
router.patch('/conversations/:id', renameConversation);
router.delete('/conversations/:id', deleteConversation);

module.exports = router;
