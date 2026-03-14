import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import nodemailer from 'nodemailer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ENV_PATH = path.join(__dirname, '.env');
const envResult = dotenv.config({ path: ENV_PATH });

const PORT = Number.parseInt(process.env.BOOKING_SERVER_PORT ?? '8787', 10);
const ALLOWED_ORIGIN = process.env.BOOKING_ALLOWED_ORIGIN ?? 'http://localhost:5173';
const ENDPOINT_TOKEN = process.env.BOOKING_ENDPOINT_TOKEN ?? '';
const GMAIL_USER = process.env.GMAIL_USER ?? '';
const GMAIL_APP_PASSWORD = process.env.GMAIL_APP_PASSWORD ?? '';
const GMAIL_FROM_EMAIL = process.env.GMAIL_FROM_EMAIL ?? '';
const FALLBACK_TO_EMAIL = process.env.BOOKING_TO_EMAIL ?? 'lethabomokgofa31@gmail.com';

const bookedSlots = new Set();

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
}

function sendJson(res, statusCode, payload) {
  setCorsHeaders(res);
  res.writeHead(statusCode);
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 2_000_000) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function isAuthorized(req) {
  if (!ENDPOINT_TOKEN) {
    return true;
  }
  const auth = req.headers.authorization ?? '';
  return auth === `Bearer ${ENDPOINT_TOKEN}`;
}

function slotKey(date, time) {
  return `${date}|${time}`;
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

const server = http.createServer(async (req, res) => {
  if (!req.url) {
    sendJson(res, 400, { ok: false, error: 'Missing URL' });
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === 'OPTIONS') {
    setCorsHeaders(res);
    res.writeHead(204);
    res.end();
    return;
  }

  if (url.pathname === '/api/availability' && req.method === 'GET') {
    const date = url.searchParams.get('date') ?? '';
    const unavailableTimes = [];

    for (const key of bookedSlots) {
      const [bookedDate, bookedTime] = key.split('|');
      if (bookedDate === date) {
        unavailableTimes.push(bookedTime);
      }
    }

    sendJson(res, 200, {
      unavailableTimes,
    });
    return;
  }

  if (url.pathname === '/api/booking' && req.method === 'POST') {
    if (!isAuthorized(req)) {
      sendJson(res, 401, { ok: false, error: 'Unauthorized' });
      return;
    }

    try {
      const payload = await readJsonBody(req);
      const customer = payload?.customer ?? {};
      const appointment = payload?.appointment ?? {};
      const notes = payload?.notes ?? '';

      if (!customer?.name || !customer?.email || !customer?.phone) {
        sendJson(res, 400, { ok: false, error: 'Missing customer details' });
        return;
      }
      if (!appointment?.service || !appointment?.date || !appointment?.time) {
        sendJson(res, 400, { ok: false, error: 'Missing appointment details' });
        return;
      }

      const key = slotKey(appointment.date, appointment.time);
      if (bookedSlots.has(key)) {
        sendJson(res, 409, { ok: false, error: 'Selected slot is already booked' });
        return;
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
        sendJson(res, 502, { ok: false, error: emailResult.error });
        return;
      }

      bookedSlots.add(key);
      sendJson(res, 200, { ok: true, sentViaEmail: true });
      return;
    } catch (error) {
      sendJson(res, 400, { ok: false, error: error.message || 'Invalid request' });
      return;
    }
  }

  sendJson(res, 404, { ok: false, error: 'Not found' });
});

server.listen(PORT, () => {
  console.log(`[booking-server] Listening on http://localhost:${PORT}`);
  console.log(`[booking-server] POST /api/booking`);
  console.log(`[booking-server] GET  /api/availability?date=YYYY-MM-DD`);
  console.log(`[booking-server] Allowed origin: ${ALLOWED_ORIGIN}`);
  console.log(`[booking-server] Loaded env: ${envResult?.error ? 'missing' : 'ok'} (${ENV_PATH})`);
  console.log(`[booking-server] Gmail user: ${GMAIL_USER ? 'set' : 'missing'}`);
  console.log(`[booking-server] Gmail app password: ${GMAIL_APP_PASSWORD ? 'set' : 'missing'}`);
});
