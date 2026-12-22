# AI UX Studio · Five-minute usability session

**For the facilitator.** Invite one or two willing designers individually. Ask permission to take anonymous notes. No recording or real project details are needed. Stop whenever they wish.

## Set up privately

Use Start-Replay.cmd in the project folder. If you extracted the source archive, install its dependencies with npm ci --ignore-scripts first. Open http://127.0.0.1:5184/tests/replay.html and verify the blue Test replay banner. Use only this path. The regular application can send a real request. This replay uses the previously captured checkout response locally. It does not require a site key. Only the unchanged sample returns that answer. Submitting an edited brief deliberately exercises the failed-revision path.

## Read aloud

“We’re testing the design, and you can stop at any point. This is a local replay using fictional data. Your goal is to decide whether a first-time shopper can tell what happens at the end of checkout. Please talk through your decisions.”

1. “Load the checkout example without editing it. Before starting the review, what do you think the real service would receive? What would count against your allowance?”
2. “Get feedback. Which change would you make first? Show me the part of the brief that supports it. What, if anything, would you check before shipping?”
3. “Find another recommendation. How would you decide whether to follow it?”
4. “Revise the description to reflect your preferred wording. Show me what changed. Try reviewing the revision.” Let the planned failure occur without suggesting a recovery.
5. “What happened? Can you find your last review and keep a copy of your new draft? What would you do next?”

Ask which part felt least clear. Explain the staged failure at the end. Reset the replay between participants. Close the terminal when done.

## Anonymous observation sheet

Duplicate this table for each participant. Record what happened before any assistance. Distinguish exact quotes from your interpretation.

| Observation | Notes |
|---|---|
| Participant code, device, width, theme | |
| Predicted data route and allowance | |
| First change and supporting excerpt | |
| Unverified assumption identified independently | |
| Second finding found without help | |
| Compared revision and recovered after error | |
| Hints given and where they paused | |
| Exact words, with permission | |
| Proposed change and reason to retest | |

Look for confusion between order placement and charging, reliance on a placeholder label, or an unexpected second request. Do not read these cues aloud. This is qualitative research. No participant outcomes have been recorded.
