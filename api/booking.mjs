import nodemailer from 'nodemailer';
import { query } from './_db.mjs';

const ALLOWED_ORIGIN = process.env.BOOKING_ALLOWED_ORIGIN ?? '*';
const ENDPOINT_TOKEN = process.env.BOOKING_ENDPOINT_TOKEN ?? '';
const GMAIL_USER = process.env.GMAIL_USER ?? '';
const GMAIL_APP_PASSWORD = process.env.GMAIL_APP_PASSWORD ?? '';
const GMAIL_FROM_EMAIL = process.env.GMAIL_FROM_EMAIL ?? '';
const FALLBACK_TO_EMAIL = process.env.BOOKING_TO_EMAIL ?? 'lethabomokgofa31@gmail.com';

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

  if (!customer?.name || !customer?.email || !customer?.phone) {
    return jsonResponse(400, { ok: false, error: 'Missing customer details' });
  }
  if (!appointment?.service || !appointment?.date || !appointment?.time) {
    return jsonResponse(400, { ok: false, error: 'Missing appointment details' });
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

  const emailResult = await sendEmailWithGmail({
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
