const mongoose = require('mongoose');

const knowledgeChunkSchema = new mongoose.Schema(
  {
    documentId: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    chunkIndex: {
      type: Number,
      required: true,
      min: 0,
    },
    totalChunks: {
      type: Number,
      required: true,
      min: 1,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    content: {
      type: String,
      required: true,
    },
    contentHash: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    sourceUrl: {
      type: String,
      required: true,
      trim: true,
    },
    sourceTitle: {
      type: String,
      required: true,
      trim: true,
    },
    publishedDate: {
      type: String,
      default: '',
    },
    category: {
      type: String,
      required: true,
      index: true,
      enum: [
        'general_nutrition',
        'macronutrients',
        'portions_and_balance',
        'dietary_patterns',
        'food_safety_storage',
        'grocery_budgeting',
        'healthy_habits',
        'clinical_wellness',
      ],
    },
    documentType: {
      type: String,
      default: 'curated_reference',
      enum: ['curated_reference', 'recipe_record', 'clinical_guideline'],
      index: true,
    },
    tags: [
      {
        type: String,
        trim: true,
      },
    ],
    embedding: {
      type: [Number],
      required: true,
      // Array of 768 floating point numbers produced by Gemini embedding model
    },
    tokenCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for querying chunks of a specific document in sequence
knowledgeChunkSchema.index({ documentId: 1, chunkIndex: 1 });

// Compound index for category and documentType filtering
knowledgeChunkSchema.index({ category: 1, documentType: 1 });

module.exports = mongoose.model('KnowledgeChunk', knowledgeChunkSchema);
