# Component Specifications — HospitFlow Design System

All components consume CSS custom properties from `tokens.css` (never raw hex values). Open-source Lucide icons only.

## Button
- **variants:** `primary`, `secondary`, `teal`, `ghost`, `danger`, `outline`
- **sizes:** `sm` (32px), `md` (38px), `lg` (44px)
- **states:** default, hover, active, focus-visible (2px ring `accent`), disabled, loading
- **a11y:** native `<button type="button|submit">`, visible focus outline, `aria-busy` on loading
- **used on:** all screens

## Badge / Status Pill
- **variants:** `neutral`, `success`, `warning`, `danger`, `accent`, `teal`
- **states:** static, interactive toggle
- **used on:** Table legend (`S08`), KDS status (`S17b`), Bill/KOT ledgers (`S21`, `S22`), Housekeeping (`S31`), Reservations (`S28`)

## Table / Room Floor Card
- **variants:** `available` (`table-available-bg/text`), `running` (`table-running-bg/text`), `pending_tender` (`table-pending-bg/text`)
- **layout:** 6-column responsive grid (2 cols mobile, 3 tablet, 6 desktop); clean header row (Table/Room code + Bill # badge + Split button without overlap), Customer/Guest name, live elapsed duration pill, tabular-nums currency total, bottom action buttons (`Print`, `Tender` / `View`)
- **used on:** `S08`, `S08b`

## Menu Item Tile
- **variants:** `veg` (green diet dot/top border), `non_veg` (red dot), `egg` (amber dot), `out_of_stock` (muted + badge)
- **layout:** Item title, category/short-code tag, price (or `Choose Size` for variable items), qty badge when in cart
- **used on:** `S12`

## Order Cart Panel
- **layout:** Sticky right pane (`380px`–`430px` desktop, drawer/tab on mobile); mode switcher (`Dine In F1` / `Self Service F3` / `Delivery F5`), live KPI strip, context pills (Table/Room, Customer, PAX, Staff, Comment), scrollable item rows with `-`/`+`/delete, dual KOT (`Save K`, `Save & Print F4`, `NC KOT`) & BILL (`Save B`, `Save & Print F8`, split-button `KOT, Bill & Tender F9` + mode dropdown) footer
- **used on:** `S12`

## Slide-Over Drawer
- **variants:** `compact` (`360px` — Account Summary, Guest Profile), `wide` (`760px`–`920px` — Tender Settlement)
- **a11y:** Escape to close, backdrop click to close, `role="dialog"`, `aria-modal="true"`
- **used on:** `S05`, `S11`, `S29`

## Modal Dialog
- **variants:** `sm` (confirmations, variations), `md` (Customer, Open Item, Merge Tables, New Reservation), `lg` (Receipt/Invoice preview, Recent Orders)
- **a11y:** Escape to close, focus management, keyboard form submission
- **used on:** `S07`, `S09`, `S10`, `S13`, `S14`, `S15`, `S16`, `S28`, `S31`, `S32`

## Tape Chart Gantt Grid (Hotel PMS)
- **layout:** Sticky left Room column (Room # + Room Type + Housekeeping dot) x scrollable 14-day date columns; color-coded reservation spans (`Confirmed`, `Checked-In`, `Due-Out`, `Checked-Out`, `OOO`), click empty cell to book, click bar to inspect/check-in/open folio
- **used on:** `S27`

## Data Table & Filter Bar
- **states:** loading skeleton, empty state with CTA, filled with search/select filters, CSV export
- **used on:** `S17d`, `S19`, `S21`, `S22`, `S23`, `S28`, `S29`, `S30`, `S32`

