const http = require('http');
const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '.env') });

const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'wellsync_super_secret_jwt_key_2026_production';
const PORT = process.env.PORT || 5000;

const testToken = jwt.sign(
  { id: '6ad21287dd29a01bc7e89d11' }, // Known test user ID
  JWT_SECRET,
  { expiresIn: '1h' }
);

function makeRequest({ method, path, headers = {}, body = null }) {
  return new Promise((resolve, reject) => {
    const postData = body ? JSON.stringify(body) : null;
    const reqHeaders = {
      ...headers,
    };
    if (postData) {
      reqHeaders['Content-Type'] = 'application/json';
      reqHeaders['Content-Length'] = Buffer.byteLength(postData);
    }

    const options = {
      hostname: '127.0.0.1',
      port: PORT,
      path,
      method,
      headers: reqHeaders,
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: data ? JSON.parse(data) : {},
          });
        } catch (e) {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: data,
          });
        }
      });
    });

    req.on('error', reject);
    if (postData) {
      req.write(postData);
    }
    req.end();
  });
}

async function testHttpEndpoints() {
  console.log('--- Testing /api/rag HTTP API Endpoints ---');

  // Test 1: GET /api/rag/status without auth -> 401
  const unauthStatus = await makeRequest({ method: 'GET', path: '/api/rag/status' });
  console.log(`[HTTP Test 1] GET /api/rag/status (No Auth): Status ${unauthStatus.status} (Expected 401)`);
  if (unauthStatus.status !== 401) throw new Error('Expected 401 for unauthorized status request');

  // Test 2: GET /api/rag/status with Bearer token -> 200
  const authStatus = await makeRequest({
    method: 'GET',
    path: '/api/rag/status',
    headers: { Authorization: `Bearer ${testToken}` },
  });
  console.log(`[HTTP Test 2] GET /api/rag/status (With Auth): Status ${authStatus.status} (Expected 200)`);
  console.log('   Embedding model:', authStatus.body?.embeddingConfig?.model);
  console.log('   Index status:', authStatus.body?.vectorSearchIndex?.status);
  console.log('   Total chunks:', authStatus.body?.knowledgeBase?.totalChunks);
  if (authStatus.status !== 200 || !authStatus.body.success) throw new Error('Failed authenticated status check');

  // Test 3: POST /api/rag/retrieve without auth -> 401
  const unauthRetrieve = await makeRequest({
    method: 'POST',
    path: '/api/rag/retrieve',
    body: { query: 'Protein requirements' },
  });
  console.log(`[HTTP Test 3] POST /api/rag/retrieve (No Auth): Status ${unauthRetrieve.status} (Expected 401)`);
  if (unauthRetrieve.status !== 401) throw new Error('Expected 401 for unauthorized retrieve request');

  // Test 4: POST /api/rag/retrieve with empty query -> 400
  const badRetrieve = await makeRequest({
    method: 'POST',
    path: '/api/rag/retrieve',
    headers: { Authorization: `Bearer ${testToken}` },
    body: { query: '   ' },
  });
  console.log(`[HTTP Test 4] POST /api/rag/retrieve (Empty Query): Status ${badRetrieve.status} (Expected 400)`);
  if (badRetrieve.status !== 400) throw new Error('Expected 400 for empty query');

  // Test 5: POST /api/rag/retrieve with valid query -> 200
  const goodRetrieve = await makeRequest({
    method: 'POST',
    path: '/api/rag/retrieve',
    headers: { Authorization: `Bearer ${testToken}` },
    body: { query: 'What are safe temperatures for meal storage and batch prep?', limit: 2 },
  });
  console.log(`[HTTP Test 5] POST /api/rag/retrieve (Valid Query): Status ${goodRetrieve.status} (Expected 200)`);
  console.log(`   Engine: ${goodRetrieve.body?.engine} | Count: ${goodRetrieve.body?.count}`);
  console.log(`   Top result: "${goodRetrieve.body?.results?.[0]?.title}" (Score: ${goodRetrieve.body?.results?.[0]?.score})`);
  if (goodRetrieve.status !== 200 || !goodRetrieve.body.success || goodRetrieve.body.count === 0) {
    throw new Error('Failed valid retrieval HTTP test');
  }

  // Test 6: POST /api/rag/ingest with valid auth -> 200
  const ingestResp = await makeRequest({
    method: 'POST',
    path: '/api/rag/ingest',
    headers: { Authorization: `Bearer ${testToken}` },
    body: { overwrite: false },
  });
  console.log(`[HTTP Test 6] POST /api/rag/ingest (Idempotent): Status ${ingestResp.status} (Expected 200)`);
  console.log(`   Processed: ${ingestResp.body?.processedDocuments} | Skipped: ${ingestResp.body?.totalSkipped}`);
  if (ingestResp.status !== 200 || !ingestResp.body.success) {
    throw new Error('Failed idempotent ingest HTTP test');
  }

  console.log('\n--- All 6 /api/rag HTTP API Tests Passed Successfully! ---');
}

testHttpEndpoints().catch((err) => {
  console.error('[HTTP Test Error]:', err.message);
  process.exit(1);
});
