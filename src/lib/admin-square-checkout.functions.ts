import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Square-hosted checkout for invoices.
 *
 * The owner creates a payment link for an invoice; the customer pays on
 * Square's hosted page. "Check payment" asks Square whether the order was
 * paid and, if it was, records the payment against the invoice.
 */

async function assertOwner(context: { supabase: any; userId: string }) {
  const { data } = await context.supabase.rpc("is_platform_owner", { _user_id: context.userId });
  if (!data) throw new Error("Forbidden");
}

function squareEnv() {
  const token = process.env["SQUARE_ACCESS_TOKEN"];
  if (!token) {
    throw new Error(
      "Square isn't connected yet — add your Square access token in project settings to take card payments",
    );
  }
  const host =
    process.env["SQUARE_ENVIRONMENT"] === "sandbox"
      ? "https://connect.squareupsandbox.com"
      : "https://connect.squareup.com";
  return { token, host };
}

async function squareFetch(path: string, init: RequestInit & { token: string; host: string }) {
  const { token, host, ...rest } = init;
  const res = await fetch(`${host}${path}`, {
    ...rest,
    headers: {
      Authorization: `Bearer ${token}`,
      "Square-Version": "2024-10-17",
      "Content-Type": "application/json",
    },
  });
  const text = await res.text();
  let body: any = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }
  if (!res.ok) {
    if (res.status === 401) throw new Error("Square rejected the access token — check that it's current");
    const detail = body?.errors?.[0]?.detail ?? text.slice(0, 200);
    throw new Error(`Square request failed (${res.status}): ${detail}`);
  }
  return body;
}

async function defaultLocationId(token: string, host: string) {
  const configured = process.env["SQUARE_LOCATION_ID"];
  if (configured) return configured;
  const body = await squareFetch("/v2/locations", { method: "GET", token, host });
  const locations: any[] = body?.locations ?? [];
  const active = locations.find((l) => l?.status === "ACTIVE") ?? locations[0];
  if (!active?.id) throw new Error("No Square location found on this account");
  return active.id as string;
}

/** Creates (or reuses) a hosted Square checkout link for the balance due. */
export const createInvoicePaymentLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const invoiceId = String((input as { invoiceId?: string })?.invoiceId ?? "");
    if (!invoiceId) throw new Error("Invoice is required");
    return { invoiceId, recreate: Boolean((input as { recreate?: boolean })?.recreate) };
  })
  .handler(async ({ data, context }) => {
    await assertOwner(context as any);
    const { token, host } = squareEnv();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: inv, error } = await supabaseAdmin
      .from("invoices")
      .select("id, invoice_number, currency, total, amount_paid, payment_link_url, organization:organizations(name)")
      .eq("id", data.invoiceId)
      .single();
    if (error || !inv) throw new Error("Invoice not found");

    if (inv.payment_link_url && !data.recreate) {
      return { url: inv.payment_link_url as string, reused: true };
    }

    const balance = Number(inv.total ?? 0) - Number(inv.amount_paid ?? 0);
    if (balance <= 0) throw new Error("This invoice has no balance left to collect");

    const currency = (inv.currency ?? "USD").toUpperCase();
    const label = `Invoice ${inv.invoice_number ?? String(inv.id).slice(0, 8)}`;
    const locationId = await defaultLocationId(token, host);

    const body = await squareFetch("/v2/online-checkout/payment-links", {
      method: "POST",
      token,
      host,
      body: JSON.stringify({
        idempotency_key: `${inv.id}-${Date.now()}`,
        quick_pay: {
          name: label,
          price_money: { amount: Math.round(balance * 100), currency },
          location_id: locationId,
        },
        payment_note: `${label} · Apex Flow Solutions`,
      }),
    });

    const link = body?.payment_link;
    if (!link?.url) throw new Error("Square did not return a checkout link");

    await supabaseAdmin
      .from("invoices")
      .update({
        provider: "square",
        payment_link_url: link.url,
        payment_link_id: link.id ?? null,
        payment_link_order_id: link.order_id ?? null,
      })
      .eq("id", inv.id);

    await context.supabase.rpc("log_platform_action", {
      _action: "create_square_payment_link",
      _target_table: "invoices",
      _target_id: String(inv.id),
      _details: { amount: balance, currency },
    }).then(() => undefined, () => undefined);

    return { url: link.url as string, reused: false };
  });

/** Asks Square whether the checkout was paid and records the payment if so. */
export const checkInvoicePayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const invoiceId = String((input as { invoiceId?: string })?.invoiceId ?? "");
    if (!invoiceId) throw new Error("Invoice is required");
    return { invoiceId };
  })
  .handler(async ({ data, context }) => {
    await assertOwner(context as any);
    const { token, host } = squareEnv();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: inv, error } = await supabaseAdmin
      .from("invoices")
      .select("id, organization_id, currency, total, amount_paid, status, payment_link_order_id")
      .eq("id", data.invoiceId)
      .single();
    if (error || !inv) throw new Error("Invoice not found");
    if (!inv.payment_link_order_id) {
      return { paid: false, message: "No Square checkout link on this invoice yet" };
    }

    const body = await squareFetch(`/v2/orders/${inv.payment_link_order_id}`, {
      method: "GET",
      token,
      host,
    });
    const order = body?.order;
    const paidCents = Number(order?.net_amount_due_money?.amount ?? -1) === 0
      ? Number(order?.total_money?.amount ?? 0)
      : Number(order?.tenders?.reduce((s: number, t: any) => s + Number(t?.amount_money?.amount ?? 0), 0) ?? 0);

    if (!paidCents) {
      return { paid: false, message: "Square shows no payment on this checkout yet" };
    }

    const amount = paidCents / 100;
    const reference = `square_order:${inv.payment_link_order_id}`;

    const { data: existing } = await supabaseAdmin
      .from("payments")
      .select("id")
      .eq("invoice_id", inv.id)
      .eq("reference", reference)
      .maybeSingle();

    if (!existing) {
      await supabaseAdmin.from("payments").insert({
        organization_id: inv.organization_id,
        invoice_id: inv.id,
        amount,
        currency: inv.currency,
        method: "square",
        reference,
        status: "paid",
      });
    }

    const totalPaid = Math.max(Number(inv.amount_paid ?? 0), amount);
    const fullyPaid = totalPaid >= Number(inv.total ?? 0) - 0.01;
    await supabaseAdmin
      .from("invoices")
      .update({
        amount_paid: totalPaid,
        status: fullyPaid ? "paid" : inv.status,
        paid_at: fullyPaid ? new Date().toISOString() : null,
      })
      .eq("id", inv.id);

    return {
      paid: true,
      message: fullyPaid
        ? "Square payment confirmed — invoice marked paid"
        : "Partial Square payment recorded",
    };
  });

/** Tells the console whether Square checkout is available. */
export const squareCheckoutStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertOwner(context as any);
    return {
      connected: !!process.env["SQUARE_ACCESS_TOKEN"],
      environment: process.env["SQUARE_ENVIRONMENT"] === "sandbox" ? "sandbox" : "production",
    };
  });
