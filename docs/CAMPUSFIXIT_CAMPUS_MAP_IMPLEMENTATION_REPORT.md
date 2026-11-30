# CampusFixIt — Interactive Campus Infrastructure & Issue Map Implementation Report

## 1. Executive Summary
The CampusFixIt `/campus-map` route has been upgraded from a static location directory into a real, role-scoped interactive geospatial campus map backed by PostgreSQL (`Location` + `Report` + `Category` + `AuditLog`), Leaflet (`leaflet` + `@types/leaflet`), and OpenStreetMap standard tiles.

## 2. Phase 1 Audit & Schema Changes
- **Existing Schema Inspection:** `Location` previously contained `id`, `building`, `floor`, `room`, `qrToken`, `isActive`, `createdAt`, `updatedAt`, with no geospatial coordinates.
- **No Fake Coordinates Policy:** Existing locations without verified coordinates remain `null` (`coordinatesVerified: false`) until placed and verified by a `SUPER_ADMIN`.
- **Migration Applied:** `prisma/migrations/20261130090516_add_location_coordinates/migration.sql` added optional, non-destructive fields to `Location`:
  - `latitude Float?`
  - `longitude Float?`
  - `areaType String?` (`BUILDING`, `FACILITY`, `OUTDOOR`, `PARKING`, `PATHWAY`, `COMMON_AREA`, `ENTRANCE`)
  - `coordinatesVerified Boolean @default(false)`
  - `verifiedAt DateTime?`
  - `verifiedById String?`
- **Documentation Sync:** `docs/DATA_MODEL.md` was updated alongside `prisma/schema.prisma`.

## 3. Map Technology & Usage Policy
- **Selected Stack:** `leaflet` (`^1.9.x`) + `@types/leaflet` rendered inside a client-only Next.js component (`src/components/CampusLeafletMap.tsx`) loaded via `next/dynamic(..., { ssr: false })`.
- **Rationale:** Direct `leaflet` integration avoids React 19 peer-dependency conflicts, adds zero paid API keys or hardcoded secrets, and avoids loading map assets on unrelated routes.
- **Tile Provider & Attribution:** Uses OpenStreetMap standard tiles (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`) with visible `&copy; OpenStreetMap contributors` attribution. Optional campus address centering in the `SUPER_ADMIN` Coordinate Manager uses OpenStreetMap Nominatim strictly on explicit admin form submission.

## 4. Backend APIs & Security
- **`GET /api/v1/map`** (`src/app/api/v1/map/route.ts`):
  - Enforces authentication via `withAuth()`.
  - Role-scopes report visibility: `ADMIN` scoped to `departmentId`; `STAFF` scoped to `assigneeId` or `departmentId`; `REPORTER` receives privacy-safe campus issue summaries (`canOpenDetail` is `true` only for their own reports).
  - Never exposes `reporterId`, reporter names/emails, `qrToken`, or internal comments.
  - Supports Zod-validated filtering (`mapQuerySchema` in `src/schemas/map.ts`) by `q`, `issueType` (`ALL | OPEN | CRITICAL | RESOLVED`), `status`, `building`, `categoryId`, `priority`, `timeRange`, and `verifiedOnly`.
  - Computes per-location and per-building hotspot aggregates (`openCount`, `criticalCount`, `resolvedCount`, `centerLatitude`, `centerLongitude`).
- **`PATCH /api/v1/locations/[id]`** (`src/app/api/v1/locations/[id]/route.ts`):
  - Restricted to `SUPER_ADMIN` (`403` for all other roles).
  - Validates paired `latitude`/`longitude` bounds and prevents verifying coordinates when lat/lng are missing (`400 VALIDATION_ERROR`).
  - Records `location.coordinates_updated` or `location.coordinates_verified` entries in `AuditLog` inside a database transaction.

## 5. Interactive UI & Accessibility (`src/app/(app)/campus-map/page.tsx`)
- **Visual Markers & Clustering:** Coordinates shared by multiple rooms in a building are grouped into a single interactive pin with aggregated open/critical counts. Users can toggle between **Facility Pins** and **Hotspots** (proportional building-level circle markers).
- **Synchronized Accessible Alternative:** All filters synchronize both the Leaflet map and the accessible Facility Directory + Matching Issues list.
- **Mobile-First Layout:** Dedicated `Map | List` toggle on `< lg` viewports, responsive filter controls, and zero horizontal overflow.
- **Report from Map Integration:** Selecting any facility or building enables one-click navigation to `/report/new?locationId=...` or `/report/new?building=...` (handled in `src/app/(app)/report/new/page.tsx`).

## 6. Verification Results
- `npm run typecheck`: **Passed** (0 errors).
- `npm run test`: **Passed** — 23/23 test files, 158/158 tests (including 7 tests in `tests/api/campus-map.test.ts`).
- `npm run lint`: **Failed (exit code 1)** due to 105 pre-existing problems (58 errors, 47 warnings) across unrelated files in `src/`.
