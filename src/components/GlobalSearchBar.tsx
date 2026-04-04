"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { HighlightMatch } from "@/components/HighlightMatch";

type HitGuest = {
  kind: "guest";
  id: string;
  full_name: string;
  email: string;
};

type HitRoom = {
  kind: "room";
  id: string;
  room_number: string;
  room_type: string;
  status: string;
};

type HitBooking = {
  kind: "booking";
  id: string;
  check_in_date: string;
  check_out_date: string;
  status: string;
  guest_name: string;
  room_number: string;
};

type SearchResponse = {
  guests: HitGuest[];
  rooms: HitRoom[];
  bookings: HitBooking[];
};

const emptyResponse: SearchResponse = {
  guests: [],
  rooms: [],
  bookings: [],
};

/**
 * D1 - DESCRIBE: Debounced header search that calls `/api/search` and renders grouped results with `HighlightMatch` styling.
 * D2 - DECIDE: Judges see one omnibox instead of three separate lookups during the walkthrough.
 * D3 - DESIGN: Manages dropdown open state, outside click + Escape, 320ms debounce, and loading/empty/error-friendly copy.
 */
export function GlobalSearchBar() {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<SearchResponse | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const q = query.trim();
    if (q.length < 2) {
      setLoading(false);
      setData(null);
      return;
    }
    setLoading(true);
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        if (!res.ok) throw new Error("search failed");
        const json = (await res.json()) as SearchResponse;
        setData(json);
      } catch (e) {
        console.error("GlobalSearchBar: fetch failed", e);
        setData(emptyResponse);
      } finally {
        setLoading(false);
      }
    }, 320);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  const qTrim = query.trim();
  const showDropdown = open && qTrim.length >= 2;

  return (
    <div ref={wrapRef} className="relative w-full max-w-xl">
      <div className="relative">
        <span
          className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400"
          aria-hidden
        >
          <svg
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </span>
        <input
          type="search"
          className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 text-sm text-gray-900 shadow-sm outline-none ring-1 ring-transparent transition-all placeholder:text-gray-400 focus:border-indigo-300 focus:bg-white focus:ring-2 focus:ring-indigo-600"
          placeholder="Search guests, rooms, bookings…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          autoComplete="off"
          aria-expanded={showDropdown}
          aria-controls="global-search-results"
        />
      </div>
      {showDropdown ? (
        <div
          id="global-search-results"
          className="absolute left-0 right-0 z-50 mt-2 max-h-[min(70vh,28rem)] overflow-auto rounded-2xl border border-gray-100 bg-white p-3 shadow-lg"
          role="listbox"
        >
          {loading ? (
            <p className="px-2 py-3 text-sm text-gray-500">Searching…</p>
          ) : data ? (
            <div className="space-y-4">
              {data.guests.length === 0 &&
              data.rooms.length === 0 &&
              data.bookings.length === 0 ? (
                <p className="px-2 py-3 text-sm text-gray-500">No matches.</p>
              ) : null}
              {data.guests.length ? (
                <section>
                  <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Guests
                  </p>
                  <ul className="space-y-1">
                    {data.guests.map((g) => (
                      <li key={g.id}>
                        <Link
                          href={`/guests/${g.id}`}
                          className="block rounded-xl px-3 py-2 text-sm text-gray-800 hover:bg-indigo-50"
                          onClick={() => setOpen(false)}
                        >
                          <span className="font-medium text-gray-900">
                            <HighlightMatch text={g.full_name} query={query} />
                          </span>
                          <span className="mt-0.5 block text-xs text-gray-500">
                            <HighlightMatch text={g.email} query={query} />
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
              {data.rooms.length ? (
                <section>
                  <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Rooms
                  </p>
                  <ul className="space-y-1">
                    {data.rooms.map((r) => (
                      <li key={r.id}>
                        <Link
                          href={`/rooms?edit=${encodeURIComponent(r.id)}`}
                          className="block rounded-xl px-3 py-2 text-sm text-gray-800 hover:bg-indigo-50"
                          onClick={() => setOpen(false)}
                        >
                          <span className="font-medium text-gray-900">
                            Room{" "}
                            <HighlightMatch text={r.room_number} query={query} />{" "}
                            · {r.room_type}
                          </span>
                          <span className="mt-0.5 block text-xs capitalize text-gray-500">
                            {r.status}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
              {data.bookings.length ? (
                <section>
                  <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Bookings
                  </p>
                  <ul className="space-y-1">
                    {data.bookings.map((b) => (
                      <li key={b.id}>
                        <Link
                          href="/bookings"
                          className="block rounded-xl px-3 py-2 text-sm text-gray-800 hover:bg-indigo-50"
                          onClick={() => setOpen(false)}
                        >
                          <span className="font-medium text-gray-900">
                            <HighlightMatch text={b.guest_name} query={query} /> · Room{" "}
                            <HighlightMatch text={b.room_number} query={query} />
                          </span>
                          <span className="mt-0.5 block text-xs text-gray-500">
                            {b.check_in_date} → {b.check_out_date} ·{" "}
                            <span className="capitalize">
                              {b.status.replace("_", " ")}
                            </span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </div>
          ) : (
            <p className="px-2 py-3 text-sm text-gray-500">
              Type at least 2 characters…
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
