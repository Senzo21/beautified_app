import { query } from './_db.mjs';

const ALLOWED_ORIGIN = process.env.BOOKING_ALLOWED_ORIGIN ?? '*';

function buildCorsHeaders() {
  const headers = new Headers();
  headers.set('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
  headers.set('Access-Control-Allow-Methods', 'GET,OPTIONS');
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

export async function GET() {
  try {
    const result = await query('SELECT COUNT(*)::int AS count FROM bookings', []);
    const count = result.rows?.[0]?.count ?? 0;
    return jsonResponse(200, { ok: true, db: 'ok', bookings: count });
  } catch (error) {
    return jsonResponse(500, { ok: false, db: 'error', error: error?.message || 'DB error' });
  }
}
