import { getSupabaseServer } from "./supabase-server";

export type GlobalSearchGuestHit = {
  kind: "guest";
  id: string;
  full_name: string;
  email: string;
};

export type GlobalSearchRoomHit = {
  kind: "room";
  id: string;
  room_number: string;
  room_type: string;
  status: string;
};

export type GlobalSearchBookingHit = {
  kind: "booking";
  id: string;
  check_in_date: string;
  check_out_date: string;
  status: string;
  guest_name: string;
  room_number: string;
};

/**
 * D1 - DESCRIBE: Escapes `%`, `_`, and `\` for safe use inside PostgREST `ilike` patterns.
 * D2 - DECIDE: Prevents wildcard injection when staff paste symbols into the global search box.
 * D3 - DESIGN: Backslash-escapes SQL LIKE metacharacters; caller wraps with `%` as needed.
 */
function escapeIlikePattern(fragment: string): string {
  return fragment.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

/**
 * D1 - DESCRIBE: Runs parallel Supabase searches across guests, rooms, and bookings for a single trimmed keyword.
 * D2 - DECIDE: Front desk needs one place to jump to a person, room, or stay without opening three screens.
 * D3 - DESIGN: Caps each bucket; merges booking hits from direct column match plus FK lookups from guest/room id sets; dedupes by booking id.
 */
export async function runGlobalSearch(keyword: string): Promise<{
  guests: GlobalSearchGuestHit[];
  rooms: GlobalSearchRoomHit[];
  bookings: GlobalSearchBookingHit[];
}> {
  const q = keyword
    .trim()
    .replace(/,/g, " ")
    .slice(0, 120);
  if (q.length < 2) {
    return { guests: [], rooms: [], bookings: [] };
  }

  const pat = `%${escapeIlikePattern(q)}%`;
  const supabase = getSupabaseServer();

  const [guestRes, roomRes] = await Promise.all([
    supabase
      .from("guests")
      .select("id, full_name, email")
      .or(`full_name.ilike.${pat},email.ilike.${pat},national_id.ilike.${pat}`)
      .limit(8),
    supabase
      .from("rooms")
      .select("id, room_number, room_type, status")
      .or(`room_number.ilike.${pat},room_type.ilike.${pat},notes.ilike.${pat}`)
      .limit(8),
  ]);

  if (guestRes.error) {
    console.error("runGlobalSearch: guests query failed", guestRes.error);
    throw new Error("Guest search failed.");
  }
  if (roomRes.error) {
    console.error("runGlobalSearch: rooms query failed", roomRes.error);
    throw new Error("Room search failed.");
  }

  const guestRows = guestRes.data ?? [];
  const roomRows = roomRes.data ?? [];
  const guestIds = guestRows.map((g) => g.id);
  const roomIds = roomRows.map((r) => r.id);

  const bookingSelect =
    "id, check_in_date, check_out_date, status, guest_id, room_id, special_requests, guests(full_name), rooms(room_number)";

  const bookingPromises = [
    supabase
      .from("bookings")
      .select(bookingSelect)
      .or(`status.ilike.${pat},special_requests.ilike.${pat}`)
      .limit(8),
  ];
  if (guestIds.length > 0) {
    bookingPromises.push(
      supabase.from("bookings").select(bookingSelect).in("guest_id", guestIds).limit(8),
    );
  }
  if (roomIds.length > 0) {
    bookingPromises.push(
      supabase.from("bookings").select(bookingSelect).in("room_id", roomIds).limit(8),
    );
  }

  const bookingResults = await Promise.all(bookingPromises);
  for (const br of bookingResults) {
    if (br.error) {
      console.error("runGlobalSearch: bookings query failed", br.error);
      throw new Error("Booking search failed.");
    }
  }

  const seen = new Set<string>();
  const bookings: GlobalSearchBookingHit[] = [];

  type RawBooking = {
    id: string;
    check_in_date: string;
    check_out_date: string;
    status: string;
    guests: { full_name: string } | { full_name: string }[] | null;
    rooms: { room_number: string } | { room_number: string }[] | null;
  };

  /**
   * D1 - DESCRIBE: Dedupes booking ids and maps embedded guest/room shapes into a flat `GlobalSearchBookingHit`.
   * D2 - DECIDE: Search results must show guest + room text even when PostgREST returns array embeds.
   * D3 - DESIGN: Mutates outer `bookings` and `seen`; skips when `row.id` already merged from another sub-query.
   */
  function pushBooking(row: RawBooking) {
    if (seen.has(row.id)) return;
    seen.add(row.id);
    const g = row.guests;
    let guestName = "Guest";
    if (Array.isArray(g) && g[0]) guestName = String(g[0].full_name);
    else if (g && typeof g === "object" && !Array.isArray(g) && "full_name" in g) {
      guestName = String((g as { full_name: string }).full_name);
    }
    const r = row.rooms;
    let roomNum = "?";
    if (Array.isArray(r) && r[0]) roomNum = String((r[0] as { room_number: string }).room_number);
    else if (r && typeof r === "object" && !Array.isArray(r) && "room_number" in r) {
      roomNum = String((r as { room_number: string }).room_number);
    }
    bookings.push({
      kind: "booking",
      id: row.id,
      check_in_date: row.check_in_date,
      check_out_date: row.check_out_date,
      status: row.status,
      guest_name: guestName,
      room_number: roomNum,
    });
  }

  for (const br of bookingResults) {
    for (const row of (br.data ?? []) as RawBooking[]) {
      pushBooking(row);
      if (bookings.length >= 12) break;
    }
    if (bookings.length >= 12) break;
  }

  const guests: GlobalSearchGuestHit[] = guestRows.map((g) => ({
    kind: "guest" as const,
    id: g.id,
    full_name: g.full_name,
    email: g.email,
  }));

  const rooms: GlobalSearchRoomHit[] = roomRows.map((r) => ({
    kind: "room" as const,
    id: r.id,
    room_number: r.room_number,
    room_type: r.room_type,
    status: r.status,
  }));

  return { guests, rooms, bookings: bookings.slice(0, 12) };
}
