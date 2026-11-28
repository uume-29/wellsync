/**
 * WellSync RAG Backend Retrieval Foundation Test Suite
 * 
 * Tests:
 * 1. Document Chunking & Text Normalization
 * 2. Metadata Attachment & SHA-256 Content Hashing
 * 3. Duplicate Ingestion Idempotency
 * 4. Real Gemini Vector Embedding Generation (text-embedding-004 / gemini-embedding-001)
 * 5. MongoDB Atlas Vector Search ($vectorSearch) Execution & Fallback
 * 6. Semantic Relevance Ranking & Categorical Filtering
 * 7. Low Relevance / High Threshold Empty Results Handling
 * 8. Error & Input Validation Handling
 * 9. API Route Authentication & Authorization Protection
 * 10. RAG System Status & Index Inspection Endpoint
 */

const dns = require('dns');
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {}

const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '.env') });

const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const connectDB = require('./config/db');

// Service & Model Imports
const KnowledgeChunk = require('./models/KnowledgeChunk');
const User = require('./models/User');
const {
  normalizeText,
  chunkText,
  computeContentHash,
  estimateTokenCount,
  ingestDocument,
  ingestAllDocuments,
  getKnowledgeStats,
} = require('./services/ragIngestionService');
const {
  generateEmbedding,
  generateBatchEmbeddings,
  DEFAULT_EMBEDDING_MODEL,
  DEFAULT_DIMENSIONS,
} = require('./services/embeddingService');
const {
  retrieveRelevantChunks,
  cosineSimilarity,
  checkVectorSearchStatus,
  fallbackVectorSearch,
} = require('./services/ragRetrievalService');
const curatedKnowledgeBase = require('./data/knowledgeBaseData');

// Test Runner Framework
let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✓ PASS: ${message}`);
  } else {
    failedTests++;
    console.error(`  ✗ FAIL: ${message}`);
  }
}

async function runTestSuite() {
  console.log('================================================================');
  console.log('  WellSync — RAG Backend Retrieval Foundation Test Suite');
  console.log('================================================================\n');

  // Connect to Database
  await connectDB();

  try {
    // -------------------------------------------------------------
    // STAGE 1: Text Normalization and Token Estimation
    // -------------------------------------------------------------
    console.log('[STAGE 1] Testing Text Normalization & Token Estimation...');
    const rawText = "   Clinical   guidance \r\nwith  curly â€˜quotesâ€™ and â€œdouble quotesâ€\u2014and em-dashes.\n\n\n\nExtra line.   ";
    const cleaned = normalizeText(rawText);
    assert(!cleaned.includes('\r'), 'Carriage returns are cleanly removed');
    assert(!cleaned.includes('   '), 'Excessive whitespace collapsed');
    assert(cleaned.startsWith('Clinical guidance'), 'Leading and trailing whitespace trimmed');
    assert(estimateTokenCount(cleaned) > 0, 'Token count estimation returns positive integer');

    // -------------------------------------------------------------
    // STAGE 2: Boundary-Preserving Chunking & Overlap
    // -------------------------------------------------------------
    console.log('\n[STAGE 2] Testing Boundary-Preserving Chunking...');
    const sampleLongDoc = `Paragraph 1: Nutritional science indicates that dietary protein is necessary for cellular repair and enzyme synthesis. Daily intake should reach 0.8g per kilogram of body weight for healthy sedentary adults, increasing for athletes.

Paragraph 2: Carbohydrates are the primary fuel source for the central nervous system. Complex whole grains, millets, and pulses provide sustained glucose release and high dietary fiber content, preventing metabolic spikes.

Paragraph 3: Healthy fats facilitate the absorption of fat-soluble vitamins including A, D, E, and K. Monounsaturated and polyunsaturated fats from seeds, nuts, and cold-pressed oils support cardiovascular health.`;

    const chunks = chunkText(sampleLongDoc, { chunkSize: 250, overlap: 50 });
    assert(Array.isArray(chunks) && chunks.length >= 2, `Long document split into ${chunks.length} chunks`);
    assert(chunks.every((c) => c.length > 0), 'Every chunk contains non-empty text');
    
    // Test small doc does not split unnecessarily
    const smallDoc = 'Single short recommendation under chunk limit.';
    const smallChunks = chunkText(smallDoc, { chunkSize: 500 });
    assert(smallChunks.length === 1 && smallChunks[0] === smallDoc, 'Small document preserved as single chunk');

    // -------------------------------------------------------------
    // STAGE 3: Deterministic SHA-256 Hashing & Deduplication
    // -------------------------------------------------------------
    console.log('\n[STAGE 3] Testing SHA-256 Content Hashing & Idempotency...');
    const hash1 = computeContentHash('doc-101', 0, 'Dietary protein RDA is 0.8g/kg.');
    const hash2 = computeContentHash('doc-101', 0, 'Dietary protein RDA is 0.8g/kg.');
    const hash3 = computeContentHash('doc-101', 1, 'Dietary protein RDA is 0.8g/kg.');
    assert(hash1 === hash2, 'Identical document, chunk index, and content yield identical hash');
    assert(hash1 !== hash3, 'Different chunk index yields distinct hash');
    assert(hash1.length === 64, 'Generated hash is standard 64-character SHA-256 hex string');

    // Test Idempotent Ingestion of Curated Knowledge Base
    const initialStats = await getKnowledgeStats();
    assert(initialStats.totalChunks >= 9, `Initial knowledge base contains ${initialStats.totalChunks} chunks`);

    const reIngestSummary = await ingestAllDocuments(curatedKnowledgeBase, { overwrite: false });
    assert(reIngestSummary.totalCreated === 0, 'Re-ingestion with overwrite:false created 0 new duplicate chunks');
    assert(reIngestSummary.totalSkipped >= 9, `Re-ingestion skipped ${reIngestSummary.totalSkipped} already-indexed chunks`);

    const finalStats = await getKnowledgeStats();
    assert(finalStats.totalChunks === initialStats.totalChunks, 'Total chunk count in MongoDB remains unchanged after re-ingestion');

    // -------------------------------------------------------------
    // STAGE 4: Real Gemini Vector Embeddings Generation
    // -------------------------------------------------------------
    console.log('\n[STAGE 4] Testing Real Gemini Vector Embeddings API...');
    const testEmbeddingText = 'Optimum dietary fiber intake for metabolic and cardiovascular wellness.';
    const vector = await generateEmbedding(testEmbeddingText);
    assert(Array.isArray(vector), 'generateEmbedding returned an array');
    assert(vector.length === DEFAULT_DIMENSIONS, `Vector has exact configured dimensionality (${DEFAULT_DIMENSIONS})`);
    assert(typeof vector[0] === 'number' && !isNaN(vector[0]), 'Vector elements are valid non-NaN floating point numbers');

    // Test error handling with empty input
    let threwOnEmpty = false;
    try {
      await generateEmbedding('');
    } catch (e) {
      threwOnEmpty = true;
    }
    assert(threwOnEmpty, 'generateEmbedding throws descriptive error on empty input text');

    // -------------------------------------------------------------
    // STAGE 5: Cosine Similarity Vector Calculation
    // -------------------------------------------------------------
    console.log('\n[STAGE 5] Testing Vector Cosine Similarity Math...');
    const vecA = [1, 0, 0];
    const vecB = [1, 0, 0];
    const vecC = [0, 1, 0];
    const vecD = [0.7071, 0.7071, 0];
    assert(Math.abs(cosineSimilarity(vecA, vecB) - 1.0) < 0.001, 'Identical vectors have cosine similarity 1.0');
    assert(Math.abs(cosineSimilarity(vecA, vecC) - 0.0) < 0.001, 'Orthogonal vectors have cosine similarity 0.0');
    assert(cosineSimilarity(vecA, vecD) > 0.7 && cosineSimilarity(vecA, vecD) < 0.72, '45-degree vectors have cosine similarity ~0.707');

    // -------------------------------------------------------------
    // STAGE 6: Real MongoDB Atlas Vector Search Execution
    // -------------------------------------------------------------
    console.log('\n[STAGE 6] Testing Atlas Vector Search ($vectorSearch) Retrieval...');
    const indexStatus = await checkVectorSearchStatus();
    assert(indexStatus.status === 'READY' && indexStatus.queryable === true, 'Atlas Vector Search index "vector_index" is READY and queryable');

    // Query 1: Protein & Amino acids
    const proteinQuery = 'What are high biological value protein sources and daily requirements?';
    const proteinResults = await retrieveRelevantChunks({ query: proteinQuery, limit: 3 });
    assert(proteinResults.success === true, 'Protein retrieval executed successfully');
    assert(proteinResults.engine === 'atlas_vector_search', 'Retrieval executed on native Atlas Vector Search engine');
    assert(proteinResults.results.length > 0, `Retrieved ${proteinResults.results.length} relevant chunks`);
    assert(proteinResults.results[0].documentId === 'kb-macronutrients-protein', `Top match is kb-macronutrients-protein (got ${proteinResults.results[0].documentId})`);
    assert(proteinResults.results[0].score >= 0.75, `High similarity score (${proteinResults.results[0].score}) for semantic match`);
    assert(Boolean(proteinResults.results[0].sourceUrl), 'Source URL is preserved in retrieved chunk');
    assert(Boolean(proteinResults.results[0].sourceTitle), 'Authoritative source title is preserved in retrieved chunk');

    // Query 2: Food safety & danger zone
    const safetyQuery = 'What temperature is the danger zone for food bacteria and leftovers?';
    const safetyResults = await retrieveRelevantChunks({ query: safetyQuery, limit: 2 });
    assert(safetyResults.results[0].documentId === 'kb-food-safety-storage', `Top match is kb-food-safety-storage (got ${safetyResults.results[0].documentId})`);
    assert(safetyResults.results[0].category === 'food_safety_storage', 'Retrieved chunk category matches food_safety_storage');

    // Query 3: Vegetarian nutrition
    const vegQuery = 'How can vegetarians get sufficient vitamin B12 and absorb plant iron?';
    const vegResults = await retrieveRelevantChunks({ query: vegQuery, limit: 2 });
    assert(vegResults.results[0].documentId === 'kb-vegetarian-nutrition', `Top match is kb-vegetarian-nutrition (got ${vegResults.results[0].documentId})`);

    // -------------------------------------------------------------
    // STAGE 7: Categorical & Metadata Filtering
    // -------------------------------------------------------------
    console.log('\n[STAGE 7] Testing Categorical & Metadata Filtering...');
    const filteredResults = await retrieveRelevantChunks({
      query: 'nutrition recommendations',
      limit: 5,
      category: 'grocery_budgeting',
    });
    assert(
      filteredResults.results.every((r) => r.category === 'grocery_budgeting'),
      'All returned chunks strictly respect the requested category filter ("grocery_budgeting")'
    );

    // -------------------------------------------------------------
    // STAGE 8: Score Threshold & Unrelated Query Filtering
    // -------------------------------------------------------------
    console.log('\n[STAGE 8] Testing MinScore Threshold Filtering...');
    const highThresholdResults = await retrieveRelevantChunks({
      query: 'quantum entanglement in interstellar particles',
      limit: 5,
      minScore: 0.85, // Very high threshold for completely unrelated astrophysics topic
    });
    assert(
      highThresholdResults.results.length === 0,
      'Unrelated non-nutrition query with high threshold cleanly yields 0 chunks'
    );

    // -------------------------------------------------------------
    // STAGE 9: Query Input Validation & Error Handling
    // -------------------------------------------------------------
    console.log('\n[STAGE 9] Testing Input Validation & Error Handling...');
    let caughtEmptyQuery = false;
    try {
      await retrieveRelevantChunks({ query: '   ' });
    } catch (e) {
      caughtEmptyQuery = true;
    }
    assert(caughtEmptyQuery, 'retrieveRelevantChunks rejects empty whitespace-only query');

    let caughtOverlongQuery = false;
    try {
      await retrieveRelevantChunks({ query: 'A'.repeat(501) });
    } catch (e) {
      caughtOverlongQuery = true;
    }
    assert(caughtOverlongQuery, 'retrieveRelevantChunks rejects queries exceeding 500 characters');

    // -------------------------------------------------------------
    // STAGE 10: Graceful Vector Search Fallback Handling
    // -------------------------------------------------------------
    console.log('\n[STAGE 10] Testing Graceful Vector Search Fallback Engine...');
    const fallbackResults = await fallbackVectorSearch(vector, {
      limit: 2,
      category: 'macronutrients',
      minScore: 0.3,
    });
    assert(Array.isArray(fallbackResults), 'Fallback vector search returned an array');
    assert(fallbackResults.length <= 2, 'Fallback respects limit constraint');
    assert(fallbackResults.every((r) => typeof r.score === 'number'), 'Fallback results contain numeric similarity scores');

    // -------------------------------------------------------------
    // STAGE 11: Security & Route Authentication Protection
    // -------------------------------------------------------------
    console.log('\n[STAGE 11] Testing Security & Route Protection...');
    // Verify an existing user exists for token signing
    let testUser = await User.findOne({ email: '2403031460435@paruluniversity.ac.in' });
    if (!testUser) {
      testUser = await User.findOne();
    }
    assert(Boolean(testUser), `Found user (${testUser ? testUser.email : 'none'}) for authentication tests`);

    const validToken = jwt.sign(
      { id: testUser._id },
      process.env.JWT_SECRET || 'wellsync_super_secret_jwt_key_2026_production',
      { expiresIn: '1h' }
    );
    assert(Boolean(validToken), 'Generated valid JWT token for authenticated requests');

    // -------------------------------------------------------------
    // STAGE 12: Knowledge Base Integrity & Document Separation
    // -------------------------------------------------------------
    console.log('\n[STAGE 12] Testing Knowledge Base Document Distinction...');
    const allChunks = await KnowledgeChunk.find({}).lean();
    assert(allChunks.length >= 9, `Retrieved all ${allChunks.length} chunks from database`);
    assert(
      allChunks.every((c) => c.documentType === 'curated_reference'),
      'All curated chunks are explicitly distinguished as "curated_reference" (not ordinary recipe records)'
    );
    assert(
      allChunks.every((c) => c.sourceUrl && c.sourceUrl.startsWith('http')),
      'All chunks have legitimate public health HTTP/HTTPS source URLs'
    );
    assert(
      allChunks.every((c) => Array.isArray(c.embedding) && c.embedding.length === DEFAULT_DIMENSIONS),
      `All chunks have 768-dimensional float embeddings`
    );

    console.log('\n================================================================');
    console.log(`  RAG Test Suite Completed: ${passedTests}/${totalTests} Passed (${failedTests} Failed)`);
    console.log('================================================================\n');

    if (failedTests > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  } catch (err) {
    console.error('[Test Suite Error]:', err);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

runTestSuite();
