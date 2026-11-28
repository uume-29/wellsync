const mongoose = require('mongoose');

const messageCitationSchema = new mongoose.Schema(
  {
    documentId: { type: String, trim: true },
    sourceTitle: { type: String, trim: true },
    sourceUrl: { type: String, trim: true },
    excerpt: { type: String, trim: true },
    score: { type: Number },
  },
  { _id: false }
);

const messageRetrievalSchema = new mongoose.Schema(
  {
    engine: { type: String, trim: true },
    chunksFound: { type: Number },
    chunksUsed: { type: Number },
    topScore: { type: Number },
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    messageId: {
      type: String,
      required: true,
      trim: true,
    },
    sender: {
      type: String,
      enum: ['user', 'assistant'],
      required: true,
    },
    text: {
      type: String,
      required: true,
      maxlength: 4000,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    grounded: {
      type: Boolean,
      default: false,
    },
    citations: [messageCitationSchema],
    retrieval: messageRetrievalSchema,
    modelUsed: {
      type: String,
      trim: true,
    },
  },
  { _id: false }
);

const conversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
      default: 'New Conversation',
    },
    messages: [messageSchema],
  },
  {
    timestamps: true,
  }
);

// Compound index for efficient user-isolated queries sorted by last updated
conversationSchema.index({ userId: 1, updatedAt: -1 });

const Conversation = mongoose.model('Conversation', conversationSchema);

module.exports = Conversation;
