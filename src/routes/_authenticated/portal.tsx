import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { LogOut, Phone, MessageSquare, BarChart3, Settings } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHero, Section } from "@/components/site/Section";

export const Route = createFileRoute("/_authenticated/portal")({
  head: () => ({
    meta: [
      { title: "Client Portal — Apex Flow Solutions" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Portal,
});

type Profile = {
  full_name: string | null;
  business_name: string | null;
  phone: string | null;
};

function Portal() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [email, setEmail] = useState<string>("");

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      setEmail(u.user.email ?? "");
      const { data } = await supabase
        .from("profiles")
        .select("full_name, business_name, phone")
        .eq("id", u.user.id)
        .maybeSingle();
      setProfile(data as Profile);
    })();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  };

  return (
    <>
      <PageHero
        eyebrow="Client portal"
        title={
          <>
            Welcome{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}.
          </>
        }
        description="Your unified control center for everything Apex builds for you. More modules ship soon — automations, lead pipeline, billing, and analytics."
      />

      <Section>
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { icon: Phone, label: "AI Phone calls", value: "—", note: "Connects after onboarding" },
                { icon: MessageSquare, label: "Conversations", value: "—", note: "Sync coming soon" },
                { icon: BarChart3, label: "Pipeline value", value: "—", note: "Live data Q3" },
                { icon: Settings, label: "Automations", value: "—", note: "Manage from CRM" },
              ].map((card) => (
                <div key={card.label} className="rounded-2xl surface-card p-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/12 text-primary">
                    <card.icon className="h-5 w-5" />
                  </div>
                  <div className="mt-4 text-xs uppercase tracking-[0.14em] text-silver-dim">
                    {card.label}
                  </div>
                  <div className="mt-1 font-display text-3xl font-semibold text-silver-bright">
                    {card.value}
                  </div>
                  <div className="mt-1 text-xs text-silver-dim">{card.note}</div>
                </div>
              ))}
            </div>

            <div className="rounded-2xl surface-card p-8">
              <h2 className="font-display text-xl font-semibold text-silver-bright">
                What's next
              </h2>
              <ul className="mt-4 space-y-3 text-sm text-silver-dim">
                <li>· Lead inbox with real-time notifications</li>
                <li>· Live call transcripts and AI phone analytics</li>
                <li>· Automation builder and approval queue</li>
                <li>· Invoices, contracts, and account settings</li>
              </ul>
            </div>
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl surface-card p-6">
              <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">
                Account
              </div>
              <div className="mt-3 space-y-2 text-sm text-silver-bright">
                <Row label="Name" value={profile?.full_name ?? "—"} />
                <Row label="Email" value={email} />
                <Row label="Business" value={profile?.business_name ?? "—"} />
                <Row label="Phone" value={profile?.phone ?? "—"} />
              </div>
              <button
                onClick={signOut}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/10 px-4 py-2.5 text-sm font-medium text-silver-bright transition-colors hover:bg-white/[0.04]"
              >
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            </div>
          </aside>
        </div>
      </Section>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-white/[0.06] pb-2 last:border-none">
      <span className="text-xs uppercase tracking-[0.14em] text-silver-dim">
        {label}
      </span>
      <span className="truncate text-right">{value}</span>
    </div>
  );
}
