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

## Implementation and evidence

React 19.3.1 · TypeScript 7.1.2 · Vite 8.4.5 · [@tensorpass/aiconnect 0.1.26](https://github.com/tensorpass/aiconnect)

- src/main.tsx creates the SDK client. src/review.ts selects only the guest session, constructs the text request and parses one to three findings. A malformed answer falls back to escaped plain text.
- src/Reference.tsx owns the local image. src/quality.ts flags selected unsupported assumptions. Exact excerpts and warnings cannot establish factual accuracy or accessibility compliance.
- Windows, Chrome 159, production build and 55 automated tests passed. The earlier live React checkout run used the Windows in-app browser. A later guest submission on GitHub Pages returned three navigable findings. Participant and physical phone testing remain pending.

**Earlier local checks** · [Guest recovery](public/case-study/guest.png) · [Input](public/case-study/brief.png) · [Output](public/case-study/review.png) · [Mobile](public/case-study/mobile.png)

GitHub Pages serves the production build from main /docs. To refresh it, run `npm run build -- --outDir docs` with the configured public site key and restore the empty docs/.nojekyll file. The built JavaScript includes the domain-bound public site identifier. Keep .env.local out of Git.

Third-party notices and font licenses live in public. Keep them with any build.
