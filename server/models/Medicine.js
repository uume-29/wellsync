const mongoose = require('mongoose');

const scheduleItemSchema = new mongoose.Schema(
  {
    time: {
      type: String,
      required: [true, 'Please provide scheduled time (e.g. 08:00 AM)'],
      trim: true,
      default: '08:00 AM',
    },
    timingSlot: {
      type: String,
      enum: ['Morning', 'Afternoon', 'Evening', 'Bedtime', 'As Needed'],
      default: 'Morning',
    },
    dosage: {
      type: String,
      trim: true,
      maxlength: [80, 'Dosage cannot exceed 80 characters'],
      default: '',
    },
    label: {
      type: String,
      trim: true,
      maxlength: [60, 'Label cannot exceed 60 characters'],
      default: '',
    },
  },
  { _id: true }
);

const medicineSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Please provide medicine or supplement name'],
      trim: true,
      maxlength: [120, 'Name cannot exceed 120 characters'],
    },
    type: {
      type: String,
      enum: ['Prescription', 'Supplement', 'Over-the-Counter', 'Vitamin', 'Other'],
      default: 'Supplement',
    },
    dosage: {
      type: String,
      required: [true, 'Please provide dosage as prescribed or directed'],
      trim: true,
      maxlength: [80, 'Dosage cannot exceed 80 characters'],
    },
    // Multiple daily scheduled times (e.g. 08:00 AM, 08:00 PM)
    schedules: {
      type: [scheduleItemSchema],
      default: [],
    },
    // Legacy single-timing fields preserved for backward compatibility
    timing: {
      type: String,
      required: [true, 'Please select a timing slot'],
      enum: ['Morning', 'Afternoon', 'Evening', 'Bedtime', 'As Needed'],
      default: 'Morning',
      index: true,
    },
    scheduleTime: {
      type: String,
      trim: true,
      default: '08:00 AM',
    },
    frequency: {
      type: String,
      enum: ['Daily', 'Twice Daily', 'Three Times Daily', 'Weekly', 'As Needed', 'Custom'],
      default: 'Daily',
    },
    startDate: {
      type: String,
      default: () => new Date().toISOString().slice(0, 10),
    },
    endDate: {
      type: String,
      default: null,
    },
    instructions: {
      type: String,
      trim: true,
      maxlength: [300, 'Instructions cannot exceed 300 characters'],
      default: 'Take as directed with water',
    },
    remindersEnabled: {
      type: Boolean,
      default: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Pre-save hook: ensure schedules array and legacy fields stay in sync
medicineSchema.pre('save', function () {
  if (!this.schedules || this.schedules.length === 0) {
    this.schedules = [
      {
        time: this.scheduleTime || '08:00 AM',
        timingSlot: this.timing || 'Morning',
        dosage: this.dosage || '',
        label: this.timing ? `${this.timing} Dose` : 'Daily Dose',
      },
    ];
  }

  // Keep legacy timing & scheduleTime synced to first schedule for backward compatibility
  if (this.schedules && this.schedules.length > 0) {
    const firstSched = this.schedules[0];
    if (firstSched.timingSlot) this.timing = firstSched.timingSlot;
    if (firstSched.time) this.scheduleTime = firstSched.time;
  }
});

medicineSchema.index({ user: 1, isActive: 1, timing: 1 });

module.exports = mongoose.model('Medicine', medicineSchema);
