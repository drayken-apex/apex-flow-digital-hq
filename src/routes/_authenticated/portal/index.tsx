import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { LogOut, Phone, MessageSquare, BarChart3, Settings, FolderKanban, Compass, Sparkles, Bell, FileSignature, Receipt } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHero, Section } from "@/components/site/Section";

export const Route = createFileRoute("/_authenticated/portal/")({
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
        title={<>Welcome{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}.</>}
        description="Your unified control center for everything Apex builds for you."
      />

      <Section>
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <div className="space-y-6">
            <Link
              to="/portal/projects"
              className="block rounded-2xl surface-card p-6 transition-colors hover:bg-white/[0.04]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/12 text-primary">
                  <FolderKanban className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-display text-lg font-semibold text-silver-bright">Projects</div>
                  <div className="text-sm text-silver-dim">View progress, milestones, documents, and timeline.</div>
                </div>
              </div>
            </Link>

            <Link
              to="/portal/discovery"
              className="block rounded-2xl surface-card p-6 transition-colors hover:bg-white/[0.04]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/12 text-primary">
                  <Compass className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-display text-lg font-semibold text-silver-bright">Discovery & roadmap</div>
                  <div className="text-sm text-silver-dim">Your discovery summary, roadmap, and recommendations.</div>
                </div>
              </div>
            </Link>

            <Link
              to="/portal/capabilities"
              className="block rounded-2xl surface-card p-6 transition-colors hover:bg-white/[0.04]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/12 text-primary">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-display text-lg font-semibold text-silver-bright">Capabilities & pricing</div>
                  <div className="text-sm text-silver-dim">Browse capabilities and request new initiatives.</div>
                </div>
              </div>
            </Link>

            <div className="grid gap-3 sm:grid-cols-2">
              <Link to="/portal/messages" className="block rounded-2xl surface-card p-5 transition-colors hover:bg-white/[0.04]">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/12 text-primary"><MessageSquare className="h-5 w-5" /></div>
                  <div>
                    <div className="font-display text-base font-semibold text-silver-bright">Messages</div>
                    <div className="text-xs text-silver-dim">Talk with your Apex team.</div>
                  </div>
                </div>
              </Link>
              <Link to="/portal/notifications" className="block rounded-2xl surface-card p-5 transition-colors hover:bg-white/[0.04]">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/12 text-primary"><Bell className="h-5 w-5" /></div>
                  <div>
                    <div className="font-display text-base font-semibold text-silver-bright">Notifications</div>
                    <div className="text-xs text-silver-dim">Activity across your account.</div>
                  </div>
                </div>
              </Link>
              <Link to="/portal/agreements" className="block rounded-2xl surface-card p-5 transition-colors hover:bg-white/[0.04]">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/12 text-primary"><FileSignature className="h-5 w-5" /></div>
                  <div>
                    <div className="font-display text-base font-semibold text-silver-bright">Agreements</div>
                    <div className="text-xs text-silver-dim">Review and sign agreements.</div>
                  </div>
                </div>
              </Link>
              <Link to="/portal/billing" className="block rounded-2xl surface-card p-5 transition-colors hover:bg-white/[0.04]">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/12 text-primary"><Receipt className="h-5 w-5" /></div>
                  <div>
                    <div className="font-display text-base font-semibold text-silver-bright">Billing</div>
                    <div className="text-xs text-silver-dim">Invoices and payments.</div>
                  </div>
                </div>
              </Link>
            </div>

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
                  <div className="mt-4 text-xs uppercase tracking-[0.14em] text-silver-dim">{card.label}</div>
                  <div className="mt-1 font-display text-3xl font-semibold text-silver-bright">{card.value}</div>
                  <div className="mt-1 text-xs text-silver-dim">{card.note}</div>
                </div>
              ))}
            </div>
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl surface-card p-6">
              <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">Account</div>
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
      <span className="text-xs uppercase tracking-[0.14em] text-silver-dim">{label}</span>
      <span className="truncate text-right">{value}</span>
    </div>
  );
}
