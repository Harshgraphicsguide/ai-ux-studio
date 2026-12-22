import { describe, it, expect, afterEach, vi } from "vitest";
import {
  render,
  screen,
  fireEvent,
  cleanup,
  act,
} from "@testing-library/react";
import { App } from "../src/App";
import { access, parse, prompt, request, sample, explain } from "../src/review";
import type {
  ChatResponse,
  ProviderSession,
  ConnectionState,
} from "@tensorpass/aiconnect";
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
const finding = `Priority: High
Category: Clarity
Finding: Say what happens
Evidence: Continue
Impact: The action may surprise shoppers.
Change: Name the action.
Current: Continue
Suggested: Place order
Test: Ask what happens next.
Verify: Is a payment taken?`;
function answer(
  content = finding,
  finishReason: ChatResponse["finishReason"] = "stop",
): ChatResponse {
  return {
    model: "test",
    message: { role: "assistant", content },
    finishReason,
  };
}
const session = (chat: ProviderSession["chat"]): ProviderSession => ({
  providerId: "test",
  model: "test",
  chat,
});
const mock = session(async () => answer());
describe("Guest access", () => {
  it.each(["checking", "disconnected", "connecting", "noWallet"] as const)(
    "blocks %s without a guest session",
    (status) => expect(access({ status }).session).toBeUndefined(),
  );
  it("never borrows a connected account", () =>
    expect(
      access({ status: "connected", providerName: "other", session: mock })
        .session,
    ).toBeUndefined());
  it.each([null, 1, 2])("accepts a valid offer with count %s", (left) =>
    expect(
      access({ status: "noWallet", free: { session: mock, left } }).session,
    ).toBe(mock),
  );
  it.each(["free_refused", "free_used", "free_busy"] as const)(
    "blocks %s",
    (ended) => {
      const route = access({ status: "noWallet", free: { left: 0, ended } });
      expect(route.session).toBeUndefined();
      expect(route.info).toBeTruthy();
    },
  );
  it.each([
    "provider_refused",
    "conversation_too_long",
    "answer_interrupted",
    "free_busy",
    "site_daily_limit",
    "free_refused",
    "wallet_stopped",
    "provider_down",
  ])("sanitizes %s", (code) =>
    expect(explain({ code, message: "PRIVATE" })).not.toContain("PRIVATE"),
  );
});
describe("Review handling", () => {
  it("orders supported findings and accepts bold headings", () =>
    expect(
      parse(
        finding.replace("High", "Low") +
          "\n" +
          finding.replace("Priority:", "**Priority:**"),
        sample,
      ).map((f) => f.priority),
    ).toEqual(["High", "Low"]));
  it("hides a replacement when the old label is absent", () =>
    expect(
      parse(finding.replace("Current: Continue", "Current: Confirm"), sample)[0]
        .current,
    ).toBeUndefined());
  it.each([
    "unformatted",
    finding.replace("Evidence: Continue", "Evidence: charged"),
    finding.repeat(5),
    "__proto__: unsafe",
  ])("uses plain text fallback %#", (v) =>
    expect(parse(v, sample)).toEqual([]),
  );
  it.each(["length", "toolCalls", "contentFilter", "stop"] as const)(
    "never completes invalid output %s",
    async (r) => {
      const out = await request(
        session(async () => answer(r === "stop" ? " " : "hidden", r)),
        sample,
        new AbortController().signal,
        () => {},
      );
      expect(out.output).toBeUndefined();
      if (r !== "length") expect(out.partial).toBeFalsy();
    },
  );
  it("handles timeout without a cooperating provider", async () => {
    const c = new AbortController();
    const work = request(
      session(() => new Promise(() => {})),
      sample,
      c.signal,
      () => {},
    );
    c.abort(new DOMException("timeout", "TimeoutError"));
    expect((await work).error).toContain("timed out");
  });
});
function setup(chat: ProviderSession["chat"]) {
  let listener = () => {};
  const client = {
    state: {
      status: "noWallet",
      free: { session: session(chat), left: 1 },
    } as ConnectionState,
    subscribe(fn: (s: ConnectionState) => void) {
      listener = () => fn(client.state);
      return () => {};
    },
  };
  render(<App connect={() => client} />);
  return (s: ConnectionState) => {
    client.state = s;
    act(() => listener());
  };
}
const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));
function start() {
  click("Use sample");
  click("Review this screen");
}
describe("Workspace", () => {
  it("rejects blank input, missing images and implicit submits", () => {
    const chat = vi.fn(mock.chat);
    setup(chat);
    click("Review this screen");
    expect(screen.getByText("Choose a screen type.")).toBeTruthy();
    fireEvent.drop(screen.getByLabelText("Screen description"), {
      dataTransfer: { files: [new File(["x"], "image.png")] },
    });
    expect(screen.getByText(/attachment was skipped/)).toBeTruthy();
    fireEvent.keyDown(screen.getByLabelText("Design goal"), { key: "Enter" });
    expect(chat).not.toHaveBeenCalled();
  });
  it("sends exactly the preview text once and finishes at zero remaining", async () => {
    const p = Promise.withResolvers<ChatResponse>();
    const chat = vi.fn<ProviderSession["chat"]>(({ onText }) => {
      onText?.("test");
      return p.promise;
    });
    const emit = setup(chat);
    start();
    fireEvent.submit(document.querySelector("form")!);
    expect(chat).toHaveBeenCalledTimes(1);
    expect(chat.mock.calls[0][0].messages).toEqual([
      { role: "user", content: prompt(sample) },
    ]);
    expect(screen.getByText("Receiving feedback…")).toBeTruthy();
    emit({ status: "noWallet", free: { ended: "free_used", left: 0 } });
    p.resolve(answer());
    expect(await screen.findByText("Say what happens")).toBeTruthy();
    expect(screen.getByText("0 reviews left")).toBeTruthy();
    expect(screen.queryByText("Review again")).toBeNull();
  });
  it("ignores a cancelled answer and preserves the draft", async () => {
    const p = Promise.withResolvers<ChatResponse>();
    setup(() => p.promise);
    start();
    fireEvent.click(screen.getAllByText("Stop review")[0]);
    await screen.findByText(/Review stopped. Your draft/);
    await act(async () => {
      p.resolve(answer());
      await p.promise;
    });
    expect(screen.queryByText("Say what happens")).toBeNull();
    expect(screen.getByDisplayValue(sample.goal)).toBeTruthy();
  });
  it("preserves a successful snapshot on a failed revision", async () => {
    const chat = vi
      .fn(mock.chat)
      .mockResolvedValueOnce(answer())
      .mockRejectedValueOnce({ code: "provider_down" });
    setup(chat);
    start();
    await screen.findByText("Say what happens");
    fireEvent.change(screen.getByLabelText("Design goal"), {
      target: { value: "Revised goal" },
    });
    expect(screen.getByText("Compare with submitted brief")).toBeTruthy();
    click("Review revision");
    await screen.findByText("Retry review");
    expect(screen.getByText("Say what happens")).toBeTruthy();
    expect(screen.getByDisplayValue("Revised goal")).toBeTruthy();
    expect(chat).toHaveBeenCalledTimes(2);
  });
  it("safely shows original text and never interprets HTML", async () => {
    setup(async () => answer("<script>alert(1)</script>"));
    start();
    await screen.findByText("<script>alert(1)</script>");
    expect(document.querySelector("article script")).toBeNull();
  });
});
describe("Local controls and recovery", () => {
  it("retains the draft when guest eligibility disappears before sending", () => {
    const chat = vi.fn(mock.chat);
    const emit = setup(chat);
    click("Use sample");
    emit({ status: "connected", providerName: "other", session: mock });
    fireEvent.submit(document.querySelector("form")!);
    expect(chat).not.toHaveBeenCalled();
    expect(screen.getByDisplayValue(sample.description)).toBeTruthy();
    expect(screen.getByText(/will not use it/)).toBeTruthy();
  });
  it("checks again without sending anything or losing the draft", () => {
    const chat = vi.fn(mock.chat);
    const emit = setup(chat);
    click("Use sample");
    emit({ status: "noWallet", free: { left: 0, ended: "free_busy" } });
    click("Check again");
    expect(screen.getByDisplayValue(sample.description)).toBeTruthy();
    expect(chat).not.toHaveBeenCalled();
  });
  it("preserves draft across offline and online events", () => {
    const chat = vi.fn(mock.chat);
    setup(chat);
    click("Use sample");
    const online = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    fireEvent(window, new Event("offline"));
    expect(screen.queryByText("Review this screen")).toBeNull();
    online.mockReturnValue(true);
    fireEvent(window, new Event("online"));
    expect(screen.getByDisplayValue(sample.goal)).toBeTruthy();
    expect(screen.getByText("Review this screen")).toBeTruthy();
    expect(chat).not.toHaveBeenCalled();
  });
  it("navigates between findings without spending another request", async () => {
    const chat = vi.fn(async () =>
      answer(
        finding +
          "\n" +
          finding
            .replace("High", "Medium")
            .replace("Say what happens", "Explain terms"),
      ),
    );
    setup(chat);
    start();
    await screen.findByText("Say what happens");
    fireEvent.click(screen.getByText("Explain terms"));
    expect(screen.getByRole("heading", { name: "Explain terms" })).toBeTruthy();
    expect(chat).toHaveBeenCalledTimes(1);
  });
  it("keeps a partial answer separate from completed reviews", async () => {
    setup(async () => answer("Shortened", "length"));
    start();
    await screen.findByText("Incomplete text");
    expect(screen.queryByText("Copy review")).toBeNull();
    expect(screen.getByDisplayValue(sample.description)).toBeTruthy();
  });
  it("restores guest eligibility after an SDK update", () => {
    const emit = setup(mock.chat);
    emit({ status: "checking" });
    expect(screen.queryByText("Review this screen")).toBeNull();
    emit({ status: "noWallet", free: { session: mock, left: null } });
    expect(screen.getByText("Review this screen")).toBeTruthy();
    expect(screen.getByText(/Allowance checked on send/)).toBeTruthy();
  });
  it("shows useful guidance with no site key", () => {
    render(<App connect={() => null} />);
    expect(screen.getByText(/Check the site key/)).toBeTruthy();
    expect(screen.queryByText("Review this screen")).toBeNull();
  });
});
import text from "./checkout.txt?raw";
import { cautions, copyReview, placeholder } from "../src/quality";
import { Result } from "../src/Result";
describe("Captured guest review", () => {
  const findings = parse(text, sample);
  const output = { findings, text, brief: sample };
  it("preserves all three live findings in priority order", () => {
    expect(findings.map((f) => f.priority)).toEqual(["High", "High", "Medium"]);
    expect(findings.map((f) => f.category)).toEqual([
      "Unexpected action",
      "Missing confirmation",
      "Accessibility",
    ]);
  });
  it("calls out missing evidence for payment and reversibility", () => {
    expect(cautions(findings[0], sample)).toHaveLength(2);
    expect(cautions(findings[1], sample)).toHaveLength(0);
    expect(
      cautions(findings[0], {
        ...sample,
        description: "A charge is irreversible.",
      }),
    ).toHaveLength(0);
  });
  it("retains the actual source when copying cautions", () => {
    expect(copyReview(output)).toContain("Check before using");
    expect(copyReview(output).endsWith(text)).toBe(true);
  });
  it.each(["$XX.XX", "[amount]", "{total}", "TBD"])(
    "detects a placeholder %s",
    (v) => expect(placeholder(v)).toBe(true),
  );
  it("keeps real labels visible, drops the placeholder graphic and preserves raw text", () => {
    render(<Result output={output} />);
    expect(screen.getByText("Place Order")).toBeTruthy();
    fireEvent.click(screen.getByText(findings[2].finding));
    expect(document.querySelector("figure")).toBeNull();
    expect(screen.getByText(/contains a placeholder/)).toBeTruthy();
    expect(document.querySelector("details .sample")?.textContent).toBe(text);
  });
  it("never calls a price like $14.90 a placeholder", () =>
    expect(placeholder("Pay $14.90")).toBe(false));
});
describe("Review evidence boundaries", () => {
  it.each(["Discontinue", "Continued", "Continue2", "éContinue", "Continue_1"])(
    "does not cite Continue inside %s",
    (label) => {
      const brief = { ...sample, description: `The button reads “${label}”.` };
      expect(parse(finding, brief)).toEqual([]);
    },
  );
  it("keeps valid evidence but hides a partial current label", () => {
    const brief = { ...sample, description: "Choose Discontinue." };
    const [item] = parse(
      finding.replace("Evidence: Continue", "Evidence: Discontinue"),
      brief,
    );
    expect(item.evidence).toBe("Discontinue");
    expect(item.current).toBeUndefined();
    expect(item.suggested).toBeUndefined();
  });
  it("finds a later complete label and treats punctuation literally", () => {
    const brief = {
      ...sample,
      description: "Discontinue or CONTINUE? Price $5.00.",
    };
    expect(
      parse(finding.replace("Evidence: Continue", "Evidence: $5.00"), brief)[0]
        .current,
    ).toBe("Continue");
    expect(
      parse(finding.replace("Evidence: Continue", "Evidence: $5X00"), brief),
    ).toEqual([]);
  });
});

describe("Payment contradictions", () => {
  const item = {
    ...parse(finding, sample)[0],
    impact: "Tapping the button will charge the shopper immediately.",
    verify: "Is the action clear?",
  };
  it.each([
    "No payment is taken at this step.",
    "We do not charge your card until delivery.",
    "Your card won’t be charged today.",
    "There is no immediate charge.",
    "Payment is not collected here.",
    "We don't take payment at checkout.",
    "Payment won't be processed until delivery.",
    "The shopper pays later.",
  ])("flags a charge claim against %s", (description) => {
    expect(cautions(item, { ...sample, description }).join(" ")).toMatch(
      /payment timing/i,
    );
  });
  it("shows the warning in the review and includes it in copied text", () => {
    const output = {
      brief: {
        ...sample,
        description: "Continue. No payment is taken at this step.",
      },
      text: item.impact,
      findings: [item],
    };
    render(<Result output={output} />);
    expect(screen.getByText(/payment timing/i)).toBeTruthy();
    expect(copyReview(output)).toContain("payment timing");
    expect(copyReview(output).endsWith(item.impact)).toBe(true);
  });
  it.each([
    "Payment is collected now.",
    "Payment is not refundable. The card is charged now.",
    "No confirmation is needed. Your card is charged immediately.",
  ])("accepts supported payment in %s", (description) => {
    expect(cautions(item, { ...sample, description })).toEqual([]);
  });
  it.each([
    "No payment is taken here.",
    "Does this charge the shopper?",
    "The shopper pays later.",
    "The action is unclear.",
  ])("does not warn on %s", (impact) => {
    expect(
      cautions(
        { ...item, impact },
        { ...sample, description: "No payment is taken here." },
      ),
    ).toEqual([]);
  });
});

describe("Local screenshot", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  function init() {
    const revoke = vi.fn();
    let n = 0;
    class LocalURL extends URL {
      static createObjectURL() {
        return "blob:reference-" + ++n;
      }
      static revokeObjectURL = revoke;
    }
    vi.stubGlobal("URL", LocalURL);
    const decode = vi.fn(async () => {});
    vi.stubGlobal(
      "Image",
      class {
        decode = decode;
      },
    );
    const chat = vi.fn(mock.chat);
    setup(chat);
    click("Use sample");
    function choose(type = "image/png") {
      fireEvent.change(document.querySelector("input[type=file]")!, {
        target: {
          files: [new File(["private-pixels"], "private.png", { type })],
        },
      });
    }
    return { revoke, decode, chat, choose };
  }
  it("keeps the exact same four-field request with a screenshot", async () => {
    const { choose, chat } = init();
    choose();
    await screen.findByAltText("Local reference");
    expect(chat).not.toHaveBeenCalled();
    click("Review this screen");
    expect(chat.mock.calls[0][0].messages).toEqual([
      { role: "user", content: prompt(sample) },
    ]);
    await screen.findByText("Say what happens");
    expect(screen.getByAltText("Local reference")).toBeTruthy();
  });
  it("retains the last valid screenshot after invalid replacements", async () => {
    const { choose, decode, revoke } = init();
    choose();
    const img = await screen.findByAltText("Local reference");
    choose("image/svg+xml");
    expect(screen.getByText(/Choose a PNG/)).toBeTruthy();
    decode.mockRejectedValueOnce(new Error());
    choose();
    await screen.findByText(/couldn’t be opened/);
    expect(img.getAttribute("src")).toBe("blob:reference-1");
    expect(revoke).toHaveBeenCalledWith("blob:reference-2");
  });
  it("releases replaced and removed images", async () => {
    const { choose, revoke } = init();
    choose();
    await screen.findByAltText("Local reference");
    await act(async () => choose());
    expect(revoke).toHaveBeenCalledWith("blob:reference-1");
    click("Remove");
    expect(revoke).toHaveBeenCalledWith("blob:reference-2");
    expect(screen.queryByAltText("Local reference")).toBeNull();
  });
  it("clears the reference on confirmed reset", async () => {
    // jsdom lacks native modal methods.
    const prototype = HTMLDialogElement.prototype;
    Object.defineProperties(prototype, {
      showModal: {
        configurable: true,
        value(this: HTMLDialogElement) {
          this.open = true;
        },
      },
      close: {
        configurable: true,
        value(this: HTMLDialogElement) {
          this.open = false;
          this.dispatchEvent(new Event("close"));
        },
      },
    });
    try {
      const { choose, revoke } = init();
      choose();
      await screen.findByAltText("Local reference");
      click("Reset");
      click("Clear workspace");
      expect(revoke).toHaveBeenCalledWith("blob:reference-1");
      expect(screen.queryByAltText("Local reference")).toBeNull();
    } finally {
      Reflect.deleteProperty(prototype, "showModal");
      Reflect.deleteProperty(prototype, "close");
    }
  });
});
