/**
 * Estimates how likely a prospect is to say yes, based on how well they fit,
 * how reachable they are, how close they are, and how the last call went.
 * It's a working estimate to help you prioritize calls — not a promise.
 */
export type LikelihoodInput = {
  fit_score?: number | null;
  contact_email?: string | null;
  phone?: string | null;
  owner_name?: string | null;
  owner_email?: string | null;
  owner_phone?: string | null;
  managers?: Array<unknown> | null;
  distance?: number | null;
  distance_miles?: number | null;
  status?: string | null;
  call_status?: string | null;
  company_size?: string | null;
  /** Labeled result of past outreach: replied, bounced, ignored, and so on. */
  outcome?: string | null;
  /** Points from how this prospect's segments have historically responded. */
  learningPoints?: number | null;
  learningReasons?: string[] | null;
};

export type Likelihood = {
  percent: number;
  label: "Strong" | "Good" | "Fair" | "Long shot";
  reasons: string[];
};

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

export function closeLikelihood(r: LikelihoodInput): Likelihood {
  const reasons: string[] = [];
  const call = r.call_status || "not_called";

  // A finished call outcome outweighs everything else.
  if (call === "accepted") {
    return { percent: 95, label: "Strong", reasons: ["They already accepted on the call"] };
  }
  if (call === "declined") {
    return { percent: 5, label: "Long shot", reasons: ["They declined on the call"] };
  }

  // A labeled outcome from real outreach is the strongest evidence we have.
  if (r.outcome === "won") {
    return { percent: 97, label: "Strong", reasons: ["Already won from outreach"] };
  }
  if (r.outcome === "meeting") {
    return { percent: 88, label: "Strong", reasons: ["Meeting booked from outreach"] };
  }
  if (r.outcome === "unsubscribed" || r.outcome === "declined") {
    return {
      percent: 3,
      label: "Long shot",
      reasons: [r.outcome === "unsubscribed" ? "They asked to be removed" : "They said no to outreach"],
    };
  }

  let score = r.fit_score != null ? r.fit_score : 50;
  if (r.fit_score != null) reasons.push(`Fit score ${r.fit_score}%`);
  else reasons.push("No fit score yet — starting from an even 50%");

  // Reachability: you can only close someone you can actually reach.
  if (r.phone) {
    score += 8;
    reasons.push("Main phone number on file (+8)");
  } else {
    score -= 10;
    reasons.push("No phone number yet (−10)");
  }
  if (r.contact_email) {
    score += 6;
    reasons.push("Email on file (+6)");
  } else {
    score -= 6;
    reasons.push("No email yet (−6)");
  }
  if (r.owner_name || r.owner_email || r.owner_phone) {
    score += 8;
    reasons.push("Decision-maker identified (+8)");
  }
  if (Array.isArray(r.managers) && r.managers.length) {
    score += 3;
    reasons.push("Managers listed as backup contacts (+3)");
  }

  // Proximity: local organizations answer local calls.
  const miles = r.distance ?? r.distance_miles ?? null;
  if (miles != null) {
    if (miles <= 25) {
      score += 7;
      reasons.push("Within 25 miles of you (+7)");
    } else if (miles <= 60) {
      score += 3;
      reasons.push("Within 60 miles of you (+3)");
    } else if (miles > 150) {
      score -= 6;
      reasons.push("Over 150 miles away (−6)");
    }
  }

  // Size sweet spot: enough staff to feel the pain, small enough to decide fast.
  const size = (r.company_size ?? "").toLowerCase();
  if (/small|1-|5-|10-|2[0-9]|3[0-9]|4[0-9]|50/.test(size)) {
    score += 5;
    reasons.push("Size sits in the fast-decision range (+5)");
  } else if (/large|enterprise|1000|5000/.test(size)) {
    score -= 5;
    reasons.push("Large organization — longer buying cycle (−5)");
  }

  // Momentum from where they sit in your pipeline and how calls have gone.
  const status = r.status ?? "new";
  if (status === "qualified") {
    score += 12;
    reasons.push("Already qualified (+12)");
  } else if (status === "contacted") {
    score += 4;
    reasons.push("Already contacted (+4)");
  } else if (status === "disqualified") {
    score -= 30;
    reasons.push("Marked disqualified (−30)");
  }

  if (call === "follow_up") {
    score += 12;
    reasons.push("Asked for a follow-up (+12)");
  } else if (call === "called") {
    score += 5;
    reasons.push("Reached on the phone (+5)");
  } else if (call === "no_answer") {
    score -= 4;
    reasons.push("No answer so far (−4)");
  }

  if (r.outcome === "interested") {
    score += 22;
    reasons.push("Replied and asked for more (+22)");
  } else if (r.outcome === "replied") {
    score += 14;
    reasons.push("Replied to outreach (+14)");
  } else if (r.outcome === "ignored") {
    score -= 12;
    reasons.push("Outreach went unanswered (−12)");
  } else if (r.outcome === "bounced") {
    score -= 16;
    reasons.push("Email bounced — address needs fixing (−16)");
  }

  // What your own labeled outcomes say about companies like this one.
  if (r.learningPoints) {
    score += r.learningPoints;
    for (const line of r.learningReasons ?? []) reasons.push(line);
  }

  const percent = Math.round(clamp(score, 3, 97));
  const label: Likelihood["label"] =
    percent >= 70 ? "Strong" : percent >= 50 ? "Good" : percent >= 30 ? "Fair" : "Long shot";
  return { percent, label, reasons };
}

export function likelihoodTone(percent: number) {
  if (percent >= 70) return "border-emerald-400/40 bg-emerald-400/10 text-emerald-200";
  if (percent >= 50) return "border-primary/40 bg-primary/10 text-primary";
  if (percent >= 30) return "border-amber-400/40 bg-amber-400/10 text-amber-200";
  return "border-white/10 bg-white/[0.03] text-silver-dim";
}
