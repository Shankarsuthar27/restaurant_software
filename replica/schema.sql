-- HospitFlow: Combined Restaurant POS + Hotel PMS PostgreSQL Schema
-- All money values stored in integer paise (100 = INR 1.00).
-- All timestamps stored in UTC (timestamptz).

create extension if not exists pgcrypto;
create extension if not exists btree_gist;

-- 1. Outlets / Properties
create table outlets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null default '',
  phone text not null default '',
  gstin text not null default '',
  fssai_no text not null default '',
  currency text not null default 'INR',
  timezone text not null default 'Asia/Kolkata',
  check_in_time time not null default '14:00',
  check_out_time time not null default '11:00',
  night_audit_time time not null default '02:00',
  auto_post_room_service boolean not null default true,
  invoice_prefix text not null default 'INV',
  settings jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Staff Users
create table staff_users (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references outlets(id) on delete cascade,
  username text not null,
  password_hash text not null,
  full_name text not null,
  role text not null check (role in (
    'owner', 'manager', 'front_desk', 'cashier', 'captain', 'waiter', 'delivery_boy', 'kitchen', 'housekeeping'
  )),
  pin_code text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (outlet_id, username)
);
create index idx_staff_outlet on staff_users (outlet_id, role);

-- 3. Floor Areas
create table floor_areas (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references outlets(id) on delete cascade,
  name text not null,
  is_room_area boolean not null default false,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_floor_areas_outlet on floor_areas (outlet_id, sort_order);

-- 4. Room Types (Hotel PMS)
create table room_types (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references outlets(id) on delete cascade,
  name text not null,
  code text not null,
  base_rate_paise bigint not null check (base_rate_paise >= 0),
  weekend_rate_paise bigint not null check (weekend_rate_paise >= 0),
  max_adults int not null default 2 check (max_adults > 0),
  max_children int not null default 1 check (max_children >= 0),
  amenities jsonb not null default '[]',
  gst_rate_pct numeric(5,2) not null default 12.00,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_room_types_outlet on room_types (outlet_id);

-- 5. Physical Hotel Rooms
create table rooms (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references outlets(id) on delete cascade,
  room_type_id uuid not null references room_types(id) on delete restrict,
  room_no text not null,
  floor_label text not null default '1st Floor',
  housekeeping_status text not null default 'clean' check (housekeeping_status in (
    'clean', 'dirty', 'inspected', 'in_progress', 'ooo'
  )),
  assigned_housekeeper_id uuid references staff_users(id) on delete set null,
  ooo_reason text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (outlet_id, room_no)
);
create index idx_rooms_outlet_hk on rooms (outlet_id, housekeeping_status);

-- 6. Dining Tables (links optionally to a Hotel Room for Room Service tab)
create table dining_tables (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references outlets(id) on delete cascade,
  area_id uuid not null references floor_areas(id) on delete cascade,
  table_name text not null,
  pax int not null default 4 check (pax > 0),
  description text not null default '',
  status text not null default 'available' check (status in (
    'available', 'running', 'pending_tender', 'merged'
  )),
  merged_parent_id uuid references dining_tables(id) on delete set null,
  linked_room_id uuid references rooms(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_tables_area on dining_tables (outlet_id, area_id, status);

-- 7. Menu Categories (Menu Heads)
create table menu_heads (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references outlets(id) on delete cascade,
  name text not null,
  image_url text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_menu_heads_outlet on menu_heads (outlet_id, sort_order);

-- 8. Tax Rules (CGST/SGST/UTGST/VAT/CESS)
create table tax_rules (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references outlets(id) on delete cascade,
  name text not null,
  total_rate_pct numeric(5,2) not null check (total_rate_pct >= 0),
  components jsonb not null default '[]',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_tax_rules_outlet on tax_rules (outlet_id);

-- 9. Menu Items
create table menu_items (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references outlets(id) on delete cascade,
  menu_head_id uuid not null references menu_heads(id) on delete restrict,
  tax_rule_id uuid references tax_rules(id) on delete set null,
  item_name text not null,
  item_code text not null,
  hsn_code text not null default '',
  price_pos_paise bigint not null check (price_pos_paise >= 0),
  price_online_paise bigint not null check (price_online_paise >= 0),
  tax_type text not null default 'exclusive' check (tax_type in ('inclusive', 'exclusive', 'no_tax')),
  item_type text not null default 'veg' check (item_type in ('veg', 'non_veg', 'egg', 'other')),
  description text not null default '',
  is_popular boolean not null default false,
  ignore_selling_report boolean not null default false,
  in_stock boolean not null default true,
  disabled_from timestamptz,
  disabled_until timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (outlet_id, item_code)
);
create index idx_menu_items_head on menu_items (outlet_id, menu_head_id, is_active);

-- 10. Item Variations (Half / Full / Large)
create table item_variations (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid not null references menu_items(id) on delete cascade,
  name text not null,
  price_pos_paise bigint not null check (price_pos_paise >= 0),
  price_online_paise bigint not null check (price_online_paise >= 0),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_variations_item on item_variations (menu_item_id);

-- 11. Add-on Groups & Options
create table addon_groups (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references outlets(id) on delete cascade,
  name text not null,
  min_select int not null default 0,
  max_select int not null default 3,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table addon_options (
  id uuid primary key default gen_random_uuid(),
  addon_group_id uuid not null references addon_groups(id) on delete cascade,
  name text not null,
  price_paise bigint not null default 0 check (price_paise >= 0),
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_addon_options_group on addon_options (addon_group_id);

-- 12. Discount Rules
create table discount_rules (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references outlets(id) on delete cascade,
  code text not null,
  name text not null,
  discount_type text not null check (discount_type in ('pct', 'fixed')),
  value numeric(10,2) not null check (value >= 0),
  channel text not null default 'all' check (channel in ('pos', 'online', 'all')),
  scope text not null default 'all' check (scope in ('all', 'item', 'category')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_discounts_outlet on discount_rules (outlet_id, is_active);

-- 13. Unified Customers & Hotel Guests
create table customers (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references outlets(id) on delete cascade,
  mobile text not null,
  name text not null,
  email text not null default '',
  address text not null default '',
  gst_no text not null default '',
  birth_date date,
  anniversary_date date,
  gender text check (gender in ('male', 'female', 'other')),
  id_proof_type text check (id_proof_type in ('aadhaar', 'passport', 'driving_license', 'voter_id')),
  id_proof_number text not null default '',
  vip_flag boolean not null default false,
  is_blacklisted boolean not null default false,
  preferences text not null default '',
  loyalty_points int not null default 0 check (loyalty_points >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (outlet_id, mobile)
);
create index idx_customers_outlet_mobile on customers (outlet_id, mobile);
create index idx_customers_bday on customers (outlet_id, birth_date);

-- 14. Hotel Reservations (with double-booking exclusion constraint)
create table reservations (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references outlets(id) on delete cascade,
  booking_no text not null,
  guest_id uuid not null references customers(id) on delete restrict,
  room_type_id uuid not null references room_types(id) on delete restrict,
  room_id uuid references rooms(id) on delete restrict,
  check_in_date date not null,
  check_out_date date not null,
  adults int not null default 2 check (adults > 0),
  children int not null default 0 check (children >= 0),
  rate_per_night_paise bigint not null check (rate_per_night_paise >= 0),
  source text not null default 'direct' check (source in ('walk_in', 'direct', 'ota', 'corporate')),
  status text not null default 'confirmed' check (status in (
    'confirmed', 'checked_in', 'checked_out', 'cancelled', 'no_show'
  )),
  advance_paid_paise bigint not null default 0 check (advance_paid_paise >= 0),
  special_requests text not null default '',
  created_by uuid references staff_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (outlet_id, booking_no),
  constraint valid_stay_dates check (check_out_date > check_in_date),
  constraint no_overlapping_room_booking exclude using gist (
    room_id with =,
    daterange(check_in_date, check_out_date, '[)') with &&
  ) where (room_id is not null and status in ('confirmed', 'checked_in'))
);
create index idx_reservations_dates on reservations (outlet_id, check_in_date, check_out_date, status);
create index idx_reservations_guest on reservations (guest_id);

-- 15. Guest Folios (Hotel Billing)
create table folios (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references outlets(id) on delete cascade,
  reservation_id uuid not null references reservations(id) on delete restrict,
  guest_id uuid not null references customers(id) on delete restrict,
  room_id uuid references rooms(id) on delete set null,
  folio_no text not null,
  gst_invoice_no text,
  status text not null default 'open' check (status in ('open', 'settled', 'void')),
  total_charges_paise bigint not null default 0,
  total_payments_paise bigint not null default 0,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (outlet_id, folio_no)
);
create index idx_folios_res on folios (reservation_id);
create index idx_folios_outlet_status on folios (outlet_id, status);

-- 16. POS Orders / Bills
create table orders (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references outlets(id) on delete cascade,
  bill_no text,
  order_type text not null check (order_type in (
    'dine_in', 'self_service', 'delivery', 'online', 'room_service', 'advance'
  )),
  table_id uuid references dining_tables(id) on delete set null,
  room_id uuid references rooms(id) on delete set null,
  room_posting boolean not null default false,
  folio_id uuid references folios(id) on delete set null,
  customer_id uuid references customers(id) on delete set null,
  waiter_id uuid references staff_users(id) on delete set null,
  delivery_boy_id uuid references staff_users(id) on delete set null,
  pax int not null default 1 check (pax > 0),
  bill_comment text not null default '',
  status text not null default 'running' check (status in (
    'running', 'pending_tender', 'complete', 'cancelled', 'complimentary'
  )),
  sub_total_paise bigint not null default 0,
  discount_paise bigint not null default 0,
  service_charge_paise bigint not null default 0,
  delivery_charge_paise bigint not null default 0,
  container_charge_paise bigint not null default 0,
  waiter_tip_paise bigint not null default 0,
  tax_paise bigint not null default 0,
  tax_removed boolean not null default false,
  loyalty_redeemed_paise bigint not null default 0,
  earned_points int not null default 0,
  total_paise bigint not null default 0,
  paid_paise bigint not null default 0,
  credit_due_paise bigint not null default 0,
  cash_return_paise bigint not null default 0,
  ebill_sent boolean not null default false,
  created_by uuid references staff_users(id) on delete set null,
  settled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (outlet_id, bill_no)
);
create index idx_orders_outlet_status on orders (outlet_id, status, created_at desc);
create index idx_orders_room on orders (room_id) where room_posting = true;

-- 17. Kitchen Order Tickets (KOTs)
create table kots (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references outlets(id) on delete cascade,
  order_id uuid not null references orders(id) on delete cascade,
  kot_no text not null,
  order_type text not null check (order_type in ('dine_in', 'take_away', 'delivery', 'room_service', 'tp')),
  table_label text not null default '',
  is_nc_kot boolean not null default false,
  status text not null default 'running' check (status in (
    'running', 'preparing', 'ready', 'pending_for_bill', 'complete', 'cancelled'
  )),
  cancel_reason text,
  created_by uuid references staff_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (outlet_id, kot_no)
);
create index idx_kots_outlet_status on kots (outlet_id, status, created_at desc);

-- 18. Order Items
create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  kot_id uuid references kots(id) on delete set null,
  menu_item_id uuid references menu_items(id) on delete set null,
  item_name text not null,
  variation_name text,
  addons jsonb not null default '[]',
  is_open_item boolean not null default false,
  qty int not null check (qty > 0),
  unit_price_paise bigint not null check (unit_price_paise >= 0),
  tax_rate_pct numeric(5,2) not null default 5.00,
  tax_paise bigint not null default 0,
  line_total_paise bigint not null default 0,
  comment text not null default '',
  is_nc boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'kot', 'cancelled')),
  created_at timestamptz not null default now()
);
create index idx_order_items_order on order_items (order_id);
create index idx_order_items_kot on order_items (kot_id);

-- 19. Folio Line Items (Room Tariffs + POS Room Postings + Extras + Payments)
create table folio_line_items (
  id uuid primary key default gen_random_uuid(),
  folio_id uuid not null references folios(id) on delete cascade,
  business_date date not null,
  category text not null check (category in (
    'room_tariff', 'pos_charge', 'service', 'tax', 'discount', 'payment', 'reversal'
  )),
  linked_pos_order_id uuid references orders(id) on delete set null,
  description text not null,
  amount_paise bigint not null,
  tax_paise bigint not null default 0,
  sub_folio text not null default 'primary' check (sub_folio in ('primary', 'company_gst', 'personal')),
  created_by uuid references staff_users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index idx_folio_items_folio on folio_line_items (folio_id, business_date);

-- 20. Payments (Split-mode for POS Bills and Hotel Folios)
create table payments (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references outlets(id) on delete cascade,
  order_id uuid references orders(id) on delete cascade,
  folio_id uuid references folios(id) on delete cascade,
  method text not null check (method in (
    'cash', 'card', 'wallet', 'razorpay', 'upi', 'cod', 'online', 'room_posting', 'bank_transfer'
  )),
  amount_paise bigint not null check (amount_paise > 0),
  txn_number text not null default '',
  collected_by uuid references staff_users(id) on delete set null,
  paid_at timestamptz not null default now(),
  constraint payment_has_target check (order_id is not null or folio_id is not null)
);
create index idx_payments_order on payments (order_id);
create index idx_payments_folio on payments (folio_id);

-- 21. Advance Orders (Catering / Pre-orders)
create table advance_orders (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references outlets(id) on delete cascade,
  order_no text not null,
  order_type text not null check (order_type in ('dine_in', 'take_away', 'delivery', 'catering')),
  customer_id uuid references customers(id) on delete set null,
  order_date date not null default current_date,
  delivery_date date not null,
  delivery_time time not null,
  advance_paid_paise bigint not null default 0,
  net_amount_paise bigint not null default 0,
  status text not null default 'scheduled' check (status in ('scheduled', 'preparing', 'completed', 'cancelled')),
  notes text not null default '',
  created_by uuid references staff_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (outlet_id, order_no)
);

-- 22. Housekeeping Tasks & Audit Logs
create table housekeeping_tasks (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references outlets(id) on delete cascade,
  room_id uuid not null references rooms(id) on delete cascade,
  task_type text not null check (task_type in ('checkout_clean', 'stayover', 'deep_clean', 'maintenance')),
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'clean', 'inspected')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'urgent')),
  assigned_to uuid references staff_users(id) on delete set null,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_hk_tasks_outlet on housekeeping_tasks (outlet_id, status);

create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references outlets(id) on delete cascade,
  user_id uuid references staff_users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid not null,
  reason text not null default '',
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index idx_audit_outlet_created on audit_logs (outlet_id, created_at desc);

-- Example RLS policy pattern (applied to all outlet-scoped tables in Supabase)
alter table orders enable row level security;
create policy outlet_isolation_orders on orders
  using (outlet_id = (auth.jwt() ->> 'outlet_id')::uuid);

