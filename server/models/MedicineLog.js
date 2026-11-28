const mongoose = require('mongoose');

const medicineLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    medicine: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Medicine',
      required: true,
      index: true,
    },
    date: {
      type: String,
      required: [true, 'Log date in YYYY-MM-DD format is required'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be formatted as YYYY-MM-DD'],
      index: true,
    },
    scheduleTime: {
      type: String,
      trim: true,
      default: '08:00 AM',
      index: true,
    },
    timingSlot: {
      type: String,
      enum: ['Morning', 'Afternoon', 'Evening', 'Bedtime', 'As Needed'],
      default: 'Morning',
    },
    status: {
      type: String,
      enum: ['taken', 'skipped', 'missed', 'pending'],
      default: 'taken',
      index: true,
    },
    dosage: {
      type: String,
      trim: true,
      default: '',
    },
    recordedTime: {
      type: String,
      default: () =>
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [200, 'Notes cannot exceed 200 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate logs for the same medicine on the same day and exact scheduled time
medicineLogSchema.index(
  { user: 1, medicine: 1, date: 1, scheduleTime: 1 },
  { unique: true }
);

// Safe background check to drop legacy timingSlot index if still present in MongoDB collection
if (mongoose.connection) {
  const tryDropLegacyIndex = async () => {
    try {
      const coll = mongoose.connection.collection('medicinelogs');
      if (coll) {
        const indexes = await coll.indexes();
        const hasLegacy = indexes.some((idx) => idx.name === 'user_1_medicine_1_date_1_timingSlot_1');
        if (hasLegacy) {
          await coll.dropIndex('user_1_medicine_1_date_1_timingSlot_1');
          console.log('[MedicineLog] Dropped legacy single-timingSlot index to support multiple daily doses.');
        }
      }
    } catch {
      // Ignored if collection or index doesn't exist
    }
  };

  if (mongoose.connection.readyState === 1) {
    tryDropLegacyIndex();
  } else {
    mongoose.connection.once('open', tryDropLegacyIndex);
  }
}

module.exports = mongoose.model('MedicineLog', medicineLogSchema);
