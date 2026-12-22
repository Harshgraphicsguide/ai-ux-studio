# What does “Continue” do?

**Harsh Joshi · Product design and implementation · AI UX Studio**

On the sample checkout, tapping Continue places the order. The AI caught the ambiguous label and assumed payment happened immediately. That gap shaped the review experience.

## Design question

Can a designer or small product team identify which recommendation to test and which premise to challenge? I chose the TensorPass guest route to reduce setup friction. This left the review dependent on a written description. A local screenshot helps the author describe relevant details while keeping the image out of the request.

![Brief with a fictional checkout](public/case-study/brief.png)

## Interaction and system

A designer enters a goal, audience, screen type and description, previews the outgoing text and explicitly submits. The result pairs severity with an excerpt, a suggested change and a test. A failed revision preserves the previous result and edited draft.

The desktop layout keeps the brief beside the findings. Mobile tabs give each task its own space. Inter carries controls and evidence, Newsreader marks key ideas, and a blue accent ties together light and dark surfaces. Written severity labels supplement colour.

## What the first response changed

The original React run returned three findings. Two overlapped. I would test “Place Order” before adding a confirmation step. The brief already includes the items and total, and says nothing about payment timing or reversibility.

![Replayed answer and the new caution](public/case-study/review.png)

I added payment and reversibility cautions, carried them into copied reviews and hid placeholder labels. React renders text safely. The TypeScript parser requires an excerpt from the brief and falls back to the original answer when structure fails. An excerpt can still support a flawed inference.

## Evidence and next steps

The initial release passed 55 automated tests. After testing partial-word citations and conflicting payment claims, I added 23 regression cases for a total of 78. Desktop and mobile Chrome replays used the saved response through the local test route. The SDK withheld guest access in automated production checks. A later [live checkout submission on GitHub Pages](https://harshgraphicsguide.github.io/ai-ux-studio/case-study/#live) returned two high-priority findings and one medium-priority finding. Studio flagged the placeholder price in the [production response](public/case-study/live-response.txt) and retained the review when the guest allowance reached zero. These two runs cannot establish a change in prompt quality.

In a later session, ask what leaves the browser, which advice the designer trusts and what evidence supports it. Separately, ask shoppers to predict the effect of each label before tapping. No participant feedback or conversion change has been measured.

[Mobile result](public/case-study/mobile.png) · [Guest privacy and unavailable state](public/case-study/guest.png) · [Earlier local response](tests/checkout.txt)
