"use client";

import { useEffect } from "react";

/**
 * Wallet extensions sometimes reject promises with DOM Event objects,
 * which Next.js surfaces as "unhandledRejection: [object Event]".
 */
export function ClientErrorHandler() {
  useEffect(() => {
    const onRejection = (event: PromiseRejectionEvent) => {
      if (event.reason instanceof Event) {
        event.preventDefault();
      }
    };

    window.addEventListener("unhandledrejection", onRejection);
    return () => window.removeEventListener("unhandledrejection", onRejection);
  }, []);

  return null;
}
