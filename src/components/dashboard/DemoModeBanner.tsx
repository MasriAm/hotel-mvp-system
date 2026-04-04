"use client";

import { useCallback, useEffect, useState } from "react";
import { MaterialIcon } from "@/components/MaterialIcon";

const STORAGE_KEY = "grand-oryx-demo-banner-dismissed";

/**
 * D1 - DESCRIBE: Dismissible demo onboarding strip for staff shell (localStorage persistence).
 * D2 - DECIDE: Hidden after dismiss until cleared; avoids layout shift by rendering null when dismissed.
 * D3 - DESIGN: Cyan wash per spec; Poppins via root; Material Rounded dismiss control.
 */
export function DemoModeBanner() {
  /** Show immediately on client; hide only if user previously dismissed. */
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) === "1") {
        setVisible(false);
      }
    } catch {
      /* keep visible */
    }
  }, []);

  const dismiss = useCallback(() => {
    try {
      localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      /* ignore */
    }
    setVisible(false);
  }, []);

  if (!visible) return null;

  return (
    <div
      role="status"
      className="flex w-full items-center justify-between border-b border-cyan-100 bg-cyan-50 px-4 py-2 text-sm text-cyan-800"
    >
      <p className="pr-4 leading-snug">
        <span className="font-semibold">Demo Mode:</span> 180 Rooms, 12 Floors, 30+ Registered Guests.
      </p>
      <button
        type="button"
        onClick={dismiss}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-cyan-200/80 bg-white/70 px-3 py-1 text-xs font-semibold text-cyan-900 shadow-sm backdrop-blur-sm transition hover:bg-white"
      >
        <MaterialIcon name="close" className="!text-base text-cyan-700" />
        Dismiss
      </button>
    </div>
  );
}
