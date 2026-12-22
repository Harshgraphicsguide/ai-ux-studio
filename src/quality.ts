import type { Brief, Finding, Output } from "./review";

export function placeholder(text: string) {
  return /(?:[$€£₹]\s*x+|\bx{2,}\.x{2,}\b|\[(?:amount|price|total|insert[^\]]*)\]|\{[^}]+\}|\b(?:TBD|placeholder)\b)/i.test(
    text,
  );
}

const payment =
  /\b(?:charg(?:es?|ed|ing)|payments?|debit(?:s|ed|ing)?|pay(?:s|ing)?|paid)\b/i;

// Keep negation local to the payment phrase. "No confirmation" in a
// separate sentence does not negate a subsequent charge.
function deniesOrDefersPayment(text: string) {
  const phrase = text.toLowerCase().replace(/’/g, "'");
  return (
    /\b(?:no|without|never|not|cannot|[a-z]+n't)\s+(?:(?:a|any|the|your|be|being|get|getting|make|making|take|taking|collect|collecting|process|processing|require|an|immediate|upfront|automatically|actually|directly)\s+){0,4}(?:payments?|charg(?:e|es|ed|ing)|pay(?:ing)?|paid|debit(?:ed)?)\b/.test(
      phrase,
    ) ||
    /\b(?:payment|charge|debit)s?\s+(?:(?:is|are|will|was|can|be)\s+){0,3}(?:(?:not|never|[a-z]+n't)\s+(?:be\s+)?(?:taken|collected|made|processed|required|due|immediate|charged|authorized|occur|happen|now|today)|deferred|delayed|postponed)\b/.test(
      phrase,
    ) ||
    /\b(?:pay(?:s|ing)?|paid|payment|charge[ds]?|debited)\b(?:\s+\w+){0,4}\s+(?:later|after (?:delivery|dispatch|shipping|shipment|approval)|(?:upon|at|on) (?:delivery|shipment|dispatch))\b/.test(
      phrase,
    )
  );
}

function assertsPayment(field: string) {
  return (field.match(/[^.!?;\n]+[.!?]?/g) ?? []).some(
    (sentence) =>
      !sentence.endsWith("?") &&
      payment.test(sentence) &&
      !deniesOrDefersPayment(sentence),
  );
}

// These prompts for human verification are intentionally narrow. They do not verify model truth.
export function cautions(f: Finding, brief: Brief) {
  const claims = [f.finding, f.impact, f.change, f.suggested, f.verify].join(
    " ",
  );
  const source = Object.values(brief).join(" ");
  const checks: string[] = [];
  const finality =
    /\b(?:irreversible|destructive|permanent(?:ly)?|nonrefundable|cannot be undone)\b/i;
  if (payment.test(claims) && !payment.test(source))
    checks.push("The brief does not establish when payment happens.");
  else if (
    Object.values(brief).some(deniesOrDefersPayment) &&
    [f.finding, f.impact, f.change, f.suggested ?? "", f.verify].some(
      assertsPayment,
    )
  )
    checks.push(
      "Check the payment timing. The brief rules out or delays payment at this step.",
    );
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
