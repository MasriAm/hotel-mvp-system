-- Demo seed: English-name guests + checked-in bookings so Room Status & floor plan show occupant labels (e.g. "Mr Masri").
-- Run in Supabase SQL Editor after `rooms` exist. Adjust `room_number` values (101, 102) if your inventory uses different labels.

BEGIN;

-- 1) Guests (UPSERT by unique email)
INSERT INTO public.guests (full_name, email, phone, national_id)
VALUES
  ('Mr Ahmed Al-Masri', 'demo.masri@grand-oryx.local', '+971500000001', '784-1990-0001'),
  ('Mrs Sarah Williams', 'demo.williams@grand-oryx.local', '+971500000002', '784-1990-0002'),
  ('Mr James Porter', 'demo.porter@grand-oryx.local', '+971500000003', '784-1990-0003')
ON CONFLICT (email) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  phone = EXCLUDED.phone,
  national_id = EXCLUDED.national_id,
  updated_at = now();

-- VIP demo guest (Mr Ahmed Al-Masri): appears first in Today's Arrivals when scheduled, and triggers booking-form VIP alert.
UPDATE public.guests
SET is_vip = true
WHERE email = 'demo.masri@grand-oryx.local';

-- 2) Remove previous demo bookings for these guests (safe re-run)
DELETE FROM public.bookings b
USING public.guests g
WHERE b.guest_id = g.id
  AND g.email LIKE '%@grand-oryx.local';

-- 3) Checked-in stays (requires rooms 101, 102, 103 — change to match your schema)
INSERT INTO public.bookings (room_id, guest_id, check_in_date, check_out_date, status, total_amount)
SELECT r.id, g.id, CURRENT_DATE, CURRENT_DATE + 3, 'checked_in', 3800
FROM public.guests g
JOIN public.rooms r ON r.room_number = '101'
WHERE g.email = 'demo.masri@grand-oryx.local';

INSERT INTO public.bookings (room_id, guest_id, check_in_date, check_out_date, status, total_amount)
SELECT r.id, g.id, CURRENT_DATE, CURRENT_DATE + 2, 'checked_in', 2500
FROM public.guests g
JOIN public.rooms r ON r.room_number = '102'
WHERE g.email = 'demo.williams@grand-oryx.local';

INSERT INTO public.bookings (room_id, guest_id, check_in_date, check_out_date, status, total_amount)
SELECT r.id, g.id, CURRENT_DATE, CURRENT_DATE + 4, 'checked_in', 4200
FROM public.guests g
JOIN public.rooms r ON r.room_number = '103'
WHERE g.email = 'demo.porter@grand-oryx.local';

-- 4) Align room rows with active stays (occupied)
UPDATE public.rooms r
SET status = 'occupied', updated_at = now()
FROM public.bookings b
JOIN public.guests g ON g.id = b.guest_id
WHERE b.room_id = r.id
  AND b.status = 'checked_in'
  AND g.email LIKE '%@grand-oryx.local';

-- Today's Arrivals (VIP first): confirmed check-in today for Mr Ahmed Al-Masri (sorts to top with VIP flag).
-- Requires a room numbered 104 in `public.rooms` (add one or change the room_number below).
INSERT INTO public.bookings (room_id, guest_id, check_in_date, check_out_date, status, total_amount)
SELECT r.id, g.id, CURRENT_DATE, CURRENT_DATE + 3, 'confirmed', 2200
FROM public.guests g
JOIN public.rooms r ON r.room_number = '104'
WHERE g.email = 'demo.masri@grand-oryx.local';

COMMIT;

-- Verify:
-- SELECT room_number, status FROM public.rooms WHERE room_number IN ('101','102','103');
-- SELECT g.full_name, b.status FROM public.bookings b JOIN public.guests g ON g.id = b.guest_id WHERE g.email LIKE '%@grand-oryx.local';
