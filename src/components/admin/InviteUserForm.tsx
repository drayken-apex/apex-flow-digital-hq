import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { UserPlus } from "lucide-react";
import { inviteOrganizationUser } from "@/lib/admin-invite.functions";
import { PLATFORM_ROLES, POSITIONS, type PlatformRole } from "@/lib/team-roles";

type Props = {
  organizationId?: string;
  /** Roles shown in the picker. Defaults to all. */
  allowedRoles?: PlatformRole[];
  defaultRole?: PlatformRole;
  onInvited?: () => void;
};

export function InviteUserForm({ organizationId, allowedRoles, defaultRole, onInvited }: Props) {
  const invite = useServerFn(inviteOrganizationUser);
  const roles = PLATFORM_ROLES.filter((r) => !allowedRoles || allowedRoles.includes(r.value));
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [platformRole, setPlatformRole] = useState<PlatformRole>(defaultRole ?? roles[0]?.value ?? "customer");
  const [position, setPosition] = useState("");
  const [customPosition, setCustomPosition] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const resolvedPosition = position === "__custom" ? customPosition.trim() : position;
  const roleInfo = roles.find((r) => r.value === platformRole);
  const canSubmit = !!email.trim() && !!resolvedPosition && !loading;

  const submit = async () => {
    if (!canSubmit) return;
    setLoading(true);
    setMsg(null);
    try {
      const result = await invite({
        data: {
          ...(organizationId ? { organizationId } : {}),
          email: email.trim(),
          fullName: fullName.trim() || undefined,
          platformRole,
          position: resolvedPosition,
          redirectTo: `${window.location.origin}/reset-password`,
        },
      });
      setMsg({
        tone: "ok",
        text: result.existing
          ? `Existing account updated to ${resolvedPosition} — a password reset link was sent.`
          : `Invite sent. ${email.trim()} will get an email to set a password and will sign in as ${resolvedPosition}.`,
      });
      setEmail("");
      setFullName("");
      setPosition("");
      setCustomPosition("");
      onInvited?.();
    } catch (err) {
      setMsg({ tone: "err", text: err instanceof Error ? err.message : "Invite failed" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Email">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@organization.org"
            className={inputCls}
          />
        </Field>
        <Field label="Full name (optional)">
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Jordan Ellis" className={inputCls} />
        </Field>
        <Field label="Position / job title">
          <select value={position} onChange={(e) => setPosition(e.target.value)} className={inputCls}>
            <option value="" className="bg-[#0b0f14]">Select a position…</option>
            {POSITIONS.map((g) => (
              <optgroup key={g.group} label={g.group}>
                {g.titles.map((t) => (
                  <option key={t} value={t} className="bg-[#0b0f14]">{t}</option>
                ))}
              </optgroup>
            ))}
            <option value="__custom" className="bg-[#0b0f14]">Custom title…</option>
          </select>
        </Field>
        <Field label="Access level">
          <select value={platformRole} onChange={(e) => setPlatformRole(e.target.value as PlatformRole)} className={inputCls}>
            {roles.map((r) => (
              <option key={r.value} value={r.value} className="bg-[#0b0f14]">{r.label}</option>
            ))}
          </select>
        </Field>
        {position === "__custom" && (
          <Field label="Custom title">
            <input
              value={customPosition}
              onChange={(e) => setCustomPosition(e.target.value)}
              placeholder="e.g. Director of Facilities"
              className={inputCls}
            />
          </Field>
        )}
      </div>

      {roleInfo && <p className="text-xs text-silver-dim">{roleInfo.description}</p>}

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

      <div className="flex justify-end">
        <button
          onClick={submit}
          disabled={!canSubmit}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-[#08111c] disabled:opacity-60"
        >
          <UserPlus className="h-4 w-4" />
          {loading ? "Sending…" : "Send invite"}
        </button>
      </div>
    </div>
  );
}

const inputCls =
  "w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs uppercase tracking-[0.14em] text-silver-dim">{label}</span>
      {children}
    </label>
  );
}
