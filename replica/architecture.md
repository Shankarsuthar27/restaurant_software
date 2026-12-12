# Architecture: HospitFlow (Clean-Room Restaurant POS + Hotel PMS)

## Stack

| layer | choice | why |
| --- | --- | --- |
| web | React 19 + TypeScript + Vite (SPA) | Instant POS interaction latency, keyboard-first shortcuts (`F1`–`F9`), zero SSR cold-start overhead on Windows/tablet terminals |
| styling | Tailwind CSS + CSS custom properties (`tokens.css`) | Token-driven theming ready for `/replica-brand` swaps, WCAG AA verified contrast, zero raw hex in components |
| icons & font | Lucide React (MIT) + Inter / JetBrains Mono | Open-source clean-room icon set and crisp tabular numerals for bills, prices, and room grids |
| state & local persistence | Repository pattern (`src/store/HospitalityStore.tsx`) with `localStorage` persistence | Immediate working vertical slice & offline-first POS queue; clean async-ready interface for drop-in Postgres/Supabase swap in `/replica-backend` |
| production database | PostgreSQL 16 (Supabase / Neon) via `replica/schema.sql` | Single relational DB with ACID transactions, `EXCLUDE USING gist` double-booking lock, and Row-Level Security |
| auth | Role-based session auth (`owner`, `manager`, `front_desk`, `cashier`, `captain`, `kitchen`, `housekeeping`) | Maps directly to outlet/property staff roles and gates admin widgets/settings/voids |
| printing | Dedicated `@media print` 80mm thermal KOT/Receipt & A4 GST Tax Invoice sheets | Works immediately with any browser thermal/laser printer; WebUSB/ESC-POS bridge optional later |
| hosting | Vercel / Netlify (static SPA) + Supabase (DB/Realtime) | Zero ops at low volume, global edge CDN, built-in Postgres Realtime for multi-terminal sync |

## Schema

Tables: **22** (see full PostgreSQL DDL in [schema.sql](file:///d:/resturant%20software/replica/schema.sql)).
Access rules: **Postgres Row-Level Security (RLS)** scoped by `outlet_id` + role checks in data layer (`owner`/`manager` for voids, discounts > cap, menu/tax edits, night audit).
Money: Stored as **integer paise** (`bigint`, `100 = ₹1.00`) plus `currency text default 'INR'` to avoid floating-point rounding drift across GST splits.
Times: `timestamptz` stored in UTC, rendered in property timezone (`Asia/Kolkata`).

Hard database constraints:
1. **No double-booked hotel rooms:** `EXCLUDE USING gist (room_id WITH =, daterange(check_in_date, check_out_date, '[)') WITH &&) WHERE (status IN ('confirmed', 'checked_in'))`.
2. **Valid stay range:** `CHECK (check_out_date > check_in_date)`.
3. **Unique active bill/KOT sequence per outlet:** `UNIQUE (outlet_id, bill_no)` and `UNIQUE (outlet_id, kot_no)`.
4. **Immutable audit trail:** Voiding a POS bill or reversing a posted room charge appends a compensating `folio_line_items` reversal row and `audit_logs` entry rather than deleting history.

## API

| method path | does | who | input | output | flow |
| --- | --- | --- | --- | --- | --- |
| `POST /api/auth/login` | Authenticate staff user into outlet | public | `{username, password}` | `{user, outlet, session}` | F01 |
| `GET /api/tables` | List floor areas + tables/rooms with live running totals & timers | staff | `?areaId=` | `{areas[], tables[]}` | F02, F06 |
| `POST /api/tables/merge` | Merge ≥2 available tables into named table | cashier, manager | `{tableIds[], mergedName}` | `{table}` | F06 |
| `POST /api/tables/split` | Split table into sub-tables or move KOT/items | cashier, captain | `{sourceTableId, targetTableId, itemIds[]}` | `{source, target}` | F02, F06 |
| `GET /api/menu` | Fetch categories, items, variations, add-ons, taxes, discounts | staff | `?includeInactive=` | `{categories[], items[], taxes[], discounts[]}` | F02, F09 |
| `POST /api/menu/items` | Create/update item (with HSN, POS/Online price, tax type) | manager, owner | `MenuItemInput` | `{item}` | F09 |
| `PATCH /api/menu/stock` | Bulk schedule item 86ing (`disabledFrom`/`disabledUntil`) or addon toggle | cashier, manager | `{itemIds[], inStock, disabledFrom, disabledUntil}` | `{updatedCount}` | F08 |
| `POST /api/orders` | Create or update order cart (Dine-In, Self Service, Delivery, Room) | cashier, captain | `{orderType, tableId, roomId, customerId, pax, items[]}` | `{order}` | F02, F03, F04 |
| `POST /api/orders/:id/kot` | Fire delta KOT (or NC KOT) for newly added cart items | cashier, captain | `{isNcKot, print}` | `{kot, order}` | F02, F07 |
| `PATCH /api/kots/:id` | Update KDS status (`preparing`, `ready`, `complete`, `cancelled`) | kitchen, manager | `{status, reason}` | `{kot}` | F08 |
| `POST /api/orders/:id/tender` | Settle bill across single/split payment modes OR post to Hotel Room Folio | cashier, manager | `{payments[], discount, charges, loyaltyRedeem, postToRoomFolio, complimentary}` | `{order, folioLineItem?}` | F03, F05, F11 |
| `GET /api/reports/bills` | Filtered bill ledger with `roomNo`, `roomPosting`, GST breakdown | staff | `?status=&type=&payment=&q=` | `{bills[], summary}` | F05, F11 |
| `GET /api/customers` / `POST /api/customers` | Unified POS CRM & Hotel Guest lookup/create (mobile, GSTIN, ID proof, birthdays) | staff | `{mobile, name, ...}` | `{customer}` | F04, F10 |
| `GET /api/pms/tape-chart` | Multi-day room availability + booking bars + housekeeping dots | front_desk, manager | `?from=&days=14` | `{roomTypes[], rooms[], reservations[]}` | F10 |
| `POST /api/pms/reservations` | Create booking with overlap check & advance deposit | front_desk, manager | `{guestId, roomId, checkIn, checkOut, rate, source}` | `{reservation}` | F10 |
| `POST /api/pms/reservations/:id/check-in` | Verify clean room, mark checked-in, open active Guest Folio | front_desk, manager | `{roomId, idProofType, idProofNumber}` | `{reservation, folio}` | F10 |
| `POST /api/pms/reservations/:id/check-out` | Verify settled folio, check out guest, mark room `dirty` on Housekeeping | front_desk, manager | `{forceWithCredit?}` | `{reservation, room}` | F12, F13 |
| `GET /api/pms/housekeeping` / `PATCH /api/pms/rooms/:id/housekeeping` | Update room status (`clean`, `dirty`, `inspected`, `in_progress`, `ooo`) & assign staff | housekeeping, front_desk | `{status, assignedTo, issueNote}` | `{room, task}` | F12 |
| `GET /api/pms/folios/:id` / `POST /api/pms/folios/:id/charges` | Inspect unified folio (Room + POS Room Posting + Tax) and post manual/night-audit charges or payments | front_desk, manager | `{category, amount, subFolio, paymentMethod}` | `{folio, lineItem}` | F11, F13 |

Webhooks in: Future official Razorpay payment webhooks & OTA channel manager webhooks (bring-your-own API keys).
Webhooks out: Optional WhatsApp e-Bill dispatch (Interakt/Meta Cloud API).
Jobs:
- `auto_reenable_86_items` (every 5 min): Restores `in_stock = true` when `disabled_until <= now()`.
- `night_audit_post_tariffs` (daily at property `night_audit_time`, e.g., `02:00 IST`): Posts nightly room tariff + hotel GST slab to every `checked_in` folio idempotently.

## The parts that bite

- **Time zones & night audit:** Store all timestamps UTC, compute hotel stay dates as calendar `date` (not timestamp) in `Asia/Kolkata`, and key nightly tariff postings on `(folio_id, business_date)` so Night Audit is strictly idempotent.
- **Idempotency:** Firing KOT twice on a slow connection must not duplicate kitchen tickets — use client-generated idempotency keys per KOT batch and delta-only item tracking (`status = 'draft' -> 'kot'`).
- **Races:** Two receptionists booking `Room 101` for overlapping dates is prevented at the DB layer (`EXCLUDE USING gist`) and validated synchronously in the store; two captains updating the same table merge item deltas rather than overwriting.
- **Indian GST accuracy:** Support both `inclusive` (back-calculating taxable base `total / (1 + rate)`) and `exclusive` (adding CGST + SGST on top of post-discount subtotal) taxes, plus hotel tariff GST slabs (`12%` up to ₹7,500/night, `18%` above ₹7,500/night) and clean ₹0.01–₹0.50 round-off display.
- **POS-to-Folio integrity:** Room Posting (`Room Posting = Yes`) is only allowed when the target Room has an active `checked_in` reservation with an open Folio; voiding a posted POS bill appends a reversal entry on the Folio.

## Build order

1. **Shell & Design Primitives:** Unified HospitFlow sidebar/top-bar shell (switching cleanly between **Restaurant POS** and **Hotel PMS** workspaces), `tokens.css` + accessible primitives, `/design` showcase, Auth (`S01`), and seeded persistent store.
2. **POS Vertical Slice (`F01`–`F07`):** Floor & Table View (`S08`/`S08b` incl. `Room` tab, Split, Move, Merge `S10`) -> 3-pane POS Billing (`S12` with `F1`–`F9` shortcuts, `F2` short codes, Variations `S13`, Open Item `S15`, Add Customer `S09`, Sale Summary `S14`) -> 7-mode Split Tender & Room Posting (`S11`) -> Printable 80mm KOT & Receipt.
3. **POS Operations & Admin (`F08`–`F09`):** Live Operations & KDS (`S17a`–`S17e`), Menu/Tax/Table/Discount Hub (`S18`/`S19`/`S25`), KOT/Bill/Advance Order Ledgers (`S20`–`S23`), Birthday CRM (`S07`).
4. **Hotel PMS Suite (`F10`–`F13`):** Unified Hospitality Dashboard (`S26`), Interactive Calendar / Tape Chart (`S27`), Reservations (`S28`), Guest Management (`S29`), Room Management (`S30`), Housekeeping Board (`S31`), Guest Billing & Folios with live POS Room Posting & Night Audit (`S32`), Property Settings (`S33`).

