/**
 * TRUESLOT 10-Minute Consultation Slot Helper
 * All doctors check patients in max 10-minute consultation intervals.
 */

export function timeToMinutes(timeStr) {
  if (!timeStr) return null;
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) return null;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const modifier = match[3] ? match[3].toUpperCase() : null;

  if (modifier === 'PM' && hours < 12) hours += 12;
  if (modifier === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

export function minutesToTime(totalMinutes) {
  let hours = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;
  const modifier = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  if (hours === 0) hours = 12;
  const formattedHours = hours < 10 ? `0${hours}` : `${hours}`;
  const formattedMinutes = minutes < 10 ? `0${minutes}` : `${minutes}`;
  return `${formattedHours}:${formattedMinutes} ${modifier}`;
}

/**
 * Generate 10-minute slots for a doctor based on their configured timings and shifts
 * Supports Morning (morningShift), Afternoon (afternoonShift), and Evening/Night (eveningShift)
 * @param {Object} doctor
 * @param {boolean} [ignoreCap=false]
 * @returns {Array<string>} list of 10-minute slots
 */
export function generateDoctor10MinSlots(doctor, ignoreCap = false) {
  if (!doctor) return [];

  const slots = [];
  const interval = 10; // strictly 10 minutes max per patient checkup

  const pushWindow = (shift) => {
    if (!shift || !shift.start || !shift.end) return;
    const startM = timeToMinutes(shift.start);
    const endM = timeToMinutes(shift.end);
    if (startM !== null && endM !== null && startM < endM) {
      for (let m = startM; m < endM; m += interval) {
        slots.push(minutesToTime(m));
      }
    }
  };

  // 1. Morning shift (Morning -> Afternoon)
  if (doctor.morningShift?.enabled !== false) {
    pushWindow(doctor.morningShift);
  }

  // 2. Afternoon shift (Afternoon -> Evening)
  if (doctor.afternoonShift?.enabled === true) {
    pushWindow(doctor.afternoonShift);
  }

  // 3. Evening / Night shift (Evening -> Night)
  if (doctor.eveningShift?.enabled !== false) {
    pushWindow(doctor.eveningShift);
  }

  // Fallback if structured shift is not yet initialized but timing string exists
  if (slots.length === 0 && doctor.timing) {
    const parts = doctor.timing.split(',');
    parts.forEach(part => {
      const times = part.split('-');
      if (times.length === 2) {
        const s = timeToMinutes(times[0].trim());
        const e = timeToMinutes(times[1].trim());
        if (s !== null && e !== null && s < e) {
          for (let m = s; m < e; m += interval) {
            slots.push(minutesToTime(m));
          }
        }
      }
    });
  }

  // Default baseline if completely blank
  if (slots.length === 0) {
    for (let m = 9 * 60; m < 13 * 60; m += 10) {
      slots.push(minutesToTime(m));
    }
    for (let m = 17 * 60; m < 20 * 60; m += 10) {
      slots.push(minutesToTime(m));
    }
  }

  // Deduplicate while preserving chronological order
  const uniqueSlots = Array.from(new Set(slots));

  // If doctor has configured a max allotment cap
  if (!ignoreCap && doctor.maxAllotment && typeof doctor.maxAllotment === 'number') {
    return uniqueSlots.slice(0, doctor.maxAllotment);
  }

  return uniqueSlots;
}

export const DEFAULT_TIME_SLOTS = [
  '09:00 AM', '09:10 AM', '09:20 AM', '09:30 AM', '09:40 AM', '09:50 AM',
  '10:00 AM', '10:10 AM', '10:20 AM', '10:30 AM', '10:40 AM', '10:50 AM',
  '11:00 AM', '11:10 AM', '11:20 AM', '11:30 AM', '11:40 AM', '11:50 AM',
  '12:00 PM', '12:10 PM', '12:20 PM', '12:30 PM',
  '05:00 PM', '05:10 PM', '05:20 PM', '05:30 PM', '05:40 PM', '05:50 PM',
  '06:00 PM', '06:10 PM', '06:20 PM', '06:30 PM', '06:40 PM', '06:50 PM',
  '07:00 PM', '07:10 PM', '07:20 PM', '07:30 PM'
];

export const AVAILABLE_TIME_SLOTS = DEFAULT_TIME_SLOTS;

/**
 * Format a Date object into a local YYYY-MM-DD key (avoids UTC day-shift bugs)
 */
export function toLocalDateKey(dateObj) {
  if (!(dateObj instanceof Date) || Number.isNaN(dateObj.getTime())) return '';
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Return the 3 selectable booking date options with real local calendar dates
 */
export function getBookingDateOptions(baseDate = new Date()) {
  const configs = [
    { label: 'Today', offset: 0 },
    { label: 'Tomorrow', offset: 1 },
    { label: 'Day After', offset: 2 },
  ];
  return configs.map(({ label, offset }) => {
    const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + offset);
    return {
      label,
      offset,
      key: toLocalDateKey(d),
      shortDate: d.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' }),
      fullDate: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
    };
  });
}

/**
 * Resolve any appointment (new or legacy relative 'Today'/'Tomorrow'/'Day After') to its local YYYY-MM-DD date key
 */
export function resolveAppointmentDateKey(apt) {
  if (!apt) return null;
  if (apt.slotDateKey && /^\d{4}-\d{2}-\d{2}$/.test(String(apt.slotDateKey))) {
    return String(apt.slotDateKey);
  }
  if (apt.slotDate && /^\d{4}-\d{2}-\d{2}$/.test(String(apt.slotDate).trim())) {
    return String(apt.slotDate).trim();
  }
  if (apt.calendarDate) {
    const parsedCal = new Date(apt.calendarDate);
    if (!Number.isNaN(parsedCal.getTime())) {
      return toLocalDateKey(parsedCal);
    }
  }
  // Legacy booking with relative slotDate ('Today'/'Tomorrow'/'Day After'): resolve from createdAt
  if (!apt.createdAt) return null;
  const created = new Date(apt.createdAt);
  if (Number.isNaN(created.getTime())) return null;

  const base = new Date(created.getFullYear(), created.getMonth(), created.getDate());
  if (apt.slotDate === 'Tomorrow') base.setDate(base.getDate() + 1);
  else if (apt.slotDate === 'Day After') base.setDate(base.getDate() + 2);
  else if (apt.slotDate !== 'Today') return null;

  return toLocalDateKey(base);
}

/**
 * Check whether an appointment actively blocks a slot on a specific YYYY-MM-DD dateKey and time
 */
export function isAppointmentBlockingSlot(apt, targetDateKey, time, nowMs = Date.now()) {
  if (!apt || !targetDateKey || !time) return false;
  if (
    apt.status === 'cancelled' ||
    apt.status === 'declined' ||
    apt.status === 'expired' ||
    apt.status === 'completed'
  ) {
    return false;
  }
  if (apt.status === 'pending_ai_confirmation' && apt.holdExpiresAt && apt.holdExpiresAt < nowMs) {
    return false;
  }
  return resolveAppointmentDateKey(apt) === targetDateKey && apt.slotTime === time;
}

/**
 * Check if a date string or Date object corresponds to today
 * Supports 'Today', YYYY-MM-DD keys, ISO dates, and Date objects
 */
export function isTodayDate(dateVal) {
  if (!dateVal) return false;
  if (typeof dateVal === 'string') {
    const trimmed = dateVal.trim().toLowerCase();
    if (trimmed === 'today') return true;
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return trimmed === toLocalDateKey(new Date());
    }

    const parsed = new Date(dateVal);
    if (!isNaN(parsed.getTime())) {
      const today = new Date();
      return (
        parsed.getFullYear() === today.getFullYear() &&
        parsed.getMonth() === today.getMonth() &&
        parsed.getDate() === today.getDate()
      );
    }
  } else if (dateVal instanceof Date) {
    const today = new Date();
    return (
      dateVal.getFullYear() === today.getFullYear() &&
      dateVal.getMonth() === today.getMonth() &&
      dateVal.getDate() === today.getDate()
    );
  }
  return false;
}

/**
 * Check if a time slot has already completed/passed for a given date
 * @param {string} timeStr - e.g. "09:00 AM", "04:15 PM"
 * @param {string|Date} dateVal - e.g. "Today", "Tomorrow"
 * @param {number} [bufferMinutes=0] - optional buffer
 * @returns {boolean} true if slot is already in the past
 */
export function isSlotCompleted(timeStr, dateVal = 'Today', bufferMinutes = 0) {
  if (!timeStr) return false;
  if (!isTodayDate(dateVal)) return false; // Tomorrow or later slots are never completed

  const slotMinutes = timeToMinutes(timeStr);
  if (slotMinutes === null) return false;

  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes() + bufferMinutes;
  return slotMinutes <= currentMinutes;
}

/**
 * Filter out completed/past time slots for today
 * For Tomorrow or Day After, all doctor slots are returned intact
 * @param {Array<string>} slots - list of slot strings
 * @param {string|Date} dateVal - 'Today' | 'Tomorrow' | 'Day After'
 * @param {number} [bufferMinutes=0] - buffer in minutes
 * @returns {Array<string>} upcoming slots only
 */
export function filterUpcomingSlots(slots, dateVal = 'Today', bufferMinutes = 0) {
  if (!Array.isArray(slots)) return [];
  if (!isTodayDate(dateVal)) return slots;

  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes() + bufferMinutes;

  return slots.filter((timeStr) => {
    const slotMinutes = timeToMinutes(timeStr);
    if (slotMinutes === null) return true;
    return slotMinutes > currentMinutes;
  });
}

