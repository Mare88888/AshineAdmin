# A-Shine Admin

Owner dashboard for [ashine.si](https://ashine.si). The public site takes the booking. This app is where the owner runs the day.

It has no database of its own. Every screen reads and writes the booking API. The browser never holds the login token. Sign-in sets an httpOnly cookie, and the Next.js server proxies `/api/backend/*` to the API.

Live admin: [ashine-admin.vercel.app](https://ashine-admin.vercel.app)

## Screens

**Today.** Built for a phone. The next job, where it is, and one tap to confirm. A clear day says so.

![Today view with no jobs left](docs/screenshots/today.png)

**Week and day.** Maribor local time. A pending booking is marked on the grid. Click an empty stretch to block it.

![Week calendar with one pending booking](docs/screenshots/calendar.png)

**Appointments.** Filter by date and status. Open a row to work that booking.

![Appointments list filtered to pending](docs/screenshots/appointments.png)

**One booking.** When, where, service, customer, and message. Confirm, mark done, cancel, or move the start. A start in the past is rejected.

![Appointment detail with confirm, done, and cancel](docs/screenshots/appointment.png)

**History.** Pending, confirmed, done, and cancelled. **Export CSV** downloads the rows on screen: name, email, phone, package, status, times, place, street address, and message. The API deletes a booking 24 months after it starts, or 24 months after it was cancelled if that happened before the start. Export is the copy to keep.

![History of two bookings](docs/screenshots/history.png)

**Blocked time.** Vacation, travel, or a closed shop. Public booking cannot overlap these ranges.

![Blocked time, empty](docs/screenshots/blocked-time.png)

**Settings.** A one-time invite link for another admin, the minutes kept free after each job, and the duration of each service.

![Settings with invite, buffer, and service durations](docs/screenshots/settings.png)

## Sign-in

There is no admin password in an environment variable.

- While the database has no admin, the login page creates the first account.
- After that, **Settings** creates a link. The link works once, expires after 7 days, and the new person chooses their own email and password.
- Later visits are a normal email and password sign-in. The session lasts 8 hours.

## How it connects

| App | Host |
| --- | --- |
| Public site | [ashine.si](https://ashine.si) |
| Booking API | [api.ashine.si](https://api.ashine.si) |
| This admin | [ashine-admin.vercel.app](https://ashine-admin.vercel.app) |

A booking made on the public site is stored by the API and appears here on refresh. Confirm, cancel, done, and reschedule update that same row. History is the full list, not a second copy.

On Vercel, set `BOOKING_API_URL` to `https://api.ashine.si`. No `/api` on the end.

## Run locally

The booking API must be running at `http://localhost:8080`.

```bash
npm install
npm run dev
```

Open [http://localhost:3001](http://localhost:3001).

| Variable          | Use                                                                                        |
| ----------------- | ------------------------------------------------------------------------------------------ |
| `BOOKING_API_URL` | API origin, server-side only. Local default `http://localhost:8080`. No `/api` on the end. |

## Stack

- Next.js 15 (App Router)
- React 18
- TypeScript
- Tailwind CSS

Search engines are blocked. `robots.ts` disallows crawlers.
