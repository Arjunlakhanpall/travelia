# Travelia — India trip planner

TripAdvisor-style planner for India: auth, calendar, weather, **state → locality** destination picks, live OpenStreetMap stays and sights (with demo fallbacks), itinerary, and a marketing landing page.

## Quick start

```bash
npm install
npm run dev
```

- **Frontend (Vite):** [http://localhost:5173](http://localhost:5173) — `/` welcome, `/app` planner (login required).
- **API (Express):** [http://localhost:8787](http://localhost:8787) — Vite proxies `/api/*` here during `npm run dev`.

```bash
npm run build    # production client bundle → dist/
npm run preview  # build + serve dist + API on 8787
npm start        # API only (expects dist/ for static hosting)
```

---

## What each file does

Below is **every project-authored file** in this repo (excluding `node_modules/` and build output `dist/`, which are generated and not maintained by hand).

### Repository root (`travelia/`)

| File | Purpose |
|------|---------|
| **`package.json`** | App name, scripts (`dev`, `build`, `preview`, `start`), and npm dependencies (React, Vite, Express, Tailwind, etc.). |
| **`package-lock.json`** | Locked dependency tree so installs are reproducible across machines. |
| **`index.html`** | Vite entry HTML: title, meta, fonts, favicon link, and `<div id="root">` plus script tag for `src/main.tsx`. |
| **`vite.config.ts`** | Vite + React + Tailwind plugins; dev server **proxies `/api` → `http://localhost:8787`** so the browser can call the Express API without CORS issues. |
| **`tsconfig.json`** | TypeScript compiler options for the `src/` tree (strict mode, JSX, JSON imports, etc.). |
| **`README.md`** | This documentation file. |

### `public/`

| File | Purpose |
|------|---------|
| **`public/favicon.svg`** | Site favicon served at `/favicon.svg`. |

### `server/` (Node ESM — not TypeScript)

| File | Purpose |
|------|---------|
| **`server/index.mjs`** | Express app: loads merged city/locality JSON, **Overpass** queries for `/api/stays` and `/api/nearby`, **Nominatim** reverse geocode at `/api/reverse-geocode`, health and cities list; serves `dist/` in production if present. |
| **`server/fallback.mjs`** | Demo stays and places when Overpass fails or returns empty — keeps the UI usable. |

### `src/` — entry and shell

| File | Purpose |
|------|---------|
| **`src/main.tsx`** | React root: mounts `<App />` inside `BrowserRouter`, `AuthProvider`, and `TripProvider`; imports global styles. |
| **`src/App.tsx`** | Route table: `/` → Landing, `/login`, `/signup`, `/app` → protected `Layout` + `Home` index; unknown paths → `/`. |
| **`src/index.css`** | Global CSS (Tailwind layers, custom utilities like sidebar scroll, base typography). |
| **`src/vite-env.d.ts`** | TypeScript declarations for Vite (e.g. `import.meta.env` types). |

### `src/pages/`

| File | Purpose |
|------|---------|
| **`src/pages/Landing.tsx`** | Marketing / welcome page for visitors at `/`. |
| **`src/pages/Login.tsx`** | Sign-in UI wired to `AuthContext`. |
| **`src/pages/SignUp.tsx`** | Registration UI wired to `AuthContext`. |
| **`src/pages/Home.tsx`** | Main planner: destination (state + locality), date range, live stays/places fetch, weather, map context, passes data into planner panels and `ExploreTabs`. |

### `src/components/`

| File | Purpose |
|------|---------|
| **`src/components/Layout.tsx`** | App shell around `/app` (header, outlet for nested routes). |
| **`src/components/Header.tsx`** | Top navigation / branding for the planner layout. |
| **`src/components/RatingStars.tsx`** | Reusable star display for hotels and places. |

### `src/components/planner/`

| File | Purpose |
|------|---------|
| **`src/components/planner/ExploreTabs.tsx`** | Tabs: **Live stays**, **Things to do**, **Itinerary**; filters, cards, Maps/OSM links, booking search link, itinerary builder output. |
| **`src/components/planner/FiltersPanel.tsx`** | Budget, rating, nearby radius, stay star tier, location alignment UI. |
| **`src/components/planner/CalendarPanel.tsx`** | Trip date range picker connected to trip context. |
| **`src/components/planner/WeatherPanel.tsx`** | Weather forecast block for the selected destination dates. |

### `src/context/`

| File | Purpose |
|------|---------|
| **`src/context/AuthContext.tsx`** | In-memory auth state (user, login/logout) for protected `/app` routes. |
| **`src/context/TripContext.tsx`** | Trip planner state: `destinationId`, dates, filters, geolocation flags, device geocode label, etc. |

### `src/data/`

| File | Purpose |
|------|---------|
| **`src/data/indiaCities.json`** | Base catalogue of Indian destinations (id, name, state, lat, lon). |
| **`src/data/indiaExtraLocalities.json`** | Hyper-local rows (e.g. neighbourhoods) merged **on top** of the base list for finer map pins. |
| **`src/data/indiaCatalog.ts`** | Merges extras + base into `indiaPlannerCities`, exports `indiaStateNamesSorted`, `getPlacesForState`, `findPlannerPlace`. |
| **`src/data/hotelImages.ts`** | Curated stock-style image URLs / gradients keyed for hotel card visuals. |

### `src/services/`

| File | Purpose |
|------|---------|
| **`src/services/traveliaApi.ts`** | `fetch` wrappers for `/api/stays` and `/api/nearby`; maps API rows to app `Hotel` / `Place` types and exposes fallback hints. |
| **`src/services/weather.ts`** | Fetches forecast data for the weather panel (external or proxied as implemented). |

### `src/types/`

| File | Purpose |
|------|---------|
| **`src/types/index.ts`** | Shared TypeScript types: `City`, `Hotel`, `Place`, trip status, filters, etc. |

### `src/utils/`

| File | Purpose |
|------|---------|
| **`src/utils/geo.ts`** | Distance and small geo helpers used by the planner. |
| **`src/utils/itinerary.ts`** | Builds day-by-day itinerary suggestions from places and dates. |
| **`src/utils/nearestPlannerCity.ts`** | Matches device or map position to the nearest catalogue city for “align planner” UX. |
| **`src/utils/stayPricing.ts`** | Maps API stay rows to `Hotel` (estimated price, rating, image mapping, etc.). |

---

## Generated / third-party (not listed line-by-line)

- **`node_modules/`** — Installed packages; do not edit; recreated with `npm install`.
- **`dist/`** — Output of `npm run build`; safe to delete; recreated on build.

---

## API summary (for reference)

| Endpoint | Role |
|----------|------|
| `GET /api/health` | Liveness; returns city count loaded on server. |
| `GET /api/cities` | Full merged destination list the server uses. |
| `GET /api/stays?cityId=…` | Stays in a bbox around that destination (Overpass + fallback). |
| `GET /api/nearby?lat&lon&radiusM&cityId` | Sights / POIs around coordinates. |
| `GET /api/reverse-geocode?lat&lon` | Human-readable label for GPS position. |

---

## License / data notes

Live data comes from **OpenStreetMap** (Overpass) and optional **Nominatim** reverse geocoding. Respect their [usage policies](https://operations.osmfoundation.org/policies/) in production (caching, attribution, rate limits).
