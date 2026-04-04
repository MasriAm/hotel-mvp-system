"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { HighlightMatch } from "@/components/HighlightMatch";
import { MaterialIcon } from "@/components/MaterialIcon";
import {
  withStaffCurrencyQuery,
  type StaffCurrency,
} from "@/lib/currency-utils";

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
export function GlobalSearchBar({
  currency,
}: {
  currency: StaffCurrency;
}) {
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
          className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-cyan-500"
          aria-hidden
        >
          <MaterialIcon name="search" className="!text-[22px]" />
        </span>
        <input
          type="search"
          className="w-full rounded-xl border border-gray-100 bg-white/90 py-2.5 pl-11 pr-4 text-sm text-gray-900 shadow-[0_4px_20px_rgb(0,0,0,0.04)] outline-none ring-1 ring-gray-900/5 backdrop-blur-md transition-all duration-200 placeholder:text-gray-400 focus:border-cyan-200 focus:bg-white focus:ring-2 focus:ring-cyan-600/30"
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
          className="absolute left-0 right-0 z-50 mt-2 max-h-[min(70vh,28rem)] overflow-auto rounded-2xl border border-gray-100 bg-white/95 p-3 ring-1 ring-gray-900/5 shadow-[0_12px_40px_rgb(0,0,0,0.08)] backdrop-blur-md transition-all duration-200"
          role="listbox"
        >
          {loading ? (
            <div className="flex items-center gap-3 px-2 py-4 text-sm text-gray-500">
              <span
                className="h-4 w-4 shrink-0 animate-pulse rounded-full bg-gray-200"
                aria-hidden
              />
              Searching…
            </div>
          ) : data ? (
            <div className="space-y-4">
              {data.guests.length === 0 &&
              data.rooms.length === 0 &&
              data.bookings.length === 0 ? (
                <div className="flex flex-col items-center gap-2 px-2 py-8 text-center">
                  <div className="rounded-2xl bg-gray-50 p-3 text-gray-300 ring-1 ring-gray-900/5">
                    <svg
                      className="h-8 w-8"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                      />
                    </svg>
                  </div>
                  <p className="text-sm font-medium text-gray-700">No matches</p>
                  <p className="text-xs text-gray-500">Try another keyword.</p>
                </div>
              ) : null}
              {data.guests.length ? (
                <section>
                  <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
                    Guests
                  </p>
                  <ul className="space-y-1">
                    {data.guests.map((g) => (
                      <li key={g.id}>
                        <Link
                          href={withStaffCurrencyQuery(`/guests/${g.id}`, currency)}
                          className="block rounded-xl px-3 py-2 text-sm text-gray-800 transition-all duration-200 hover:bg-cyan-50 active:scale-[0.99]"
                          onClick={() => setOpen(false)}
                        >
                          <span className="text-english-name font-medium text-gray-900">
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
                  <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
                    Rooms
                  </p>
                  <ul className="space-y-1">
                    {data.rooms.map((r) => (
                      <li key={r.id}>
                        <Link
                          href={withStaffCurrencyQuery(
                            `/rooms?edit=${encodeURIComponent(r.id)}`,
                            currency,
                          )}
                          className="block rounded-xl px-3 py-2 text-sm text-gray-800 transition-all duration-200 hover:bg-cyan-50 active:scale-[0.99]"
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
                  <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
                    Bookings
                  </p>
                  <ul className="space-y-1">
                    {data.bookings.map((b) => (
                      <li key={b.id}>
                        <Link
                          href={withStaffCurrencyQuery("/bookings", currency)}
                          className="block rounded-xl px-3 py-2 text-sm text-gray-800 transition-all duration-200 hover:bg-cyan-50 active:scale-[0.99]"
                          onClick={() => setOpen(false)}
                        >
                          <span className="text-english-name font-medium text-gray-900">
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
