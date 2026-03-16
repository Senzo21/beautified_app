import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { base44 } from '@/api/base44Client';
import { bookingRules } from '@/config/bookingRules';

const SERVICES_LIST = [
  'Bridal Look',
  'Bridesmaids',
  'Natural Look',
  'Full Face Beat',
  'Seven Colour Face Beat',
  'Nails',
  'Gel Ponytails',
  'Hair Installation',
  'Styling',
  'Swedish Relaxation Massage (60 min)',
  'Deep Tissue Massage (60 min)',
  'Back, Neck & Shoulders Massage (30 min)',
  'Hot Stone Massage (75 min)',
];

const SERVICE_PRICES = {
  'Bridal Look': 'R500',
  Bridesmaids: 'R450',
  'Natural Look': 'R350',
  'Full Face Beat': 'R500',
  'Seven Colour Face Beat': 'R450',
  Nails: 'From R150',
  'Gel Ponytails': 'R250',
  'Hair Installation': 'R250',
  Styling: 'R350',
  'Swedish Relaxation Massage (60 min)': 'R450',
  'Deep Tissue Massage (60 min)': 'R500',
  'Back, Neck & Shoulders Massage (30 min)': 'R250',
  'Hot Stone Massage (75 min)': 'R600',
};

const EMPTY_FORM = { name: '', email: '', phone: '', service: '', date: '', time: '', notes: '' };
const BOOKING_EMAIL = 'lethabomokgofa31@gmail.com';
const BOOKING_ENDPOINT = import.meta.env.VITE_BOOKING_ENDPOINT || '/api/booking';
const BOOKING_API_TOKEN = import.meta.env.VITE_BOOKING_API_TOKEN;
const BOOKING_AVAILABILITY_ENDPOINT = import.meta.env.VITE_BOOKING_AVAILABILITY_ENDPOINT || '/api/availability';
const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || '';
const MAX_NAME_LENGTH = 80;
const MAX_PHONE_LENGTH = 20;
const MAX_NOTES_LENGTH = 600;
const REQUEST_TIMEOUT_MS = 12000;

const STATUS_TEXT = {
  success: "Booking submitted successfully. We'll contact you shortly.",
  error: 'Booking could not be submitted right now. Please try again.',
  config: 'Booking delivery is not configured. Configure backend delivery or enable base44 email integration.',
};

async function readJsonSafe(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function normalizePhone(value) {
  return value.replace(/[^\d+()\-\s]/g, '').trim();
}

function formatDateForDisplay(dateString) {
  if (!dateString) {
    return 'Not provided';
  }
  const date = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return dateString;
  }
  return new Intl.DateTimeFormat('en-ZA', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function getLocalIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normalizeTimeString(value) {
  if (!value) {
    return '';
  }

  const match = value.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) {
    return '';
  }

  const hour = String(Number(match[1])).padStart(2, '0');
  const minute = match[2];
  return `${hour}:${minute}`;
}

function timeToMinutes(value) {
  const normalized = normalizeTimeString(value);
  if (!normalized) {
    return null;
  }

  const [hh, mm] = normalized.split(':').map(Number);
  return hh * 60 + mm;
}

function buildDefaultTimeSlots() {
  const slots = [];
  for (let hour = bookingRules.openHour; hour < bookingRules.closeHour; hour += 1) {
    for (let minute = 0; minute < 60; minute += bookingRules.slotStepMinutes) {
      const hh = String(hour).padStart(2, '0');
      const mm = String(minute).padStart(2, '0');
      slots.push(`${hh}:${mm}`);
    }
  }
  return slots;
}

function getServiceDurationMinutes(service) {
  return bookingRules.serviceDurations[service] ?? bookingRules.defaultServiceDurationMinutes;
}

function getServicePrice(service) {
  return SERVICE_PRICES[service] ?? 'Price on request';
}

function isClosedDate(dateString) {
  if (!dateString) {
    return false;
  }
  const date = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return false;
  }
  return bookingRules.closedWeekdays.includes(date.getDay());
}

function doesSlotCrossBlockedWindow(slot, durationMinutes) {
  const startMinutes = timeToMinutes(slot);
  if (startMinutes === null) {
    return true;
  }

  const endMinutes = startMinutes + durationMinutes;
  return bookingRules.blockedWindows.some(({ start, end }) => {
    const blockedStart = timeToMinutes(start);
    const blockedEnd = timeToMinutes(end);
    if (blockedStart === null || blockedEnd === null) {
      return false;
    }

    return startMinutes < blockedEnd && endMinutes > blockedStart;
  });
}

function Field({ label, name, type, value, onChange, placeholder, required, min, error, maxLength }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="text-sm font-semibold text-rose-800">
        {label} {required && '*'}
      </label>
      <input
        id={name}
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        min={min}
        maxLength={maxLength}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${name}-error` : undefined}
        className={`rounded-xl border bg-white px-4 py-3 text-sm text-rose-900 outline-none transition focus:ring-2 ${
          error ? 'border-red-300 focus:ring-red-200' : 'border-rose-200 focus:ring-rose-300'
        }`}
      />
      {error && (
        <p id={`${name}-error`} className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

function parseAvailabilityResponse(data, defaultSlots) {
  const asArray = (input) => (Array.isArray(input) ? input : []);

  const available = asArray(data?.availableTimes).map(normalizeTimeString).filter(Boolean);
  const unavailableSet = new Set(asArray(data?.unavailableTimes).map(normalizeTimeString).filter(Boolean));

  if (available.length > 0) {
    return available.filter((slot) => defaultSlots.includes(slot));
  }

  return defaultSlots.filter((slot) => !unavailableSet.has(slot));
}

function buildProfessionalEmailSubject(form) {
  return `Appointment Request | ${form.service} | ${form.date} ${form.time}`;
}

function buildProfessionalEmailBody(form) {
  const submittedAt = new Intl.DateTimeFormat('en-ZA', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date());

  return [
    'Good day,',
    '',
    'Please find a new appointment request with the details below.',
    '',
    'CLIENT DETAILS',
    `- Full Name: ${form.name.trim()}`,
    `- Email Address: ${form.email.trim()}`,
    `- Phone Number: ${normalizePhone(form.phone)}`,
    '',
    'APPOINTMENT DETAILS',
    `- Service: ${form.service}`,
    `- Price: ${getServicePrice(form.service)}`,
    `- Estimated Duration: ${getServiceDurationMinutes(form.service)} minutes`,
    `- Preferred Date: ${formatDateForDisplay(form.date)}`,
    `- Preferred Time: ${form.time}`,
    '',
    'ADDITIONAL NOTES',
    `- ${form.notes.trim() || 'No additional notes provided.'}`,
    '',
    'SOURCE',
    '- Submitted via Beautified website booking form',
    `- Submission Time: ${submittedAt}`,
  ].join('\n');
}

async function sendViaEndpoint(form, captchaToken) {
  if (!BOOKING_ENDPOINT) {
    return { ok: false, status: null, message: 'Booking endpoint not configured.' };
  }

  const headers = { 'Content-Type': 'application/json' };
  if (BOOKING_API_TOKEN) {
    headers.Authorization = `Bearer ${BOOKING_API_TOKEN}`;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(BOOKING_ENDPOINT, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        customer: {
          name: form.name.trim(),
          email: form.email.trim(),
          phone: normalizePhone(form.phone),
        },
        appointment: {
          service: form.service,
          price: getServicePrice(form.service),
          date: form.date,
          time: form.time,
          durationMinutes: getServiceDurationMinutes(form.service),
          availabilityStatus: 'Available',
        },
        notes: form.notes.trim(),
        recipientEmail: BOOKING_EMAIL,
        subject: buildProfessionalEmailSubject(form),
        body: buildProfessionalEmailBody(form),
        captchaToken,
        submittedAt: new Date().toISOString(),
        source: 'beautified-web',
      }),
    });
  } finally {
    clearTimeout(timeout);
  }

  if (response.ok) {
    return { ok: true, status: response.status, message: '' };
  }

  const parsed = await readJsonSafe(response);
  return {
    ok: false,
    status: response.status,
    message: parsed?.error || 'Booking endpoint rejected the request.',
  };
}

async function sendViaBase44Email(form) {
  return base44.integrations.Core.SendEmail({
    to: BOOKING_EMAIL,
    subject: buildProfessionalEmailSubject(form),
    body: buildProfessionalEmailBody(form),
  });
}

export default function Booking() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [status, setStatus] = useState('idle');
  const [errors, setErrors] = useState({});
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState('');
  const [stage, setStage] = useState('form');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showGlobalSuccess, setShowGlobalSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaError, setCaptchaError] = useState('');
  const [turnstileReady, setTurnstileReady] = useState(false);
  const [turnstileWidgetId, setTurnstileWidgetId] = useState(null);

  const minDate = useMemo(() => getLocalIsoDate(), []);
  const defaultSlots = useMemo(() => buildDefaultTimeSlots(), []);
  const [backendAvailableSlots, setBackendAvailableSlots] = useState(defaultSlots);
  const isSelectedDateClosed = isClosedDate(form.date);

  const availableSlots = useMemo(() => {
    if (isSelectedDateClosed) {
      return [];
    }

    const durationMinutes = getServiceDurationMinutes(form.service);
    const closeMinutes = bookingRules.closeHour * 60;
    const now = new Date();
    const today = getLocalIsoDate();

    return backendAvailableSlots.filter((slot) => {
      const startMinutes = timeToMinutes(slot);
      if (startMinutes === null) {
        return false;
      }

      if (startMinutes + durationMinutes > closeMinutes) {
        return false;
      }

      if (doesSlotCrossBlockedWindow(slot, durationMinutes)) {
        return false;
      }

      if (form.date === today) {
        const [hh, mm] = slot.split(':').map(Number);
        const slotDateTime = new Date(now);
        slotDateTime.setHours(hh, mm, 0, 0);
        if (slotDateTime.getTime() <= now.getTime()) {
          return false;
        }
      }

      return true;
    });
  }, [backendAvailableSlots, form.date, form.service, isSelectedDateClosed]);

  useEffect(() => {
    if (!form.date || isClosedDate(form.date) || !BOOKING_AVAILABILITY_ENDPOINT) {
      setBackendAvailableSlots(defaultSlots);
      setAvailabilityError('');
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const params = new URLSearchParams({ date: form.date });
    if (form.service) {
      params.set('service', form.service);
    }

    const load = async () => {
      setAvailabilityLoading(true);
      setAvailabilityError('');
      try {
        const res = await fetch(`${BOOKING_AVAILABILITY_ENDPOINT}?${params.toString()}`, {
          method: 'GET',
          signal: controller.signal,
        });

        if (!res.ok) {
          throw new Error('Unable to fetch availability');
        }

        const data = await res.json();
        setBackendAvailableSlots(parseAvailabilityResponse(data, defaultSlots));
      } catch {
        setBackendAvailableSlots(defaultSlots);
        setAvailabilityError('Live availability check is unavailable right now.');
      } finally {
        setAvailabilityLoading(false);
      }
    };

    load();

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [defaultSlots, form.date, form.service]);

  useEffect(() => {
    if (form.time && !availableSlots.includes(form.time)) {
      setForm((prev) => ({ ...prev, time: '' }));
      setErrors((prev) => ({ ...prev, time: 'That slot is no longer available. Please choose another time.' }));
    }
  }, [availableSlots, form.time]);

  useEffect(() => {
    if (status !== 'success') {
      return;
    }

    setShowGlobalSuccess(true);
    const timer = setTimeout(() => setShowGlobalSuccess(false), 7000);
    return () => clearTimeout(timer);
  }, [status]);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || typeof window === 'undefined') {
      return;
    }

    if (window.turnstile) {
      setTurnstileReady(true);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.onload = () => setTurnstileReady(true);
    script.onerror = () => setCaptchaError('Unable to load spam protection. Please try again later.');
    document.body.appendChild(script);
  }, []);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !turnstileReady || typeof window === 'undefined') {
      return;
    }

    if (stage !== 'review') {
      if (turnstileWidgetId && window.turnstile) {
        window.turnstile.reset(turnstileWidgetId);
      }
      setCaptchaToken('');
      setCaptchaError('');
      return;
    }

    const container = document.getElementById('turnstile-container');
    if (!container) {
      return;
    }

    if (turnstileWidgetId && window.turnstile) {
      window.turnstile.reset(turnstileWidgetId);
      return;
    }

    const widgetId = window.turnstile.render('#turnstile-container', {
      sitekey: TURNSTILE_SITE_KEY,
      theme: 'light',
      callback: (token) => {
        setCaptchaToken(token || '');
        setCaptchaError('');
      },
      'error-callback': () => {
        setCaptchaError('Spam protection failed. Please retry.');
        setCaptchaToken('');
      },
      'expired-callback': () => {
        setCaptchaError('Spam protection expired. Please verify again.');
        setCaptchaToken('');
      },
    });

    setTurnstileWidgetId(widgetId);
  }, [stage, turnstileReady, turnstileWidgetId]);

  const validateForm = (candidate) => {
    const nextErrors = {};
    const name = candidate.name.trim();
    const email = candidate.email.trim();
    const phone = normalizePhone(candidate.phone);
    const notes = candidate.notes.trim();

    if (name.length < 2) {
      nextErrors.name = 'Please enter your full name.';
    } else if (name.length > MAX_NAME_LENGTH) {
      nextErrors.name = `Name should be under ${MAX_NAME_LENGTH} characters.`;
    }

    if (!isValidEmail(email)) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    const digitsOnly = phone.replace(/\D/g, '');
    if (digitsOnly.length < 8 || digitsOnly.length > 15) {
      nextErrors.phone = 'Please enter a valid phone number.';
    }

    if (!candidate.service) {
      nextErrors.service = 'Please choose a service.';
    }

    if (!candidate.date) {
      nextErrors.date = 'Please choose a date.';
    } else if (isClosedDate(candidate.date)) {
      nextErrors.date = 'Sundays are closed. Please choose another date.';
    }

    if (!candidate.time) {
      nextErrors.time = 'Please choose a time.';
    } else if (!availableSlots.includes(candidate.time)) {
      nextErrors.time = 'Selected slot is unavailable. Please choose another time.';
    }

    if (candidate.date && candidate.time) {
      const selected = new Date(`${candidate.date}T${candidate.time}`);
      if (Number.isNaN(selected.getTime()) || selected.getTime() <= Date.now()) {
        nextErrors.time = 'Please choose a future time slot.';
      }
    }

    if (notes.length > MAX_NOTES_LENGTH) {
      nextErrors.notes = `Notes should be under ${MAX_NOTES_LENGTH} characters.`;
    }

    return nextErrors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const next = {
      ...form,
      [name]: name === 'phone' ? normalizePhone(value) : value,
    };
    setForm(next);

    if (Object.keys(errors).length > 0) {
      setErrors(validateForm(next));
    }
  };

  const goToReview = (e) => {
    e.preventDefault();
    const validationErrors = validateForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setStatus('error');
      return;
    }

    setErrors({});
    setStatus('idle');
    setStage('review');
  };

  const confirmAndSubmit = async () => {
    const validationErrors = validateForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setStage('form');
      setStatus('error');
      return;
    }

    if (TURNSTILE_SITE_KEY && !captchaToken) {
      setCaptchaError('Please complete the spam protection check.');
      setStatus('error');
      return;
    }

    setIsSubmitting(true);
    setStatus('idle');
    setSubmitError('');

    try {
      const endpointConfigured = Boolean(BOOKING_ENDPOINT);
      const base44Configured = Boolean(
        typeof window !== 'undefined' && window.base44?.integrations?.Core?.SendEmail
      );

      if (!endpointConfigured && !base44Configured) {
        setStatus('config');
        setIsSubmitting(false);
        return;
      }

      let delivered = false;
      let endpointResult = { ok: false, status: null, message: '' };
      if (endpointConfigured) {
        endpointResult = await sendViaEndpoint(form, captchaToken);
        delivered = endpointResult.ok;

        if (!delivered && endpointResult.status === 409) {
          setErrors((prev) => ({
            ...prev,
            time: 'This slot was just booked. Please choose another time.',
          }));
          setForm((prev) => ({ ...prev, time: '' }));
          setStage('form');
          setSubmitError('Selected slot is no longer available. Please choose another time.');
          setStatus('error');
          setIsSubmitting(false);
          return;
        }
      }

      if (!delivered && base44Configured) {
        delivered = await sendViaBase44Email(form);
      }

      if (!delivered) {
        if (endpointResult.status === 401 || endpointResult.status === 403) {
          setSubmitError('Booking server authorization failed. Check your API token configuration.');
        } else if (endpointResult.message) {
          setSubmitError(endpointResult.message);
        } else {
          setSubmitError('Delivery failed. Please try again in a moment.');
        }
        setStatus('error');
        setIsSubmitting(false);
        return;
      }

      setStatus('success');
      setForm(EMPTY_FORM);
      setErrors({});
      setStage('form');
      setIsSubmitting(false);
      setCaptchaToken('');
      setCaptchaError('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setStatus('error');
      setIsSubmitting(false);
    }
  };

  return (
    <section id="booking" className="bg-white px-6 py-24 sm:px-12">
      {showGlobalSuccess && (
        <div className="fixed left-1/2 top-6 z-50 w-[92%] max-w-xl -translate-x-1/2 rounded-2xl border border-green-200 bg-green-50 px-5 py-4 shadow-lg">
          <div className="flex items-start justify-between gap-4">
            <p className="text-sm font-semibold text-green-800">
              Booking confirmed successfully. Your details were sent and the form has been reset.
            </p>
            <button
              type="button"
              onClick={() => setShowGlobalSuccess(false)}
              className="text-xs font-bold text-green-700 hover:text-green-900"
            >
              Close
            </button>
          </div>
        </div>
      )}
      <div className="mx-auto max-w-3xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-12 text-center"
        >
          <span className="text-sm font-semibold uppercase tracking-[0.2em] text-rose-400">Appointments</span>
          <h2 className="mt-3 mb-4 text-4xl font-bold text-rose-900 sm:text-5xl">Book a Session</h2>
          <p className="mx-auto max-w-md text-rose-600/70">
            Fill in your details, review everything, and confirm your booking request.
          </p>
        </motion.div>

        {stage === 'form' && (
          <motion.form
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            noValidate
            onSubmit={goToReview}
            className="space-y-5 rounded-3xl border border-rose-200 bg-gradient-to-br from-rose-50 to-pink-50 p-8 shadow-sm"
          >
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field
                label="Full Name"
                name="name"
                type="text"
                value={form.name}
                onChange={handleChange}
                placeholder="Your full name"
                required
                maxLength={MAX_NAME_LENGTH}
                error={errors.name}
              />
              <Field
                label="Email Address"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@email.com"
                required
                error={errors.email}
              />
              <Field
                label="Phone Number"
                name="phone"
                type="tel"
                value={form.phone}
                onChange={handleChange}
                placeholder="+27 000 000 0000"
                required
                maxLength={MAX_PHONE_LENGTH}
                error={errors.phone}
              />
              <div className="flex flex-col gap-1.5">
                <label htmlFor="service" className="text-sm font-semibold text-rose-800">
                  Service *
                </label>
                <select
                  id="service"
                  name="service"
                  value={form.service}
                  onChange={handleChange}
                  required
                  aria-invalid={Boolean(errors.service)}
                  aria-describedby={errors.service ? 'service-error' : undefined}
                  className={`rounded-xl border bg-white px-4 py-3 text-sm text-rose-900 outline-none transition focus:ring-2 ${
                    errors.service ? 'border-red-300 focus:ring-red-200' : 'border-rose-200 focus:ring-rose-300'
                  }`}
                >
                  <option value="">Select a service</option>
                  {SERVICES_LIST.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                {errors.service && (
                  <p id="service-error" className="text-xs text-red-600">
                    {errors.service}
                  </p>
                )}
              </div>
              <Field
                label="Preferred Date"
                name="date"
                type="date"
                value={form.date}
                onChange={handleChange}
                required
                min={minDate}
                error={errors.date}
              />
              <div className="flex flex-col gap-1.5">
                <label htmlFor="time" className="text-sm font-semibold text-rose-800">
                  Preferred Time *
                </label>
                <select
                  id="time"
                  name="time"
                  value={form.time}
                  onChange={handleChange}
                  required
                  disabled={!form.date || availabilityLoading || isSelectedDateClosed}
                  aria-invalid={Boolean(errors.time)}
                  aria-describedby={errors.time ? 'time-error' : 'time-hint'}
                  className={`rounded-xl border bg-white px-4 py-3 text-sm text-rose-900 outline-none transition focus:ring-2 disabled:opacity-60 ${
                    errors.time ? 'border-red-300 focus:ring-red-200' : 'border-rose-200 focus:ring-rose-300'
                  }`}
                >
                  <option value="">
                    {!form.date
                      ? 'Choose date first'
                      : isSelectedDateClosed
                        ? 'Closed on selected date'
                        : availabilityLoading
                          ? 'Checking availability...'
                          : availableSlots.length === 0
                            ? 'No slots available'
                            : 'Select a time'}
                  </option>
                  {availableSlots.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
                <p id="time-hint" className="text-xs text-rose-500">
                  {isSelectedDateClosed
                    ? 'Sundays are closed. Please choose another date.'
                    : availabilityError || 'Available time slots are shown for your selected date.'}
                </p>
                {errors.time && (
                  <p id="time-error" className="text-xs text-red-600">
                    {errors.time}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="notes" className="text-sm font-semibold text-rose-800">
                Additional Notes
              </label>
              <textarea
                id="notes"
                name="notes"
                value={form.notes}
                onChange={handleChange}
                rows={3}
                maxLength={MAX_NOTES_LENGTH}
                placeholder="Any allergies, special requests, or questions..."
                aria-invalid={Boolean(errors.notes)}
                aria-describedby={errors.notes ? 'notes-error' : 'notes-hint'}
                className={`resize-none rounded-xl border bg-white px-4 py-3 text-sm text-rose-900 outline-none transition focus:ring-2 ${
                  errors.notes ? 'border-red-300 focus:ring-red-200' : 'border-rose-200 focus:ring-rose-300'
                }`}
              />
              <p id="notes-hint" className="text-xs text-rose-500">
                {form.notes.length}/{MAX_NOTES_LENGTH} characters
              </p>
              {errors.notes && (
                <p id="notes-error" className="text-xs text-red-600">
                  {errors.notes}
                </p>
              )}
            </div>

            {(status === 'success' || status === 'error' || status === 'config') && (
              <div
                aria-live="polite"
                className={`rounded-xl border px-4 py-3 text-center text-sm ${
                  status === 'success'
                    ? 'border-green-200 bg-green-50 text-green-700'
                    : status === 'config'
                      ? 'border-amber-200 bg-amber-50 text-amber-700'
                      : 'border-red-200 bg-red-50 text-red-700'
                }`}
              >
              {STATUS_TEXT[status]}
              {submitError && <p className="mt-2 text-xs">{submitError}</p>}
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-full bg-gradient-to-r from-rose-400 to-pink-500 py-4 text-base font-semibold text-white shadow-lg shadow-rose-300/40 transition-all hover:scale-[1.02] hover:from-rose-500 hover:to-pink-600"
            >
              Review Booking Details
            </button>
          </motion.form>
        )}

        {stage === 'review' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6 rounded-3xl border border-rose-200 bg-white p-8 shadow-sm"
          >
            <h3 className="text-2xl font-bold text-rose-900">Review Your Booking</h3>
            <p className="text-sm text-rose-600">
              Please confirm these details before we submit your booking request.
            </p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-rose-50 p-4">
                <p className="text-xs uppercase tracking-wider text-rose-500">Client Name</p>
                <p className="mt-1 font-semibold text-rose-900">{form.name}</p>
              </div>
              <div className="rounded-xl bg-rose-50 p-4">
                <p className="text-xs uppercase tracking-wider text-rose-500">Email</p>
                <p className="mt-1 font-semibold text-rose-900">{form.email}</p>
              </div>
              <div className="rounded-xl bg-rose-50 p-4">
                <p className="text-xs uppercase tracking-wider text-rose-500">Phone</p>
                <p className="mt-1 font-semibold text-rose-900">{normalizePhone(form.phone)}</p>
              </div>
              <div className="rounded-xl bg-rose-50 p-4">
                <p className="text-xs uppercase tracking-wider text-rose-500">Service</p>
                <p className="mt-1 font-semibold text-rose-900">{form.service}</p>
              </div>
              <div className="rounded-xl bg-rose-50 p-4">
                <p className="text-xs uppercase tracking-wider text-rose-500">Price</p>
                <p className="mt-1 font-semibold text-rose-900">{getServicePrice(form.service)}</p>
              </div>
              <div className="rounded-xl bg-rose-50 p-4">
                <p className="text-xs uppercase tracking-wider text-rose-500">Duration</p>
                <p className="mt-1 font-semibold text-rose-900">{getServiceDurationMinutes(form.service)} min</p>
              </div>
              <div className="rounded-xl bg-rose-50 p-4">
                <p className="text-xs uppercase tracking-wider text-rose-500">Date</p>
                <p className="mt-1 font-semibold text-rose-900">{formatDateForDisplay(form.date)}</p>
              </div>
              <div className="rounded-xl bg-rose-50 p-4">
                <p className="text-xs uppercase tracking-wider text-rose-500">Time</p>
                <p className="mt-1 font-semibold text-rose-900">{form.time}</p>
              </div>
              <div className="rounded-xl bg-rose-50 p-4 sm:col-span-2">
                <p className="text-xs uppercase tracking-wider text-rose-500">Availability</p>
                <p className={`mt-1 font-semibold ${availableSlots.includes(form.time) ? 'text-green-700' : 'text-red-700'}`}>
                  {availableSlots.includes(form.time) ? 'Available' : 'Unavailable'}
                </p>
              </div>
              <div className="rounded-xl bg-rose-50 p-4 sm:col-span-2">
                <p className="text-xs uppercase tracking-wider text-rose-500">Additional Notes</p>
                <p className="mt-1 text-sm text-rose-900">{form.notes.trim() || 'No additional notes provided.'}</p>
              </div>
            </div>

            {(status === 'error' || status === 'config') && (
              <div
                className={`rounded-xl border px-4 py-3 text-sm ${
                  status === 'config'
                    ? 'border-amber-200 bg-amber-50 text-amber-700'
                    : 'border-red-200 bg-red-50 text-red-700'
                }`}
              >
                {STATUS_TEXT[status]}
                {submitError && <p className="mt-2 text-xs">{submitError}</p>}
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => setStage('form')}
                className="w-full rounded-full border border-rose-300 bg-white px-5 py-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-50"
              >
                Edit Details
              </button>
              <button
                type="button"
                onClick={confirmAndSubmit}
                disabled={isSubmitting || !availableSlots.includes(form.time)}
                className="w-full rounded-full bg-gradient-to-r from-rose-400 to-pink-500 px-5 py-3 text-sm font-semibold text-white transition hover:from-rose-500 hover:to-pink-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? 'Submitting...' : 'Confirm and Submit Booking'}
              </button>
            </div>
            {TURNSTILE_SITE_KEY && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4">
                <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-rose-500">
                  Spam Protection
                </p>
                <div id="turnstile-container" />
                {captchaError && <p className="mt-2 text-xs text-red-600">{captchaError}</p>}
              </div>
            )}
          </motion.div>
        )}
      </div>
    </section>
  );
}
