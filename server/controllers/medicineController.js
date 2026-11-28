const Medicine = require('../models/Medicine');
const MedicineLog = require('../models/MedicineLog');

const getTodayDateStr = () => new Date().toISOString().slice(0, 10);

/**
 * Convert 12-hour or 24-hour time string into minutes from midnight for chronological sorting
 * e.g. "08:00 AM" -> 480, "01:15 PM" -> 795, "20:00" -> 1200
 */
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

/**
 * Infer timing slot from time string
 */
const inferTimingSlot = (timeStr) => {
  const mins = parseTimeToMinutes(timeStr);
  if (mins >= 240 && mins < 720) return 'Morning';    // 04:00 - 11:59
  if (mins >= 720 && mins < 1020) return 'Afternoon'; // 12:00 - 16:59
  if (mins >= 1020 && mins < 1320) return 'Evening';  // 17:00 - 21:59
  return 'Bedtime';                                   // 22:00 - 03:59
};

/**
 * Standardize time string format (e.g. "8:00 AM" -> "08:00 AM")
 */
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

/**
 * Retrieve clean schedule items from medicine document (with backward compatibility)
 */
const getMedicineSchedules = (med) => {
  if (Array.isArray(med.schedules) && med.schedules.length > 0) {
    return med.schedules.map((s) => ({
      _id: s._id ? s._id.toString() : undefined,
      time: normalizeTimeFormat(s.time),
      timingSlot: s.timingSlot || inferTimingSlot(s.time),
      dosage: s.dosage ? s.dosage.trim() : (med.dosage || ''),
      label: s.label ? s.label.trim() : '',
    }));
  }

  // Fallback for legacy single-timing documents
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

/**
 * @desc    Get all active medicines for authenticated user with multi-dose statuses & chronological daily timeline
 * @route   GET /api/medicines
 * @access  Private
 */
const getMedicines = async (req, res) => {
  try {
    const userId = req.user._id;
    const date = req.query.date || getTodayDateStr();

    const medicines = await Medicine.find({ user: userId, isActive: true }).sort({
      createdAt: -1,
    });

    // Fetch existing dose compliance logs for this date
    const logs = await MedicineLog.find({
      user: userId,
      date: date,
      medicine: { $in: medicines.map((m) => m._id) },
    });

    // Map logs by compound key: `${medId}_${scheduleTime}` and fallback by `${medId}_${timingSlot}`
    const logsByKey = {};
    logs.forEach((log) => {
      if (log.scheduleTime) {
        logsByKey[`${log.medicine.toString()}_${normalizeTimeFormat(log.scheduleTime)}`] = log;
      }
      if (log.timingSlot) {
        logsByKey[`${log.medicine.toString()}_${log.timingSlot}`] = log;
      }
    });

    const dailyDoses = [];
    let totalDosesCount = 0;
    let takenDosesCount = 0;
    let skippedDosesCount = 0;

    // Build combined medicines and chronological dose array
    const combinedMedicines = medicines.map((med) => {
      const medObj = med.toObject();
      const schedules = getMedicineSchedules(med);

      const doses = schedules.map((s) => {
        const timeKey = `${med._id.toString()}_${s.time}`;
        const slotKey = `${med._id.toString()}_${s.timingSlot}`;
        const doseLog = logsByKey[timeKey] || (schedules.length === 1 ? logsByKey[slotKey] : null);

        const status = doseLog ? doseLog.status : 'pending';
        const recordedTime = doseLog ? doseLog.recordedTime : null;
        const notes = doseLog ? doseLog.notes : '';
        const logId = doseLog ? doseLog._id : null;

        totalDosesCount += 1;
        if (status === 'taken') takenDosesCount += 1;
        if (status === 'skipped') skippedDosesCount += 1;

        const doseItem = {
          scheduleId: s._id || null,
          time: s.time,
          timingSlot: s.timingSlot,
          dosage: s.dosage || med.dosage,
          label: s.label || '',
          status,
          recordedTime,
          notes,
          logId,
        };

        // Add to flattened daily chronological list
        dailyDoses.push({
          medicineId: med._id,
          medicineName: med.name,
          medicineType: med.type,
          instructions: med.instructions,
          remindersEnabled: med.remindersEnabled,
          ...doseItem,
        });

        return doseItem;
      });

      medObj.schedules = schedules;
      medObj.doses = doses;

      // Backward-compatible medicine-level status summary
      const allTaken = doses.every((d) => d.status === 'taken');
      const anySkipped = doses.some((d) => d.status === 'skipped');
      medObj.status = allTaken ? 'taken' : (anySkipped ? 'skipped' : 'pending');

      return medObj;
    });

    // Sort all daily doses in strict chronological order
    dailyDoses.sort((a, b) => parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time));

    // Calculate adherence percentage based on individual scheduled doses
    const adherenceRate = totalDosesCount > 0
      ? Math.round((takenDosesCount / totalDosesCount) * 100)
      : 0;

    res.status(200).json({
      success: true,
      date,
      medicines: combinedMedicines,
      dailyDoses,
      metrics: {
        totalDoses: totalDosesCount,
        takenDoses: takenDosesCount,
        skippedDoses: skippedDosesCount,
        pendingDoses: totalDosesCount - takenDosesCount - skippedDosesCount,
        adherenceRate,
        // Legacy metric keys
        totalMeds: combinedMedicines.length,
        takenMeds: combinedMedicines.filter((m) => m.status === 'taken').length,
        skippedMeds: combinedMedicines.filter((m) => m.status === 'skipped').length,
        pendingMeds: combinedMedicines.filter((m) => m.status === 'pending').length,
      },
      reminderNotice:
        'In-app reminders are active while WellSync is open in your browser tab. Browsers cannot fire notifications when closed without a native background OS service worker.',
    });
  } catch (error) {
    console.error('[Medicine Controller Error - getMedicines]:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve medicine records.',
    });
  }
};

/**
 * @desc    Create a new medicine record with support for multiple daily timings
 * @route   POST /api/medicines
 * @access  Private
 */
const createMedicine = async (req, res) => {
  try {
    const userId = req.user._id;
    const {
      name,
      type,
      dosage,
      schedules,
      timing,
      scheduleTime,
      frequency,
      startDate,
      endDate,
      instructions,
      remindersEnabled,
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a medicine or supplement name.',
      });
    }

    if (!dosage || !dosage.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide dosage as entered on prescription or bottle.',
      });
    }

    // Process multiple daily timings
    let processedSchedules = [];
    if (Array.isArray(schedules) && schedules.length > 0) {
      processedSchedules = schedules
        .filter((s) => s && s.time)
        .map((s) => ({
          time: normalizeTimeFormat(s.time),
          timingSlot: s.timingSlot || inferTimingSlot(s.time),
          dosage: s.dosage ? s.dosage.trim() : dosage.trim(),
          label: s.label ? s.label.trim() : '',
        }));
    }

    // If schedules array was not passed or empty, construct from timing / scheduleTime
    if (processedSchedules.length === 0) {
      const validTimings = ['Morning', 'Afternoon', 'Evening', 'Bedtime', 'As Needed'];
      const selectedTiming = validTimings.includes(timing) ? timing : 'Morning';
      const selectedTime = normalizeTimeFormat(
        scheduleTime || (selectedTiming === 'Bedtime' ? '10:00 PM' : '08:00 AM')
      );

      processedSchedules = [
        {
          time: selectedTime,
          timingSlot: selectedTiming,
          dosage: dosage.trim(),
          label: `${selectedTiming} Dose`,
        },
      ];
    }

    // Derive intelligent frequency label if not specified
    let calculatedFrequency = frequency;
    if (!calculatedFrequency || calculatedFrequency === 'Daily') {
      if (processedSchedules.length === 2) calculatedFrequency = 'Twice Daily';
      else if (processedSchedules.length === 3) calculatedFrequency = 'Three Times Daily';
      else if (processedSchedules.length > 3) calculatedFrequency = 'Custom';
      else calculatedFrequency = 'Daily';
    }

    const firstSchedule = processedSchedules[0];

    const newMed = await Medicine.create({
      user: userId,
      name: name.trim(),
      type: type || 'Supplement',
      dosage: dosage.trim(),
      schedules: processedSchedules,
      timing: firstSchedule.timingSlot || 'Morning',
      scheduleTime: firstSchedule.time || '08:00 AM',
      frequency: calculatedFrequency,
      startDate: startDate || getTodayDateStr(),
      endDate: endDate || null,
      instructions: instructions ? instructions.trim() : 'Take as directed with water',
      remindersEnabled: remindersEnabled !== undefined ? Boolean(remindersEnabled) : true,
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: 'Medicine added to your daily wellness schedule.',
      medicine: newMed,
    });
  } catch (error) {
    console.error('[Medicine Controller Error - createMedicine]:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to create medicine record.',
    });
  }
};

/**
 * @desc    Update an existing medicine record and its scheduled timings
 * @route   PUT /api/medicines/:id
 * @access  Private
 */
const updateMedicine = async (req, res) => {
  try {
    const userId = req.user._id;
    const medId = req.params.id;

    const med = await Medicine.findOne({ _id: medId, user: userId });
    if (!med) {
      return res.status(404).json({
        success: false,
        message: 'Medicine not found or unauthorized.',
      });
    }

    const {
      name,
      type,
      dosage,
      schedules,
      timing,
      scheduleTime,
      frequency,
      startDate,
      endDate,
      instructions,
      remindersEnabled,
      isActive,
    } = req.body;

    if (name) med.name = name.trim();
    if (type) med.type = type;
    if (dosage) med.dosage = dosage.trim();

    // Update schedules if provided
    if (Array.isArray(schedules) && schedules.length > 0) {
      med.schedules = schedules
        .filter((s) => s && s.time)
        .map((s) => ({
          time: normalizeTimeFormat(s.time),
          timingSlot: s.timingSlot || inferTimingSlot(s.time),
          dosage: s.dosage ? s.dosage.trim() : (dosage || med.dosage),
          label: s.label ? s.label.trim() : '',
        }));

      if (med.schedules.length > 0) {
        med.timing = med.schedules[0].timingSlot;
        med.scheduleTime = med.schedules[0].time;
      }
    } else if (scheduleTime || timing) {
      if (timing) med.timing = timing;
      if (scheduleTime) med.scheduleTime = normalizeTimeFormat(scheduleTime);
      med.schedules = [
        {
          time: med.scheduleTime,
          timingSlot: med.timing,
          dosage: med.dosage,
          label: `${med.timing} Dose`,
        },
      ];
    }

    if (frequency) med.frequency = frequency;
    if (startDate) med.startDate = startDate;
    if (endDate !== undefined) med.endDate = endDate;
    if (instructions !== undefined) med.instructions = instructions.trim();
    if (remindersEnabled !== undefined) med.remindersEnabled = Boolean(remindersEnabled);
    if (isActive !== undefined) med.isActive = Boolean(isActive);

    await med.save();

    res.status(200).json({
      success: true,
      message: 'Medicine record updated successfully.',
      medicine: med,
    });
  } catch (error) {
    console.error('[Medicine Controller Error - updateMedicine]:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update medicine record.',
    });
  }
};

/**
 * @desc    Deactivate (soft-delete) medicine while preserving past dose compliance history
 * @route   DELETE /api/medicines/:id
 * @access  Private
 */
const deleteMedicine = async (req, res) => {
  try {
    const userId = req.user._id;
    const medId = req.params.id;

    // Soft delete preserves user compliance logs for clinical history
    const med = await Medicine.findOne({ _id: medId, user: userId });
    if (!med) {
      return res.status(404).json({
        success: false,
        message: 'Medicine not found or unauthorized.',
      });
    }

    med.isActive = false;
    await med.save();

    res.status(200).json({
      success: true,
      message: 'Medicine archived from your schedule. Past dose history preserved.',
      deletedId: medId,
    });
  } catch (error) {
    console.error('[Medicine Controller Error - deleteMedicine]:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to remove medicine record.',
    });
  }
};

/**
 * @desc    Record or update individual scheduled dose compliance status (taken, skipped, pending)
 * @route   PATCH /api/medicines/:id/status
 * @access  Private
 */
const setDoseStatus = async (req, res) => {
  try {
    const userId = req.user._id;
    const medId = req.params.id;
    const { status, date, scheduleTime, timingSlot, notes, dosage } = req.body;

    const validStatuses = ['taken', 'skipped', 'missed', 'pending'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be taken, skipped, missed, or pending.',
      });
    }

    const med = await Medicine.findOne({ _id: medId, user: userId });
    if (!med) {
      return res.status(404).json({
        success: false,
        message: 'Medicine record not found or unauthorized.',
      });
    }

    const logDate = date || getTodayDateStr();
    const normalizedTime = normalizeTimeFormat(scheduleTime || med.scheduleTime || '08:00 AM');
    const slot = timingSlot || inferTimingSlot(normalizedTime);

    // If resetting to pending, remove or update the log
    if (status === 'pending') {
      await MedicineLog.findOneAndDelete({
        user: userId,
        medicine: medId,
        date: logDate,
        scheduleTime: normalizedTime,
      });

      return res.status(200).json({
        success: true,
        message: 'Dose reset to pending status.',
        status: 'pending',
        recordedTime: null,
      });
    }

    const recordedTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const log = await MedicineLog.findOneAndUpdate(
      {
        user: userId,
        medicine: medId,
        date: logDate,
        scheduleTime: normalizedTime,
      },
      {
        $set: {
          timingSlot: slot,
          status: status,
          recordedTime: recordedTime,
          dosage: dosage || med.dosage,
          notes: notes ? notes.trim() : '',
        },
      },
      {
        returnDocument: 'after',
        upsert: true,
        runValidators: true,
      }
    );

    res.status(200).json({
      success: true,
      message: `Dose marked as ${status}.`,
      log,
      status,
      recordedTime,
    });
  } catch (error) {
    console.error('[Medicine Controller Error - setDoseStatus]:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update dose status.',
    });
  }
};

/**
 * @desc    Toggle reminder notifications for a medicine
 * @route   PATCH /api/medicines/:id/toggle-reminder
 * @access  Private
 */
const toggleReminder = async (req, res) => {
  try {
    const userId = req.user._id;
    const medId = req.params.id;

    const med = await Medicine.findOne({ _id: medId, user: userId });
    if (!med) {
      return res.status(404).json({
        success: false,
        message: 'Medicine not found or unauthorized.',
      });
    }

    med.remindersEnabled = !med.remindersEnabled;
    await med.save();

    res.status(200).json({
      success: true,
      remindersEnabled: med.remindersEnabled,
      message: `Reminders ${med.remindersEnabled ? 'enabled' : 'muted'} for ${med.name}.`,
    });
  } catch (error) {
    console.error('[Medicine Controller Error - toggleReminder]:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to toggle reminders.',
    });
  }
};

/**
 * @desc    Get adherence analytics history with daily dose compliance breakdown
 * @route   GET /api/medicines/compliance
 * @access  Private
 */
const getComplianceHistory = async (req, res) => {
  try {
    const userId = req.user._id;
    const days = Math.max(1, Math.min(30, parseInt(req.query.days, 10) || 7));

    const totalActiveMeds = await Medicine.countDocuments({ user: userId, isActive: true });

    const logs = await MedicineLog.find({ user: userId }).sort({ date: -1 }).limit(days * 20);

    const logsByDate = {};
    logs.forEach((l) => {
      if (!logsByDate[l.date]) logsByDate[l.date] = { taken: 0, skipped: 0, missed: 0, total: 0 };
      if (l.status === 'taken') logsByDate[l.date].taken += 1;
      if (l.status === 'skipped') logsByDate[l.date].skipped += 1;
      if (l.status === 'missed') logsByDate[l.date].missed += 1;
      logsByDate[l.date].total += 1;
    });

    res.status(200).json({
      success: true,
      totalActiveMeds,
      logsByDate,
    });
  } catch (error) {
    console.error('[Medicine Controller Error - getComplianceHistory]:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve compliance history.',
    });
  }
};

module.exports = {
  getMedicines,
  createMedicine,
  updateMedicine,
  deleteMedicine,
  setDoseStatus,
  toggleReminder,
  getComplianceHistory,
};

module.exports = {
  getMedicines,
  createMedicine,
  updateMedicine,
  deleteMedicine,
  setDoseStatus,
  toggleReminder,
  getComplianceHistory,
};
