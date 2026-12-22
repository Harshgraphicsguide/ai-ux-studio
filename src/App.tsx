import { copyReview } from "./quality";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type FormEvent,
} from "react";
import type { AiConnect } from "@tensorpass/aiconnect";
import * as I from "./icons";
import {
  access,
  blank,
  briefText,
  keys,
  labels,
  prompt,
  request,
  sample,
  type Access,
  type Brief,
  type Output,
} from "./review";
import { Result } from "./Result";
import { Reference } from "./Reference";

type Client = Pick<AiConnect, "state" | "subscribe">;
type Modal = {
  title: string;
  content: ReactNode;
  confirm?: string;
  action?: () => void;
};
const unavailable: Access = {
  label: "Guest unavailable",
  info: "The guest connection could not start. Check the site key or contact the site owner.",
};
const inspect = (c: Client | null) => (c ? access(c.state) : unavailable);
const help = {
  title: "How reviews work",
  content: (
    <>
      <p>
        Describe one screen in words. Use a fictional example or remove
        identifying details. Your brief stays in memory until you submit it,
        reset it or leave the page.
      </p>
      <p>
        Screenshots stay in this tab. Describe visible details in your notes.
        Preview the text before sending. TensorPass routes each request to a
        free AI provider. It may count even if interrupted. No wallet connection
        is required.
      </p>
      <p>
        Check the suggestions against your original brief. These are design
        hypotheses, not an accessibility audit. Editing and comparing locally
        uses no reviews.
      </p>
    </>
  ),
};
const privacy = {
  title: "Guest privacy",
  content: (
    <>
      <p>
        Opening this page loads the TensorPass SDK and may share site
        information. The SDK can store allowance information in your browser.
      </p>
      <p>
        Submitting sends the instructions and your four fields through
        TensorPass. It checks your IP address and a device fingerprint hash. A
        free AI provider may use prompts for training.
      </p>
      <p>
        Never enter private or confidential material. This app keeps drafts and
        results in this tab only. Reset cannot recall a submission or change
        your allowance.
      </p>
      <a href="https://tensorpass.app/privacy" rel="noreferrer" target="_blank">
        TensorPass privacy policy ↗
      </a>
    </>
  ),
};
function Dialog({ modal, close }: { modal: Modal; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby="dialogtitle" onClose={close}>
      <div className="row">
        <h2 id="dialogtitle">{modal.title}</h2>
        <button
          aria-label="Close"
          className="icon"
          onClick={() => ref.current?.close()}
        >
          <I.Close />
        </button>
      </div>
      {modal.content}
      {modal.action && (
        <div className="row">
          <button onClick={() => ref.current?.close()}>Cancel</button>
          <button
            className="primary"
            onClick={() => {
              ref.current?.close();
              modal.action?.();
            }}
          >
            {modal.confirm}
          </button>
        </div>
      )}
    </dialog>
  );
}
export function App({ connect }: { connect: () => Client | null }) {
  const [client, setClient] = useState(connect);
  const [route, setRoute] = useState(() => inspect(client));
  const [dark, setDark] = useState(
    () => window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false,
  );
  const [tab, setTab] = useState("brief");
  const [draft, setDraft] = useState<Brief>(blank);
  const [hasReference, setReference] = useState(false);
  const [revision, resetReference] = useState(0);
  const [modal, setModal] = useState<Modal | null>(null);
  const [invalid, validate] = useState(false);
  const [warning, warn] = useState("");
  const [notice, tell] = useState("");
  const [stage, setStage] = useState("");
  const [error, fail] = useState("");
  const [partial, setPartial] = useState("");
  const [result, save] = useState<Output>();
  const [count, increment] = useState(0);
  const task = useRef<AbortController | null>(null);
  const [online, setOnline] = useState(navigator.onLine);
  const [cool, hold] = useState(false);
  const busy = !!stage;
  const changes = keys.filter((k) => draft[k] !== result?.brief[k]);
  const revised = result && changes.length > 0;
  const missing = keys.filter((k) => !draft[k].trim());
  const blocked = !route.session && !route.checking;
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("offline", update);
    window.addEventListener("online", update);
    return () => {
      task.current?.abort();
      window.removeEventListener("offline", update);
      window.removeEventListener("online", update);
    };
  }, []);
  useEffect(() => {
    const refresh = () => setRoute(inspect(client));
    refresh();
    const unsubscribe = client?.subscribe(refresh);
    const t = setTimeout(() => {
      if (client?.state.status === "checking")
        setRoute({
          label: "Check delayed",
          info: "Guest access is taking longer than expected.",
        });
    }, 12000);
    return () => {
      clearTimeout(t);
      unsubscribe?.();
    };
  }, [client]);
  useEffect(() => {
    if (!cool) return;
    const id = setTimeout(() => hold(false), 15000);
    return () => clearTimeout(id);
  }, [cool]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => tell(""), 3500);
    return () => clearTimeout(t);
  }, [notice]);
  function go(target: string, id?: string) {
    setTab(target);
    requestAnimationFrame(() => {
      if (id) document.getElementById(id)?.focus();
      else if (window.matchMedia?.("(max-width:900px)").matches)
        window.scrollTo(0, 0);
    });
  }
  function clearFeedback() {
    fail("");
    setPartial("");
    warn("");
    validate(false);
    tell("");
  }
  function load(isSample: boolean) {
    const apply = () => {
      setDraft(isSample ? sample : blank);
      setReference(false);
      resetReference((n) => n + 1);
      save(undefined);
      clearFeedback();
      go("brief", "goal");
    };
    if (hasReference || result || keys.some((k) => draft[k]))
      setModal({
        title: isSample ? "Load checkout sample?" : "Clear this workspace?",
        content: (
          <p>
            Your draft, screenshot and review will be cleared from this tab.
            Your guest allowance stays the same.
          </p>
        ),
        confirm: isSample ? "Load sample" : "Clear workspace",
        action: apply,
      });
    else apply();
  }
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      tell("Copied to clipboard.");
    } catch {
      setModal({
        title: "Copy manually",
        content: (
          <>
            <p>Select the text below to copy it.</p>
            <div className="sample">{text}</div>
          </>
        ),
      });
    }
  }
  function change(k: keyof Brief, v: string) {
    setDraft((prev) => ({ ...prev, [k]: v }));
    fail("");
    setPartial("");
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (task.current) return;
    if (missing.length) {
      validate(true);
      go("brief", missing[0]);
      return;
    }
    if (blocked || route.checking) return;
    const current = inspect(client);
    setRoute(current);
    if (!current.session || !navigator.onLine) return;
    const job = new AbortController();
    task.current = job;
    const timeout = setTimeout(
      () => job.abort(new DOMException("Timed out", "TimeoutError")),
      90000,
    );
    const snapshot = { ...draft };
    clearFeedback();
    setStage("Reviewing your screen…");
    go("review", "status");
    try {
      const response = await request(
        current.session,
        snapshot,
        job.signal,
        () => {
          if (task.current === job) setStage("Receiving feedback…");
        },
      );
      if (task.current !== job) return;
      if (response.output) {
        save(response.output);
        increment((n) => n + 1);
      } else {
        fail(response.error);
        setPartial(response.partial || "");
      }
    } finally {
      clearTimeout(timeout);
      if (task.current === job) {
        task.current = null;
        setStage("");
        setRoute(inspect(client));
        if (["status", "stop"].includes(document.activeElement?.id ?? ""))
          go("review", "resultHeading");
      }
    }
  }
  const edit = (k: keyof Brief) => {
    const props = {
      id: k,
      value: draft[k],
      disabled: busy,
      required: true,
      "aria-invalid": invalid && !draft[k].trim(),
      "aria-describedby": invalid && !draft[k].trim() ? k + "Error" : undefined,
    };
    return (
      <div key={k}>
        <div className="label">
          <label htmlFor={k}>{labels[k]}</label>
          {k === "description" && (
            <small>{draft.description.length} / 800</small>
          )}
        </div>
        {k === "screen" ? (
          <select {...props} onChange={(e) => change(k, e.target.value)}>
            <option value="">Choose a screen</option>
            {[
              "Checkout",
              "Onboarding",
              "Sign in",
              "Search",
              "Settings",
              "Dashboard",
              "Other",
            ].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        ) : k === "description" ? (
          <textarea
            {...props}
            rows={5}
            maxLength={800}
            onChange={(e) => change(k, e.target.value)}
            placeholder="What’s on the screen? Include the exact wording and what happens after the main action."
          />
        ) : (
          <input
            {...props}
            maxLength={150}
            onChange={(e) => change(k, e.target.value)}
            placeholder={
              k === "goal"
                ? "Make checkout clear and predictable"
                : "First-time shoppers on mobile"
            }
          />
        )}
        {props["aria-invalid"] && (
          <p id={k + "Error"} className="notice">
            {k === "screen"
              ? "Choose a screen type."
              : k === "description"
                ? "Describe the screen and its main action."
                : k === "goal"
                  ? "What should this screen help someone do?"
                  : "Who will use this screen?"}
          </p>
        )}
      </div>
    );
  };
  const quota = route.left;
  const stopButton = (
    <button id="stop" type="button" onClick={() => task.current?.abort()}>
      Stop review
    </button>
  );
  return (
    <div
      data-tab={tab}
      className={quota == null ? "unknown" : quota === 0 ? "zero" : ""}
    >
      <header>
        <h1 className="brand">
          <I.Logo />
          AI UX Studio
        </h1>
        <nav aria-label="Preferences">
          <div className="access" role="status">
            <i aria-hidden="true">
              {[1, 2, 3].map((n) => (
                <b
                  key={n}
                  style={{
                    background:
                      n <= (quota ?? 0) ? "var(--blue)" : "var(--edge)",
                  }}
                />
              ))}
            </i>
            {quota != null && <span className="wide">Guest access · </span>}
            <span>{route.label}</span>
          </div>
          <span className="sep" />
          <button
            className="icon"
            aria-label={"Switch to " + (dark ? "light" : "dark") + " mode"}
            onClick={() => setDark(!dark)}
          >
            {dark ? <I.Sun /> : <I.Moon />}
          </button>
          <button
            className="icon"
            aria-label="How reviews work"
            onClick={() => setModal(help)}
          >
            <I.Help />
          </button>
        </nav>
      </header>
      <main>
        <div className="mbar">
          <button aria-pressed={tab === "brief"} onClick={() => go("brief")}>
            <I.File /> Brief
          </button>
          <button aria-pressed={tab === "review"} onClick={() => go("review")}>
            <I.Layers /> Review
          </button>
        </div>
        <section className="brief">
          <div className="row">
            <h2>
              <I.File />
              Design brief
            </h2>
            <button
              className="quiet"
              disabled={busy}
              onClick={() => load(false)}
            >
              <I.Reset /> Reset
            </button>
          </div>
          <Reference key={revision} onChange={setReference} />
          <form
            autoComplete="off"
            noValidate
            onSubmit={submit}
            onKeyDown={(e) => {
              if (e.key === "Enter" && e.target instanceof HTMLInputElement)
                e.preventDefault();
            }}
            onPaste={(e) => {
              warn("");
              if (e.clipboardData.files.length) {
                if (!e.clipboardData.getData("text/plain")) e.preventDefault();
                warn(
                  "The attachment was skipped. Use the screenshot control above for a local reference.",
                );
              }
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              if (e.dataTransfer.files.length) {
                e.preventDefault();
                warn(
                  "The attachment was skipped. Drop a screenshot in the reference area above.",
                );
              }
            }}
          >
            {keys.map(edit)}
            {warning && (
              <p role="alert" className="notice">
                {warning}
              </p>
            )}
            {invalid && missing.length > 0 && (
              <p role="alert" className="notice">
                Complete{" "}
                {missing.map((k) => labels[k].toLowerCase()).join(", ")}.
              </p>
            )}

            {revised && (
              <details>
                <summary>Compare with submitted brief</summary>
                {changes.map((k) => (
                  <div key={k}>
                    <b>{labels[k]}</b>
                    <div className="sample">Previous · {result.brief[k]}</div>
                    <div className="sample">Now · {draft[k] || "Empty"}</div>
                  </div>
                ))}
              </details>
            )}
            <div className="bottom">
              {!busy && (!online || route.info) && (
                <div role="status" className="blocked">
                  {!online
                    ? "You’re offline. Keep editing or copy your brief."
                    : route.info}
                  {online && blocked && (
                    <button
                      type="button"
                      disabled={cool}
                      onClick={() => {
                        hold(true);
                        setClient(connect());
                      }}
                    >
                      {cool ? "Checked just now" : "Check again"}
                    </button>
                  )}
                </div>
              )}
              {error && (
                <p className="notice" role="alert">
                  {error} Your draft is safe. A retry may use another request.
                </p>
              )}
              <div className="row">
                <button
                  type="button"
                  onClick={() =>
                    setModal({
                      title: "What will be sent",
                      content: (
                        <>
                          {hasReference && (
                            <p>
                              The screenshot stays in this tab. Only the text
                              below goes to the AI.
                            </p>
                          )}
                          <div className="sample">{prompt(draft)}</div>
                        </>
                      ),
                    })
                  }
                >
                  <I.Eye />
                  Preview text
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => load(true)}
                >
                  <I.Sample />
                  Use sample
                </button>
              </div>
              {busy ? (
                <button
                  type="button"
                  className="primary mobile"
                  onClick={() => task.current?.abort()}
                >
                  Stop review
                </button>
              ) : blocked || !online ? (
                <button
                  type="button"
                  className="primary"
                  onClick={() => copy(briefText(draft))}
                >
                  <I.Copy />
                  Copy brief
                </button>
              ) : (
                <button
                  className="primary"
                  type="submit"
                  disabled={!!route.checking}
                >
                  {route.checking
                    ? "Checking access…"
                    : error
                      ? "Retry review"
                      : revised
                        ? "Review revision"
                        : result
                          ? "Review again"
                          : "Review this screen"}
                  <I.Arrow />
                </button>
              )}
              <p className="note">
                {route.session &&
                  (quota == null
                    ? "Allowance checked on send. "
                    : route.label + ". ")}
                TensorPass checks your IP and device fingerprint hash. Free
                providers may train on your text. Omit sensitive details.{" "}
                <button type="button" onClick={() => setModal(privacy)}>
                  Privacy details
                </button>
              </p>
            </div>
          </form>
        </section>
        <section className="review">
          <div className="row topline">
            <h2 id="resultHeading" tabIndex={-1}>
              <I.Layers />
              {result && (revised || busy || error)
                ? "Previous review"
                : "UX review"}
            </h2>
            {result && (
              <button
                className="quiet"
                onClick={() => copy(copyReview(result))}
              >
                <I.Copy />
                Copy review
              </button>
            )}
          </div>
          <div id="status" tabIndex={-1} role="status">
            {busy && (
              <div className="row busy">
                <span>{stage}</span>
                {stopButton}
              </div>
            )}
          </div>
          {!busy && error && (
            <div className="blocked">
              {error} Edit your brief or retry if available.
            </div>
          )}
          {!busy && blocked && result && (
            <p className="blocked">
              {route.info} Your last result is still here.
            </p>
          )}
          {partial && (
            <details>
              <summary>Incomplete text</summary>
              <div className="sample">{partial}</div>
            </details>
          )}
          {result ? (
            <>
              {revised && (
                <p className="blocked">
                  This review refers to the submitted version. Compare edits in
                  your brief.
                </p>
              )}
              <Result key={count} output={result} />
            </>
          ) : (
            <div className="empty">
              <I.Empty />
              <h3>
                {busy
                  ? "Checking your brief…"
                  : error
                    ? "No completed review yet."
                    : "Start with one screen."}
              </h3>
              <p>
                {busy
                  ? "You can stop at any time. The attempt may count toward your allowance."
                  : error
                    ? "Your text is still in the brief."
                    : "Describe a screen to get prioritized usability findings, changes to try and questions to verify."}
              </p>
              {!busy && !error && !draft.description && (
                <button onClick={() => load(true)}>
                  Try the checkout sample <I.Arrow />
                </button>
              )}
            </div>
          )}
          {!busy && (
            <button className="mobile edit" onClick={() => go("brief", "goal")}>
              <I.Pen />
              Edit brief
            </button>
          )}
        </section>
      </main>
      <footer>
        <span>Powered by TensorPass AI Connect</span>
        <div className="tool">
          <button onClick={() => copy(briefText(draft))}>
            <I.Copy />
            Copy brief
          </button>
          <button onClick={() => setModal(privacy)}>Privacy</button>
        </div>
      </footer>
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
      {modal && <Dialog modal={modal} close={() => setModal(null)} />}
    </div>
  );
}
