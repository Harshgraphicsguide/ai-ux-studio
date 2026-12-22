# AI UX Studio

Review one interface decision with TensorPass AI Connect. Describe a screen, inspect the outgoing text and compare a recommendation with the words that support it. An optional screenshot stays in the current tab.

[Open AI UX Studio](https://harshgraphicsguide.github.io/ai-ux-studio/) · [Interactive case study](https://harshgraphicsguide.github.io/ai-ux-studio/case-study/) · [Design notes](CASE-STUDY.md) · [Production response](public/case-study/live-response.txt)

![Checkout brief, wording comparison and placeholder warning](public/case-study/Overview.png)

## Verified production review

The [live checkout walkthrough](https://harshgraphicsguide.github.io/ai-ux-studio/case-study/#live) shows a real TensorPass guest response on GitHub Pages. The sample says tapping “Continue” immediately places an order. The model received the written brief only.

| Priority | Finding | Design decision |
| --- | --- | --- |
| High | Immediate order placement | Test whether a clearer label is enough before adding a confirmation step. |
| High | Ambiguous button text | Compare “Continue” with “Place Order”. Ask shoppers to predict the outcome before tapping. |
| Medium | Screen reader clarity | Check the actual accessible name. Studio flagged the model’s `$XX.XX` placeholder and hid the suggested comparison. |

**Sample setup** · [01 Checkout brief](public/case-study/01-Checkout-brief.jpg) · [02 Local reference](public/case-study/02-Local-reference.jpg) · [03 Text preview](public/case-study/03-Text-preview.jpg)

**Completed review** · [04 Predictability](public/case-study/04-Predictability.jpg) · [05 Label comparison](public/case-study/05-Label-comparison.jpg) · [06 Placeholder warning](public/case-study/06-Placeholder-warning.jpg)

**Inspect the result** · [07 Original response](public/case-study/07-Original-response.jpg) · [08 Dark mode](public/case-study/08-Dark-mode.jpg) · [Full response](public/case-study/live-response.txt)

The last five screenshots show one production response. The counter reached zero and the findings remained available. The first three demonstrate the input flow in a separate tab.

## Design process

The design question was whether a reviewer could trace a recommendation back to the brief and decide what to test. The [design walkthrough](https://harshgraphicsguide.github.io/ai-ux-studio/case-study/#decisions) shows how three constraints shaped the interface.

| Observation | Design choice |
| --- | --- |
| Guest access avoids extension setup and supports text in this flow. | Keep a screenshot beside the four fields for reference. Show the exact outgoing prompt before submission. |
| The checkout label is visible, but the outcome of tapping it is hidden. | Ask for a description of the interaction and display a source excerpt with each finding. |
| The first answer assumed an immediate charge. | Flag unsupported payment claims, preserve the original answer and let the designer decide what to verify. |

Desktop pairs the brief and review side by side. Mobile tabs keep both views available. Light and dark themes use written priority labels alongside colour. The hypothesis about how designers use evidence still needs participant testing.

## Development process

1. **Prove the guest path.** Test a fictional checkout prompt through the official SDK before committing to the input flow.
2. **Build the workspace.** Use AI-assisted development with React, TypeScript and Vite. Separate the [brief and review states](src/App.tsx) from [request handling](src/review.ts) and [finding presentation](src/Result.tsx).
3. **Iterate on a real answer.** Replay the [first response](tests/checkout.txt) locally. Refine the prompt, check source excerpts and test interrupted requests without repeated live calls.
4. **Verify and release.** Add the local reference control, verify that the outgoing message is unchanged, run [55 automated tests](tests/studio.test.tsx) and build for GitHub Pages. Compare the [production answer](public/case-study/live-response.txt) with the rendered findings.

## System architecture

GitHub Pages serves a static client. Studio runs in the browser without a custom application server or database.

~~~text
Browser
  Screenshot ──► temporary local preview only
  Four fields ──► validate ──► build prompt ──► preview
                                  │
                          explicit submission
                                  ▼
                       AI Connect guest session
                                  │
                 TensorPass gateway ──► AI provider
                                            │
Browser ◄──────── streamed response via SDK ──┘
  Completed text ──► parse and check ──► findings or plain text
~~~

The [reference component](src/Reference.tsx) owns the image URL. The prompt builder accepts only the typed brief. The [quality checks](src/quality.ts) flag selected claims and placeholders. An excerpt match alone cannot establish that an inference is true.

## TensorPass AI Connect SDK integration

The app uses [@tensorpass/aiconnect 0.1.26](https://github.com/tensorpass/aiconnect). Follow one submission in the [interactive integration walkthrough](https://harshgraphicsguide.github.io/ai-ux-studio/case-study/#sdk).

| Step | Implementation |
| --- | --- |
| Initialize | [main.tsx](src/main.tsx) reads the public site key from `VITE_TENSORPASS_SITE_KEY` and creates `new AiConnect({ siteKey })`. |
| Select access | [App.tsx](src/App.tsx) subscribes to state changes and rechecks on submit. [access()](src/review.ts) accepts an eligible `free.session` only when the SDK reports `noWallet`. Studio never switches to a personal account. |
| Request | [request()](src/review.ts) calls `session.chat()` with a single user message containing `prompt(brief)`. The first `onText` chunk updates progress. An abort signal handles cancellation and a 90-second timeout. |
| Validate | A complete answer requires `finishReason === "stop"`, nonempty text and no tool calls. The parser checks the expected fields and excerpts for one to three findings. Unstructured completed text remains readable. |
| Recover | An interrupted request leaves the prior review and draft in place. The SDK reports guest availability. At zero remaining, the designer can still edit and copy the work. |

## Try it locally

Use Node.js 26.5.0 as tested, npm and a modern desktop browser. Run from this directory.

~~~sh
npm ci --ignore-scripts
npm test
npm run dev
~~~

For the **no-quota replay**, open http://127.0.0.1:5184/tests/replay.html and check the Test replay banner. Choose Use sample before adding [the fictional screenshot](public/case-study/checkout.png). Enlarge it, preview the text and select Review this screen. The unchanged sample returns the [earlier local response](tests/checkout.txt), which differs from the production run. Editing it exercises the failure path. This route is excluded from production.

For **real guest access**, copy .env.example to .env.local and set VITE_TENSORPASS_SITE_KEY to your own domain-bound public identifier from [TensorPass sites](https://plan.tensorpass.app/sites). Never use a private credential. Restart Vite. Use a regular top-level browser on loopback or supported HTTPS. No wallet, provider key or paid dependency is required for the guest path. Availability and allowance depend on TensorPass. Automated browsers can show Guest unavailable. Avoid retries when access is limited.

~~~sh
npm run build
npm run preview
~~~

Open http://127.0.0.1:4183/ for Studio or http://127.0.0.1:4183/case-study/ for the case study. On Windows the included Start-Studio.cmd and Start-Replay.cmd start the respective servers after setup. Rebuild after changes.

## What leaves the browser

Opening Studio initializes the SDK. TensorPass can receive site information and use browser storage for the guest allowance. Submitting a review sends instructions and the four typed fields through TensorPass to a provider. Guest checks can include IP address and a device fingerprint hash. Providers may use prompts for training. Use fictional data. [TensorPass privacy](https://tensorpass.app/privacy)

PNG, JPEG and WebP references up to 10 MB display via a temporary browser URL. There is no image upload, OCR or visual analysis. A replacement, removal, confirmed reset, sample load or page exit releases the reference. Reset cannot recall a request. A stopped or unsuccessful attempt may count.

## Tested environment and deployment

React 19.3.1 · TypeScript 7.1.2 · Vite 8.4.5 · [@tensorpass/aiconnect 0.1.26](https://github.com/tensorpass/aiconnect)

The production build and 78 automated tests passed on Windows. The latest 23 regression cases cover whole-word matching and English payment timing warnings, including copied reviews. These checks are heuristic. Layout checks used Chrome 159. The earlier live React checkout run used the Windows in-app browser. A later guest submission on GitHub Pages returned three navigable findings. Participant and physical phone testing remain pending.

**Earlier local checks** · [Guest recovery](public/case-study/guest.png) · [Input](public/case-study/brief.png) · [Output](public/case-study/review.png) · [Mobile](public/case-study/mobile.png)

GitHub Pages serves the production build from main /docs. To refresh it, run `npm run build -- --outDir docs` with the configured public site key and restore the empty docs/.nojekyll file. The built JavaScript includes the domain-bound public site identifier. Keep .env.local out of Git.

Third-party notices and font licenses live in public. Keep them with any build.
