import { CheckCircle2, Mail, Phone, ArrowRight } from "lucide-react";
import { Link } from "@tanstack/react-router";

type Props = {
  firstName: string;
  headline?: string;
  body: React.ReactNode;
  echo?: { label: string; value: string }[];
  nextSteps?: React.ReactNode;
  ctaLabel?: string;
  onReset?: () => void;
};

/**
 * A warm, personal confirmation screen shown after a form submits.
 * Signed by "Drayken" so it doesn't read like an autoresponder.
 */
export function ConfirmationCard({
  firstName,
  headline,
  body,
  echo,
  nextSteps,
  ctaLabel = "Send another",
  onReset,
}: Props) {
  const name = firstName?.trim().split(/\s+/)[0] || "there";

  return (
    <div className="rounded-2xl surface-card p-8 md:p-10">
      <div className="flex items-start gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <div className="flex-1">
          <h2 className="font-display text-2xl font-semibold text-silver-bright">
            {headline ?? `Got it, ${name}.`}
          </h2>
          <div className="mt-3 space-y-3 text-sm text-silver-dim leading-relaxed">
            {body}
          </div>
        </div>
      </div>

      {echo && echo.length > 0 && (
        <div className="mt-8 rounded-xl border border-white/10 bg-white/[0.02] p-5">
          <div className="text-xs uppercase tracking-[0.14em] text-silver-dim">
            What you sent us
          </div>
          <dl className="mt-3 grid gap-3 sm:grid-cols-2">
            {echo.map((e) => (
              <div key={e.label}>
                <dt className="text-[11px] uppercase tracking-[0.14em] text-silver-dim/80">
                  {e.label}
                </dt>
                <dd className="mt-1 text-sm text-silver-bright break-words">
                  {e.value || "—"}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      <div className="mt-8 rounded-xl border border-primary/20 bg-primary/[0.06] p-5">
        <div className="text-xs uppercase tracking-[0.14em] text-primary">
          What happens next
        </div>
        <div className="mt-2 text-sm text-silver-bright leading-relaxed">
          {nextSteps ?? (
            <>
              I'll personally read this and get back to you within one business day.
              If it's urgent, don't wait — call me at{" "}
              <a href="tel:+14175987587" className="text-primary hover:underline">
                (417) 598-7587
              </a>
              .
            </>
          )}
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <a
          href="tel:+14175987587"
          className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-5 py-2.5 text-sm font-semibold text-silver-bright hover:border-primary/40 hover:text-primary"
        >
          <Phone className="h-4 w-4" />
          (417) 598-7587
        </a>
        <a
          href="mailto:apex@apexflowsolutions.org"
          className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-5 py-2.5 text-sm font-semibold text-silver-bright hover:border-primary/40 hover:text-primary"
        >
          <Mail className="h-4 w-4" />
          apex@apexflowsolutions.org
        </a>
        {onReset && (
          <button
            type="button"
            onClick={onReset}
            className="ml-auto inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
          >
            {ctaLabel}
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>

      <p className="mt-6 text-xs text-silver-dim">
        — Drayken, Apex Flow Solutions ·{" "}
        <Link to="/" className="hover:text-primary">
          apexflowsolutions.org
        </Link>
      </p>
    </div>
  );
}
