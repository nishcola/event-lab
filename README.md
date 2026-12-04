# Event Lab

Event Lab is an interactive fundraiser simulation for high school learners practicing spreadsheet debugging. Start with the shirt order or pick any of the eleven interactive stations on the homepage. In each station, change a scenario, inspect the calculation, repair the formula, and design a test that exposes the original mistake. Every station opens with a short guide and example inputs learners can load. The guide then stays beside the activity on larger screens and at the top on phones, updating as learners move through each step. The event report shows verified totals and the mistakes exposed by the learner's own tests.

The homepage follows a numbered path through four stages to opening day, highlighting the next station and showing overall progress. Sections reveal as you scroll, with motion disabled when the browser requests reduced motion. The header provides a light/dark theme toggle and a Reset progress button on every screen. The theme follows your system until you choose one, then saves your preference on this device. Reset asks for confirmation before clearing station drafts, tests, and completions; it preserves your theme and unrelated browser storage.

Each station includes a starter example, a plain-language explanation of the mistake, repair controls that do not require typing formula syntax, and suggested tests with explanations. A checklist shows which mistakes the saved inputs catch and whether enough useful tests have been saved. See [the station walkthrough review](docs/station-usability-review.md) for the station-by-station changes and the remaining learner validation.

| Phase | Stations |
| --- | --- |
| Setup | Merch desk, Supply room, Box office |
| Purchasing | Snack stand, Print desk, Refund desk |
| Event operations | Check-in, Room map, Volunteer desk |
| Closeout | Sponsor desk, Closeout booth |

## Run locally

Use Node.js 22 or later.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. For the live presentation, prepare the static export on the presentation laptop while dependencies are available. The export includes the font, case data, and evaluator. It uses no network services, accounts, or runtime AI.

```sh
npm run build
npm run preview
```

Open http://127.0.0.1:4173. Keep that address for saved progress. The preview serves `out/` over the laptop's loopback interface and can run with Wi-Fi off. When a browser blocks storage, the current session still works.

## How verification works

`lib/cases.ts` and `lib/stations.ts` define the inputs, independent reference calculations, and plausible faulty formulas for each station. `lib/formula.ts` parses formulas without executing arbitrary JavaScript. The trace records which cells the evaluator actually reads, including the row it reads after a copy. `lib/progress.ts` keeps the current draft, saved tests, and first-check result in versioned browser storage.

For each saved input, the app compares each faulty formula with the authored rule. A test exposes a mistake if it produces a different output. The box office and closeout booth require two distinct useful inputs whose combined results expose both mistakes. Formula correctness is checked independently on the event plan, learner-saved inputs, and additional scenarios. The checks provide evidence across the scenarios evaluated.

## Verify the prototype

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The Playwright test uses the local static preview and covers the numbered path, scroll reveals, reduced motion, theme persistence and synchronization, instructions, all eleven stations, weak-test feedback, reload, the final report, offline completion, mobile layout, and progress reset with shared tabs or session-only storage. An additional walkthrough completes every station on desktop and mobile using the guided repair and test controls. It captures visual checks in `/tmp/event-lab-*.png` and `/tmp/event-lab-stations/`. Chromium installation is needed only for browser tests.

## Learner pilot and live presentation

Start each participant at the first station without coaching. Observe whether they change an input, notice the mismatch, and can explain it within one minute. Before and after practice, offer two different short scenarios of comparable difficulty and ask the participant to choose an input that makes two formulas disagree. For example, one scenario can use a per-order packing fee and the other can use a one-time delivery charge. Change the values and surface context so that success requires transferring the method. Record anonymous counts and explanations, then document a design change based on a pattern you observed. Treat results from the planned five to eight learners as formative feedback.

| Time | Live demo |
| --- | --- |
| 0:00 to 1:00 | Explain the learning challenge and show the initial $48 shirt quote. |
| 1:00 to 3:00 | Select $5 shipping, see the quote jump to $68, trace the $20 difference beyond the shirt subtotal, then repair the formula to get $53. |
| 3:00 to 5:00 | Save a one-shirt test and show how the original formula slips through. Save a multi-shirt test to expose the original mistake. Explain how the evaluator compares outputs to calculate test coverage. |
| 5:00 to 7:00 | Show the two different box office tests, the opening report, and any pilot findings and design revisions. |

Rehearse with Wi-Fi off on the battery-powered presentation laptop and leave time to recover by relaunching the static preview. Each presenter should be ready to explain how a test input becomes a worksheet, how a copied address is resolved, and how outputs become evidence for the three-minute interview.

Check the applicable TSA General Rules, Honor Statement, and submission deadline before preparing the permitted source repository URL or code PDF. Record dependencies, font and icon sources, and actual AI assistance, including ChatGPT support for planning, implementation, and tests. Complete the official Resources and AI Reflection form within the event packet's four-page limit. The team should document its own review, decisions, and changes.
