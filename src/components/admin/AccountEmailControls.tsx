import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Mail, KeyRound } from "lucide-react";
import { sendAccountEmail } from "@/lib/admin-account-email.functions";

/**
 * Owner-side control for sending password setup / reset emails to any account,
 * or resetting an account back to the default temporary password.
 */
export function AccountEmailControls() {
  const send = useServerFn(sendAccountEmail);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState<null | "set_password" | "temp_password">(null);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const run = async (action: "set_password" | "temp_password") => {
    if (!email.trim() || busy) return;
    setBusy(action);
    setMsg(null);
    try {
      const res = await send({
        data: { email: email.trim(), action, redirectTo: `${window.location.origin}/reset-password` },
      });
      setMsg({
        tone: "ok",
        text:
          res.mode === "temp_password"
            ? `${email.trim()} can now sign in with the default temporary password.`
            : res.existing
              ? `Password reset email sent to ${email.trim()}.`
              : `Invite sent — ${email.trim()} will get an email to set a password.`,
      });
    } catch (err) {
      setMsg({ tone: "err", text: err instanceof Error ? err.message : "Could not send the email" });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-4">
      <label className="block space-y-1">
        <span className="text-xs uppercase tracking-[0.14em] text-silver-dim">Account email</span>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@organization.org"
          className="w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50"
        />
      </label>

      {msg && (
        <p
          className={`rounded-md border px-3 py-2 text-xs ${
            msg.tone === "ok"
              ? "border-primary/30 bg-primary/10 text-primary"
              : "border-destructive/30 bg-destructive/10 text-destructive"
          }`}
        >
          {msg.text}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => run("set_password")}
          disabled={!email.trim() || !!busy}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c] disabled:opacity-60"
        >
          <Mail className="h-4 w-4" />
          {busy === "set_password" ? "Sending…" : "Send password setup email"}
        </button>
        <button
          onClick={() => run("temp_password")}
          disabled={!email.trim() || !!busy}
          className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-silver-bright disabled:opacity-60"
        >
          <KeyRound className="h-4 w-4" />
          {busy === "temp_password" ? "Applying…" : "Reset to temporary password"}
        </button>
      </div>
      <p className="text-xs text-silver-dim">
        The setup email works for new and existing accounts. The temporary password option applies the saved default
        temporary password so someone can sign in immediately and change it later.
      </p>
    </div>
  );
}
