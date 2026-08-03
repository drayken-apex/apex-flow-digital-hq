import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Eye, Save, RotateCcw, Loader2, Send } from "lucide-react";
import {
  getAccountEmailCopy,
  saveAccountEmailCopy,
  previewAccountEmail,
  sendTestAccountEmail,
  type AccountEmailCopy,
} from "@/lib/admin-email-template.functions";
import { PASSWORD_SETUP_DEFAULTS } from "@/lib/email-templates/password-setup";
import { PLATFORM_ROLES } from "@/lib/team-roles";

type Draft = Omit<AccountEmailCopy, "updatedAt">;

const fieldClass =
  "w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-silver-bright outline-none focus:border-primary/50";

/**
 * Owner-facing preview and editor for the password setup email. The preview
 * renders the exact template that gets delivered, so wording can be confirmed
 * before anyone is invited.
 */
export function PasswordEmailTemplate() {
  const load = useServerFn(getAccountEmailCopy);
  const save = useServerFn(saveAccountEmailCopy);
  const preview = useServerFn(previewAccountEmail);
  const sendTest = useServerFn(sendTestAccountEmail);


  const [draft, setDraft] = useState<Draft>({
    subject: PASSWORD_SETUP_DEFAULTS.subject,
    heading: PASSWORD_SETUP_DEFAULTS.heading,
    intro: PASSWORD_SETUP_DEFAULTS.intro,
    buttonLabel: PASSWORD_SETUP_DEFAULTS.buttonLabel,
    closing: PASSWORD_SETUP_DEFAULTS.closing,
    signoff: PASSWORD_SETUP_DEFAULTS.signoff,
  });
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
  const [testEmail, setTestEmail] = useState("");
  const [testing, setTesting] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);


  useEffect(() => {
    load()
      .then((copy) => {
        setDraft({
          subject: copy.subject,
          heading: copy.heading,
          intro: copy.intro,
          buttonLabel: copy.buttonLabel,
          closing: copy.closing,
          signoff: copy.signoff,
        });
        setUpdatedAt(copy.updatedAt);
      })
      .catch(() => setMsg({ tone: "err", text: "Could not load the saved wording — showing defaults." }))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runPreview = async () => {
    setRendering(true);
    setMsg(null);
    try {
      const roleLabel = PLATFORM_ROLES.find((r) => r.value === sample.role)?.label ?? "";
      const res = await preview({
        data: {
          ...draft,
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
  }, [loading]);

  const onSave = async () => {
    setSaving(true);
    setMsg(null);
    try {
      const copy = await save({ data: draft });
      setUpdatedAt(copy.updatedAt);
      setMsg({ tone: "ok", text: "Wording saved — every future setup email uses this version." });
      await runPreview();
    } catch (err) {
      setMsg({ tone: "err", text: err instanceof Error ? err.message : "Could not save the wording" });
    } finally {
      setSaving(false);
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



  const resetDefaults = () =>
    setDraft({
      subject: PASSWORD_SETUP_DEFAULTS.subject,
      heading: PASSWORD_SETUP_DEFAULTS.heading,
      intro: PASSWORD_SETUP_DEFAULTS.intro,
      buttonLabel: PASSWORD_SETUP_DEFAULTS.buttonLabel,
      closing: PASSWORD_SETUP_DEFAULTS.closing,
      signoff: PASSWORD_SETUP_DEFAULTS.signoff,
    });

  const set = (k: keyof Draft) => (e: { target: { value: string } }) =>
    setDraft((d) => ({ ...d, [k]: e.target.value }));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-silver-bright">Email wording</h2>
          <p className="mt-1 text-sm text-silver-dim">
            Edit what recipients read, then confirm it in the live preview before you send.
            {updatedAt ? ` Last saved ${new Date(updatedAt).toLocaleString()}.` : " Currently using the default wording."}
          </p>
        </div>

        <label className="block space-y-1">
          <span className="text-xs uppercase tracking-[0.14em] text-silver-dim">Subject line</span>
          <input value={draft.subject} onChange={set("subject")} className={fieldClass} />
        </label>
        <label className="block space-y-1">
          <span className="text-xs uppercase tracking-[0.14em] text-silver-dim">Heading</span>
          <input value={draft.heading} onChange={set("heading")} className={fieldClass} />
        </label>
        <label className="block space-y-1">
          <span className="text-xs uppercase tracking-[0.14em] text-silver-dim">Intro message</span>
          <textarea value={draft.intro} onChange={set("intro")} rows={4} className={fieldClass} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-xs uppercase tracking-[0.14em] text-silver-dim">Button label</span>
            <input value={draft.buttonLabel} onChange={set("buttonLabel")} className={fieldClass} />
          </label>
          <label className="block space-y-1">
            <span className="text-xs uppercase tracking-[0.14em] text-silver-dim">Sign-off</span>
            <input value={draft.signoff} onChange={set("signoff")} className={fieldClass} />
          </label>
        </div>
        <label className="block space-y-1">
          <span className="text-xs uppercase tracking-[0.14em] text-silver-dim">Closing note</span>
          <textarea value={draft.closing} onChange={set("closing")} rows={3} className={fieldClass} />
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
            {saving ? "Saving…" : "Save wording"}
          </button>
          <button
            onClick={resetDefaults}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-silver-dim"
          >
            <RotateCcw className="h-4 w-4" /> Restore defaults
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs uppercase tracking-[0.14em] text-silver-dim">Inbox preview</p>
        <div className="rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
          <p className="text-xs text-silver-dim">Subject</p>
          <p className="text-sm text-silver-bright">{subject || draft.subject}</p>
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
