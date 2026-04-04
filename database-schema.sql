-- Hotel Management MVP — mirrors live Supabase (source of truth for local tooling).
-- Run in Supabase SQL Editor when bootstrapping a new environment.

-- ---------------------------------------------------------------------------
-- app_users: staff login (username + plain password for MVP)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.app_users (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  username character varying NOT NULL UNIQUE,
  password character varying NOT NULL,
  role character varying DEFAULT 'staff'::character varying,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT app_users_pkey PRIMARY KEY (id)
);

-- ---------------------------------------------------------------------------
-- guests
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.guests (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  email text NOT NULL UNIQUE,
  phone text,
  id_document text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  national_id character varying,
  CONSTRAINT guests_pkey PRIMARY KEY (id)
);

-- ---------------------------------------------------------------------------
-- rooms
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.rooms (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  room_number text NOT NULL UNIQUE,
  room_type text NOT NULL DEFAULT 'standard'::text,
  floor integer,
  status text NOT NULL DEFAULT 'available'::text
    CHECK (status = ANY (ARRAY['available'::text, 'occupied'::text, 'maintenance'::text, 'cleaning'::text])),
  nightly_rate numeric NOT NULL CHECK (nightly_rate >= 0::numeric),
  max_occupancy integer NOT NULL DEFAULT 2 CHECK (max_occupancy > 0),
  notes text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT rooms_pkey PRIMARY KEY (id)
);

-- ---------------------------------------------------------------------------
-- bookings
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.bookings (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL,
  guest_id uuid NOT NULL,
  check_in_date date NOT NULL,
  check_out_date date NOT NULL,
  status text NOT NULL DEFAULT 'pending'::text
    CHECK (status = ANY (ARRAY['pending'::text, 'confirmed'::text, 'checked_in'::text, 'checked_out'::text, 'cancelled'::text])),
  total_amount numeric CHECK (total_amount IS NULL OR total_amount >= 0::numeric),
  special_requests text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT bookings_pkey PRIMARY KEY (id),
  CONSTRAINT bookings_room_id_fkey FOREIGN KEY (room_id) REFERENCES public.rooms (id),
  CONSTRAINT bookings_guest_id_fkey FOREIGN KEY (guest_id) REFERENCES public.guests (id)
);

-- ---------------------------------------------------------------------------
-- invoices (grand_total, no tax_rate column)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.invoices (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  booking_id uuid,
  subtotal numeric NOT NULL,
  tax_amount numeric NOT NULL,
  grand_total numeric NOT NULL,
  payment_status character varying DEFAULT 'Pending'::character varying,
  issued_at timestamp with time zone DEFAULT now(),
  CONSTRAINT invoices_pkey PRIMARY KEY (id),
  CONSTRAINT invoices_booking_id_fkey FOREIGN KEY (booking_id) REFERENCES public.bookings (id)
);

-- ---------------------------------------------------------------------------
-- maintenance_logs (reason, dates, status — not description)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.maintenance_logs (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  room_id uuid,
  reason text NOT NULL,
  start_date date NOT NULL,
  end_date date,
  status character varying DEFAULT 'in_progress'::character varying,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT maintenance_logs_pkey PRIMARY KEY (id),
  CONSTRAINT maintenance_logs_room_id_fkey FOREIGN KEY (room_id) REFERENCES public.rooms (id)
);

-- Example staff user (MVP plain password — not production-safe):
-- INSERT INTO public.app_users (username, password, role)
-- VALUES ('frontdesk', 'your-plain-password', 'admin');
