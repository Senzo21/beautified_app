import { query } from './_db.mjs';

const ALLOWED_ORIGIN = process.env.BOOKING_ALLOWED_ORIGIN ?? '*';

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

export function OPTIONS() {
  return new Response(null, { status: 204, headers: buildCorsHeaders() });
}

export async function GET(request) {
  const url = new URL(request.url);
  const date = url.searchParams.get('date') ?? '';
  if (!date) {
    return jsonResponse(400, { ok: false, error: 'Missing date' });
  }

  const result = await query(
    'SELECT appointment_time FROM bookings WHERE appointment_date = $1 ORDER BY appointment_time ASC',
    [date],
  );
  const unavailableTimes = result.rows.map((row) => row.appointment_time);

  return jsonResponse(200, { unavailableTimes });
}
