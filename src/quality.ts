import type { Brief, Finding, Output } from "./review";

export function placeholder(text: string) {
  return /(?:[$€£₹]\s*x+|\bx{2,}\.x{2,}\b|\[(?:amount|price|total|insert[^\]]*)\]|\{[^}]+\}|\b(?:TBD|placeholder)\b)/i.test(
    text,
  );
}

// These prompts for human verification are intentionally narrow. They do not verify model truth.
export function cautions(f: Finding, brief: Brief) {
  const claims = [f.finding, f.impact, f.change, f.suggested, f.verify].join(
    " ",
  );
  const source = Object.values(brief).join(" ");
  const checks: string[] = [];
  const payment =
    /\b(?:charge[ds]?|charging|payment|debit(?:ed)?|pay(?:ing)?)\b/i;
  const finality =
    /\b(?:irreversible|destructive|permanent(?:ly)?|nonrefundable|cannot be undone)\b/i;
  if (payment.test(claims) && !payment.test(source))
    checks.push("The brief does not establish when payment happens.");
  if (finality.test(claims) && !finality.test(source))
    checks.push("Check whether this action can be undone.");
  if (placeholder(f.suggested || ""))
    checks.push(
      "The suggested label contains a placeholder. Confirm the actual wording before using it.",
    );
  return checks;
}

export function copyReview(output: Output) {
  const checks = [
    ...new Set(output.findings.flatMap((f) => cautions(f, output.brief))),
  ];
  if (!checks.length) return output.text;
  return [
    "Check before using this AI review",
    ...checks,
    "",
    "Original response",
    output.text,
  ].join("\n");
}
