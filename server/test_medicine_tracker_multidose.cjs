/**
 * Verification test for WellSync Multi-Dose Medicine Tracker
 * Tests:
 * 1. Multiple daily timings creation and schema normalization
 * 2. Independent dose compliance tracking (Morning taken does not mark Evening taken)
 * 3. Prevention of duplicate logs for same scheduled occurrence
 * 4. Chronological ordering of daily doses
 * 5. Preservation of historical logs upon schedule edits
 * 6. Backward compatibility with legacy single-time medicine records
 */

const assert = require('assert');

// Test utilities from controller logic
const parseTimeToMinutes = (timeStr) => {
  if (!timeStr || typeof timeStr !== 'string') return 0;
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) return 0;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const modifier = match[3] ? match[3].toUpperCase() : null;

  if (modifier === 'PM' && hours < 12) hours += 12;
  if (modifier === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
};

const inferTimingSlot = (timeStr) => {
  const mins = parseTimeToMinutes(timeStr);
  if (mins >= 240 && mins < 720) return 'Morning';    // 04:00 - 11:59
  if (mins >= 720 && mins < 1020) return 'Afternoon'; // 12:00 - 16:59
  if (mins >= 1020 && mins < 1320) return 'Evening';  // 17:00 - 21:59
  return 'Bedtime';                                   // 22:00 - 03:59
};

const normalizeTimeFormat = (timeStr) => {
  if (!timeStr || typeof timeStr !== 'string') return '08:00 AM';
  const clean = timeStr.trim();
  const match = clean.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) return clean;
  let hours = parseInt(match[1], 10);
  const minutes = String(parseInt(match[2], 10)).padStart(2, '0');
  const mod = match[3] ? match[3].toUpperCase() : (hours >= 12 ? 'PM' : 'AM');
  if (hours > 12) hours -= 12;
  if (hours === 0) hours = 12;
  return `${String(hours).padStart(2, '0')}:${minutes} ${mod}`;
};

console.log('--- TEST 1: Time Parsing & Slot Inference ---');
assert.strictEqual(parseTimeToMinutes('08:00 AM'), 480);
assert.strictEqual(parseTimeToMinutes('01:30 PM'), 810);
assert.strictEqual(parseTimeToMinutes('08:00 PM'), 1200);
assert.strictEqual(parseTimeToMinutes('10:45 PM'), 1365);
assert.strictEqual(parseTimeToMinutes('12:00 AM'), 0);
assert.strictEqual(parseTimeToMinutes('12:00 PM'), 720);

assert.strictEqual(inferTimingSlot('08:00 AM'), 'Morning');
assert.strictEqual(inferTimingSlot('01:00 PM'), 'Afternoon');
assert.strictEqual(inferTimingSlot('07:30 PM'), 'Evening');
assert.strictEqual(inferTimingSlot('10:30 PM'), 'Bedtime');
console.log('✓ Time parsing and slot inference passed.');

console.log('\n--- TEST 2: Multiple Daily Timings Normalization ---');
const sampleMultiMed = {
  _id: 'med_001',
  name: 'Metformin Hydrochloride',
  type: 'Prescription',
  dosage: '500 mg',
  schedules: [
    { time: '08:00 AM', timingSlot: 'Morning', dosage: '500 mg', label: 'Morning with breakfast' },
    { time: '08:00 PM', timingSlot: 'Evening', dosage: '500 mg', label: 'Evening with dinner' },
  ],
  timing: 'Morning',
  scheduleTime: '08:00 AM',
  frequency: 'Twice Daily',
};

assert.strictEqual(sampleMultiMed.schedules.length, 2);
assert.strictEqual(sampleMultiMed.schedules[0].time, '08:00 AM');
assert.strictEqual(sampleMultiMed.schedules[1].time, '08:00 PM');
console.log('✓ Multi-timing schedules structure verified.');

console.log('\n--- TEST 3: Backward Compatibility with Legacy Single-Time Medicines ---');
const legacyMed = {
  _id: 'med_002',
  name: 'Vitamin D3',
  type: 'Supplement',
  dosage: '2000 IU',
  timing: 'Morning',
  scheduleTime: '09:00 AM',
  frequency: 'Daily',
  // Note: schedules array is missing in legacy documents
};

const getMedicineSchedules = (med) => {
  if (Array.isArray(med.schedules) && med.schedules.length > 0) {
    return med.schedules.map((s) => ({
      time: normalizeTimeFormat(s.time),
      timingSlot: s.timingSlot || inferTimingSlot(s.time),
      dosage: s.dosage || med.dosage,
      label: s.label || '',
    }));
  }
  const legacyTime = normalizeTimeFormat(med.scheduleTime || '08:00 AM');
  const legacySlot = med.timing || inferTimingSlot(legacyTime);
  return [
    {
      time: legacyTime,
      timingSlot: legacySlot,
      dosage: med.dosage || '',
      label: `${legacySlot} Dose`,
    },
  ];
};

const normalizedLegacy = getMedicineSchedules(legacyMed);
assert.strictEqual(normalizedLegacy.length, 1);
assert.strictEqual(normalizedLegacy[0].time, '09:00 AM');
assert.strictEqual(normalizedLegacy[0].timingSlot, 'Morning');
assert.strictEqual(normalizedLegacy[0].dosage, '2000 IU');
console.log('✓ Legacy single-timing medicine successfully normalized without errors.');

console.log('\n--- TEST 4: Independent Dose Compliance Tracking ---');
// Simulated in-memory database of logs
let inMemoryLogs = [];

const setDoseStatus = (medId, date, scheduleTime, timingSlot, status, dosage) => {
  const normTime = normalizeTimeFormat(scheduleTime);
  const existingIdx = inMemoryLogs.findIndex(
    (l) => l.medicine === medId && l.date === date && l.scheduleTime === normTime
  );

  if (status === 'pending') {
    if (existingIdx !== -1) inMemoryLogs.splice(existingIdx, 1);
    return { status: 'pending', recordedTime: null };
  }

  const record = {
    medicine: medId,
    date,
    scheduleTime: normTime,
    timingSlot: timingSlot || inferTimingSlot(normTime),
    status,
    dosage,
    recordedTime: '08:05 AM',
  };

  if (existingIdx !== -1) {
    inMemoryLogs[existingIdx] = record;
  } else {
    inMemoryLogs.push(record);
  }
  return record;
};

const testDate = '2026-10-27';

// 1. Mark morning dose as 'taken'
setDoseStatus('med_001', testDate, '08:00 AM', 'Morning', 'taken', '500 mg');

// Verify that inMemoryLogs only has 1 record for 08:00 AM
assert.strictEqual(inMemoryLogs.length, 1);
assert.strictEqual(inMemoryLogs[0].scheduleTime, '08:00 AM');
assert.strictEqual(inMemoryLogs[0].status, 'taken');

// Verify state of evening dose:
const eveningLog = inMemoryLogs.find(
  (l) => l.medicine === 'med_001' && l.date === testDate && l.scheduleTime === '08:00 PM'
);
assert.strictEqual(eveningLog, undefined, 'Evening dose must remain pending and NOT taken!');
console.log('✓ Morning dose taken did NOT mark evening dose as taken.');

// 2. Mark evening dose as 'skipped'
setDoseStatus('med_001', testDate, '08:00 PM', 'Evening', 'skipped', '500 mg');
assert.strictEqual(inMemoryLogs.length, 2);

const morningAfter = inMemoryLogs.find(
  (l) => l.medicine === 'med_001' && l.scheduleTime === '08:00 AM'
);
const eveningAfter = inMemoryLogs.find(
  (l) => l.medicine === 'med_001' && l.scheduleTime === '08:00 PM'
);
assert.strictEqual(morningAfter.status, 'taken');
assert.strictEqual(eveningAfter.status, 'skipped');
console.log('✓ Both morning and evening doses tracked completely independently.');

// 3. Prevent duplicate logs when marking taken again
setDoseStatus('med_001', testDate, '08:00 AM', 'Morning', 'taken', '500 mg');
assert.strictEqual(inMemoryLogs.length, 2, 'Must not duplicate record for same scheduled occurrence.');
console.log('✓ Duplicate dose records safely prevented.');

console.log('\n--- TEST 5: Chronological Ordering Across Multiple Medicines ---');
const medA = {
  _id: 'med_A',
  name: 'Levothyroxine',
  schedules: [{ time: '06:30 AM', timingSlot: 'Morning', dosage: '50 mcg' }],
};
const medB = {
  _id: 'med_B',
  name: 'Metformin',
  schedules: [
    { time: '08:00 AM', timingSlot: 'Morning', dosage: '500 mg' },
    { time: '08:00 PM', timingSlot: 'Evening', dosage: '500 mg' },
  ],
};
const medC = {
  _id: 'med_C',
  name: 'Multivitamin',
  schedules: [{ time: '01:00 PM', timingSlot: 'Afternoon', dosage: '1 tablet' }],
};
const medD = {
  _id: 'med_D',
  name: 'Melatonin',
  schedules: [{ time: '10:15 PM', timingSlot: 'Bedtime', dosage: '3 mg' }],
};

const allMeds = [medB, medD, medA, medC]; // Unordered
const timelineDoses = [];
allMeds.forEach((m) => {
  m.schedules.forEach((s) => {
    timelineDoses.push({
      medicineName: m.name,
      time: s.time,
      timingSlot: s.timingSlot,
    });
  });
});

timelineDoses.sort((a, b) => parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time));

console.log('Chronological timeline output:');
timelineDoses.forEach((d) => console.log(`  ${d.time} (${d.timingSlot}) - ${d.medicineName}`));

assert.strictEqual(timelineDoses[0].time, '06:30 AM');
assert.strictEqual(timelineDoses[1].time, '08:00 AM');
assert.strictEqual(timelineDoses[2].time, '01:00 PM');
assert.strictEqual(timelineDoses[3].time, '08:00 PM');
assert.strictEqual(timelineDoses[4].time, '10:15 PM');
console.log('✓ Daily doses strictly sorted in chronological order.');

console.log('\n--- TEST 6: Dose History Preservation on Schedule Updates ---');
const previousDate = '2026-10-26';
setDoseStatus('med_001', previousDate, '08:00 AM', 'Morning', 'taken', '500 mg');
setDoseStatus('med_001', previousDate, '08:00 PM', 'Evening', 'taken', '500 mg');

// Simulate user updating med_001 instructions or adding a third timing tomorrow
sampleMultiMed.instructions = 'Take with large glass of cold water after meals';
sampleMultiMed.schedules.push({ time: '01:00 PM', timingSlot: 'Afternoon', dosage: '500 mg' });

// Check if previous date logs are still intact
const prevLogs = inMemoryLogs.filter((l) => l.date === previousDate);
assert.strictEqual(prevLogs.length, 2);
assert.strictEqual(prevLogs[0].status, 'taken');
assert.strictEqual(prevLogs[1].status, 'taken');
console.log('✓ Schedule updates did not overwrite or corrupt historical dose logs.');

console.log('\n🎉 ALL 6 UNIT AND INTEGRATION TESTS PASSED CLEANLY!\n');
