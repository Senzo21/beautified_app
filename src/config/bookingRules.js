const DEFAULT_RULES = {
  openHour: 8,
  closeHour: 19,
  slotStepMinutes: 30,
  closedWeekdays: [0],
  blockedWindows: [{ start: '13:00', end: '14:00' }],
  defaultServiceDurationMinutes: 60,
  serviceDurations: {
    'Bridal Look': 120,
    Bridesmaids: 90,
    'Natural Look': 60,
    'Full Face Beat': 90,
    'Seven Colour Face Beat': 120,
    Nails: 90,
    'Gel Ponytails': 90,
    'Hair Installation': 120,
    Styling: 60,
    'Swedish Relaxation Massage (60 min)': 60,
    'Deep Tissue Massage (60 min)': 60,
    'Back, Neck & Shoulders Massage (30 min)': 30,
    'Hot Stone Massage (75 min)': 75,
  },
};

function parseIntInRange(value, fallback, min, max) {
  const parsed = Number.parseInt(value ?? '', 10);
  if (Number.isNaN(parsed) || parsed < min || parsed > max) {
    return fallback;
  }
  return parsed;
}

function parseClosedWeekdays(value, fallback) {
  if (!value) {
    return fallback;
  }

  const parsed = value
    .split(',')
    .map((part) => Number.parseInt(part.trim(), 10))
    .filter((day) => Number.isInteger(day) && day >= 0 && day <= 6);

  return parsed.length > 0 ? [...new Set(parsed)] : fallback;
}

function parseBlockedWindows(value, fallback) {
  if (!value) {
    return fallback;
  }

  const parsed = value
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((windowRange) => {
      const [start, end] = windowRange.split('-').map((time) => time.trim());
      if (!start || !end) {
        return null;
      }
      return { start, end };
    })
    .filter(Boolean);

  return parsed.length > 0 ? parsed : fallback;
}

function parseServiceDurations(value, fallback) {
  if (!value) {
    return fallback;
  }

  const parsed = {};
  value
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .forEach((entry) => {
      const [service, minutes] = entry.split(':').map((item) => item.trim());
      const duration = Number.parseInt(minutes, 10);
      if (service && Number.isInteger(duration) && duration > 0) {
        parsed[service] = duration;
      }
    });

  return Object.keys(parsed).length > 0 ? parsed : fallback;
}

export const bookingRules = {
  openHour: parseIntInRange(import.meta.env.VITE_BOOKING_OPEN_HOUR, DEFAULT_RULES.openHour, 0, 23),
  closeHour: parseIntInRange(import.meta.env.VITE_BOOKING_CLOSE_HOUR, DEFAULT_RULES.closeHour, 1, 24),
  slotStepMinutes: parseIntInRange(
    import.meta.env.VITE_BOOKING_SLOT_STEP_MINUTES,
    DEFAULT_RULES.slotStepMinutes,
    5,
    60
  ),
  closedWeekdays: parseClosedWeekdays(import.meta.env.VITE_BOOKING_CLOSED_WEEKDAYS, DEFAULT_RULES.closedWeekdays),
  blockedWindows: parseBlockedWindows(import.meta.env.VITE_BOOKING_BLOCKED_WINDOWS, DEFAULT_RULES.blockedWindows),
  defaultServiceDurationMinutes: parseIntInRange(
    import.meta.env.VITE_BOOKING_DEFAULT_SERVICE_DURATION_MINUTES,
    DEFAULT_RULES.defaultServiceDurationMinutes,
    15,
    360
  ),
  serviceDurations: parseServiceDurations(
    import.meta.env.VITE_BOOKING_SERVICE_DURATIONS,
    DEFAULT_RULES.serviceDurations
  ),
};
