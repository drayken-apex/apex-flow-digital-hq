import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Mail, KeyRound } from "lucide-react";
import { sendAccountEmail } from "@/lib/admin-account-email.functions";
import { PLATFORM_ROLES, POSITIONS, type PlatformRole } from "@/lib/team-roles";

/**
 * Owner-side control for sending password setup / reset emails to any account,
 * designating whether that account is internal or a client, or resetting the
 * account back to the default temporary password.
 */
export function AccountEmailControls({
  initialEmail = "",
  initialRole = "",
  onDone,
}: {
  initialEmail?: string;
  initialRole?: PlatformRole | "";
  onDone?: () => void;
}) {
  const send = useServerFn(sendAccountEmail);
  const [email, setEmail] = useState(initialEmail);
  const [role, setRole] = useState<PlatformRole | "">(initialRole);
  const [position, setPosition] = useState("");
  const [fullName, setFullName] = useState("");
  const [busy, setBusy] = useState<null | "set_password" | "temp_password">(null);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const isInternal = role !== "" && role !== "customer";
  const ready = !!email.trim() && role !== "";

  const run = async (action: "set_password" | "temp_password") => {
    if (!ready || busy) return;
    setBusy(action);
    setMsg(null);
    try {
      const res = await send({
        data: {
          email: email.trim(),
          action,
          role,
          position: position || null,
          fullName: fullName || null,
          redirectTo: `${window.location.origin}/reset-password`,
        },
      });
      const who = PLATFORM_ROLES.find((r) => r.value === role)?.label ?? "account";
      setMsg({
        tone: "ok",
        text:
          res.mode === "temp_password"
            ? `${email.trim()} can now sign in with the default temporary password as ${who}.`
            : res.existing
              ? `Password reset email sent to ${email.trim()} — set as ${who}.`
              : `Invite sent — ${email.trim()} will get an email to set a password as ${who}.`,
      });
      onDone?.();
    } catch (err) {
      setMsg({ tone: "err", text: err instanceof Error ? err.message : "Could not send the email" });
    } finally {
      setBusy(null);
    }
  };

  const fieldClass =
    "w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50";

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="text-xs uppercase tracking-[0.14em] text-silver-dim">Account email</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@organization.org"
            className={fieldClass}
          />
        </label>

        <label className="block space-y-1">
          <span className="text-xs uppercase tracking-[0.14em] text-silver-dim">Full name (optional)</span>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Jordan Reyes"
            className={fieldClass}
          />
        </label>
      </div>

      <label className="block space-y-1">
        <span className="text-xs uppercase tracking-[0.14em] text-silver-dim">Account type</span>
        <select value={role} onChange={(e) => setRole(e.target.value as PlatformRole | "")} className={fieldClass}>
          <option value="">Choose who this account is for…</option>
          {PLATFORM_ROLES.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </label>
      {role !== "" && (
        <p className="text-xs text-silver-dim">
          {PLATFORM_ROLES.find((r) => r.value === role)?.description}
        </p>
      )}

      {isInternal && (
        <label className="block space-y-1">
          <span className="text-xs uppercase tracking-[0.14em] text-silver-dim">Position / job title</span>
          <select value={position} onChange={(e) => setPosition(e.target.value)} className={fieldClass}>
            <option value="">No title set</option>
            {POSITIONS.map((g) => (
              <optgroup key={g.group} label={g.group}>
                {g.titles.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      )}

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
          disabled={!ready || !!busy}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c] disabled:opacity-60"
        >
          <Mail className="h-4 w-4" />
          {busy === "set_password" ? "Sending…" : "Send password setup email"}
        </button>
        <button
          onClick={() => run("temp_password")}
          disabled={!ready || !!busy}
          className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-silver-bright disabled:opacity-60"
        >
          <KeyRound className="h-4 w-4" />
          {busy === "temp_password" ? "Applying…" : "Reset to temporary password"}
        </button>
      </div>
      <p className="text-xs text-silver-dim">
        Pick the account type before sending — it decides whether this person lands in the team workspace or the
        client portal. The setup email works for new and existing accounts. The temporary password option applies
        the saved default temporary password so someone can sign in immediately and change it later.
      </p>
    </div>
  );
}
