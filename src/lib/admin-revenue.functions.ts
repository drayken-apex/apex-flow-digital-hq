import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertOwner(context: { supabase: any; userId: string }) {
  const { data } = await context.supabase.rpc("is_platform_owner", { _user_id: context.userId });
  if (!data) throw new Error("Forbidden");
}

/**
 * Pulls completed Square payments into the revenue ledger so the owner sees
 * real revenue next to manual entries. Safe to run repeatedly — each Square
 * payment is stored once.
 */
export const syncSquareRevenue = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const days = Number((input as { days?: number })?.days) || 90;
    return { days: Math.min(Math.max(days, 1), 365) };
  })
  .handler(async ({ data, context }) => {
    await assertOwner(context as any);
    const token = process.env["SQUARE_ACCESS_TOKEN"];
    if (!token) {
      throw new Error("Square isn't connected yet — add your Square access token to enable revenue sync");
    }
    const host =
      process.env["SQUARE_ENVIRONMENT"] === "sandbox"
        ? "https://connect.squareupsandbox.com"
        : "https://connect.squareup.com";

    const beginTime = new Date(Date.now() - data.days * 86400000).toISOString();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    let cursor: string | undefined;
    let imported = 0;
    let scanned = 0;

    for (let page = 0; page < 20; page++) {
      const url = new URL(`${host}/v2/payments`);
      url.searchParams.set("begin_time", beginTime);
      url.searchParams.set("sort_order", "DESC");
      url.searchParams.set("limit", "100");
      if (cursor) url.searchParams.set("cursor", cursor);

      const res = await fetch(url.toString(), {
        headers: {
          Authorization: `Bearer ${token}`,
          "Square-Version": "2024-10-17",
          "Content-Type": "application/json",
        },
      });
      if (!res.ok) {
        const detail = await res.text().catch(() => "");
        if (res.status === 401) throw new Error("Square rejected the access token — check that it's current");
        throw new Error(`Square sync failed (${res.status}): ${detail.slice(0, 200)}`);
      }
      const payload = (await res.json()) as any;
      const payments: any[] = payload?.payments ?? [];
      scanned += payments.length;

      const rows = payments
        .filter((p) => p?.id && p?.amount_money?.amount != null)
        .map((p) => ({
          source: "square",
          external_id: String(p.id),
          amount_cents: Number(p.amount_money.amount),
          currency: String(p.amount_money.currency ?? "USD"),
          occurred_at: String(p.created_at ?? new Date().toISOString()),
          description: p.note ? String(p.note).slice(0, 300) : `Square ${String(p.source_type ?? "payment").toLowerCase()}`,
          customer_name: p.buyer_email_address ? String(p.buyer_email_address) : null,
          status: String(p.status ?? "COMPLETED").toLowerCase(),
          metadata: {
            order_id: p.order_id ?? null,
            location_id: p.location_id ?? null,
            card_brand: p?.card_details?.card?.card_brand ?? null,
          },
        }));

      if (rows.length) {
        const { error } = await (supabaseAdmin.from("revenue_entries") as any).upsert(rows, {
          onConflict: "source,external_id",
        });
        if (error) throw new Error(error.message);
        imported += rows.length;
      }

      cursor = payload?.cursor;
      if (!cursor) break;
    }

    await supabaseAdmin.rpc("log_platform_action", {
      _action: "sync_square_revenue",
      _target_type: "revenue",
      _target_id: "square",
      _metadata: { imported, scanned, days: data.days },
    });

    return { imported, scanned };
  });

export const squareStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertOwner(context as any);
    return {
      connected: !!process.env["SQUARE_ACCESS_TOKEN"],
      environment: process.env["SQUARE_ENVIRONMENT"] === "sandbox" ? "sandbox" : "production",
    };
  });
