# Station walkthrough review

Reviewed December 4, 2026. This is an interface review and browser walkthrough, not a student usability study. It checks that the instructions lead to an observable mistake, a repair that can be built with the visible controls, useful saved tests, and a clear completion action.

The shared flow now explains what a test is and how many are needed before a learner starts. Each station offers a starter example, explains the original mistake, and gives suggested test inputs with a reason to use them. Loading a test changes the inputs; Save test keeps them as evidence. The checklist distinguishes a working repair from tests that catch the required mistakes. Verification feedback links back to the formula or test examples as appropriate.

| Station | Confusion addressed | Guided evidence |
| --- | --- | --- |
| Merch desk | Shipping multiplied along with each shirt; one shirt can hide it. | Build the formula with named pieces; save a group order with shipping. |
| Supply room | The SUM endpoint quietly leaves out notebooks. | Select Sum through Notebooks; test with notebooks present. |
| Box office | Inspection previously opened on the working adult row. Copying, fixed references, and two separate test requirements were unexplained. | Inspection opens on student revenue. Compare original and copied formulas; keep the price row fixed. Save Equal groups and No student sales, with explanations of what each catches. |
| Snack stand | A percentage was easy to mistake for a dollar deduction. | Choose a rule in words; compare 10% of $60 with a flat $10 subtraction. |
| Print desk | The missing setup fee appeared only in the copied flyer formula. | Inspection opens on flyers. Explain why the shared fee stays in row 2; test both jobs with a nonzero fee. |
| Refund desk | A positive input could be mistaken for incoming money. | Explain that refunds reduce receipts; test a $15 outgoing refund. |
| Check-in | The range covers two dimensions, while the old formula counts only early arrivals. | Choose a rectangle covering both gates and both times; test all four counts. |
| Room map | Blocking two seats in each row was confused with blocking two seats total. | Choose rows times usable seats per row; test six rows with blocked seats. |
| Volunteer desk | Reversed division can look right when both counts match. | Explain volunteers per table; test 12 volunteers across 4 tables. |
| Sponsor desk | The match incorrectly included ineligible donations. | Choose matching only eligible donations; include other donations at a nonzero match rate. |
| Closeout booth | Two outgoing amounts and two tests were not clearly separated. | Explain incoming and outgoing money. Save a refund-only test and a booth-fee-only test, each with its own purpose. |

Copied formulas show both output rows and explain the dollar sign next to the row number. Learners can select a repair rule without typing spreadsheet syntax, while the formula field remains available. A goal or budget indicator is explicitly labeled as a workbook estimate until verification. After a successful check, the interface explains that the live numbers now show the event plan and that saved test inputs remain in the test bench.

## Reproduce the checks

Run `npm run build` followed by `npm run test:e2e`. The browser suite includes `tests/stations-browser.mjs`, which walks through all eleven stations at desktop and phone widths using the visible repair controls and test suggestions without typing formulas. It checks insufficient-evidence recovery, an incorrect ticket repair, the copied row selected for inspection, expected final totals, and horizontal overflow. Screenshots are written to `/tmp/event-lab-stations/` for visual review. Unit tests separately verify that every station's suggested inputs are valid and satisfy its evidence rules with the authored repair.

The remaining validation is a learner tryout: observe whether a student can explain why a test catches a mistake and can create a different useful test without choosing a suggested example. Successful automation establishes a working guided path; it does not establish how easy students will find it.
