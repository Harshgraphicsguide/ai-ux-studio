# AI UX Studio

Review one interface decision with TensorPass AI Connect. Describe a screen, inspect the outgoing text and compare a recommendation with the words that support it. An optional screenshot stays in the current tab.

[Open AI UX Studio](https://harshgraphicsguide.github.io/ai-ux-studio/) · [Interactive case study](https://harshgraphicsguide.github.io/ai-ux-studio/case-study/) · [Design notes](CASE-STUDY.md) · [Recorded answer](tests/checkout.txt)

![Checkout review in the saved-response environment](public/case-study/review.png)

## Try it locally

Use Node.js 26.5.0 as tested, npm and a modern desktop browser. Run from this directory.

~~~sh
npm ci --ignore-scripts
npm test
npm run dev
~~~

For the **no-quota replay**, open http://127.0.0.1:5184/tests/replay.html and check the Test replay banner. Choose Use sample before adding [the fictional screenshot](public/case-study/checkout.png). Enlarge it, preview the text and select Review this screen. The unchanged sample returns the recorded response. Editing it exercises the failure path. This route is excluded from production.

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
- Windows, Chrome 159, production build and 55 automated tests passed. The earlier live React checkout run used the Windows in-app browser. Updated screenshot checks used saved data. No participant, physical phone or deployed-origin results are claimed.

[Guest recovery](public/case-study/guest.png) · [Input](public/case-study/brief.png) · [Output](public/case-study/review.png) · [Mobile](public/case-study/mobile.png)

GitHub Pages serves the production build from main /docs. To refresh it, run `npm run build -- --outDir docs` with the configured public site key and restore the empty docs/.nojekyll file. The built JavaScript includes the domain-bound public site identifier. Keep .env.local out of Git.

Third-party notices and font licenses live in public. Keep them with any build.
