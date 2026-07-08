import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Sparkles, Send, Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHero, Section } from "@/components/site/Section";
import {
  CATEGORY_LABEL,
  PRICING_TYPE_LABEL,
  REQUEST_STATUS_LABEL,
  REQUEST_STATUS_TONE,
  formatMoney,
  type CapabilityCategory,
  type PricingType,
  type PricingRequestStatus,
} from "@/lib/capability-constants";

export const Route = createFileRoute("/_authenticated/portal/capabilities")({
  component: PortalCapabilities,
});

type Cap = {
  id: string;
  name: string;
  category: CapabilityCategory;
  short_description: string | null;
  full_description: string | null;
  build_transfer_available: boolean;
  build_relationship_available: boolean;
  display_order: number;
};
type Pricing = {
  capability_id: string;
  pricing_type: PricingType;
  starting_price: number | null;
  monthly_price: number | null;
  setup_price: number | null;
  custom_required: boolean;
  notes: string | null;
};
type Access = { organization_id: string; enabled: boolean; organizations?: { name: string } | null };
type Request = { id: string; capability_id: string; status: PricingRequestStatus };

function PortalCapabilities() {
  const [caps, setCaps] = useState<Cap[]>([]);
  const [pricing, setPricing] = useState<Pricing[]>([]);
  const [access, setAccess] = useState<Access | null>(null);
  const [requests, setRequests] = useState<Request[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState<string | null>(null);

  const load = async () => {
    const { data: u } = await supabase.auth.getUser();
    setUserId(u.user?.id ?? null);

    const [{ data: a }, { data: c }, { data: p }, { data: r }] = await Promise.all([
      supabase
        .from("organization_pricing_access")
        .select("organization_id, enabled, organizations(name)")
        .eq("enabled", true)
        .limit(1)
        .maybeSingle(),
      supabase
        .from("capabilities")
        .select("id, name, category, short_description, full_description, build_transfer_available, build_relationship_available, display_order")
        .eq("is_active", true)
        .order("display_order", { ascending: true }),
      supabase
        .from("capability_pricing")
        .select("capability_id, pricing_type, starting_price, monthly_price, setup_price, custom_required, notes"),
      supabase
        .from("pricing_requests")
        .select("id, capability_id, status"),
    ]);
    setAccess((a as unknown as Access) ?? null);
    setCaps((c ?? []) as Cap[]);
    setPricing((p ?? []) as Pricing[]);
    setRequests((r ?? []) as Request[]);
    setLoading(false);
  };

  useEffect(() => { void load(); }, []);

  const priceMap = useMemo(() => {
    const m = new Map<string, Pricing>();
    pricing.forEach((p) => m.set(p.capability_id, p));
    return m;
  }, [pricing]);

  const reqMap = useMemo(() => {
    const m = new Map<string, Request>();
    requests.forEach((r) => m.set(r.capability_id, r));
    return m;
  }, [requests]);

  const request = async (capId: string) => {
    if (!access?.organization_id || !userId) return;
    setRequesting(capId);
    const { error } = await supabase.from("pricing_requests").insert({
      organization_id: access.organization_id,
      capability_id: capId,
      requested_by: userId,
      status: "requested",
    });
    setRequesting(null);
    if (error) { alert(error.message); return; }
    void load();
  };

  return (
    <>
      <PageHero
        eyebrow="Portal"
        title="Capability catalog"
        description="Private pricing and capabilities available to your organization."
      />
      <Section>
        <Link to="/portal" className="mb-6 inline-flex items-center gap-2 text-sm text-silver-dim hover:text-silver-bright">
          <ArrowLeft className="h-4 w-4" /> Back to portal
        </Link>

        {loading ? (
          <div className="rounded-2xl surface-card p-8 text-center text-silver-dim">Loading…</div>
        ) : !access ? (
          <div className="rounded-2xl surface-card p-10 text-center">
            <Lock className="mx-auto mb-3 h-8 w-8 text-silver-dim opacity-70" />
            <h2 className="font-display text-xl text-silver-bright">Private pricing not yet unlocked</h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-silver-dim">
              Private pricing unlocks after your discovery is complete and your Apex relationship is approved.
              Until then, you can review public capability previews on our marketing pages.
            </p>
          </div>
        ) : caps.length === 0 ? (
          <div className="rounded-2xl surface-card p-10 text-center text-silver-dim">
            <Sparkles className="mx-auto mb-2 h-6 w-6 opacity-50" />
            No capabilities active yet. As modules are turned on for your organization, they'll appear here with pricing and status.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {caps.map((c) => {
              const p = priceMap.get(c.id);
              const r = reqMap.get(c.id);
              return (
                <div key={c.id} className="rounded-2xl surface-card p-6 flex flex-col">
                  <div className="text-xs uppercase tracking-wider text-silver-dim">{CATEGORY_LABEL[c.category]}</div>
                  <h3 className="mt-1 font-display text-lg font-semibold text-silver-bright">{c.name}</h3>
                  {c.short_description && <p className="mt-2 text-sm text-silver-dim">{c.short_description}</p>}
                  {c.full_description && <p className="mt-3 text-sm text-silver-bright/90 whitespace-pre-wrap">{c.full_description}</p>}

                  {p && (
                    <div className="mt-4 rounded-lg border border-white/10 bg-white/[0.02] p-3 text-sm">
                      <div className="text-xs uppercase tracking-wider text-silver-dim">{PRICING_TYPE_LABEL[p.pricing_type]}</div>
                      <div className="mt-1 flex flex-wrap gap-3 text-silver-bright">
                        {p.starting_price != null && <span>From {formatMoney(p.starting_price)}</span>}
                        {p.setup_price != null && <span>Setup {formatMoney(p.setup_price)}</span>}
                        {p.monthly_price != null && <span>{formatMoney(p.monthly_price)}/mo</span>}
                        {p.custom_required && <span className="text-silver-dim">Custom quote</span>}
                      </div>
                      {p.notes && <div className="mt-2 text-xs text-silver-dim">{p.notes}</div>}
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    {c.build_transfer_available && <span className="rounded-full bg-blue-500/15 px-2 py-1 text-blue-300">Build & Transfer</span>}
                    {c.build_relationship_available && <span className="rounded-full bg-emerald-500/15 px-2 py-1 text-emerald-300">Build & Relationship</span>}
                  </div>

                  <div className="mt-4 flex items-center gap-2">
                    {r ? (
                      <span className={`inline-flex rounded-full px-3 py-1.5 text-xs ${REQUEST_STATUS_TONE[r.status]}`}>
                        {REQUEST_STATUS_LABEL[r.status]}
                      </span>
                    ) : (
                      <button
                        onClick={() => request(c.id)}
                        disabled={requesting === c.id}
                        className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c] hover:bg-primary/90 disabled:opacity-60"
                      >
                        <Send className="h-4 w-4" /> Request this capability
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Section>
    </>
  );
}
