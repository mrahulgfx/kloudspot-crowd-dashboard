# Crowd Management System – Frontend

A single-page dashboard for live and historical crowd analytics, built for the Kloudspot Frontend Software Engineer assessment.

**Live demo:** https://kloudspot-crowd-dashboard-rho.vercel.app  
**Repository:** https://github.com/mrahulgfx/kloudspot-crowd-dashboard

## Features

- **Login.** Email and password, a show/hide password toggle, an inline error on failure, and a redirect to the page you came from. All other routes need a session.
- **Overview dashboard** for the selected site and day:
  - Live occupancy (from the `live_occupancy` socket event), today's footfall and average dwell time, each with a "vs yesterday" indicator.
  - An hourly occupancy chart. For today it extends with the live reading and shows a **LIVE** marker.
  - Demographics: a male/female donut and an hourly male vs female timeline.
- **Crowd entries.** A paginated entry/exit table (name, sex, entry, exit, dwell time) from `/api/analytics/entry-exit`.
- **Live alerts.** The Socket.IO `alert` event drives a bell with an unread count and the Figma "Alerts" drawer: date and time, who entered or exited, zone and a severity badge, with new alerts highlighted. High-severity events also pop up as toasts. The connection status is shown in the drawer.
- **Logout.** The sidebar's power button asks for confirmation, then returns to the login screen with a "You've been logged out" notice.
- **English / Arabic.** The En | ع switch in the header translates the whole interface (IBM Plex Sans Arabic for Arabic text); the choice is remembered.
- **Screenshots.** `docs/screenshots/` has every screen at desktop and phone size, including chart tooltips and Arabic, captured with Playwright. They were taken in mock mode (hence the "Mock data" badge), since the test accounts can't start the backend simulation; the deployed app always calls the real APIs.
- **Site picker** (from `/api/sites`) and a **day picker**. All time windows and labels use the **site's own timezone**, so Dubai Mall shows Dubai hours wherever the viewer is.
- **Loading, empty and error states** on every block. Requests time out after 20 s and offer a Retry button.

## Tech stack

React 19, TypeScript, Vite, React Router, Recharts, socket.io-client. Tailwind CSS v4 (brand palette in `@theme`), Phosphor Icons (outline), no UI kit. The official Kloudspot logo and the office photo from the Figma file. Responsive down to phones, with a slide-out menu below 1024px.

## Getting started

```bash
npm install
cp .env.example .env   # optional, defaults point at the hiring-dev backend
npm run dev            # http://localhost:5173
```

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `https://hiring-dev.internal.kloudspot.com` | REST base URL |
| `VITE_SOCKET_URL` | same as API | Socket.IO server |
| `VITE_USE_MOCK` | `false` | Dev only: generated analytics data and socket events |

### Mock mode

`npm run dev:mock` (port 5174) runs the UI against generated data and a fake event feed. Login still uses the real API. It's for working on the UI when the backend simulation isn't running. It's ignored in production builds, so a deployed app always uses the real APIs.

## Build and deploy

```bash
npm run build   # outputs dist/
```

`dist/` is a static site. SPA fallback rules are included for Netlify (`public/_redirects`) and Vercel (`vercel.json`).

## Project structure

```
src/
  api/        fetch client (auth header, 401 handling, timeouts), typed endpoints, mock data
  auth/       session context (token in sessionStorage, auto-logout on 401 or JWT expiry), route guard
  site/       site list, selected site and day
  live/       Socket.IO connection, live occupancy and alerts
  pages/      Login, Overview, Crowd Entries
  components/ layout, charts, alerts, shared UI
  utils/      timezone-aware date helpers, useAsync
```

## Design decisions

- **Time zones.** Day boundaries are computed in the site's IANA timezone, not the browser's, so "today" and the hourly axis match the venue.
- **"vs yesterday."** This compares the same window one day earlier: midnight to now for today, the whole day for past dates.
- **Live vs historical.** Historical aggregates refresh every 5 minutes. Live occupancy and alerts come only from the socket, with no polling. Events for other sites are ignored.
- **Security.** The token is kept in `sessionStorage` (cleared when the tab closes), sent only in the `Authorization` header, and never logged. Any 401 ends the session.
- **Defensive socket parsing.** The socket payloads aren't in the Swagger spec, so the handlers accept the likely field names (`siteId`, `zoneName` or `zone.name`, `severity`, `occupancy` or `count`, …) and ignore events they can't read.
- **Performance.** Chart code is lazy-loaded, so the login page stays small. Dashboard requests run in parallel.

## Notes on the backend

- The Swagger spec doesn't document response bodies for `/occupancy` and `/demographics`. The types in `src/api/types.ts` follow the live responses: `buckets[]` with `utc`/`local`/`avg` and `utc`/`local`/`male`/`female`.
- `/api/sim/start` returns 403 for the provided test accounts, so no data can be generated from the candidate side.
