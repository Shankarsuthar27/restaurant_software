# Build Log — HospitFlow (Restaurant POS + Hotel PMS)

| Screen IDs | Date | Status | Notes |
| --- | --- | --- | --- |
| Shell, Tokens, `/design` | 2026-11-18 | done | 20/20 WCAG AA pairs passing (`tokens.json`, `tokens.css`), Lucide icons, responsive AppShell with Hotel PMS + Restaurant POS nav groups |
| `S01` Login | 2026-11-18 | done | Username/password + visibility toggle + remember session + 4 demo role presets |
| `S02`–`S07`, `S16` Shell Utilities | 2026-11-18 | done | Live network pill, Birthday CRM modal, Recent Orders/KOT modal, Account Summary drawer with reset demo data |
| `S08` / `S08b` / `S10` Floor & Table View | 2026-11-18 | done | 6-col responsive floor grid, 5 areas including `Room Service` synced to Hotel Rooms, Split Table, Move KOT mode, Table Name Merge modal |
| `S09` Customer / Guest Modal | 2026-11-18 | done | Live mobile autocomplete, GSTIN, DOB/Anniversary, ID proof for hotel check-in, VIP flag |
| `S11` Tender Settlement Drawer | 2026-11-18 | done | 2-column Sale Summary + 7-mode Split Payment grid + Loyalty redeem + Complimentary + **Hotel Room Folio Posting** |
| `S12`–`S15` POS Billing Workspace | 2026-11-18 | done | 3-pane layout, `F1`/`F2`/`F3`/`F4`/`F5`/`F8`/`F9`/`K`/`B`/`Esc` shortcuts, `code*qty` short codes, Variation/Addon modal, Open Item multi-tax modal, 1-tap split button |
| `S17a`–`S17e` Live Ops & KDS | 2026-11-18 | done | Live KDS cards (Preparing/Ready/Bump/Cancel), Pending Bills wall, Scheduled Item 86ing, Add-on On/Off, Channel Online/Offline toggles |
| `S18` / `S19` / `S25` Menu & Taxes | 2026-11-18 | done | Items CRUD, Categories, Tables/Areas, GST/VAT split tax slabs, Promo Discounts; CSV bulk item uploader deferred to `/replica-backend` |
| `S20`–`S23` Bills, KOTs & Advance Orders | 2026-11-18 | done | Full Bill Ledger with `Room No` & `Room Posting`, void with auto Folio reversal, payment mode edit, KOT Ledger, Advance Orders, GST CSV export |
| `S26` Unified Hospitality Dashboard | 2026-11-18 | done | Occupancy %, ADR, RevPAR, POS F&B Revenue, Open Folios, Arrivals/Departures check-in, Housekeeping & KDS summary, Night Audit trigger |
| `S27` Calendar / Tape Chart | 2026-11-18 | done | 7/14/21-day room-by-date Gantt grid grouped by Room Type, housekeeping dots, click-to-book with strict overlap guard |
| `S28` Reservations | 2026-11-18 | done | Status tabs, search, CRUD, Check-In (verifies clean room + auto-opens Folio), Cancel/No-Show |
| `S29` Guests & CRM | 2026-11-18 | done | Unified directory with ID Proof badges, stay & POS spend rollup, slide-over Guest Detail Drawer |
| `S30` Rooms & Rate Plans | 2026-11-18 | done | Physical rooms + Room Types/Tariffs/Hotel GST; adding a room automatically syncs to POS `Room Service` tab |
| `S31` Housekeeping Board | 2026-11-18 | done | Status filters, attendant assignment, Mark Inspected, Maintenance/OOO modal blocking Tape Chart bookings, auto-dirty on checkout |
| `S32` Guest Billing & Folios | 2026-11-18 | done | Consolidated Room + Hotel GST + live POS Room Posting ledger, Split Folio (`Company GST` vs `Personal`), Night Audit, Record Payment, A4 GST Tax Invoice, Check-Out |
| `S33` Property Settings | 2026-11-18 | done | GSTIN, FSSAI, Check-in/out & Night Audit times, POS-to-Folio toggle, Staff Roles |

