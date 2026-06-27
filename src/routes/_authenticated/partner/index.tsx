import { createFileRoute } from "@tanstack/react-router";
import { Users, Megaphone, DollarSign, BookOpen } from "lucide-react";

export const Route = createFileRoute("/_authenticated/partner/")({
  component: PartnerOverview,
});

function PartnerOverview() {
  const tiles = [
    { icon: Users, label: "Referred organizations", value: "—" },
    { icon: Megaphone, label: "Active referrals", value: "—" },
    { icon: DollarSign, label: "Commissions YTD", value: "$0" },
    { icon: BookOpen, label: "Resources", value: "Open library" },
  ];
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold text-silver-bright">Partner Overview</h1>
        <p className="mt-2 max-w-2xl text-sm text-silver-dim">
          Track referred organizations, manage marketing assets, and review commissions.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-2xl surface-card p-6">
            <t.icon className="h-5 w-5 text-primary" />
            <div className="mt-3 text-xs uppercase tracking-[0.14em] text-silver-dim">{t.label}</div>
            <div className="mt-1 font-display text-2xl font-semibold text-silver-bright">{t.value}</div>
          </div>
        ))}
      </div>
      <div className="rounded-2xl surface-card p-6 text-sm text-silver-dim">
        Partner program tooling is being rolled out in stages. Reach out to your Apex contact for the latest marketing kit and referral codes.
      </div>
    </div>
  );
}
