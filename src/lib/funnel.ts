import { useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";

/**
 * Lightweight conversion-funnel tracking.
 *
 * Records anonymous events (no PII) so the owner console can show where
 * visitors drop off between opening a form and submitting it.
 */

export type FunnelEventType = "form_start" | "form_submit" | "form_error" | "cta_click";

const SESSION_KEY = "apex_funnel_session";

function sessionId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    let id = window.sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = crypto.randomUUID();
      window.sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}

/** Fire-and-forget. Tracking must never block or break a user flow. */
export function trackFunnel(
  eventType: FunnelEventType,
  formKey: string,
  metadata: Record<string, unknown> = {},
) {
  if (typeof window === "undefined") return;
  try {
    void supabase
      .from("funnel_events")
      .insert({
        event_type: eventType,
        form_key: formKey,
        path: window.location.pathname,
        session_id: sessionId(),
        metadata: metadata as never,
      })
      .then(({ error }) => {
        if (error) console.warn("Funnel tracking skipped", error.message);
      });
  } catch (err) {
    console.warn("Funnel tracking skipped", err);
  }
}

/**
 * Returns handlers for a form. Spread `startProps` onto the <form> element so
 * the first interaction is recorded exactly once.
 */
export function createFunnelTracker(formKey: string) {
  let started = false;
  return {
    startProps: {
      onFocusCapture: () => {
        if (started) return;
        started = true;
        trackFunnel("form_start", formKey);
      },
    },
    submitted: (metadata?: Record<string, unknown>) =>
      trackFunnel("form_submit", formKey, metadata),
    failed: (reason?: string) =>
      trackFunnel("form_error", formKey, reason ? { reason } : {}),
  };
}

/**
 * React hook: returns an onFocusCapture handler that records a single
 * "form_start" event the first time a visitor interacts with the form.
 */
export function useFormStartTracking(formKey: string) {
  const started = useRef(false);
  return useCallback(() => {
    if (started.current) return;
    started.current = true;
    trackFunnel("form_start", formKey);
  }, [formKey]);
}
