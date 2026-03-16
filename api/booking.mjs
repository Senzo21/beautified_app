import nodemailer from 'nodemailer';
import { query } from './_db.mjs';

const ALLOWED_ORIGIN = process.env.BOOKING_ALLOWED_ORIGIN ?? '*';
const ENDPOINT_TOKEN = process.env.BOOKING_ENDPOINT_TOKEN ?? '';
const GMAIL_USER = process.env.GMAIL_USER ?? '';
const GMAIL_APP_PASSWORD = process.env.GMAIL_APP_PASSWORD ?? '';
const GMAIL_FROM_EMAIL = process.env.GMAIL_FROM_EMAIL ?? '';
const FALLBACK_TO_EMAIL = process.env.BOOKING_TO_EMAIL ?? 'lethabomokgofa31@gmail.com';
const RESEND_API_KEY = process.env.RESEND_API_KEY ?? '';
const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL ?? '';
const TURNSTILE_SECRET_KEY = process.env.TURNSTILE_SECRET_KEY ?? '';
const RATE_LIMIT_WINDOW_SECONDS = Number.parseInt(process.env.RATE_LIMIT_WINDOW_SECONDS ?? '600', 10);
const RATE_LIMIT_MAX = Number.parseInt(process.env.RATE_LIMIT_MAX ?? '5', 10);

function buildCorsHeaders() {
  const headers = new Headers();
  headers.set('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
  headers.set('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  headers.set('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  headers.set('Content-Type', 'application/json; charset=utf-8');
  return headers;
}

function jsonResponse(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: buildCorsHeaders(),
  });
}

function isAuthorized(request) {
  if (!ENDPOINT_TOKEN) {
    return true;
  }
  const auth = request.headers.get('authorization') ?? '';
  return auth === `Bearer ${ENDPOINT_TOKEN}`;
}

function getClientIp(request) {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return request.headers.get('x-real-ip') || 'unknown';
}


function getGmailTransport() {
  if (!GMAIL_USER || !GMAIL_APP_PASSWORD) {
    return null;
  }

  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: GMAIL_USER,
      pass: GMAIL_APP_PASSWORD,
    },
  });
}

async function sendEmailWithGmail({ to, subject, body, replyTo }) {
  const transport = getGmailTransport();
  if (!transport) {
    return { ok: false, error: 'Gmail credentials not configured' };
  }

  try {
    await transport.sendMail({
      from: GMAIL_FROM_EMAIL || GMAIL_USER,
      to,
      subject,
      text: body,
      replyTo,
    });
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error?.message || 'Failed to send email' };
  }
}

async function sendEmailWithResend({ to, subject, body }) {
  if (!RESEND_API_KEY || !RESEND_FROM_EMAIL) {
    return { ok: false, error: 'Resend credentials not configured' };
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: RESEND_FROM_EMAIL,
      to: [to],
      subject,
      text: body,
    }),
  });

  if (!response.ok) {
    return { ok: false, error: 'Resend request failed' };
  }

  return { ok: true };
}

async function verifyTurnstileToken(token, ip) {
  if (!TURNSTILE_SECRET_KEY) {
    return { ok: true };
  }

  if (!token) {
    return { ok: false, error: 'Missing spam protection token' };
  }

  const body = new URLSearchParams({
    secret: TURNSTILE_SECRET_KEY,
    response: token,
  });

  if (ip && ip !== 'unknown') {
    body.set('remoteip', ip);
  }

  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });

  const result = await response.json().catch(() => null);
  if (!result?.success) {
    return { ok: false, error: 'Spam protection failed' };
  }

  return { ok: true };
}

async function enforceRateLimit(ip) {
  if (!ip || ip === 'unknown' || RATE_LIMIT_MAX <= 0 || RATE_LIMIT_WINDOW_SECONDS <= 0) {
    return { ok: true };
  }

  const windowSeconds = Number.isFinite(RATE_LIMIT_WINDOW_SECONDS) ? RATE_LIMIT_WINDOW_SECONDS : 600;
  const maxRequests = Number.isFinite(RATE_LIMIT_MAX) ? RATE_LIMIT_MAX : 5;

  const result = await query(
    'SELECT COUNT(*)::int AS count FROM booking_requests WHERE ip = $1 AND created_at > NOW() - ($2 * INTERVAL \'1 second\')',
    [ip, windowSeconds],
  );
  const count = result.rows?.[0]?.count ?? 0;
  if (count >= maxRequests) {
    return { ok: false, error: 'Too many requests. Please try again later.' };
  }

  await query('INSERT INTO booking_requests (ip) VALUES ($1)', [ip]);
  return { ok: true };
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: buildCorsHeaders() });
}

export async function POST(request) {
  if (!isAuthorized(request)) {
    return jsonResponse(401, { ok: false, error: 'Unauthorized' });
  }

  let payload = {};
  try {
    payload = await request.json();
  } catch {
    return jsonResponse(400, { ok: false, error: 'Invalid JSON' });
  }

  const customer = payload?.customer ?? {};
  const appointment = payload?.appointment ?? {};
  const notes = payload?.notes ?? '';
  const captchaToken = payload?.captchaToken ?? '';

  if (!customer?.name || !customer?.email || !customer?.phone) {
    return jsonResponse(400, { ok: false, error: 'Missing customer details' });
  }
  if (!appointment?.service || !appointment?.date || !appointment?.time) {
    return jsonResponse(400, { ok: false, error: 'Missing appointment details' });
  }

  const clientIp = getClientIp(request);
  const rateLimitResult = await enforceRateLimit(clientIp);
  if (!rateLimitResult.ok) {
    return jsonResponse(429, { ok: false, error: rateLimitResult.error });
  }

  const turnstileResult = await verifyTurnstileToken(captchaToken, clientIp);
  if (!turnstileResult.ok) {
    return jsonResponse(403, { ok: false, error: turnstileResult.error });
  }

  const toEmail = payload?.recipientEmail || FALLBACK_TO_EMAIL;
  const subject = payload?.subject || `Appointment Request | ${appointment.service} | ${appointment.date} ${appointment.time}`;
  const body =
    payload?.body ||
    [
      'New appointment request',
      `Name: ${customer.name}`,
      `Email: ${customer.email}`,
      `Phone: ${customer.phone}`,
      `Service: ${appointment.service}`,
      `Date: ${appointment.date}`,
      `Time: ${appointment.time}`,
      `Price: ${appointment.price || 'N/A'}`,
      `Duration: ${appointment.durationMinutes || 'N/A'} minutes`,
      `Notes: ${notes || 'None'}`,
    ].join('\n');

  const emailResult = RESEND_API_KEY
    ? await sendEmailWithResend({ to: toEmail, subject, body })
    : await sendEmailWithGmail({
        to: toEmail,
        subject,
        body,
        replyTo: customer.email,
      });

  if (!emailResult.ok) {
    return jsonResponse(502, { ok: false, error: emailResult.error });
  }

  const insertResult = await query(
    `
    INSERT INTO bookings (
      customer_name,
      customer_email,
      customer_phone,
      service,
      appointment_date,
      appointment_time,
      price,
      duration_minutes,
      notes
    )
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
    ON CONFLICT (appointment_date, appointment_time) DO NOTHING
    RETURNING id
    `,
    [
      customer.name,
      customer.email,
      customer.phone,
      appointment.service,
      appointment.date,
      appointment.time,
      appointment.price || null,
      appointment.durationMinutes || null,
      notes || null,
    ],
  );

  if (insertResult.rowCount === 0) {
    return jsonResponse(409, { ok: false, error: 'Selected slot is already booked' });
  }

  return jsonResponse(200, { ok: true, sentViaEmail: true, bookingId: insertResult.rows[0].id });
}
