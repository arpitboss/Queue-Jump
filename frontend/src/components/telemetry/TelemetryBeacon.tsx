"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { API_URL } from "@/lib/api";

export function TelemetryBeacon() {
  const pathname = usePathname();
  const lastRecordedRef = useRef<string | null>(null);

  // 1. Record route access and referrer attribution once per distinct route transition
  useEffect(() => {
    if (typeof window === "undefined" || !pathname) return;
    if (lastRecordedRef.current === pathname) return;
    lastRecordedRef.current = pathname;

    try {
      fetch(`${API_URL}/api/v1/telemetry/visit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: pathname,
          referrer: document.referrer || "Direct",
        }),
      }).catch(() => {});
    } catch {}
  }, [pathname]);

  // 2. Periodic health heartbeat
  useEffect(() => {
    if (typeof window === "undefined") return;

    const pingHealth = () => {
      fetch(`${API_URL}/api/v1/health`, { cache: "no-store" }).catch(() => {});
    };

    pingHealth();
    const interval = setInterval(pingHealth, 3 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  return null;
}
