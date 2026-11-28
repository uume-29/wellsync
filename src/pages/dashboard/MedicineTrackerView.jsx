import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { 
  Pill, Plus, ArrowLeft, Check, X, ShieldAlert, Bell, BellOff,
  Trash2, RefreshCw, Edit3, AlertCircle, Info, Calendar, Clock,
  ChevronLeft, ChevronRight, CheckCircle2, Clock3, AlertTriangle, ShieldCheck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import medicineHeaderImg from '../../assets/dashboard/medicine-tracker.jpg';

const TIMING_SLOTS = ['Morning', 'Afternoon', 'Evening', 'Bedtime', 'As Needed'];

// Convert 12h/24h time string to minutes from midnight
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

// Intelligently infer timing slot from time string
const inferTimingSlot = (timeStr) => {
  const mins = parseTimeToMinutes(timeStr);
  if (mins >= 240 && mins < 720) return 'Morning';    // 04:00 - 11:59
  if (mins >= 720 && mins < 1020) return 'Afternoon'; // 12:00 - 16:59
  if (mins >= 1020 && mins < 1320) return 'Evening';  // 17:00 - 21:59
  return 'Bedtime';                                   // 22:00 - 03:59
};

// Normalize time string e.g. "8:00 am" -> "08:00 AM"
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

export default function MedicineTrackerView() {
  const { user } = useAuth();

  const todayStr = new Date().toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState(todayStr);

  const [meds, setMeds] = useState([]);
  const [dailyDoses, setDailyDoses] = useState([]);
  const [metrics, setMetrics] = useState({
    totalDoses: 0,
    takenDoses: 0,
    skippedDoses: 0,
    pendingDoses: 0,
    adherenceRate: 0,
  });
  const [reminderNotice, setReminderNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [imgError, setImgError] = useState(false);

  // View Mode: 'timeline' (chronological) or 'slots' (grouped by Morning, Afternoon, etc.)
  const [viewMode, setViewMode] = useState('timeline');

  // Add / Edit Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingMed, setEditingMed] = useState(null);

  // In-app Reminders & Due Doses state
  const [dueDoses, setDueDoses] = useState([]);
  const [notificationPermission, setNotificationPermission] = useState(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'default'
  );
  const notifiedDosesRef = useRef(new Set());

  // Form State for Add / Edit
  const initialFormState = {
    name: '',
    type: 'Supplement',
    dosage: '',
    schedules: [
      { time: '08:00 AM', timingSlot: 'Morning', dosage: '', label: 'Morning Dose' },
    ],
    frequency: 'Daily',
    instructions: '',
    remindersEnabled: true,
  };
  const [formData, setFormData] = useState(initialFormState);
  const [submitting, setSubmitting] = useState(false);

  // Fetch medicines and dose statuses from server
  const fetchMedicines = async (date) => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.medicines.getAll(date);
      const fetchedMeds = data.medicines || [];
      setMeds(fetchedMeds);

      // Compute or use server-provided dailyDoses
      let doses = data.dailyDoses;
      if (!doses || doses.length === 0) {
        doses = [];
        fetchedMeds.forEach((m) => {
          if (Array.isArray(m.doses)) {
            m.doses.forEach((d) => {
              doses.push({
                medicineId: m._id || m.id,
                medicineName: m.name,
                medicineType: m.type,
                instructions: m.instructions,
                remindersEnabled: m.remindersEnabled,
                ...d,
              });
            });
          }
        });
      }

      // Sort chronologically
      doses.sort((a, b) => parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time));
      setDailyDoses(doses);

      setMetrics(
        data.metrics || {
          totalDoses: doses.length,
          takenDoses: doses.filter((d) => d.status === 'taken').length,
          skippedDoses: doses.filter((d) => d.status === 'skipped').length,
          pendingDoses: doses.filter((d) => d.status === 'pending').length,
          adherenceRate:
            doses.length > 0
              ? Math.round(
                  (doses.filter((d) => d.status === 'taken').length / doses.length) * 100
                )
              : 0,
        }
      );

      setReminderNotice(data.reminderNotice || '');
    } catch (err) {
      console.error('Failed to fetch medicines:', err);
      setError('Could not load medicine records from server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedicines(selectedDate);
  }, [selectedDate]);

  // In-Browser Reminder Engine: checks active pending doses every 60 seconds
  useEffect(() => {
    const checkReminders = () => {
      // Only check reminders for today's date
      if (selectedDate !== todayStr || dailyDoses.length === 0) {
        setDueDoses([]);
        return;
      }

      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();

      // A dose is due if it is pending, reminders are enabled, and scheduled within [-15, +30] min of now
      const activeDue = dailyDoses.filter((d) => {
        if (d.status !== 'pending' || !d.remindersEnabled) return false;
        const doseMins = parseTimeToMinutes(d.time);
        const diff = currentMinutes - doseMins;
        // Due if within 15 minutes before or up to 60 minutes after scheduled time
        return diff >= -15 && diff <= 60;
      });

      setDueDoses(activeDue);

      // Trigger Web Notification API if permitted and not notified yet
      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        activeDue.forEach((due) => {
          const notificationKey = `${selectedDate}_${due.medicineId}_${due.time}`;
          if (!notifiedDosesRef.current.has(notificationKey)) {
            notifiedDosesRef.current.add(notificationKey);
            try {
              new Notification('WellSync Medication Reminder', {
                body: `It's time for your ${due.time} dose of ${due.medicineName} (${due.dosage || 'Prescribed dose'}).`,
                icon: '/favicon.ico',
              });
            } catch (notifErr) {
              console.warn('Could not display desktop notification:', notifErr);
            }
          }
        });
      }
    };

    checkReminders();
    const interval = setInterval(checkReminders, 60000);
    return () => clearInterval(interval);
  }, [selectedDate, dailyDoses, todayStr]);

  // Request browser notification permission
  const handleRequestNotificationPermission = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const perm = await Notification.requestPermission();
        setNotificationPermission(perm);
      } catch (err) {
        console.error('Failed to request notification permission:', err);
      }
    }
  };

  // Handle individual dose compliance status update (taken, skipped, pending)
  const handleSetDoseStatus = async (medId, scheduleTime, timingSlot, nextStatus, dosage) => {
    try {
      await api.medicines.setStatus(medId, {
        date: selectedDate,
        scheduleTime: normalizeTimeFormat(scheduleTime),
        timingSlot,
        status: nextStatus,
        dosage,
      });
      await fetchMedicines(selectedDate);
    } catch (err) {
      console.error('Failed to update dose status:', err);
      alert('Could not update medication dose status.');
    }
  };

  // Toggle Reminder alerts for a medicine
  const handleToggleReminder = async (medId) => {
    try {
      await api.medicines.toggleReminder(medId);
      await fetchMedicines(selectedDate);
    } catch (err) {
      console.error('Failed to toggle reminder:', err);
    }
  };

  // ---------------- Modal Timing Handlers ----------------
  const handleAddScheduleTime = () => {
    const existing = formData.schedules || [];
    let nextTime = '08:00 PM';
    let nextSlot = 'Evening';

    if (existing.length === 1) {
      nextTime = '08:00 PM';
      nextSlot = 'Evening';
    } else if (existing.length === 2) {
      nextTime = '01:00 PM';
      nextSlot = 'Afternoon';
    } else if (existing.length >= 3) {
      nextTime = '10:00 PM';
      nextSlot = 'Bedtime';
    }

    setFormData({
      ...formData,
      schedules: [
        ...existing,
        {
          time: nextTime,
          timingSlot: nextSlot,
          dosage: formData.dosage || '',
          label: `${nextSlot} Dose`,
        },
      ],
    });
  };

  const handleRemoveScheduleTime = (indexToRemove) => {
    if (formData.schedules.length <= 1) {
      alert('A medication schedule must have at least one scheduled timing.');
      return;
    }
    setFormData({
      ...formData,
      schedules: formData.schedules.filter((_, idx) => idx !== indexToRemove),
    });
  };

  const handleScheduleChange = (index, field, value) => {
    const updated = [...formData.schedules];
    updated[index] = { ...updated[index], [field]: value };

    // Auto-update timing slot if time changed
    if (field === 'time') {
      updated[index].timingSlot = inferTimingSlot(value);
    }

    setFormData({ ...formData, schedules: updated });
  };

  const handleApplyPreset = (preset) => {
    const baseDosage = formData.dosage || '';
    if (preset === 'once') {
      setFormData({
        ...formData,
        frequency: 'Daily',
        schedules: [
          { time: '08:00 AM', timingSlot: 'Morning', dosage: baseDosage, label: 'Morning Dose' },
        ],
      });
    } else if (preset === 'twice') {
      setFormData({
        ...formData,
        frequency: 'Twice Daily',
        schedules: [
          { time: '08:00 AM', timingSlot: 'Morning', dosage: baseDosage, label: 'Morning Dose' },
          { time: '08:00 PM', timingSlot: 'Evening', dosage: baseDosage, label: 'Evening Dose' },
        ],
      });
    } else if (preset === 'thrice') {
      setFormData({
        ...formData,
        frequency: 'Three Times Daily',
        schedules: [
          { time: '08:00 AM', timingSlot: 'Morning', dosage: baseDosage, label: 'Morning Dose' },
          { time: '01:00 PM', timingSlot: 'Afternoon', dosage: baseDosage, label: 'Afternoon Dose' },
          { time: '08:00 PM', timingSlot: 'Evening', dosage: baseDosage, label: 'Evening Dose' },
        ],
      });
    } else if (preset === 'morning_bedtime') {
      setFormData({
        ...formData,
        frequency: 'Twice Daily',
        schedules: [
          { time: '08:00 AM', timingSlot: 'Morning', dosage: baseDosage, label: 'Morning Dose' },
          { time: '10:00 PM', timingSlot: 'Bedtime', dosage: baseDosage, label: 'Bedtime Dose' },
        ],
      });
    }
  };

  // Add Medicine Submit
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.dosage.trim()) {
      alert('Please enter medicine name and dosage.');
      return;
    }

    if (!formData.schedules || formData.schedules.length === 0) {
      alert('Please add at least one daily scheduled time.');
      return;
    }

    setSubmitting(true);
    try {
      await api.medicines.create({
        ...formData,
        startDate: selectedDate,
      });
      setIsAddModalOpen(false);
      setFormData(initialFormState);
      await fetchMedicines(selectedDate);
    } catch (err) {
      console.error('Failed to create medicine:', err);
      alert(err.response?.data?.message || 'Failed to add medicine.');
    } finally {
      setSubmitting(false);
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (med) => {
    setEditingMed(med);

    let schedules = [];
    if (Array.isArray(med.schedules) && med.schedules.length > 0) {
      schedules = med.schedules.map((s) => ({
        time: normalizeTimeFormat(s.time),
        timingSlot: s.timingSlot || inferTimingSlot(s.time),
        dosage: s.dosage || med.dosage,
        label: s.label || '',
      }));
    } else {
      schedules = [
        {
          time: normalizeTimeFormat(med.scheduleTime || '08:00 AM'),
          timingSlot: med.timing || 'Morning',
          dosage: med.dosage || '',
          label: `${med.timing || 'Morning'} Dose`,
        },
      ];
    }

    setFormData({
      name: med.name,
      type: med.type,
      dosage: med.dosage,
      schedules,
      frequency: med.frequency || 'Daily',
      instructions: med.instructions || '',
      remindersEnabled: med.remindersEnabled ?? true,
    });
    setIsEditModalOpen(true);
  };

  // Edit Medicine Submit (preserves all historical dose logs!)
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingMed || !formData.name.trim() || !formData.dosage.trim()) return;

    setSubmitting(true);
    try {
      await api.medicines.update(editingMed._id || editingMed.id, formData);
      setIsEditModalOpen(false);
      setEditingMed(null);
      await fetchMedicines(selectedDate);
    } catch (err) {
      console.error('Failed to update medicine:', err);
      alert('Failed to update medicine schedule.');
    } finally {
      setSubmitting(false);
    }
  };

  // Delete Medicine (archives and preserves past compliance logs)
  const handleDeleteMed = async (medId) => {
    if (
      !window.confirm(
        'Remove this medication from your active daily schedule? Past compliance history will be preserved.'
      )
    )
      return;
    try {
      await api.medicines.delete(medId);
      await fetchMedicines(selectedDate);
    } catch (err) {
      console.error('Failed to delete medicine:', err);
      alert('Failed to remove medication.');
    }
  };

  // Navigate Date
  const handleShiftDate = (days) => {
    const cur = new Date(selectedDate);
    cur.setDate(cur.getDate() + days);
    setSelectedDate(cur.toISOString().slice(0, 10));
  };

  const isToday = selectedDate === todayStr;

  return (
    <div className="space-y-8 animate-fade-slide-up pb-16">
      
      {/* Top Breadcrumb & Navigation */}
      <div className="flex items-center justify-between">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#1E293B] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B8E7B]/50 rounded-lg px-1.5 py-0.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Dashboard Home</span>
        </Link>

        {/* Date Selector Pill */}
        <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-2xl border border-gray-200 shadow-2xs">
          <button
            onClick={() => handleShiftDate(-1)}
            className="p-1 hover:bg-gray-100 rounded-lg text-slate-600 transition-colors"
            title="Previous Day"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="text-xs font-bold text-slate-800 bg-transparent border-none focus:outline-none cursor-pointer"
          />

          {!isToday && (
            <button
              onClick={() => setSelectedDate(todayStr)}
              className="text-[10px] font-bold text-[#6B8E7B] bg-[#EBF1ED] px-2 py-0.5 rounded-md hover:bg-[#6B8E7B] hover:text-white transition-all"
            >
              Today
            </button>
          )}

          <button
            onClick={() => handleShiftDate(1)}
            className="p-1 hover:bg-gray-100 rounded-lg text-slate-600 transition-colors"
            title="Next Day"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 1. VISUAL HEADER & ACTION STRIP                              */}
      {/* ============================================================ */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/90 shadow-2xs overflow-hidden relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FAF4E8] text-[11px] font-bold text-[#D9A441]">
              <Pill className="w-3.5 h-3.5" />
              <span>Daily Medicine Times & Dose Tracker</span>
            </div>
            
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#1E293B] tracking-tight">
              Medicine & Vitamin Tracker
            </h1>
            
            <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed max-w-xl">
              Hello {user?.name ? user.name.split(' ')[0] : 'there'}, set the times you need to take each medicine (like morning and night), mark each dose as taken or skipped, and share updates with your helper.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => {
                  setFormData(initialFormState);
                  setIsAddModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#6B8E7B] hover:bg-[#567564] text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Medicine Schedule</span>
              </button>

              <Link
                to="/dashboard/caregiver"
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-[#F8FAF7] hover:bg-[#EBF1ED] text-[#1E293B] text-xs font-bold border border-gray-200/90 transition-all"
              >
                <ShieldAlert className="w-4 h-4 text-[#D9A441]" />
                <span>Helper Access Controls</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 relative">
            <div className="aspect-[16/10] rounded-2xl overflow-hidden border-2 border-white shadow-lg bg-[#FAF4E8] group">
              {!imgError ? (
                <img
                  src={medicineHeaderImg}
                  alt="Minimalist wooden pill organizer, amber glass bottles, and water glass on bedside table"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-gradient-to-tr from-[#FAF4E8] to-white text-center">
                  <Pill className="w-8 h-8 text-[#D9A441] mb-2" />
                  <span className="text-xs font-bold text-[#1E293B]">Daily Medicine Routine</span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />
              <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-white text-xs">
                <span className="font-bold bg-black/40 backdrop-blur-xs px-2.5 py-1 rounded-md text-[11px]">
                  Daily Routine
                </span>
                <span className="text-[10px] text-[#FAF4E8] font-semibold">
                  Track Each Dose
                </span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* ============================================================ */}
      {/* 2. CLINICAL SAFETY DISCLAIMER                                */}
      {/* ============================================================ */}
      <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 flex items-start gap-3 text-xs text-amber-900">
        <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-bold text-[11px] text-amber-950 uppercase tracking-wider">
            Important Safety Note
          </p>
          <p className="text-amber-800 text-[11px] leading-relaxed">
            Always follow your doctor or pharmacist's instructions for medicine amounts and times. WellSync helps you remember your schedule, but it never suggests or changes your doses.
          </p>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 3. ACTIVE REMINDER BANNER & BROWSER LIMITATIONS DISCLOSURE    */}
      {/* ============================================================ */}
      <div className="space-y-3">
        {/* Active Due Soon Alert */}
        {isToday && dueDoses.length > 0 && (
          <div className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-400 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-pulse">
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                🔔
              </span>
              <div>
                <p className="text-xs font-bold text-emerald-950">
                  Medicine Time: You have {dueDoses.length} dose{dueDoses.length > 1 ? 's' : ''} to take right now!
                </p>
                <div className="flex flex-wrap gap-2 mt-1">
                  {dueDoses.map((due) => (
                    <span
                      key={`${due.medicineId}_${due.time}`}
                      className="text-[11px] font-semibold bg-emerald-100/90 text-emerald-800 px-2 py-0.5 rounded-md"
                    >
                      {due.medicineName} ({due.time})
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center">
              {dueDoses.map((due) => (
                <button
                  key={`${due.medicineId}_${due.time}`}
                  onClick={() =>
                    handleSetDoseStatus(due.medicineId, due.time, due.timingSlot, 'taken', due.dosage)
                  }
                  className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                  <span>Take {due.medicineName}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Browser Reminder Capabilities Disclosure */}
        <div className="p-4 rounded-2xl bg-[#EBF1ED] border border-[#6B8E7B]/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#17201B]">
          <div className="flex items-start gap-3">
            <Info className="w-4 h-4 text-[#6B8E7B] shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold text-[11px] text-[#24332B] uppercase tracking-wider">
                How Reminders Work
              </p>
              <p className="text-[#36493E] text-[11px] leading-relaxed max-w-2xl">
                {reminderNotice ||
                  'Reminders ring when WellSync is open in your browser tab. Keep this page open during the day so you do not miss your medicine times.'}
              </p>
            </div>
          </div>

          {notificationPermission !== 'granted' && (
            <button
              onClick={handleRequestNotificationPermission}
              className="px-3 py-1.5 bg-[#6B8E7B] hover:bg-[#567564] text-white text-xs font-bold rounded-xl shadow-xs shrink-0 cursor-pointer"
            >
              Turn On Alerts
            </button>
          )}
        </div>
      </div>

      {/* ============================================================ */}
      {/* 4. ADHERENCE METER PROGRESS CARD                             */}
      {/* ============================================================ */}
      <div className="bg-white rounded-3xl p-6 border border-gray-200/90 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B8E7B]">
                Today's Medicine Progress
              </span>
              <span className="text-[10px] text-slate-500 font-semibold bg-slate-100 px-2 py-0.5 rounded-full">
                {isToday ? 'Today' : selectedDate}
              </span>
            </div>
            <h2 className="text-lg font-extrabold text-[#1E293B] mt-0.5">
              {isToday ? "Today's Medicine Progress" : `Medicine Records for ${selectedDate}`}
            </h2>
          </div>

          <div className="flex items-center flex-wrap gap-2 text-xs font-bold">
            <span className="text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
              {metrics.takenDoses} of {metrics.totalDoses} doses taken
            </span>
            {metrics.skippedDoses > 0 && (
              <span className="text-amber-700 bg-amber-50 px-2.5 py-1.5 rounded-xl border border-amber-200">
                {metrics.skippedDoses} skipped
              </span>
            )}
            <span className="text-[#1E293B] bg-[#F8FAF7] px-3 py-1.5 rounded-xl border border-gray-200">
              {metrics.adherenceRate}% Done
            </span>
          </div>
        </div>

        <div>
          <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-[#6B8E7B] to-emerald-500 rounded-full transition-all duration-500"
              style={{ width: `${metrics.adherenceRate}%` }}
            />
          </div>
          <div className="flex justify-between items-center text-[10px] text-[#64748B] mt-1.5 font-semibold">
            <span>
              {metrics.adherenceRate >= 100 && metrics.totalDoses > 0
                ? 'All medicines taken for today! 🎉'
                : `${metrics.pendingDoses} dose${metrics.pendingDoses === 1 ? '' : 's'} remaining`}
            </span>
            <span>Shared with helper</span>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 5. VIEW MODE SWITCHER & CHRONOLOGICAL DOSE SCHEDULE          */}
      {/* ============================================================ */}
      <div className="flex items-center justify-between pb-2 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-700">View as:</span>
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              onClick={() => setViewMode('timeline')}
              className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'timeline'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Clock3 className="w-3.5 h-3.5 text-[#6B8E7B]" />
              <span>By Time of Day ({dailyDoses.length})</span>
            </button>
            <button
              onClick={() => setViewMode('slots')}
              className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'slots'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Calendar className="w-3.5 h-3.5 text-[#6B8E7B]" />
              <span>Grouped by Time</span>
            </button>
          </div>
        </div>

        <span className="text-xs font-semibold text-slate-500 hidden sm:inline">
          {meds.length} Active Medicine{meds.length === 1 ? '' : 's'} • {dailyDoses.length} Daily Doses
        </span>
      </div>

      {loading ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-gray-100 space-y-3">
          <RefreshCw className="w-6 h-6 text-[#6B8E7B] animate-spin mx-auto" />
          <p className="text-xs text-[#64748B] font-semibold">Loading medicine schedule...</p>
        </div>
      ) : error ? (
        <div className="p-6 bg-red-50 rounded-2xl border border-red-200 text-center space-y-3">
          <AlertCircle className="w-6 h-6 text-red-600 mx-auto" />
          <p className="text-xs font-bold text-red-700">{error}</p>
          <button
            onClick={() => fetchMedicines(selectedDate)}
            className="px-4 py-2 bg-red-600 text-white text-xs font-bold rounded-xl"
          >
            Retry
          </button>
        </div>
      ) : dailyDoses.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 border border-dashed border-gray-200 text-center space-y-3">
          <Pill className="w-10 h-10 text-gray-300 mx-auto" />
          <h3 className="text-base font-bold text-[#1E293B]">No medicines added yet</h3>
          <p className="text-xs text-[#64748B] max-w-sm mx-auto">
            Add your medicines and vitamins with morning, afternoon, or evening times.
          </p>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-4 py-2 bg-[#6B8E7B] text-white text-xs font-bold rounded-xl cursor-pointer"
          >
            Add Your First Medicine
          </button>
        </div>
      ) : viewMode === 'timeline' ? (
        /* ============================================================ */
        /* CHRONOLOGICAL TIMELINE VIEW (Requirement 3)                  */
        /* ============================================================ */
        <div className="space-y-3">
          {dailyDoses.map((dose, idx) => {
            const isTaken = dose.status === 'taken';
            const isSkipped = dose.status === 'skipped';
            const parentMed = meds.find((m) => (m._id || m.id) === dose.medicineId);

            return (
              <div
                key={`${dose.medicineId}_${dose.time}_${idx}`}
                className={`p-5 rounded-2xl border transition-all duration-200 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  isTaken
                    ? 'bg-[#F8FAF7] border-emerald-200/80 shadow-2xs'
                    : isSkipped
                    ? 'bg-amber-50/40 border-amber-200/70'
                    : 'bg-white border-[#6B8E7B]/30 shadow-xs hover:border-[#6B8E7B]'
                }`}
              >
                {/* Left: Time Indicator & Medication Identity */}
                <div className="flex items-start sm:items-center gap-4">
                  <div className="w-16 sm:w-20 shrink-0 text-center py-2 px-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <span className="block text-xs font-extrabold text-slate-900 tracking-tight">
                      {dose.time}
                    </span>
                    <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-500 mt-0.5">
                      {dose.timingSlot}
                    </span>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <h4 className="text-base font-extrabold text-[#1E293B]">{dose.medicineName}</h4>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                        dose.medicineType === 'Prescription' 
                          ? 'bg-blue-50 text-blue-700 border border-blue-200' 
                          : 'bg-[#FAF4E8] text-[#D9A441] border border-amber-200'
                      }`}>
                        {dose.medicineType} • {dose.dosage}
                      </span>
                      {dose.label && (
                        <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                          {dose.label}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-[#64748B] leading-relaxed">
                      {dose.instructions || 'Take as directed with water'}
                    </p>
                  </div>
                </div>

                {/* Right: Status Display & Action Controls */}
                <div className="flex items-center justify-between md:justify-end gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100 shrink-0">
                  <div className="text-right">
                    <span className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-xl ${
                      isTaken
                        ? 'bg-emerald-100 text-emerald-800'
                        : isSkipped
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}>
                      {isTaken ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Taken at {dose.recordedTime || dose.time}</span>
                        </>
                      ) : isSkipped ? (
                        <>
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                          <span>Skipped</span>
                        </>
                      ) : (
                        <>
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>Pending</span>
                        </>
                      )}
                    </span>
                  </div>

                  {/* Compliance Buttons */}
                  <div className="flex items-center gap-1.5">
                    {isTaken ? (
                      <button
                        onClick={() =>
                          handleSetDoseStatus(dose.medicineId, dose.time, dose.timingSlot, 'pending', dose.dosage)
                        }
                        className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                        title="Reset this dose to pending"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Reset</span>
                      </button>
                    ) : (
                      <>
                        <button
                          onClick={() =>
                            handleSetDoseStatus(dose.medicineId, dose.time, dose.timingSlot, 'taken', dose.dosage)
                          }
                          className="px-3.5 py-1.5 rounded-xl bg-[#6B8E7B] hover:bg-[#567564] text-white text-xs font-bold shadow-xs transition-all cursor-pointer flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                          <span>Mark as Taken</span>
                        </button>
                        <button
                          onClick={() =>
                            handleSetDoseStatus(dose.medicineId, dose.time, dose.timingSlot, 'skipped', dose.dosage)
                          }
                          className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-amber-100 text-slate-600 hover:text-amber-800 text-xs font-semibold transition-all cursor-pointer"
                        >
                          Skip
                        </button>
                      </>
                    )}

                    {/* Quick Medicine Management Dropdown / Buttons */}
                    {parentMed && (
                      <div className="flex items-center pl-1 border-l border-slate-200">
                        <button
                          onClick={() => handleToggleReminder(dose.medicineId)}
                          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                            dose.remindersEnabled ? 'text-[#6B8E7B] hover:bg-emerald-50' : 'text-gray-300 hover:bg-gray-100'
                          }`}
                          title={dose.remindersEnabled ? 'Reminders active' : 'Reminders muted'}
                        >
                          {dose.remindersEnabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          onClick={() => handleOpenEdit(parentMed)}
                          className="text-gray-400 hover:text-[#6B8E7B] hover:bg-gray-100 p-1.5 rounded-lg transition-colors cursor-pointer"
                          title="Edit schedules for this medicine"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ============================================================ */
        /* GROUPED BY TIMING SLOTS VIEW                                 */
        /* ============================================================ */
        <div className="space-y-6">
          {TIMING_SLOTS.map((slot) => {
            const slotDoses = dailyDoses.filter((d) => d.timingSlot === slot);
            if (slotDoses.length === 0) return null;

            return (
              <div key={slot} className="bg-white rounded-3xl p-6 border border-gray-200/90 shadow-2xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                  <div className="flex items-center gap-2">
                    <span className="text-sm">
                      {slot === 'Morning' ? '🌅' : slot === 'Afternoon' ? '☀️' : slot === 'Evening' ? '🌇' : slot === 'Bedtime' ? '🌙' : '💊'}
                    </span>
                    <h3 className="text-sm font-extrabold text-[#1E293B] uppercase tracking-wider">{slot} Schedule</h3>
                  </div>
                  <span className="text-xs font-semibold text-[#64748B]">
                    {slotDoses.filter((d) => d.status === 'taken').length}/{slotDoses.length} Taken
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {slotDoses.map((dose, sIdx) => {
                    const isTaken = dose.status === 'taken';
                    const isSkipped = dose.status === 'skipped';
                    const parentMed = meds.find((m) => (m._id || m.id) === dose.medicineId);

                    return (
                      <div
                        key={`${dose.medicineId}_${dose.time}_${sIdx}`}
                        className={`p-4 rounded-2xl border transition-all duration-200 flex flex-col justify-between ${
                          isTaken
                            ? 'bg-[#F8FAF7] border-emerald-200/60'
                            : isSkipped
                            ? 'bg-amber-50/40 border-amber-200/60'
                            : 'bg-white border-[#6B8E7B]/30 shadow-2xs'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                              dose.medicineType === 'Prescription' 
                                ? 'bg-blue-50 text-blue-700' 
                                : 'bg-[#FAF4E8] text-[#D9A441]'
                            }`}>
                              {dose.medicineType} • {dose.dosage}
                            </span>

                            <div className="flex items-center gap-1.5">
                              {parentMed && (
                                <>
                                  <button
                                    onClick={() => handleToggleReminder(dose.medicineId)}
                                    className={`p-1 rounded-lg transition-colors cursor-pointer ${
                                      dose.remindersEnabled ? 'text-[#6B8E7B]' : 'text-gray-300'
                                    }`}
                                    title={dose.remindersEnabled ? 'Reminders active' : 'Reminders muted'}
                                  >
                                    {dose.remindersEnabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
                                  </button>
                                  <button
                                    onClick={() => handleOpenEdit(parentMed)}
                                    className="text-gray-400 hover:text-[#6B8E7B] p-1 rounded-lg transition-colors cursor-pointer"
                                    title="Edit medicine"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteMed(dose.medicineId)}
                                    className="text-gray-300 hover:text-red-600 p-1 rounded-lg transition-colors cursor-pointer"
                                    title="Delete record"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>

                          <h4 className="text-sm font-extrabold text-[#1E293B]">{dose.medicineName}</h4>
                          <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                            {dose.instructions || 'Take as directed with water'}
                          </p>
                          <span className="inline-flex items-center gap-1 text-[10px] text-gray-500 font-bold mt-1 bg-slate-50 px-2 py-0.5 rounded-md">
                            <Clock className="w-3 h-3 text-[#6B8E7B]" /> Scheduled: {dose.time}
                          </span>
                        </div>

                        {/* Status Control Bar */}
                        <div className="pt-3 mt-3 border-t border-gray-100 flex items-center justify-between flex-wrap gap-2">
                          <span className="text-[11px] font-semibold text-[#64748B]">
                            {isTaken
                              ? `✓ Taken at ${dose.recordedTime || dose.time}`
                              : isSkipped
                              ? '⊘ Skipped'
                              : '⏳ Pending'}
                          </span>

                          <div className="flex items-center gap-1.5">
                            {isTaken ? (
                              <button
                                onClick={() =>
                                  handleSetDoseStatus(dose.medicineId, dose.time, dose.timingSlot, 'pending', dose.dosage)
                                }
                                className="px-2.5 py-1 rounded-xl bg-gray-100 hover:bg-gray-200 text-[#64748B] text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                              >
                                <RefreshCw className="w-3 h-3" />
                                <span>Reset</span>
                              </button>
                            ) : (
                              <>
                                <button
                                  onClick={() =>
                                    handleSetDoseStatus(dose.medicineId, dose.time, dose.timingSlot, 'taken', dose.dosage)
                                  }
                                  className="px-3 py-1.5 rounded-xl bg-[#6B8E7B] hover:bg-[#567564] text-white text-xs font-bold shadow-2xs transition-all cursor-pointer flex items-center gap-1"
                                >
                                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                                  <span>Mark as Taken</span>
                                </button>
                                <button
                                  onClick={() =>
                                    handleSetDoseStatus(dose.medicineId, dose.time, dose.timingSlot, 'skipped', dose.dosage)
                                  }
                                  className="px-2.5 py-1.5 rounded-xl bg-gray-100 hover:bg-amber-100 text-[#64748B] hover:text-amber-800 text-xs font-semibold transition-all cursor-pointer"
                                >
                                  Skip
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ============================================================ */}
      {/* 6. ADD MEDICATION MODAL WITH MULTIPLE TIMINGS (Req 1 & 7)     */}
      {/* ============================================================ */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-gray-200 animate-fade-slide-up max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-extrabold text-[#1E293B]">Add Medicine Times</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enter the times given by your doctor or prescription
                </p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-[#1E293B] block mb-1">Medicine Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Metformin, Vitamin D3, Levothyroxine"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs focus:ring-2 focus:ring-[#6B8E7B]/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#1E293B] block mb-1">Type of Medicine</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="w-full px-3 py-2 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs"
                  >
                    <option value="Prescription">Prescription</option>
                    <option value="Supplement">Supplement</option>
                    <option value="Vitamin">Vitamin</option>
                    <option value="Over-the-Counter">Over-the-Counter</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-[#1E293B] block mb-1">Dose (How much to take)</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 500 mg, 1 tablet"
                    value={formData.dosage}
                    onChange={(e) => setFormData({ ...formData, dosage: e.target.value })}
                    className="w-full px-3 py-2 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs"
                  />
                </div>
              </div>

              {/* Multiple Daily Scheduled Times Section (Requirement 1) */}
              <div className="space-y-2.5 p-3.5 bg-slate-50 border border-slate-200/90 rounded-2xl">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-xs font-bold text-slate-900 block">
                      Scheduled Times ({formData.schedules.length})
                    </label>
                    <span className="text-[10px] text-slate-500">
                      Add each time you take this medicine during the day
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddScheduleTime}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#6B8E7B] hover:text-[#567564] bg-white border border-[#6B8E7B]/30 px-2.5 py-1 rounded-lg shadow-2xs cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Time</span>
                  </button>
                </div>

                {/* Quick Presets */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[10px] text-slate-400 font-semibold">Quick picks:</span>
                  <button
                    type="button"
                    onClick={() => handleApplyPreset('once')}
                    className="text-[10px] font-semibold bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md hover:bg-slate-100"
                  >
                    Once a Day (8 AM)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyPreset('twice')}
                    className="text-[10px] font-semibold bg-emerald-50 border border-emerald-200 text-emerald-800 px-2 py-0.5 rounded-md hover:bg-emerald-100"
                  >
                    Twice a Day (8 AM & 8 PM)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyPreset('thrice')}
                    className="text-[10px] font-semibold bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md hover:bg-slate-100"
                  >
                    3 Times a Day (8 AM, 1 PM, 8 PM)
                  </button>
                </div>

                {/* Timings List */}
                <div className="space-y-2 mt-2">
                  {formData.schedules.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 p-2 bg-white rounded-xl border border-slate-200"
                    >
                      <div className="flex-1">
                        <label className="text-[9px] font-bold text-slate-400 block uppercase">
                          Time #{idx + 1}
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. 08:00 AM"
                          value={item.time}
                          onChange={(e) => handleScheduleChange(idx, 'time', e.target.value)}
                          className="w-full text-xs font-bold text-slate-800 py-0.5 focus:outline-none"
                        />
                      </div>

                      <div className="w-28">
                        <label className="text-[9px] font-bold text-slate-400 block uppercase">Slot</label>
                        <select
                          value={item.timingSlot}
                          onChange={(e) => handleScheduleChange(idx, 'timingSlot', e.target.value)}
                          className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg px-2 py-1"
                        >
                          {TIMING_SLOTS.map((t) => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </div>

                      {formData.schedules.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveScheduleTime(idx)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                          title="Remove this timing"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#1E293B] block mb-1">
                  Notes / Meal Instructions
                </label>
                <input
                  type="text"
                  placeholder="e.g. Take with food and a full glass of water"
                  value={formData.instructions}
                  onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs"
                />
              </div>

              <div className="pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={formData.remindersEnabled}
                    onChange={(e) => setFormData({ ...formData, remindersEnabled: e.target.checked })}
                    className="rounded text-[#6B8E7B] focus:ring-[#6B8E7B]"
                  />
                  <span className="text-[#1E293B] font-semibold">Play a reminder chime for each dose</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-[#6B8E7B] hover:bg-[#567564] text-white text-xs font-bold transition-colors cursor-pointer mt-2 disabled:opacity-50"
              >
                {submitting ? 'Saving...' : `Save Medicine Times (${formData.schedules.length} Doses a Day)`}
              </button>
            </form>

          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* 7. EDIT MEDICATION MODAL WITH MULTIPLE TIMINGS                */}
      {/* ============================================================ */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-gray-200 animate-fade-slide-up max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-extrabold text-[#1E293B]">Edit Medicine Schedule</h3>
                <p className="text-[11px] text-slate-500">Past medicine history for previous days will stay saved.</p>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-1 text-gray-400 hover:text-gray-700 rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-[#1E293B] block mb-1">Medicine Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#1E293B] block mb-1">Type of Medicine</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="w-full px-3 py-2 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs"
                  >
                    <option value="Prescription">Prescription</option>
                    <option value="Supplement">Supplement</option>
                    <option value="Vitamin">Vitamin</option>
                    <option value="Over-the-Counter">Over-the-Counter</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-[#1E293B] block mb-1">Dose (How much to take)</label>
                  <input
                    type="text"
                    required
                    value={formData.dosage}
                    onChange={(e) => setFormData({ ...formData, dosage: e.target.value })}
                    className="w-full px-3 py-2 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs"
                  />
                </div>
              </div>

              {/* Multiple Daily Scheduled Times for Edit */}
              <div className="space-y-2 p-3 bg-slate-50 border border-slate-200/90 rounded-2xl">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-900 block">
                    Daily Timings ({formData.schedules.length})
                  </label>
                  <button
                    type="button"
                    onClick={handleAddScheduleTime}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#6B8E7B] bg-white border border-[#6B8E7B]/30 px-2 py-0.5 rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Time</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {formData.schedules.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 p-2 bg-white rounded-xl border border-slate-200"
                    >
                      <div className="flex-1">
                        <label className="text-[9px] font-bold text-slate-400 block uppercase">
                          Time #{idx + 1}
                        </label>
                        <input
                          type="text"
                          required
                          value={item.time}
                          onChange={(e) => handleScheduleChange(idx, 'time', e.target.value)}
                          className="w-full text-xs font-bold text-slate-800 py-0.5 focus:outline-none"
                        />
                      </div>

                      <div className="w-28">
                        <label className="text-[9px] font-bold text-slate-400 block uppercase">Slot</label>
                        <select
                          value={item.timingSlot}
                          onChange={(e) => handleScheduleChange(idx, 'timingSlot', e.target.value)}
                          className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg px-2 py-1"
                        >
                          {TIMING_SLOTS.map((t) => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </div>

                      {formData.schedules.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveScheduleTime(idx)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                          title="Remove timing"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#1E293B] block mb-1">Notes / Instructions</label>
                <input
                  type="text"
                  value={formData.instructions}
                  onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
                  className="w-full px-3 py-2 bg-[#F8FAF7] border border-gray-200 rounded-xl text-xs"
                />
              </div>

              <div className="pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={formData.remindersEnabled}
                    onChange={(e) => setFormData({ ...formData, remindersEnabled: e.target.checked })}
                    className="rounded text-[#6B8E7B] focus:ring-[#6B8E7B]"
                  />
                  <span className="text-[#1E293B] font-semibold">Play reminder chimes</span>
                </label>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-[#1E293B]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 rounded-xl bg-[#6B8E7B] hover:bg-[#567564] text-xs font-bold text-white disabled:opacity-50"
                >
                  {submitting ? 'Updating...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
