import { createFileRoute, redirect } from "@tanstack/react-router";
import { Mail } from "lucide-react";
import { AccountEmailControls } from "@/components/admin/AccountEmailControls";
import { PasswordEmailTemplate } from "@/components/admin/PasswordEmailTemplate";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin/emails")({
  beforeLoad: async () => {
    const { data: isOwner } = await supabase.rpc("am_i_platform_owner");
    if (!isOwner) throw redirect({ to: "/admin" });
  },
  head: () => ({
    meta: [
      { title: "Account Emails — Apex Owner Console" },
      { name: "description", content: "Owner controls for account setup and password emails." },
      { property: "og:title", content: "Account Emails — Apex Owner Console" },
      { property: "og:description", content: "Owner controls for account setup and password emails." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: EmailsPage,
});

function EmailsPage() {
  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-silver-dim">
          <Mail className="h-4 w-4 text-primary" /> Owner controls
        </div>
        <h1 className="mt-2 font-display text-3xl font-semibold text-silver-bright">Account emails</h1>
        <p className="mt-2 max-w-2xl text-sm text-silver-dim">
          Send password setup and reset emails, or restore an account to the saved temporary password.
        </p>
      </div>

      <section className="rounded-2xl surface-card p-6">
        <AccountEmailControls />
      </section>

      <section className="rounded-2xl surface-card p-6">
        <PasswordEmailTemplate />
      </section>
    </div>
  );
}