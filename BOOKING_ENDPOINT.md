# Booking Endpoint Setup

## 1) Start the local booking server

```powershell
npm run booking:server
```

Server routes:
- `POST /api/booking`
- `GET /api/availability?date=YYYY-MM-DD`

Default base URL:
- `http://localhost:8787`

## 2) Configure the frontend

In `.env` (project root):

```env
VITE_BOOKING_ENDPOINT=http://localhost:8787/api/booking
VITE_BOOKING_AVAILABILITY_ENDPOINT=http://localhost:8787/api/availability
VITE_BOOKING_API_TOKEN=your-local-token
```

Then restart Vite:

```powershell
npm run dev
```

## 3) Configure backend env (required for email sending)

Create `backend/.env`-style values in your shell before running `npm run booking:server`:

```powershell
Create `backend/.env` (recommended), or set these in your terminal before `npm run booking:server`:

```env
BOOKING_ALLOWED_ORIGIN=http://localhost:5173
BOOKING_ENDPOINT_TOKEN=your-local-token
BOOKING_TO_EMAIL=lethabomokgofa31@gmail.com
GMAIL_USER=yourgmail@gmail.com
GMAIL_APP_PASSWORD=your_gmail_app_password
GMAIL_FROM_EMAIL=yourgmail@gmail.com
```

Gmail notes:

- Use a Google App Password (not your normal password). Enable 2-step verification, then create an App Password.
- `GMAIL_FROM_EMAIL` is optional; defaults to `GMAIL_USER` if not provided.

## Request contract (`POST /api/booking`)

Expected JSON fields:
- `customer.name` (string)
- `customer.email` (string)
- `customer.phone` (string)
- `appointment.service` (string)
- `appointment.date` (YYYY-MM-DD)
- `appointment.time` (HH:mm)

Used if provided:
- `appointment.price`
- `appointment.durationMinutes`
- `notes`
- `recipientEmail`
- `subject`
- `body`

## Response examples

Success:

```json
{ "ok": true, "sentViaEmail": true }
```

## Vercel + Postgres notes (production)

The Vercel Functions in `api/` use Postgres for availability and booking storage.
Set `DATABASE_URL` (or `POSTGRES_URL`) in your Vercel project environment variables.

Slot already taken:

```json
{ "ok": false, "error": "Selected slot is already booked" }
```
