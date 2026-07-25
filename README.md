# RevAuto Fleet Command

Premium frontend-first fleet operations portal for owners, drivers, workshops, and administrators. The driver cockpit uses live Mapbox and device GPS in production; development-only fixtures remain available for automated UI tests.

## Stack

- Next.js App Router, React, TypeScript, Tailwind CSS
- Mapbox GL JS + react-map-gl + deck.gl
- Motion, GSAP, React Three Fiber, Rive, Lenis
- Zustand, TanStack Query, React Hook Form, Zod
- Recharts, Lucide React, Sonner
- Vitest, Testing Library, Playwright

## Setup

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open `http://127.0.0.1:3000`. A Mapbox public token is required for the production driver cockpit. Missing or invalid configuration produces an explicit error and never silently falls back to a demo map.

For live 3D cartography, address search, traffic-aware routing, and traffic tiles, add a public Mapbox token and the published production Style URL:

```env
NEXT_PUBLIC_MAPBOX_TOKEN=pk.your_public_token
NEXT_PUBLIC_MAPBOX_STYLE_URL=mapbox://styles/your-account/your-style-id
```

The dashboard uses one Mapbox Standard style and changes `dawn`, `day`, `dusk`, and `night` lighting automatically at runtime—separate day/night style exports are not required. Keep Mapbox attribution enabled and never add a Mapbox secret token to a client environment variable. In production, restrict the public token to the deployed domains in the Mapbox console.

`NEXT_PUBLIC_USE_SIMULATED_MAP=true` is honored only by a non-production build for Playwright and visual regression tests. A production build always requests the configured Mapbox style. Live mode contains no fabricated vehicle, workshop, coverage, or incident markers; those operational overlays must come from an authenticated backend/telematics feed.

## Live navigation capabilities

- Mapbox Standard 3D buildings, façades, landmarks, trees, fog, POI, and fuel/charging labels
- Mapbox Traffic v1 road conditions and road-closure overlay
- Directions API `driving-traffic` routes, up to two official alternatives (three real choices including the primary route), ETA, incidents, congestion, steps, and lane guidance where Mapbox data is available
- Clickable route-choice cards and map lines before preview/GPS start; selecting a choice replaces the active route, instructions, traffic summary, and ETA together
- Mapbox Search Box text search for addresses, malls, fuel stations, EV charging, workshops, office towers, landmarks, and other POIs, biased toward the device/Jakarta location
- Quick POI categories for Jakarta plus a curated fallback index for critical operation hubs when the remote search service is unavailable
- Browser GPS activated only after an explicit driver action, with heading/speed/accuracy telemetry and route snapping
- Automatic off-route detection and traffic-aware rerouting after repeated GPS samples outside the route corridor
- Heading-aware reroutes use `bearings`, `continue_straight`, and `avoid_maneuver_radius` to prefer the vehicle's current forward direction and avoid unnecessary immediate U-turns
- Dedicated `/navigation` cockpit; Command Center plans the route, while active preview/GPS guidance runs on a distraction-reduced screen
- Follow-heading, north-up, and full-route camera modes with a directional navigation arrow
- Route playback based on the real Directions API duration at 1×, 2×, or 4×, plus optional Indonesian browser speech guidance

Browser GPS requires HTTPS in production (localhost is treated as a secure development context). Mapbox Search Box results are live and were verified with Jakarta POIs, but availability and freshness still depend on Mapbox data coverage. No map provider can guarantee that every business is present; missing locations should be reported to the provider or supplied through an authenticated company POI dataset.

Map and lane detail varies by country and street-data coverage. The web dashboard does not claim ADAS or safety-certified turn-by-turn navigation; validate routing and device GPS behavior before in-vehicle deployment.

## Validation

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
```

## Demo accounts

- `owner@revauto.id`
- `driver@revauto.id`
- `workshop@revauto.id`

Any non-empty password is accepted in demo mode. The role can also be switched from Settings.

## Main routes

- `/login`
- `/dashboard`
- `/command-center`
- `/navigation`
- `/fleet` and `/fleet/[vehicleId]`
- `/reports`, `/reports/new`, and `/reports/[reportId]`
- `/workshops` and `/workshops/[workshopId]`
- `/messages`
- `/notifications`
- `/settings`

## Backend handoff

Mock implementations live in `src/services/mock-services.ts`. Replace these implementations with HTTP-backed services while retaining the existing interfaces and TanStack Query keys. Suggested first endpoints: authentication/session, fleet and telemetry, nearby workshops and inventory, reports and photo uploads, conversations/messages, and notification read state. Browser GPS already works on the driver device; a fleet backend is still required to stream that position to owners, keep trip history, and synchronize multiple devices.

> Fleet telemetry, calls, workshop stock, and operational records outside the live driver cockpit still require the planned backend integration. They are never presented as live navigation data. GPS mode uses the driver device location but is not safety-certified in-vehicle navigation.
