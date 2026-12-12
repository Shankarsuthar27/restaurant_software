# Recon map: RestoGenie Billing-POS + Hotel PMS Extension (Web)

Scope: Full clean-room clone of **RestoGenie Billing-POS** (`S01`–`S25`, live-verified from `https://live.restogenie.in/erp/app/pos/#/login`) **plus** the integrated **Hotel PMS suite** (`S26`–`S33`: Dashboard, Tape Chart, Reservations, Guest Management, Room Management, Housekeeping, Billing & Folios, Property Settings) wired directly into the POS's native `Room` area and `Room Posting` folio hooks.
For: Combined Hotel & Restaurant hospitality software (own property / SaaS product).
Date: 2026-11-18
Status: **Live Screen-Verified (`S01`–`S25`) + Hotel PMS Extension Spec (`S26`–`S33`)**

> [!NOTE]
> **Terms & Clean-Room Check:** All live recon (`S01`–`S25`) was performed strictly via visible UI observation and accessibility inspection on the user's own demo account (`user@1`) at human speed — zero JS bundle inspection, zero private network scraping, and zero copied code/assets/branding. Reference screenshots in `replica/screens/` are for layout comparison only and are never shipped.

## Key Finding: Hotel PMS inside RestoGenie POS

RestoGenie `Billing-POS` (`/erp/app/pos/#/`) does **not** ship standalone Hotel PMS screens (no Tape Chart, Reservations calendar, Housekeeping board, or Check-in/Check-out Folio ledger). However, it **does** expose two native POS-to-Hotel integration hooks directly in the live UI:
1. **`Room` Area Tab** on Table View (`S08b`, `#/billing/dine-in`) listing `Room 101`–`Room 105` as Room Service billing cards.
2. **`Room No` and `Room Posting` (`Yes` / `No`)** columns on Bill Listing (`S22`, `#/config/bill-report`), showing room-service bills like `(Room/Room 101)` that post F&B charges to a hotel guest folio.

Per your confirmed scope, `S01`–`S25` capture RestoGenie POS faithfully, and `S26`–`S33` define the unified Hotel PMS modules that complete those Room/Folio hooks.

## Sources

| # | source | URL | notes |
| --- | --- | --- | --- |
| 1 | Live POS Web App (user account) | https://live.restogenie.in/erp/app/pos/#/login | Live screen-by-screen walkthrough (`user@1`, outlet "Resto genie, Taste Of India", plan "Genie Max"); 32 reference screenshots captured in `replica/screens/` |
| 2 | Marketing site (India) | https://www.restogenie.in/ | Feature overview: Billing POS, KOT/KDS, Table QR, Captain App, Inventory/Recipes, GST compliance |
| 3 | Marketing site (global/pricing) | https://restogenie.com/ | Annual pricing tiers (~₹6,000–₹7,000+GST/yr), Genie Go / Genie Max plans |
| 4 | Public YouTube demos | https://www.youtube.com/results?search_query=RestoGenie+POS+demo | Ordering app to POS to kitchen overview |

## Core loop

- **Restaurant POS loop:** Pick a table (or `Room 101–105` / `Self S.` / `Delivery`), add items via category grid or `F2` short-code (`code * qty`), fire a KOT (`F4`/`K`) or 1-tap `Kot, Bill Print & Tender` (`F9`), and settle GST-compliant bills across single/split payment modes — or post directly to a hotel room folio (`Room Posting = Yes`).
- **Hotel PMS loop (extension):** Book a room on the Tape Chart (`S27`) or Reservations (`S28`), check the guest in (`S29`), track room readiness via Housekeeping (`S31`), accumulate room tariffs + POS room-service charges on the Guest Folio (`S32`), and settle a GST invoice at checkout.

## Screens

### Part A — Verified RestoGenie POS Screens (`S01`–`S25`, high confidence)

| ID | screen | route / how to reach | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S01 | Staff / POS Login | `#/login` | Authenticate POS operator into outlet | Centered card, brand badge, Username input, Password input + visibility toggle, `Remember me` checkbox, `Forgot-Password` link, `LogIn` CTA | empty, filled, password-visible (`S01-login.png`) |
| S02 | Welcome / Dashboard (Ready) | `#/welcome` | Post-login landing shell & live connection monitor | Top bar (hamburger, logo, live network status pill `Online/Slow` + latency ms + Mbps re-check, `BIRTHDAY` button, settings gear, `RG` avatar), Outlet greeting, `Dashboard is ready` card + `Load Dashboard Data` CTA | ready, online/slow (`S02-welcome-ready.png`) |
| S03 | Welcome / Dashboard (Loaded) | `#/welcome` (after Load CTA) | Role-gated analytics landing view | Empty workspace for cashier role `user@1` (admin KPI widgets hidden by permission) | permission-empty (`S03-welcome-loaded.png`) |
| S04 | Restaurant Settings Modal | Header Gear icon | Outlet-level POS configuration search & switches | Full-screen modal, `Search ...` input, `X` close (empty for cashier role `user@1`) | permission-empty (`S04-restaurant-settings-modal.png`) |
| S05 | Account Summary Drawer | Header `RG` Avatar | Plan status, offline POS download, account links & logout | Right drawer: Active Plan (`Genie Max`), Expiry Date, `Upgrade Now`, `My Account`, `Subscription`, `Download Offline POS`, `Settings`, `Logout` | open, filled (`S05-account-summary-drawer.png`) |
| S06 | Account Quick-Settings Modal | `S05` → `Settings` | Quick setup counters & WhatsApp e-Bill pairing | `Total Items Category: 54` (`Add Category`), `Total POS Items: 361` (`Add More Items`), `WhatsApp pairing for e-Bills` status + `Start Pairing Process` | filled, paired (`S06-account-quick-settings.png`) |
| S07 | Birthday Customers Modal | Header `BIRTHDAY` button | Find customers with birthdays on a given date for promo outreach | `Enter Date` picker + Search button, result list / empty message (`Oops! No Customer Birthday for this date.`), `Cancel` | empty (`S07-birthday-modal.png`) |
| S08 | Floor / Table View (Dine-In) | `#/billing/dine-in` | Visual 6-column table floor plan & service launcher | Header (`New Orders`, `Order History`, `Manual-Sync`); Sub-header (`Sync Menu Rate`, `Self S.`, `Delivery`, `Add Customer`); Action bar (`+Contact Less`, toggle `Move KOT / Items`, `Table Name Merge`, Legend: `Available` mint / `Running` indigo / `Bill Generated Pending For Tender` dark teal); Area tabs (`Dine In`, `RoofTop`, `First Floor`, `AC`, `Office Space`, `Room`); Table cards (code, Bill #, `Split Table`, customer, elapsed timer, ₹ amount, `Print` + `Tender` / `View`) | available, running, pending-tender (`S08-table-view-dine-in.png`) |
| S08b | Floor / Table View — Room Tab | `#/billing/dine-in` (`Room` tab) | Room-service order launcher for hotel rooms (`Room 101`–`Room 105`) | Same Table Card component per room number with timer, amount, `Split Table`, customer | available, running (`S08b-table-view-rooms.png`) |
| S09 | Add Customer Modal | `+Contact Less` / `Add Customer` | Lookup or create CRM customer profile | `Enter mobile no` autocomplete + History & Favorites buttons, `Enter Name *`, `GST No`, `Enter address`, `Email`, `Birth Date`, `Anniversary`, `Gender` radios, `Reset`, `Save`, `Close` | empty, lookup (`S09-add-customer-modal.png`) |
| S10 | Table Name Merge Modal | `Table Name Merge` on `S08` | Merge ≥2 free tables into one combined dining table | Multi-select checkboxes of tables in active area (`Free` badge), `Merged table name` input (printed on KOTs), `Cancel`, `Merge Tables` | disabled (<2 selected), ready (`S10-table-merge-modal.png`) |
| S11 | Tender / Payment Settlement Drawer | `Tender` on `S08`, `S12`, or `S17a` | Apply discounts/charges/loyalty & settle single or split payments | ~75% right slide-over drawer; Mobile*, `Add Customer`; Left `Sale Summary` (Discount `+`, Loyalty Points + `Redeem`, Delivery/Container/Waiter Tip/Service Charge % with reset icons, `Remove Tax` checkbox, Sub Total, R Pts. Amt, Total); Right Payment Grid (`CASH`, `CARD`, `WALLET`, `RAZORPAY , THIRDPARTY`, `UPI`, `CASH ON DELIVERY`, `ONLINE PAYMENT`, `BALANCE / DUE`, `CREDIT / DUE`, `CASH RETURN`, `TXN NUMBER`); `Save`, `Save & Print Bill`, `Save Bill As Complimentary`, `Close` | single-pay, split-pay, balance-due (`S11-tender-settlement-drawer.png`) |
| S12 | POS Billing / Order Screen | `#/billing/resto-service` | 3-pane fast billing for Dine-In, Self Service, and Delivery | Header (`New Order`, `Open Item`); Search bar (`ESCAPE`) + Short Code (`F2`, `Item Code * qty`); Left scrollable 49-category rail; Center item tile grid (photo, veg border, `₹ Price (ShortCode)`); Right Order Panel: Mode tabs (`Dine In(F1)` / `Self S.(F3)` / `Delivery(F5)`), Live KPI bar (Today Sale, Running Orders, Running Value), Context strip (Table, Customer [* mandatory in Delivery], PAX, Bill Wise Comment, Waiter / Delivery Boy), Cart rows (`-`/`+`/delete), `Tender`, `Add Other Detail`, Tax toggle, ₹ Total; KOT bar (`Save(K)`, `Save & Print(F4)`, `NC KOT`); BILL bar (`E-Bill` checkbox, `Save(B)`, `Save & Print(F8)`, split button `Kot, Bill Print & Tender In Cash(F9)` + payment mode dropdown); Mode-change confirmation dialog | empty-cart, filled-cart, payment-dropdown, mode-confirm (`S12a-pos-billing-empty.png`, `S12b-pos-billing-active-cart.png`) |
| S13 | Item Variation / Modifiers Modal | Click variable-priced item on `S12` | Select portion/size variation (e.g., Half/Full) & add-ons | Variation selector pills with prices, live footer total, `Close`, `Save` | default, selected (`S13-item-variation-modal.png`) |
| S14 | Sale Summary / Add Other Detail Modal | `Add Other Detail` on `S12` | Edit bill-level discounts, charges, loyalty redemption, and tax removal before settlement | Standalone `Sale Summary` card (Discount, Loyalty Redeem, Delivery/Container/Tip/Service Charge %, Remove Tax, Sub Total, Total), `Save`, `Close` | default, edited (`S14-sale-summary-modal.png`) |
| S15 | Open Item Modal | `Open Item` header button on `S12` | Bill an ad-hoc/custom item not in the standard menu | `Item Name *`, `Category *` (Open Item Beverages / Liquor), `Price *`, `Qty *`, `Comments`, multi-tax checkboxes (`CESS@12`, `GST@0/5/12/18/28/40`, `NON_GST`, `VAT@5/10/22`), `Save` | empty, validation-error (`S15-open-item-modal.png`) |
| S16 | Recent Orders Modal | Header `Order History` icon | Quick glance at recent bills & KOTs without leaving POS | 5 tabs (`Dine In`, `Pick Up`, `Delivery`, `NC KOT`, `KOT`); Bill rows (`Bill No | Table No | ₹ Amt`); KOT tab grouped under collapsible `Dine In`, `Take Away`, `TP` | filled (`S16-recent-orders-modal.png`) |
| S17a | Live Operations — Bill View | `#/config/orders` | Card wall of all bills pending tender across channels | Channel sub-tabs (`All`, `Dine In`, `Delivery`, `Take Away`, `Online Order`), Search, Bill cards (KOT #, Bill #, Time, Table, Order Type, Waiter, Customer info, items, ₹ Total, `Print`, `Tender`) | filled, filtered (`S17a-live-ops-bill-view.png`) |
| S17b | Live Operations — Kot View (KDS) | `#/config/orders` (`Kot View`) | Live kitchen pending KOT board | Pending KOT cards (`Kot: #`, `Table:`, Order Type `Dine In`/`Take Away`/`TP`, `Item X qty` list, `Cancel` CTA) | filled, empty (`S17b-live-ops-kot-view-kds.png`) |
| S17c | Live Operations — Outlet Status | `#/config/orders` (`Outlet Current Status`) | Toggle store online/offline on food aggregators | `Integrator Outlets Status` switches (`Zomato`, `Swiggy`) | toggled (`S17c-live-ops-outlet-status.png`) |
| S17d | Live Operations — Item Stock Status (86ing) | `#/config/orders` (`Item Stock Status`) | Temporarily disable out-of-stock menu items with auto re-enable window | Item search, `Start Date` & `End Date` datetime pickers, `Enable All Selected Item`, `Disable All Selected Item`, Category filter, checkbox table (`Name`, `Last Updated Status`) | filled, filtered (`S17d-live-ops-item-stock.png`) |
| S17e | Live Operations — Addon On/Off | `#/config/orders` (`Addon On/Off`) | Enable/disable individual add-on options | Grouped by Item → Addon Group (`Min`/`Max` rules) → Option rows (`Option Name`, `Price`, `Current Status`), bulk enable/disable | filled (`S17e-live-ops-addon-toggle.png`) |
| S18 | Add Menu Head (Category) | `#/menu-management/add-menu-head` | Create one or multiple menu categories and push to POS + third-party channels | `Menu Name`, multi-row `Menu Head *` + `Image` upload, `Add Menu Head`, `Save`, `Save In POS and thirdparty`, `Back` | empty, multi-row (`S18-add-menu-head.png`) |
| S19 | Menu Management Hub (15 Tabs) | `#/menu-management` | Master catalog, tables/areas, Indian tax slabs, and promo discounts | 15 tabs: `ITEM`, `MENU HEAD`, `ITEM VARIATION`, `ADD-ON GROUP`, `TABLE`, `AREA`, `TAX`, `DISCOUNT`, `POS ITEM IMAGE`, `WEB/APP ITEM IMAGE`, `ITEM/MENU HEAD SEQUENCE`, `GROUP`, `SUB GROUP`, `ITEM TYPE`, `TAG`; Bulk Upload/Modify/Update; inline item editing (`Item Code`, `HSN Code`, POS & Online prices, `In Stock`, `Ignore Selling Report`); GST/VAT/CESS/UTGST split taxes; Discount rules (`T20`, `B1G1`, etc.) | filled, filtered, inline-edit (`S19a-menu-management-items.png`, `S19b-menu-management-tax.png`) |
| S20 | Operations / Config Hub | `#/config` | 5-tile hub for operational reports & integrations | Tiles: `Kot's`, `Bill's`, `Advance Order`, `Running Orders`, `WhatsApp Config` | filled (`S20-config-hub.png`) |
| S21 | KOT Listing / Report | `#/config/kot-report` | Searchable audit ledger of all KOTs | Filters (`KOT No.`, `Table No.`, `Order Type`, `Customer Name`, `Number`, `Kot Status`), Status legend (`Running`, `Pending For Bill`, `Complete`, `Cancelled`), Audit table + Actions | filled, filtered (`S21-kot-report.png`) |
| S22 | Bill Listing / Report | `#/config/bill-report` | Complete bill & tax audit table with Hotel Room Posting support | Filters (`Bill No`, `Order Type`, `Payment Type`, `Customer`, `Bill Status`); Columns incl. **`Room No`**, **`Room Posting`** (`Yes`/`No`), Discount, Service Charge, Sub Total, Tax (SGST/CGST), Tip, Delivery/Container Charge, Total, Paid Amt, Loyalty Pts, Status, Actions (`View`, `Reprint`, `Cancel`, `Update Payment Mode`, `Update Bill`) | filled, filtered (`S22-bill-report.png`) |
| S23 | Recent Advance Orders | `#/config/recent-advance-order` | Manage scheduled pre-orders & catering with advance deposits | Order Date & Delivery Date filters, Customer/Order No search, Table (`Order No`, `Type`, `Delivery Date/Time`, `Customer`, `Status`, `Adv. Paid`, `Net Amount`, `Due Amount`, `Action`) | empty, filled (`S23-advance-orders.png`) |
| S24 | WhatsApp Interakt Config | `#/config/whatsapp-config` | Configure WhatsApp e-Bill & customer notification credentials | Provider config form (`Interakt`) | filled (`S24-whatsapp-config.png`) |
| S25 | Save / Update Menu Item | `#/menu-management/update-item/:id` | Detailed / bulk item editor with tax & third-party sync | Global defaults (`Menu Name`, `Set Tax Type`: Inclusive/Exclusive/No Tax, `Set Item Type`: Veg/Non-Veg/Other), per-row fields (`Item Name*`, `Item Code*`, `HSN Code`, `Menu Head*`, `Price On POS`, `Online Price`, `Pos Image`, `Status`, `Description`, `Is Popular`, `Upload image at billing?`, `Add More Details`), `Save Item`, `Save Item In POS and thirdparty` | filled, bulk-edit (`S25-update-item.png`) |

### Part B — Hotel PMS Extension Screens (`S26`–`S33`, scope extension — not in original RestoGenie POS)

| ID | screen | route / how to reach | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S26 | Hotel & POS Unified Dashboard | `#/pms/dashboard` (extension) | Daily hospitality overview combining room occupancy + F&B POS revenue | KPI cards (Occupancy %, Arrivals, Departures, In-House, ADR, RevPAR, Today POS Sales, Pending Folios), Today's Check-ins / Check-outs quick tables, Housekeeping summary bar | loading, empty, filled *(extension)* |
| S27 | Calendar / Tape Chart | `#/pms/tape-chart` (extension) | Multi-day room-by-date Gantt timeline for front-desk availability & drag-booking | Date range nav (`Today`, `7d/14d/30d`), Room Type collapsible rows, Room rows (`101`..`105` + housekeeping status dot), Booking bars (color-coded: Confirmed, Checked-In, Due-Out, Checked-Out, OOO), click-drag to create/move/resize booking, Quick info popover | empty, filled, drag-conflict *(extension)* |
| S28 | Reservations List & Booking Modal | `#/pms/reservations` (extension) | Create, search, modify, check-in, cancel, or mark no-show on room bookings | Status tabs (All, Arrivals, Departures, In-House, Cancelled), Search/filter bar, Reservation table; New/Edit Reservation modal (Check-in/out dates, Room Type, Room #, Rate Plan, Adults/Children, Guest search/create, Source: Walk-In/Direct/OTA, Advance Deposit, Special Requests) | empty, filled, booking-modal, check-in-modal *(extension)* |
| S29 | Guest Management & Profiles | `#/pms/guests` (extension) | Unified guest directory shared with POS CRM customers (`S09`) | Searchable guest table, Guest detail drawer (Contact, ID Proof Type & Number [Aadhaar/Passport/DL], Address, GSTIN, Stay History, Total Spend [Rooms + POS], Preferences, VIP/Blacklist badge, Birthday/Anniversary) | empty, filled, detail-drawer *(extension)* |
| S30 | Room Management & Rate Plans | `#/pms/rooms` (extension) | Configure room types, physical rooms (synced to POS `S08b` Room tab), tariffs, and GST slabs | Tabs (`Rooms`, `Room Types`, `Rate Plans`, `Amenities`); Room table (`Room No`, `Floor`, `Room Type`, `Max Occupancy`, `Base Tariff`, `Status`, `Active`); Seasonal/Weekend rate overrides; Hotel GST rules (12% / 18% slab by tariff) | empty, filled, edit-modal *(extension)* |
| S31 | Housekeeping Board | `#/pms/housekeeping` (extension) | Track room cleaning status, assign housekeepers, and log maintenance/OOO | Status filter pills (`Clean`, `Dirty`, `Inspected`, `In Progress`, `OOO`), Room cards/table (Room #, Occupancy status, Cleanliness status dropdown, Assigned staff, Priority/Arrival-soon tag, Maintenance issue modal), Bulk mark Clean | empty, filled, maintenance-modal *(extension)* |
| S32 | Guest Billing & Folios | `#/pms/folios` & `#/pms/folios/:id` (extension) | Consolidated guest folio combining room nights, taxes, **POS Room Service bills (`Room Posting = Yes`)**, extras, advances, and checkout settlement | Folio header (Guest, Room #, Stay dates, Balance Due), Itemized ledger table (Date, Category: Room Charge / **POS Bill #** / Laundry / Minibar / Tax / Payment, Debit, Credit, Running Balance), Action buttons (`Post Charge`, `Record Payment` [Cash/Card/UPI/Bank], `Split Folio` [Company GST vs Personal], `Post Nightly Room Charge`, `Generate GST Tax Invoice`, `Check-Out & Settle`) | open, unpaid-balance-warning, settled, split-folio *(extension)* |
| S33 | Property & Hotel Settings | `#/pms/settings` (extension) | Property profile, check-in/out times, night audit, GST/invoice numbering, and POS-to-Folio rules | Property Profile (Name, Address, GSTIN, FSSAI, Logo), Check-in/Check-out times, Night Audit time, POS Room-Posting toggle (auto-post `Room` area orders to active room folio), Invoice series prefix, Staff roles (Owner, Manager, Front Desk, Housekeeping, Cashier, Captain, Kitchen) | filled, saved-toast *(extension)* |

## Flows

```
F01 Cashier Login (verified)
    S01 Login -> enter username + password -> LogIn -> S02 Welcome -> S08 Table View
    happy path clicks: 1 (with Remember Me) or 3 actions
    edge: wrong credentials, expired subscription plan, role-restricted dashboard widgets

F02 Dine-In Order to KOT (verified)
    S08 Table View (tap Available table) -> S12 POS Billing (pick Category -> pick Item -> [S13 Variation if ₹0.00]) -> Save & Print(F4) or Save(K)
    happy path clicks: 4–5 (or 2 keystrokes via F2 Short Code + F4)
    edge: NC KOT (complimentary kitchen order), delta KOT for additional items, Move KOT/Items to another table, Split Table, cancel KOT item on S17b

F03 1-Tap Counter Billing — Self Service / Takeaway (verified)
    S08 Table View (`Self S.`) -> S12 POS Billing (tap items) -> `Kot, Bill Print & Tender In Cash(F9)` (or dropdown -> UPI/Card/Wallet)
    happy path clicks: 3–4
    edge: mode switch confirmation prompt when switching from Dine-In, E-Bill WhatsApp toggle, container charge

F04 Home Delivery with Mandatory Customer (verified)
    S08 Table View (`Delivery`) -> S12 POS Billing (`Add Customer *`) -> S09 lookup mobile or fill Name + Address + Save -> add items -> pick Delivery Boy -> `Save & Print(F8)`
    happy path clicks: 6
    edge: repeat customer auto-fills address & favorites, delivery charge on S14, Cash on Delivery vs prepaid UPI

F05 Split / Multi-Mode Settlement & Discounts (verified)
    S08 Table View or S17a Bill View (`Tender`) -> S11 Tender Drawer -> optional Discount / Redeem Loyalty Points / Tip / Service Charge / Remove Tax -> enter split amounts (e.g. UPI + Cash) -> `Save & Print Bill`
    happy path clicks: 3–4
    edge: complimentary bill (`Save Bill As Complimentary`), Credit/Due balance left unpaid, Cash Return calculation, post-settlement payment mode edit on S22

F06 Table Merge & Split (verified)
    S08 Table View -> `Table Name Merge` -> S10 select ≥2 free tables + enter merged name -> `Merge Tables`
    happy path clicks: 4 (Split Table: 1 click on table card)
    edge: cannot merge occupied tables, merged name prints on KOTs

F07 Open / Ad-Hoc Item with Custom GST (verified)
    S12 POS Billing (`Open Item`) -> S15 fill Item Name, Category, Price, Qty, tick Tax slab (`GST@5`/`GST@18`/etc.) -> `Save`
    happy path clicks: 3
    edge: missing required fields, multiple tax slabs selected

F08 Live Kitchen KDS & Scheduled Item 86ing (verified)
    Header `New Orders` -> S17a/b/c/d/e -> toggle Zomato/Swiggy OR select items + Start/End datetime -> `Disable All Selected Item`
    happy path clicks: 4
    edge: auto re-enable after End Date expires, disabling an Add-on option vs whole item

F09 Menu, Tax & Discount Admin (verified)
    S05 Account Summary -> S06 Quick Settings -> S18/S19 Menu Management -> inline edit POS/Online price or `TAX`/`DISCOUNT`/`TABLE` tabs -> `Save Item In POS and thirdparty`
    happy path clicks: 4–5
    edge: bulk upload CSV validation, Inclusive vs Exclusive GST recalculation

F10 Hotel Reservation -> Check-In (extension)
    S27 Tape Chart (click/drag open room dates) -> S28 Booking Modal (select/create Guest S29, rate plan, deposit) -> Save -> Check-In (assign verified clean room, capture ID proof) -> S32 Folio auto-opened
    happy path clicks: 5
    edge: double-booking concurrency lock, room still Dirty on S31 Housekeeping, walk-in immediate check-in

F11 Room Service POS Order Posted to Hotel Folio (extension bridging S08b + S22 + S32)
    S08b Table View (`Room` tab -> tap `Room 101`) -> S12 POS Billing (add items -> KOT) -> S11 Tender (`Post to Room Folio`) -> S22 Bill Report records `Room No = Room 101`, `Room Posting = Yes` -> line item automatically appears on S32 Guest Folio
    happy path clicks: 5
    edge: room is vacant/checked-out (block room posting!), voiding a POS bill reverses the linked folio charge with audit log

F12 Housekeeping Turnaround (extension)
    Guest checks out on S32 -> Room auto-transitions to `Dirty` on S31 Housekeeping -> Attendant cleans (`In Progress` -> `Clean`) -> Supervisor marks `Inspected` -> Room available on S27 Tape Chart
    happy path clicks: 2
    edge: room marked OOO (Out of Order) blocks reservations on S27, early arrival priority flag

F13 Night Audit & Folio Checkout Settlement (extension)
    S32 Guest Folio -> verify Room Nights + GST + Posted POS Bills + Advances -> optional Split Folio (Company GST invoice vs Personal F&B) -> Record Payment (Cash/Card/UPI/Corporate Credit) -> Print GST Tax Invoice -> Check-Out
    happy path clicks: 4
    edge: unsettled balance prevents checkout unless manager approves Corporate/City Ledger credit, late checkout fee
```

## Components

| component | variants | states | used on |
| --- | --- | --- | --- |
| POS Top Header | Welcome bar, Floor/POS action bar (with network latency pill, `BIRTHDAY`, `New Orders`, `Order History`, `Manual-Sync`, `Open Item`, Gear, Avatar) | online, slow/offline, active-route | S02–S25, S26–S33 |
| Area & Channel Tabs | Floor tabs (`Dine In`, `RoofTop`, `Room`...), Mode tabs (`Dine In(F1)`, `Self S.(F3)`, `Delivery(F5)`), 15 Menu Mgmt tabs | default, active (pink/coral underline), disabled | S08, S12, S16, S17, S19, S28, S30 |
| Table / Room Card | Available (mint), Running (indigo), Pending Tender (dark teal) | default, hover, active-timer, split-enabled | S08, S08b |
| Menu Item Card | Photo tile (Veg green border / Non-Veg red), Variable-price (`₹ 0.00`), Out-of-stock | default, hover, qty-in-cart, disabled | S12 |
| Order Cart Panel | Live draft + running items, KOT/Bill dual action footer, Split-button payment dropdown | empty, dirty, kot-sent, delivery-customer-required | S12 |
| Right Slide-Over Drawer | Account Summary (compact), Tender Settlement (~75% split layout), Guest Profile | open, loading, validation-error | S05, S11, S29 |
| Modal Dialog | Form modal (Customer, Open Item, Variation, Booking), Confirm dialog (Mode switch), Data list (Recent Orders, Birthday) | open, submitting, empty, error | S04, S06, S07, S09, S10, S13–S16, S28 |
| Multi-Mode Payment Grid | 7 payment inputs (`CASH`, `CARD`, `WALLET`, `RAZORPAY`, `UPI`, `COD`, `ONLINE`) + Balance/Return/TXN fields | single, split, balanced, overpaid-return, credit-due | S11, S32 |
| Inline-Editable Audit / Catalog Table | Filter bar + status legend + inline inputs + row action menu | loading, empty, filled, paginated | S17d, S17e, S19, S21, S22, S23, S28, S30, S32 |
| Tape Chart Gantt Grid *(extension)* | 7d / 14d / 30d timeline, collapsible room-type groups, draggable booking bars | empty, filled, drag-hover, conflict-error | S27 |
| Housekeeping Status Pill *(extension)* | Clean, Dirty, Inspected, In Progress, OOO | selectable dropdown, badge | S27, S31 |
| Live KPI Strip / Stat Card | Compact POS inline strip (Today Sale, Running Orders/Value), Dashboard KPI cards | loading, filled | S12, S26 |

## Inferred data model

```
Outlet / Property   id, name, address, phone, gstin, fssai_no, plan_name, plan_expiry,
                    whatsapp_number, check_in_time, check_out_time, night_audit_time,
                    currency (INR), settings (json)
                    evidence: S02 greeting, S05 plan/expiry, S06 WhatsApp pairing, S33 extension
                    confidence: high (POS) / medium (PMS extension)

StaffUser           id, outlet_id, username, password_hash, name, role
                    (owner | manager | cashier | captain | waiter | delivery_boy | kitchen | front_desk | housekeeping),
                    pin_code, is_active
                    evidence: S01 login, S03/S04 role-gating, S12 Waiter/Delivery Boy dropdowns
                    confidence: high

FloorArea           id, outlet_id, name (Dine In | RoofTop | First Floor | AC | Office Space | Room),
                    is_room_area (bool), sort_order
                    evidence: S08, S08b, S19 AREA tab
                    confidence: high

DiningTable         id, outlet_id, area_id, table_name, pax, description,
                    status (available | running | pending_tender | merged),
                    merged_parent_id, linked_room_id (nullable), is_active
                    evidence: S08, S08b, S10 merge modal, S19 TABLE tab
                    confidence: high

MenuHead (Category) id, outlet_id, menu_name, name, image_url, sort_order, is_active
                    evidence: S06 (54 categories), S12 left rail, S18, S19 MENU HEAD
                    confidence: high

MenuItem            id, outlet_id, menu_head_id, item_name, item_code (short_code), hsn_code,
                    price_pos, price_online, tax_type (inclusive | exclusive | no_tax),
                    item_type (veg | non_veg | egg | other), group_id, sub_group_id,
                    description, pos_image_url, web_image_url, is_popular,
                    ignore_selling_report, upload_image_at_billing, in_stock,
                    disabled_from (nullable), disabled_until (nullable), status
                    evidence: S12, S17d scheduled 86ing, S19 ITEM, S25 update-item
                    confidence: high

ItemVariation       id, menu_item_id, name (Half | Full | Regular), price_pos, price_online, is_default
                    evidence: S13 (White Pasta Half ₹99 / Full ₹159), S19 ITEM VARIATION
                    confidence: high

AddonGroup          id, outlet_id, name, min_select, max_select
AddonOption         id, addon_group_id, name, price, is_available
                    evidence: S17e Addon On/Off (Min/Max rules), S19 ADD-ON GROUP
                    confidence: high

TaxRule             id, outlet_id, name (GST@5 | GST@12 | GST@18 | GST@28 | CESS@12 | VAT@5 | UTGST@2.5),
                    components (json: [{name: SGST@2.5, rate: 2.5}, {name: CGST@2.5, rate: 2.5}]),
                    total_rate_pct, is_active
                    evidence: S15 tax checkboxes, S19b TAX tab, S22 SGST/CGST breakdowns
                    confidence: high

DiscountRule        id, outlet_id, code (T20 | B1G1), name, discount_type (pct | fixed),
                    value, channel (pos | online | all), scope (all | item | category), is_active
                    evidence: S19 DISCOUNT tab
                    confidence: high

Customer / Guest    id, outlet_id, mobile, name, email, address, gst_no,
                    birth_date, anniversary_date, gender,
                    id_proof_type, id_proof_number, vip_flag, preferences,
                    loyalty_points, is_blacklisted
                    evidence: S07 Birthday, S09 Add Customer modal, S11 loyalty points, S29 PMS extension
                    confidence: high (POS fields) / medium (PMS ID proof)

Order / Bill        id, outlet_id, bill_no, order_type (dine_in | self_service | delivery | online | room_service | advance),
                    table_id, room_id (nullable), room_posting (bool), folio_id (nullable),
                    customer_id, waiter_id, delivery_boy_id, pax, bill_comment,
                    status (running | pending_tender | complete | cancelled | complimentary),
                    sub_total, discount_amount, service_charge, delivery_charge, container_charge,
                    waiter_tip, tax_amount, tax_removed (bool), loyalty_redeemed_amount,
                    earned_points, total, paid_amount, credit_due, cash_return,
                    ebill_sent (bool), created_by, created_at, settled_at
                    evidence: S11 Tender, S12 POS, S17a Bill View, S22 Bill Listing
                    confidence: high

OrderItem           id, order_id, kot_id, menu_item_id (nullable for Open Item),
                    item_name, variation_name, addons (json), is_open_item,
                    qty, unit_price, tax_rates (json), tax_amount, line_total,
                    comment, is_nc (no-charge bool), status (draft | kot | cancelled)
                    evidence: S12 cart, S13 variation, S15 Open Item, S17b KOT items
                    confidence: high

KOT                 id, outlet_id, order_id, kot_no, order_type (dine_in | take_away | tp | delivery),
                    table_label, is_nc_kot (bool), status (running | pending_for_bill | complete | cancelled),
                    created_by, created_at
                    evidence: S12 NC KOT, S16 Recent Orders, S17b Kot View, S21 KOT Listing
                    confidence: high

Payment             id, outlet_id, order_id (nullable), folio_id (nullable),
                    method (cash | card | wallet | razorpay | upi | cod | online | room_posting),
                    amount, txn_number, paid_at, collected_by
                    evidence: S11 Tender 7-mode grid, S22 Update Payment Mode
                    confidence: high

AdvanceOrder        id, outlet_id, order_no, order_type, customer_id,
                    order_date, delivery_date, delivery_time,
                    advance_paid, net_amount, due_amount, status, created_by
                    evidence: S23 Recent Advance Orders
                    confidence: high

-- Hotel PMS Extension Entities (S26–S33) --

RoomType            id, outlet_id, name (Standard | Deluxe | Suite), base_rate,
                    max_adults, max_children, amenities (json), tax_rule_id
                    evidence: S30 PMS extension
                    confidence: medium

Room                id, outlet_id, room_type_id, room_no (101..105), floor,
                    housekeeping_status (clean | dirty | inspected | in_progress | ooo),
                    assigned_housekeeper_id, is_active
                    evidence: S08b (`Room 101`–`Room 105`), S22 (`Room No`), S30/S31 PMS extension
                    confidence: high (Room No link) / medium (PMS fields)

Reservation         id, outlet_id, booking_no, guest_id, room_type_id, room_id (nullable until assign),
                    check_in_date, check_out_date, adults, children, rate_per_night,
                    source (walk_in | direct | ota | corporate),
                    status (confirmed | checked_in | checked_out | cancelled | no_show),
                    advance_paid, special_requests, created_by, created_at
                    evidence: S27/S28 PMS extension
                    confidence: medium

Folio               id, outlet_id, reservation_id, guest_id, room_id, folio_no,
                    status (open | settled | void), total_charges, total_payments, balance_due,
                    gst_invoice_no, closed_at
                    evidence: S22 (`Room Posting` hook) + S32 PMS extension
                    confidence: medium

FolioLineItem       id, folio_id, date, category (room_tariff | pos_charge | service | tax | discount | payment),
                    linked_pos_order_id (nullable), description, amount, tax_amount,
                    sub_folio (primary | company_gst | personal), created_by, created_at
                    evidence: S22 (`Room Posting`) + S32 PMS extension
                    confidence: medium

HousekeepingTask    id, outlet_id, room_id, task_type (checkout_clean | stayover | deep_clean | maintenance),
                    status (pending | in_progress | clean | inspected),
                    assigned_to, priority, notes, updated_at
                    evidence: S31 PMS extension
                    confidence: medium
```

Relationships:
- `Outlet 1-n StaffUser, FloorArea, DiningTable, MenuHead, MenuItem, TaxRule, DiscountRule, Customer, Order, KOT, AdvanceOrder, RoomType, Room, Reservation, Folio`
- `FloorArea 1-n DiningTable`; `Room 1-1 DiningTable` (optional link for `Room` area cards)
- `MenuHead 1-n MenuItem`; `MenuItem 1-n ItemVariation`; `AddonGroup 1-n AddonOption`
- `Order 1-n OrderItem, KOT, Payment`; `KOT 1-n OrderItem`
- `RoomType 1-n Room, Reservation`; `Customer/Guest 1-n Order, Reservation, Folio`
- `Reservation 1-1 Folio`; `Folio 1-n FolioLineItem, Payment`; `Order 0-1 FolioLineItem` (via `room_posting = true`)
- `Room 1-n HousekeepingTask`

## Feature matrix

See `replica/features.csv`.
- **Original RestoGenie POS features scored:** Must: 26, Should: 12, Could: 4 (`42` counted), Skip: 4.
- **Hotel PMS Extension features (`original=no`, tracked separately by `parity.py`):** 14 (`must`/`should` across PMS Dashboard, Tape Chart, Reservations, Guests, Rooms, Housekeeping, Folios + POS Room Posting, Property Settings).

## Out of scope (cannot or should not be cloned)

- **Live Zomato / Swiggy integrator webhooks & merchant credentials** (`skip`): Requires official partner API agreements with Zomato/Swiggy; UI toggle & webhook adapter slot can be built, not their private partner network.
- **Third-party Interakt WhatsApp Business API account & live phone pairing** (`skip`): Users bring their own WhatsApp Business / Interakt API key in settings.
- **RestoGenie native Desktop Offline POS installer binary** (`skip`): Web PWA with IndexedDB offline queue covers offline resilience clean-room style without cloning a proprietary binary.
- **RestoGenie branding, logo, copy, and active subscription/billing portal** (`skip`): Clean-room rebuild — rebranded via `/replica-brand` before launch.

## Size

Screens: 33 total (`25` verified POS + `8` Hotel PMS extension), Flows: 13 (`9` POS + `4` PMS), Entities: 22.
Hard parts:
1. **Real-time multi-device state sync across POS, Kitchen KDS, Floor/Tables, and Housekeeping** (preventing duplicate KOTs, stale table status, or double-booked rooms under concurrent clicks).
2. **Unified Indian GST & Financial Ledger across POS + Hotel Folios** (inclusive vs exclusive POS GST/VAT/CESS, split CGST/SGST/UTGST, pre-tax discounts, loyalty redemption, multi-mode split Tender, plus Hotel tariff-slab GST and reversible POS-to-Room-Folio posting).
3. **Thermal 58mm/80mm KOT/Bill printing, keyboard-first POS speed (`F1`–`F9`, `F2` short-codes), and offline resilience** (handling flaky restaurant Wi-Fi with local queue + manual/auto sync).

Size: **M** (3–5 weeks) for core RestoGenie Web POS parity; **L** (8–12 weeks) for the full Combined Hotel PMS + Restaurant POS suite.
