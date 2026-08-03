import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Eye, Save, RotateCcw, Loader2, Send, Layers } from "lucide-react";
import {
  getAccountEmailCopy,
  saveAccountEmailCopy,
  clearAccountEmailCopy,
  previewAccountEmail,
  sendTestAccountEmail,
} from "@/lib/admin-email-template.functions";
import {
  ACCOUNT_EMAIL_VARIANTS,
  variantLabel,
  type AccountEmailVariant,
} from "@/lib/account-email-variants";
import { PASSWORD_SETUP_DEFAULTS } from "@/lib/email-templates/password-setup";
import { PLATFORM_ROLES } from "@/lib/team-roles";

type Draft = {
  subject: string;
  heading: string;
  intro: string;
  buttonLabel: string;
  closing: string;
  signoff: string;
};

const EMPTY_DRAFT: Draft = {
  subject: "",
  heading: "",
  intro: "",
  buttonLabel: "",
  closing: "",
  signoff: "",
};

const DEFAULT_DRAFT: Draft = {
  subject: PASSWORD_SETUP_DEFAULTS.subject,
  heading: PASSWORD_SETUP_DEFAULTS.heading,
  intro: PASSWORD_SETUP_DEFAULTS.intro,
  buttonLabel: PASSWORD_SETUP_DEFAULTS.buttonLabel,
  closing: PASSWORD_SETUP_DEFAULTS.closing,
  signoff: PASSWORD_SETUP_DEFAULTS.signoff,
};

const fieldClass =
  "w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50";

const VARIANT_GROUPS = ["Base", "Account type", "Role"] as const;

/** Which role a variant is a good stand-in for, when previewing. */
const VARIANT_SAMPLE_ROLE: Record<string, string> = {
  default: "employee",
  worker: "employee",
  client: "customer",
  "role:admin": "admin",
  "role:manager": "manager",
  "role:employee": "employee",
  "role:partner": "employee",
  "role:customer": "customer",
};

/**
 * Owner-facing preview and editor for the password setup email. Wording can be
 * saved once as a shared default, then overridden per account type (workers vs
 * clients) and per individual role. Blank fields inherit.
 */
export function PasswordEmailTemplate() {
  const load = useServerFn(getAccountEmailCopy);
  const save = useServerFn(saveAccountEmailCopy);
  const clearOverrides = useServerFn(clearAccountEmailCopy);
  const preview = useServerFn(previewAccountEmail);
  const sendTest = useServerFn(sendTestAccountEmail);

  const [variant, setVariant] = useState<AccountEmailVariant>("default");
  const [draft, setDraft] = useState<Draft>(DEFAULT_DRAFT);
  const [resolved, setResolved] = useState<Draft>(DEFAULT_DRAFT);
  const [inheritedFrom, setInheritedFrom] = useState<Record<string, string>>({});
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [sample, setSample] = useState({
    fullName: "Jordan Reyes",
    email: "jordan@organization.org",
    role: "employee",
    position: "Operations Manager",
    mode: "set_password" as "set_password" | "temp_password",
  });
  const [html, setHtml] = useState<string>("");
  const [subject, setSubject] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [rendering, setRendering] = useState(false);
  const [saving, setSaving] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [testEmail, setTestEmail] = useState("");
  const [testing, setTesting] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const isDefault = variant === "default";

  const applyCopy = (copy: Awaited<ReturnType<typeof getAccountEmailCopy>>) => {
    const resolvedCopy: Draft = {
      subject: copy.subject,
      heading: copy.heading,
      intro: copy.intro,
      buttonLabel: copy.buttonLabel,
      closing: copy.closing,
      signoff: copy.signoff,
    };
    setResolved(resolvedCopy);
    setInheritedFrom(copy.inheritedFrom ?? {});
    setUpdatedAt(copy.updatedAt);
    setDraft(copy.variant === "default" ? resolvedCopy : { ...EMPTY_DRAFT, ...copy.overrides });
  };

  const loadVariant = async (next: AccountEmailVariant) => {
    setLoading(true);
    setMsg(null);
    try {
      const copy = await load({ data: { variant: next } });
      applyCopy(copy);
      setSample((s) => ({ ...s, role: VARIANT_SAMPLE_ROLE[next] ?? s.role }));
    } catch {
      setMsg({ tone: "err", text: "Could not load the saved wording — showing defaults." });
      setDraft(next === "default" ? DEFAULT_DRAFT : EMPTY_DRAFT);
      setResolved(DEFAULT_DRAFT);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadVariant(variant);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant]);

  const runPreview = async () => {
    setRendering(true);
    setMsg(null);
    try {
      const roleLabel = PLATFORM_ROLES.find((r) => r.value === sample.role)?.label ?? "";
      const res = await preview({
        data: {
          ...draft,
          variant,
          mode: sample.mode,
          email: sample.email,
          fullName: sample.fullName,
          roleLabel,
          position: sample.mode === "set_password" ? sample.position : "",
        },
      });
      setHtml(res.html);
      setSubject(res.subject);
    } catch (err) {
      setMsg({ tone: "err", text: err instanceof Error ? err.message : "Could not render the preview" });
    } finally {
      setRendering(false);
    }
  };

  useEffect(() => {
    if (!loading) void runPreview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, variant]);

  const onSave = async () => {
    setSaving(true);
    setMsg(null);
    try {
      const copy = await save({ data: { ...draft, variant } });
      applyCopy(copy);
      setMsg({
        tone: "ok",
        text: isDefault
          ? "Default wording saved — every variant inherits from this unless overridden."
          : `Saved for ${variantLabel(variant)}. Blank lines keep inheriting.`,
      });
      await runPreview();
    } catch (err) {
      setMsg({ tone: "err", text: err instanceof Error ? err.message : "Could not save the wording" });
    } finally {
      setSaving(false);
    }
  };

  const onClear = async () => {
    setClearing(true);
    setMsg(null);
    try {
      const copy = await clearOverrides({ data: { variant } });
      applyCopy(copy);
      setMsg({ tone: "ok", text: `${variantLabel(variant)} now inherits everything again.` });
      await runPreview();
    } catch (err) {
      setMsg({ tone: "err", text: err instanceof Error ? err.message : "Could not clear the overrides" });
    } finally {
      setClearing(false);
    }
  };

  const onSendTest = async () => {
    const to = testEmail.trim();
    if (!/.+@.+\..+/.test(to)) {
      setMsg({ tone: "err", text: "Enter the address you want the test copy sent to." });
      return;
    }
    setTesting(true);
    setMsg(null);
    try {
      const roleLabel = PLATFORM_ROLES.find((r) => r.value === sample.role)?.label ?? "";
      const res = await sendTest({
        data: {
          ...draft,
          variant,
          email: to,
          mode: sample.mode,
          fullName: sample.fullName,
          roleLabel,
          position: sample.mode === "set_password" ? sample.position : "",
        },
      });
      setMsg(
        res.sent
          ? {
              tone: "ok",
              text: `Test copy sent to ${to}. It's marked [TEST] and the button inside grants no access — no accounts or passwords were touched.`,
            }
          : { tone: "err", text: res.reason ?? "The test email could not be sent." },
      );
    } catch (err) {
      setMsg({ tone: "err", text: err instanceof Error ? err.message : "Could not send the test email" });
    } finally {
      setTesting(false);
    }
  };

  const resetDefaults = () => setDraft(isDefault ? DEFAULT_DRAFT : EMPTY_DRAFT);

  const set = (k: keyof Draft) => (e: { target: { value: string } }) =>
    setDraft((d) => ({ ...d, [k]: e.target.value }));

  const hint = (field: keyof Draft) => {
    if (isDefault) return null;
    if (draft[field]) return <span className="text-primary">Custom for this variant</span>;
    const source = inheritedFrom[field];
    return (
      <span className="text-silver-dim">
        Inherited from {source && source !== "built-in" ? variantLabel(source) : "built-in wording"}
      </span>
    );
  };

  const overrideCount = (Object.keys(EMPTY_DRAFT) as (keyof Draft)[]).filter((k) => draft[k]).length;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-silver-bright">Email wording</h2>
          <p className="mt-1 text-sm text-silver-dim">
            Edit what recipients read, then confirm it in the live preview before you send.
            {updatedAt
              ? ` Last saved ${new Date(updatedAt).toLocaleString()}.`
              : isDefault
                ? " Currently using the default wording."
                : " No overrides saved for this variant yet."}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 p-4">
          <p className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-silver-dim">
            <Layers className="h-3.5 w-3.5" /> Which recipients this wording is for
          </p>
          <select
            value={variant}
            onChange={(e) => setVariant(e.target.value as AccountEmailVariant)}
            className={`${fieldClass} mt-3`}
          >
            {VARIANT_GROUPS.map((group) => (
              <optgroup key={group} label={group}>
                {ACCOUNT_EMAIL_VARIANTS.filter((v) => v.group === group).map((v) => (
                  <option key={v.value} value={v.value}>
                    {v.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <p className="mt-2 text-xs text-silver-dim">
            {isDefault
              ? "This is the base wording. Workers, clients, and each role fall back to it line by line."
              : `Leave a line blank to keep inheriting it. ${overrideCount} of 6 lines customized. Order of precedence: role → account type → default.`}
          </p>
        </div>

        <label className="block space-y-1">
          <span className="text-xs uppercase tracking-[0.14em] text-silver-dim">Subject line</span>
          <input
            value={draft.subject}
            onChange={set("subject")}
            placeholder={isDefault ? "" : resolved.subject}
            className={fieldClass}
          />
          <span className="block text-[11px]">{hint("subject")}</span>
        </label>
        <label className="block space-y-1">
          <span className="text-xs uppercase tracking-[0.14em] text-silver-dim">Heading</span>
          <input
            value={draft.heading}
            onChange={set("heading")}
            placeholder={isDefault ? "" : resolved.heading}
            className={fieldClass}
          />
          <span className="block text-[11px]">{hint("heading")}</span>
        </label>
        <label className="block space-y-1">
          <span className="text-xs uppercase tracking-[0.14em] text-silver-dim">Intro message</span>
          <textarea
            value={draft.intro}
            onChange={set("intro")}
            rows={4}
            placeholder={isDefault ? "" : resolved.intro}
            className={fieldClass}
          />
          <span className="block text-[11px]">{hint("intro")}</span>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-xs uppercase tracking-[0.14em] text-silver-dim">Button label</span>
            <input
              value={draft.buttonLabel}
              onChange={set("buttonLabel")}
              placeholder={isDefault ? "" : resolved.buttonLabel}
              className={fieldClass}
            />
            <span className="block text-[11px]">{hint("buttonLabel")}</span>
          </label>
          <label className="block space-y-1">
            <span className="text-xs uppercase tracking-[0.14em] text-silver-dim">Sign-off</span>
            <input
              value={draft.signoff}
              onChange={set("signoff")}
              placeholder={isDefault ? "" : resolved.signoff}
              className={fieldClass}
            />
            <span className="block text-[11px]">{hint("signoff")}</span>
          </label>
        </div>
        <label className="block space-y-1">
          <span className="text-xs uppercase tracking-[0.14em] text-silver-dim">Closing note</span>
          <textarea
            value={draft.closing}
            onChange={set("closing")}
            rows={3}
            placeholder={isDefault ? "" : resolved.closing}
            className={fieldClass}
          />
          <span className="block text-[11px]">{hint("closing")}</span>
        </label>

        <div className="rounded-xl border border-white/10 p-4">
          <p className="text-xs uppercase tracking-[0.14em] text-silver-dim">Preview as</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <input
              value={sample.fullName}
              onChange={(e) => setSample((s) => ({ ...s, fullName: e.target.value }))}
              placeholder="Recipient name"
              className={fieldClass}
            />
            <input
              value={sample.email}
              onChange={(e) => setSample((s) => ({ ...s, email: e.target.value }))}
              placeholder="Recipient email"
              className={fieldClass}
            />
            <select
              value={sample.role}
              onChange={(e) => setSample((s) => ({ ...s, role: e.target.value }))}
              className={fieldClass}
            >
              {PLATFORM_ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
            <select
              value={sample.mode}
              onChange={(e) =>
                setSample((s) => ({ ...s, mode: e.target.value as "set_password" | "temp_password" }))
              }
              className={fieldClass}
            >
              <option value="set_password">Password setup link</option>
              <option value="temp_password">Temporary password version</option>
            </select>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 p-4">
          <p className="text-xs uppercase tracking-[0.14em] text-silver-dim">Send a test to yourself</p>
          <p className="mt-2 text-xs text-silver-dim">
            Delivers this exact email to any address so you can check it in a real inbox. It arrives marked
            <span className="text-silver-bright"> [TEST]</span>, the button inside is a preview link that grants no
            access, and no account, password, or role is created or changed.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <input
              type="email"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              placeholder="you@apexflowsolutions.org"
              className={`${fieldClass} sm:flex-1`}
            />
            <button
              onClick={onSendTest}
              disabled={testing}
              className="inline-flex items-center gap-2 rounded-full border border-primary/40 px-4 py-2 text-sm text-primary disabled:opacity-60"
            >
              {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {testing ? "Sending…" : "Send test email"}
            </button>
          </div>
        </div>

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
            onClick={runPreview}
            disabled={rendering}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-silver-bright disabled:opacity-60"
          >
            {rendering ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />}
            {rendering ? "Rendering…" : "Refresh preview"}
          </button>
          <button
            onClick={onSave}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? "Saving…" : isDefault ? "Save wording" : `Save for ${variantLabel(variant)}`}
          </button>
          {isDefault ? (
            <button
              onClick={resetDefaults}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-silver-dim"
            >
              <RotateCcw className="h-4 w-4" /> Restore defaults
            </button>
          ) : (
            <button
              onClick={onClear}
              disabled={clearing}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-silver-dim disabled:opacity-60"
            >
              {clearing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
              Inherit everything
            </button>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs uppercase tracking-[0.14em] text-silver-dim">Inbox preview</p>
        <div className="rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
          <p className="text-xs text-silver-dim">Subject</p>
          <p className="text-sm text-silver-bright">{subject || draft.subject || resolved.subject}</p>
        </div>
        <div className="overflow-hidden rounded-xl border border-white/10 bg-white">
          {html ? (
            <iframe
              title="Password setup email preview"
              srcDoc={html}
              className="h-[620px] w-full"
              sandbox=""
            />
          ) : (
            <div className="flex h-[620px] items-center justify-center text-sm text-slate-500">
              {loading || rendering ? "Rendering preview…" : "No preview yet"}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
