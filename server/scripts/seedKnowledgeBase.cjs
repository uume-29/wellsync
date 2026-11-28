const dns = require('dns');
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {}

const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '../.env') });

const connectDB = require('../config/db');
const mongoose = require('mongoose');
const curatedKnowledgeBase = require('../data/knowledgeBaseData');
const { ingestAllDocuments, getKnowledgeStats } = require('../services/ragIngestionService');
const { checkVectorSearchStatus } = require('../services/ragRetrievalService');

async function seedKnowledgeBase() {
  console.log('=== [WellSync RAG] Seeding Curated Knowledge Base ===');
  await connectDB();

  console.log(`Found ${curatedKnowledgeBase.length} curated clinical & nutritional documents to ingest.`);
  
  const startTime = Date.now();
  const summary = await ingestAllDocuments(curatedKnowledgeBase, { overwrite: false });
  const duration = ((Date.now() - startTime) / 1000).toFixed(1);

  console.log(`\nIngestion completed in ${duration}s.`);
  console.log(`- Documents processed: ${summary.processedDocuments}`);
  console.log(`- New chunks created: ${summary.totalCreated}`);
  console.log(`- Chunks skipped (already indexed): ${summary.totalSkipped}`);

  const stats = await getKnowledgeStats();
  console.log(`\nTotal Chunks in MongoDB Atlas: ${stats.totalChunks}`);
  console.log('Category distribution:');
  stats.categoryBreakdown.forEach((c) => console.log(`  - ${c.category}: ${c.count} chunk(s)`));

  console.log('\nAtlas Vector Search Index Status:');
  const indexStatus = await checkVectorSearchStatus();
  console.log(JSON.stringify(indexStatus, null, 2));

  await mongoose.disconnect();
  console.log('\n=== Seeding Finished Successfully ===');
  process.exit(0);
}

seedKnowledgeBase().catch((err) => {
  console.error('[Seed Error]:', err);
  process.exit(1);
});
