/**
 * Verification Test Suite for Food Diary Audit Fixes:
 * 1. Date & Timezone math without UTC shifts
 * 2. Strict Nutrition Validation (finite, range, non-negative)
 * 3. Safe Idempotency (prevent duplicate submits without blocking legitimate meals)
 * 4. AI Vision error integrity (no dummy fallback data injection)
 * 5. Full CRUD, Daily Totals Dynamic Calculation, and Multi-Tenant Isolation
 */

const axios = require('axios');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

const connectDB = require('./config/db');
const User = require('./models/User');
const FoodDiaryEntry = require('./models/FoodDiaryEntry');

const API_BASE = 'http://localhost:5000/api';
const JWT_SECRET = process.env.JWT_SECRET || 'wellsync_super_secret_jwt_key_2026_production';

const assert = (condition, message) => {
  if (!condition) {
    throw new Error(`[ASSERTION FAILED]: ${message}`);
  }
};

// Date math helper replicates frontend logic
const getLocalDateStr = (d = new Date()) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const shiftDateStr = (dateStr, days) => {
  const [year, month, day] = dateStr.split('-').map(Number);
  const target = new Date(year, month - 1, day + days, 12, 0, 0);
  return getLocalDateStr(target);
};

async function runAuditFixTests() {
  console.log('================================================================');
  console.log('🥗 RUNNING VERIFICATION TEST SUITE: FOOD DIARY AUDIT FIXES');
  console.log('================================================================\n');

  // Step 1: Date & Timezone Math Verification
  console.log('--- TEST GROUP 1: LOCAL DATE & TIMEZONE MATH ---');
  const testDate = '2026-10-26';
  const prevDate = shiftDateStr(testDate, -1);
  const nextDate = shiftDateStr(testDate, 1);
  assert(prevDate === '2026-10-25', `Expected 2026-10-25, got ${prevDate}`);
  assert(nextDate === '2026-10-27', `Expected 2026-10-27, got ${nextDate}`);
  console.log(`✓ 1.1 Single-day step verified: ${prevDate} <- ${testDate} -> ${nextDate}`);

  // Month boundary tests
  const monthEnd = '2026-10-31';
  const rolledNext = shiftDateStr(monthEnd, 1);
  assert(rolledNext === '2026-11-01', `Expected 2026-11-01, got ${rolledNext}`);
  const rolledBack = shiftDateStr('2026-11-01', -1);
  assert(rolledBack === '2026-10-31', `Expected 2026-10-31, got ${rolledBack}`);
  console.log(`✓ 1.2 Month rollover boundary verified: 2026-10-31 + 1 -> ${rolledNext}, 2026-11-01 - 1 -> ${rolledBack}`);

  // Year boundary test
  const yearEnd = '2026-12-31';
  const newYear = shiftDateStr(yearEnd, 1);
  assert(newYear === '2027-01-01', `Expected 2027-01-01, got ${newYear}`);
  console.log(`✓ 1.3 Year boundary rollover verified: 2026-12-31 + 1 -> ${newYear}\n`);

  // Connect to DB and fetch test users
  await connectDB();
  const userA = await User.findOne({ email: '2403031460435@paruluniversity.ac.in' });
  const userB = await User.findOne({ email: 'test_user_1792152811475@wellsync.io' });
  assert(userA && userB, 'Test users required in MongoDB Atlas');

  const tokenA = jwt.sign({ id: userA._id.toString(), email: userA.email }, JWT_SECRET, { expiresIn: '1d' });
  const tokenB = jwt.sign({ id: userB._id.toString(), email: userB.email }, JWT_SECRET, { expiresIn: '1d' });

  const clientA = axios.create({ baseURL: API_BASE, headers: { Authorization: `Bearer ${tokenA}` } });
  const clientB = axios.create({ baseURL: API_BASE, headers: { Authorization: `Bearer ${tokenB}` } });

  // Step 2: Strict Nutrition Validation
  console.log('--- TEST GROUP 2: STRICT NUTRITION VALIDATION & ERROR HANDLING ---');

  // 2.1 Negative calories
  try {
    await clientA.post('/food-diary', {
      foodName: 'Invalid Negative Salad',
      mealType: 'lunch',
      date: testDate,
      calories: -50,
    });
    assert(false, 'Should reject negative calories');
  } catch (err) {
    assert(err.response?.status === 400, 'Expected 400 Bad Request');
    console.log(`✓ 2.1 Successfully rejected negative calories (-50): "${err.response.data.message}"`);
  }

  // 2.2 Out of range calories (>5000)
  try {
    await clientA.post('/food-diary', {
      foodName: 'Excessive Feast',
      mealType: 'dinner',
      date: testDate,
      calories: 99999,
    });
    assert(false, 'Should reject calories > 5000');
  } catch (err) {
    assert(err.response?.status === 400, 'Expected 400 Bad Request');
    console.log(`✓ 2.2 Successfully rejected calories > 5000: "${err.response.data.message}"`);
  }

  // 2.3 Non-finite calories (NaN / string)
  try {
    await clientA.post('/food-diary', {
      foodName: 'Corrupted Calorie Meal',
      mealType: 'dinner',
      date: testDate,
      calories: 'NaN',
    });
    assert(false, 'Should reject NaN calories');
  } catch (err) {
    assert(err.response?.status === 400, 'Expected 400 Bad Request');
    console.log(`✓ 2.3 Successfully rejected NaN calories: "${err.response.data.message}"`);
  }

  // 2.4 Negative macros
  try {
    await clientA.post('/food-diary', {
      foodName: 'Negative Protein Shake',
      mealType: 'snack',
      date: testDate,
      calories: 200,
      macros: { protein: -25, carbs: 10, fats: 5, fiber: 2 },
    });
    assert(false, 'Should reject negative protein');
  } catch (err) {
    assert(err.response?.status === 400, 'Expected 400 Bad Request');
    console.log(`✓ 2.4 Successfully rejected negative macro (-25g protein): "${err.response.data.message}"`);
  }

  // 2.5 Out of range macros (>1000g)
  try {
    await clientA.post('/food-diary', {
      foodName: 'Impossible Carb Load',
      mealType: 'lunch',
      date: testDate,
      calories: 200,
      macros: { protein: 20, carbs: 5500, fats: 5, fiber: 2 },
    });
    assert(false, 'Should reject carbs > 1000g');
  } catch (err) {
    assert(err.response?.status === 400, 'Expected 400 Bad Request');
    console.log(`✓ 2.5 Successfully rejected excessive macro (5500g carbs): "${err.response.data.message}"\n`);
  }

  // Step 3: Safe Idempotency & Duplicate Prevention
  console.log('--- TEST GROUP 3: IDEMPOTENCY & DUPLICATE MEAL PREVENTION ---');
  const clientReqId = `test_req_${Date.now()}`;
  
  // Clean up any stale entries with this key if any
  await FoodDiaryEntry.deleteMany({ user: userA._id, clientRequestId: clientReqId });

  // 3.1 Initial submission
  const resFirst = await clientA.post('/food-diary', {
    foodName: 'Hydrating Green Juice',
    mealType: 'breakfast',
    date: testDate,
    servingSize: '1 glass (~300ml)',
    calories: 140,
    macros: { protein: 3, carbs: 28, fats: 1, fiber: 4 },
    clientRequestId: clientReqId,
  });
  assert(resFirst.status === 201, 'Expected 201 Created');
  const firstMealId = resFirst.data.entry._id;
  console.log(`✓ 3.1 Created initial meal entry ID: ${firstMealId} with clientRequestId: ${clientReqId}`);

  // 3.2 Duplicate submission with exact same clientRequestId (e.g. network retry)
  const resRetry = await clientA.post('/food-diary', {
    foodName: 'Hydrating Green Juice',
    mealType: 'breakfast',
    date: testDate,
    servingSize: '1 glass (~300ml)',
    calories: 140,
    macros: { protein: 3, carbs: 28, fats: 1, fiber: 4 },
    clientRequestId: clientReqId,
  });
  assert(resRetry.status === 200, 'Expected 200 OK on idempotent retry');
  assert(resRetry.data.isDuplicate === true, 'Expected isDuplicate flag true');
  assert(resRetry.data.entry._id === firstMealId, 'Expected same document returned');
  
  // Verify only 1 document in MongoDB
  const countInDb = await FoodDiaryEntry.countDocuments({ user: userA._id, clientRequestId: clientReqId });
  assert(countInDb === 1, `Expected exactly 1 document in MongoDB, found ${countInDb}`);
  console.log(`✓ 3.2 Idempotent duplicate request recognized: returned existing document ID ${resRetry.data.entry._id} without creating duplicate`);

  // 3.3 Legitimate second meal (same food, different clientRequestId)
  const secondReqId = `test_req_${Date.now()}_second`;
  const resSecondMeal = await clientA.post('/food-diary', {
    foodName: 'Hydrating Green Juice',
    mealType: 'snack',
    date: testDate,
    servingSize: '1 glass (~300ml)',
    calories: 140,
    macros: { protein: 3, carbs: 28, fats: 1, fiber: 4 },
    clientRequestId: secondReqId,
  });
  assert(resSecondMeal.status === 201, 'Expected 201 Created for separate legitimate meal');
  assert(resSecondMeal.data.entry._id !== firstMealId, 'Expected new document ID for separate meal');
  console.log(`✓ 3.3 Legitimate second identical meal saved with separate ID ${resSecondMeal.data.entry._id} (not blocked by simplistic unique constraints)\n`);

  // Step 4: AI Vision Error Handling & No Dummy Data Injection
  console.log('--- TEST GROUP 4: AI VISION INTEGRITY & ERROR HANDLING ---');
  try {
    await clientA.post('/food-diary/analyze-image', {
      image: 'not_an_image',
      mimeType: 'text/plain',
    });
    assert(false, 'Should reject invalid image format');
  } catch (err) {
    assert(err.response?.status === 400, 'Expected 400 Bad Request');
    assert(!err.response.data.data, 'Must NOT inject fake data payload');
    console.log(`✓ 4.1 Unsupported image format returned status 400 without dummy fallback: "${err.response.data.message}"`);
  }

  try {
    await clientA.post('/food-diary/analyze-image', {
      image: 'data:image/jpeg;base64,too_short',
      mimeType: 'image/jpeg',
    });
    assert(false, 'Should reject corrupted/tiny image payload');
  } catch (err) {
    assert(err.response?.status === 400, 'Expected 400 Bad Request');
    assert(!err.response.data.data, 'Must NOT inject fake data payload');
    console.log(`✓ 4.2 Corrupted payload returned status 400 without dummy fallback: "${err.response.data.message}"\n`);
  }

  // Step 5: Full CRUD, Daily Totals, and Multi-Tenant Isolation
  console.log('--- TEST GROUP 5: FULL CRUD, DYNAMIC TOTALS & TENANT ISOLATION ---');
  
  // 5.1 Retrieve diary by date & check summary calculation
  const resGet = await clientA.get(`/food-diary?date=${testDate}`);
  assert(resGet.status === 200, 'Expected 200 OK');
  assert(resGet.data.summary.totalCalories >= 280, 'Expected total calories >= 280 (140 + 140)');
  assert(resGet.data.summary.totalProtein >= 6, 'Expected total protein >= 6');
  console.log(`✓ 5.1 Retrieved diary for ${testDate}: ${resGet.data.entries.length} entries, ${resGet.data.summary.totalCalories} kcal calculated dynamically`);

  // 5.2 Update entry with validation
  const resUpdate = await clientA.put(`/food-diary/${firstMealId}`, {
    calories: 160,
    macros: { protein: 4, carbs: 32, fats: 1, fiber: 5 },
  });
  assert(resUpdate.status === 200, 'Expected 200 OK on update');
  assert(resUpdate.data.entry.calories === 160, 'Expected updated calories');
  console.log(`✓ 5.2 Updated entry ID ${firstMealId} calories to 160 kcal`);

  // 5.3 Multi-tenant isolation: User B cannot access/update User A's meal
  try {
    await clientB.put(`/food-diary/${firstMealId}`, { calories: 999 });
    assert(false, 'User B must not be able to modify User A meal');
  } catch (err) {
    assert(err.response?.status === 404, 'Expected 404 Not Found for cross-tenant update');
    console.log(`✓ 5.3 Tenant isolation verified: User B received 404 when targeting User A's meal`);
  }

  // 5.4 Cleanup test meals
  await clientA.delete(`/food-diary/${firstMealId}`);
  await clientA.delete(`/food-diary/${resSecondMeal.data.entry._id}`);
  console.log(`✓ 5.4 Cleaned up test meals from database`);

  console.log('\n================================================================');
  console.log('🎉 ALL 14/14 FOOD DIARY AUDIT FIX VERIFICATION TESTS PASSED!');
  console.log('================================================================');
  process.exit(0);
}

runAuditFixTests().catch((err) => {
  console.error('\n❌ TEST SUITE FAILED:', err.message);
  if (err.response?.data) {
    console.error('API Error Response:', err.response.data);
  }
  process.exit(1);
});
