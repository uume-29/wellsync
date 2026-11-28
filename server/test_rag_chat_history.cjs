/**
 * Comprehensive Automated Test Suite for WellSync Persistent Chat History
 *
 * Covers:
 * 1. Auto-creation & Descriptive Title Generation on First Turn
 * 2. Multi-turn Persistence across sessions (re-opening & continuation)
 * 3. Follow-up Context Resolution within Persisted Conversation
 * 4. List Conversations with Search & Summary Projections
 * 5. Get Single Conversation with Full Messages & Citations
 * 6. Rename Conversation (PATCH) & Input Validation
 * 7. Delete Single Conversation (DELETE /:id)
 * 8. Multi-Tenant Isolation (User B cannot GET, PATCH, DELETE, or query User A's conversation)
 * 9. Clear All Conversations (DELETE /)
 * 10. Non-regression of existing RAG endpoints (/retrieve, /status)
 */

const dns = require('dns');
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {}

const http = require('http');
const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '.env') });

const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Conversation = require('./models/Conversation');
const User = require('./models/User');

const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'wellsync_super_secret_jwt_key_2026_production';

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

function makeHttpRequest({ method, path: reqPath, headers = {}, body = null }) {
  return new Promise((resolve, reject) => {
    const postData = body ? JSON.stringify(body) : null;
    const reqHeaders = { ...headers };
    if (postData) {
      reqHeaders['Content-Type'] = 'application/json';
      reqHeaders['Content-Length'] = Buffer.byteLength(postData);
    }

    const options = {
      hostname: '127.0.0.1',
      port: PORT,
      path: reqPath,
      method,
      headers: reqHeaders,
      timeout: 30000,
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        let parsed = null;
        try {
          parsed = JSON.parse(data);
        } catch (e) {
          parsed = data;
        }
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          data: parsed,
        });
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error('HTTP request timed out after 30000ms'));
    });

    if (postData) {
      req.write(postData);
    }
    req.end();
  });
}

async function runTestSuite() {
  console.log('\n===============================================================');
  console.log('   WELLSYNC RAG CHAT HISTORY & PERSISTENCE TEST SUITE');
  console.log('===============================================================\n');

  try {
    // 1. Database Connection & User Setup
    console.log('[Phase 1] Establishing Test Database Connection & Auth Credentials...');
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(process.env.MONGO_URI, {
        serverSelectionTimeoutMS: 15000,
      });
    }

    // Find or create Primary User (User A)
    let userA = await User.findOne({ email: '2403031460435@paruluniversity.ac.in' });
    if (!userA) {
      userA = await User.create({
        name: 'Primary Test User',
        email: 'test_usera_' + Date.now() + '@wellsync.io',
        password: 'hashedpassword123',
      });
    }
    const tokenA = jwt.sign({ id: userA._id }, JWT_SECRET, { expiresIn: '7d' });
    const authHeadersA = { Authorization: `Bearer ${tokenA}` };

    // Find or create Secondary User (User B) for Tenant Isolation testing
    let userB = await User.findOne({ email: 'test_userb_isolation@wellsync.io' });
    if (!userB) {
      userB = await User.create({
        name: 'Secondary Isolation User',
        email: 'test_userb_isolation@wellsync.io',
        password: 'hashedpassword123',
      });
    }
    const tokenB = jwt.sign({ id: userB._id }, JWT_SECRET, { expiresIn: '7d' });
    const authHeadersB = { Authorization: `Bearer ${tokenB}` };

    assert(Boolean(tokenA && tokenB), 'Generated distinct JWT tokens for User A and User B');

    // Clean up any stale test conversations for these two users before testing
    await Conversation.deleteMany({ userId: { $in: [userA._id, userB._id] } });
    console.log('  -> Cleared stale test conversations for test users.\n');

    // 2. Test 1: Auto-creation & Descriptive Title Generation on Query
    console.log('[Phase 2] Testing Automatic Conversation Creation & Title Generation...');
    const turn1Res = await makeHttpRequest({
      method: 'POST',
      path: '/api/rag/answer',
      headers: authHeadersA,
      body: {
        query: 'How can I include more protein in a vegetarian diet?',
      },
    });

    assert(turn1Res.statusCode === 200, `Turn 1 HTTP status is 200 (got ${turn1Res.statusCode})`);
    assert(turn1Res.data?.success === true, 'Turn 1 returned success === true');
    assert(Boolean(turn1Res.data?.conversationId), 'Turn 1 returned a valid conversationId');
    assert(
      typeof turn1Res.data?.conversationTitle === 'string' && turn1Res.data.conversationTitle.length > 3,
      `Turn 1 generated descriptive title: "${turn1Res.data?.conversationTitle}"`
    );
    assert(Array.isArray(turn1Res.data?.citations) && turn1Res.data.citations.length > 0, 'Turn 1 includes genuine citations');

    const convId = turn1Res.data?.conversationId;

    // Verify persisted conversation in MongoDB Atlas
    const savedConv1 = await Conversation.findOne({ _id: convId, userId: userA._id });
    assert(Boolean(savedConv1), 'Conversation exists in MongoDB Atlas associated with User A');
    assert(savedConv1.messages.length === 2, `Conversation contains 2 messages (found ${savedConv1.messages.length})`);
    assert(savedConv1.messages[0].sender === 'user', 'First message sender is "user"');
    assert(savedConv1.messages[1].sender === 'assistant', 'Second message sender is "assistant"');
    assert(savedConv1.messages[1].citations.length > 0, 'Assistant message in DB has stored citations');

    // 3. Test 2: Multi-Turn Conversation Persistence with Follow-up Context
    console.log('\n[Phase 3] Testing Multi-Turn Continuation & Follow-up Resolution...');
    const turn2Res = await makeHttpRequest({
      method: 'POST',
      path: '/api/rag/answer',
      headers: authHeadersA,
      body: {
        conversationId: convId,
        query: 'Explain in simple English.',
      },
    });

    assert(turn2Res.statusCode === 200, `Turn 2 HTTP status is 200 (got ${turn2Res.statusCode})`);
    assert(turn2Res.data?.conversationId === convId, 'Turn 2 returned matching conversationId');
    assert(
      !turn2Res.data?.answer.includes('do not contain information'),
      'Turn 2 resolved follow-up with grounded context rather than "insufficient info"'
    );

    const savedConv2 = await Conversation.findOne({ _id: convId, userId: userA._id });
    assert(savedConv2.messages.length === 4, `Conversation now contains 4 messages in Atlas (found ${savedConv2.messages.length})`);
    assert(savedConv2.updatedAt > savedConv1.updatedAt, 'Conversation updatedAt was refreshed on continuation');

    // 4. Test 3: List Conversations Endpoint (GET /api/rag/conversations)
    console.log('\n[Phase 4] Testing Conversation Listing & Search Filtering...');
    const listRes = await makeHttpRequest({
      method: 'GET',
      path: '/api/rag/conversations',
      headers: authHeadersA,
    });

    assert(listRes.statusCode === 200, `List HTTP status is 200 (got ${listRes.statusCode})`);
    assert(listRes.data?.count === 1, `List count is 1 (got ${listRes.data?.count})`);
    assert(listRes.data?.conversations[0]?._id === convId, 'Listed conversation matches convId');
    assert(listRes.data?.conversations[0]?.messageCount === 4, 'Summary messageCount reflects 4 messages');

    // Search matching
    const searchMatchRes = await makeHttpRequest({
      method: 'GET',
      path: '/api/rag/conversations?search=protein',
      headers: authHeadersA,
    });
    assert(searchMatchRes.data?.count === 1, 'Search for "protein" found 1 matching conversation');

    // Search non-matching
    const searchNonMatchRes = await makeHttpRequest({
      method: 'GET',
      path: '/api/rag/conversations?search=xyznonexistentquery999',
      headers: authHeadersA,
    });
    assert(searchNonMatchRes.data?.count === 0, 'Search for non-existent keyword returned 0 conversations');

    // 5. Test 4: Get Single Conversation by ID (GET /api/rag/conversations/:id)
    console.log('\n[Phase 5] Testing Get Single Conversation...');
    const getRes = await makeHttpRequest({
      method: 'GET',
      path: `/api/rag/conversations/${convId}`,
      headers: authHeadersA,
    });

    assert(getRes.statusCode === 200, `Get by ID HTTP status is 200 (got ${getRes.statusCode})`);
    assert(getRes.data?.conversation?._id === convId, 'Retrieved correct conversation by ID');
    assert(getRes.data?.conversation?.messages?.length === 4, 'Full conversation contains all 4 messages');

    // 6. Test 5: Rename Conversation (PATCH /api/rag/conversations/:id)
    console.log('\n[Phase 6] Testing Rename Conversation...');
    const renameRes = await makeHttpRequest({
      method: 'PATCH',
      path: `/api/rag/conversations/${convId}`,
      headers: authHeadersA,
      body: {
        title: 'Custom Vegetarian Protein Plan',
      },
    });

    assert(renameRes.statusCode === 200, `Rename HTTP status is 200 (got ${renameRes.statusCode})`);
    assert(
      renameRes.data?.conversation?.title === 'Custom Vegetarian Protein Plan',
      'Title updated to "Custom Vegetarian Protein Plan"'
    );

    // Validation: Empty title should return 400
    const emptyRenameRes = await makeHttpRequest({
      method: 'PATCH',
      path: `/api/rag/conversations/${convId}`,
      headers: authHeadersA,
      body: {
        title: '   ',
      },
    });
    assert(emptyRenameRes.statusCode === 400, 'Blank rename title rejected with 400 Bad Request');

    // 7. Test 6: Multi-Tenant Data Isolation (Cross-Tenant Security)
    console.log('\n[Phase 7] Testing Cross-Tenant Security & Isolation...');

    // User B tries to GET User A's conversation
    const userBGetRes = await makeHttpRequest({
      method: 'GET',
      path: `/api/rag/conversations/${convId}`,
      headers: authHeadersB,
    });
    assert(userBGetRes.statusCode === 404, `User B GET User A's conversation returns 404 (got ${userBGetRes.statusCode})`);

    // User B tries to PATCH User A's conversation
    const userBPatchRes = await makeHttpRequest({
      method: 'PATCH',
      path: `/api/rag/conversations/${convId}`,
      headers: authHeadersB,
      body: { title: 'User B Hacked Title' },
    });
    assert(userBPatchRes.statusCode === 404, `User B PATCH User A's conversation returns 404 (got ${userBPatchRes.statusCode})`);

    // User B tries to DELETE User A's conversation
    const userBDeleteRes = await makeHttpRequest({
      method: 'DELETE',
      path: `/api/rag/conversations/${convId}`,
      headers: authHeadersB,
    });
    assert(userBDeleteRes.statusCode === 404, `User B DELETE User A's conversation returns 404 (got ${userBDeleteRes.statusCode})`);

    // User B tries to query against User A's conversationId
    const userBQueryRes = await makeHttpRequest({
      method: 'POST',
      path: '/api/rag/answer',
      headers: authHeadersB,
      body: {
        conversationId: convId,
        query: 'Give me secret details.',
      },
    });
    assert(userBQueryRes.statusCode === 404, `User B query into User A's conversationId returns 404 (got ${userBQueryRes.statusCode})`);

    // User B lists conversations -> should see 0
    const userBListRes = await makeHttpRequest({
      method: 'GET',
      path: '/api/rag/conversations',
      headers: authHeadersB,
    });
    assert(userBListRes.data?.count === 0, 'User B list shows 0 conversations (complete tenant isolation)');

    // 8. Test 7: Explicit Conversation Creation (POST /api/rag/conversations)
    console.log('\n[Phase 8] Testing Explicit Conversation Creation Endpoint...');
    const createRes = await makeHttpRequest({
      method: 'POST',
      path: '/api/rag/conversations',
      headers: authHeadersA,
      body: {
        title: 'Weekly Meal Planning',
      },
    });

    assert(createRes.statusCode === 201, `Create conversation HTTP status is 201 (got ${createRes.statusCode})`);
    assert(createRes.data?.conversation?.title === 'Weekly Meal Planning', 'Explicit conversation title set');
    const explicitConvId = createRes.data?.conversation?._id;

    // Verify User A now has 2 conversations in list
    const listRes2 = await makeHttpRequest({
      method: 'GET',
      path: '/api/rag/conversations',
      headers: authHeadersA,
    });
    assert(listRes2.data?.count === 2, `User A list now shows 2 conversations (got ${listRes2.data?.count})`);

    // 9. Test 8: Delete Single Conversation (DELETE /api/rag/conversations/:id)
    console.log('\n[Phase 9] Testing Single Conversation Deletion...');
    const delRes = await makeHttpRequest({
      method: 'DELETE',
      path: `/api/rag/conversations/${explicitConvId}`,
      headers: authHeadersA,
    });

    assert(delRes.statusCode === 200, `Delete HTTP status is 200 (got ${delRes.statusCode})`);

    // Verify deleted conversation is gone
    const verifyDelRes = await makeHttpRequest({
      method: 'GET',
      path: `/api/rag/conversations/${explicitConvId}`,
      headers: authHeadersA,
    });
    assert(verifyDelRes.statusCode === 404, 'Deleted conversation returns 404 on subsequent GET');

    // First conversation still exists
    const verifyConv1Res = await makeHttpRequest({
      method: 'GET',
      path: `/api/rag/conversations/${convId}`,
      headers: authHeadersA,
    });
    assert(verifyConv1Res.statusCode === 200, 'Original conversation remains intact');

    // 10. Test 9: Clear All Conversations (DELETE /api/rag/conversations)
    console.log('\n[Phase 10] Testing Clear All Conversations...');
    const clearRes = await makeHttpRequest({
      method: 'DELETE',
      path: '/api/rag/conversations',
      headers: authHeadersA,
    });

    assert(clearRes.statusCode === 200, `Clear all HTTP status is 200 (got ${clearRes.statusCode})`);
    assert(clearRes.data?.deletedCount >= 1, `Deleted count reported >= 1 (got ${clearRes.data?.deletedCount})`);

    const listEmptyRes = await makeHttpRequest({
      method: 'GET',
      path: '/api/rag/conversations',
      headers: authHeadersA,
    });
    assert(listEmptyRes.data?.count === 0, 'User A conversation list is now completely empty (count: 0)');

    // 11. Test 10: Non-regression of Existing RAG Endpoints
    console.log('\n[Phase 11] Testing Non-Regression of Core RAG Endpoints...');
    const statusRes = await makeHttpRequest({
      method: 'GET',
      path: '/api/rag/status',
      headers: authHeadersA,
    });
    assert(statusRes.statusCode === 200, 'GET /api/rag/status returned 200');
    assert(statusRes.data?.knowledgeBase?.totalChunks > 0, 'Status reports non-zero knowledge chunks in Atlas');

    const retrieveRes = await makeHttpRequest({
      method: 'POST',
      path: '/api/rag/retrieve',
      headers: authHeadersA,
      body: {
        query: 'What is the danger zone temperature for food safety?',
        limit: 3,
      },
    });
    assert(retrieveRes.statusCode === 200, 'POST /api/rag/retrieve returned 200');
    assert(
      (retrieveRes.data?.count > 0 || retrieveRes.data?.results?.length > 0),
      `Vector search found matching chunks for food safety query (count: ${retrieveRes.data?.count || retrieveRes.data?.results?.length})`
    );

    console.log('\n===============================================================');
    console.log(`TEST SUMMARY: ${passedTests}/${totalTests} Passed (${failedTests} Failed)`);
    console.log('===============================================================\n');

    if (failedTests > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  } catch (err) {
    console.error('[Test Execution Error]:', err);
    process.exit(1);
  } finally {
    try {
      await mongoose.disconnect();
    } catch (e) {}
  }
}

runTestSuite();
