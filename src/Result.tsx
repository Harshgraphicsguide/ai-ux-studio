import { cautions, placeholder } from "./quality";
import { useState } from "react";
import * as I from "./icons";
import type { Finding, Output } from "./review";

function Priority({ value }: { value: Finding["priority"] }) {
  return (
    <span className={"chip " + value.toLowerCase()}>
      <I.Bars />
      {value} priority
    </span>
  );
}
export function Result({ output }: { output: Output }) {
  const [index, set] = useState(0);
  const f = output.findings[index];
  if (!f)
    return (
      <article>
        <h3>Original response</h3>
        <p className="reason">
          The answer didn’t match the review format. Check its claims against
          your brief.
        </p>
        <div className="sample">{output.text}</div>
      </article>
    );
  const checks = cautions(f, output.brief);
  const pair = f.current && f.suggested && !placeholder(f.suggested);
  return (
    <article>
      <div className="row kicker">
        <div className="pair">
          <Priority value={f.priority} />
          <span className="meta">{f.category}</span>
        </div>
        <span className="meta">
          {index + 1} / {output.findings.length}
        </span>
      </div>
      <h3 id="finding" tabIndex={-1}>
        {f.finding}
      </h3>
      <p className="reason">{f.impact}</p>
      {checks.length > 0 && (
        <aside className="caution">
          <b>Check before using</b> {checks.join(" ")}
        </aside>
      )}
      {pair && (
        <figure aria-label="Suggested wording change">
          <div>
            <span className="mono">Current</span>
            <span className="mock">{f.current}</span>
          </div>
          <I.Curve />
          <div>
            <span className="mono">Suggested</span>
            <span className="mock after">
              {f.suggested}
              <I.Ring />
            </span>
          </div>
        </figure>
      )}
      <div className="evidence">
        From your brief <q>{f.evidence}</q>
      </div>
      <div className="point">
        <I.Pen />
        <div>
          <b>Suggested change</b>
          <p>{f.change}</p>
        </div>
      </div>
      <div className="point">
        <I.Test />
        <div>
          <b>How to test</b>
          <p>{f.test}</p>
        </div>
      </div>
      <div className="point">
        <I.Question />
        <div>
          <b>What to verify</b>
          <p>{f.verify}</p>
        </div>
      </div>
      {output.findings.length > 1 && (
        <div className="next">
          {output.findings.map(
            (item, i) =>
              i !== index && (
                <button
                  key={i}
                  onClick={() => {
                    set(i);
                    requestAnimationFrame(() =>
                      document.getElementById("finding")?.focus(),
                    );
                  }}
                >
                  <Priority value={item.priority} />
                  <span>{item.finding}</span>
                  <I.Right />
                </button>
              ),
          )}
        </div>
      )}
      <details>
        <summary>Original response</summary>
        <div className="sample">{output.text}</div>
      </details>
    </article>
  );
}
