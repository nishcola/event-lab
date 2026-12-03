import type { Input, Mission } from "./cases";

function count(label: string, cell: string, max: number, min = 0): Input {
  return { label, cell, max, min };
}

function money(label: string, cell: string, max: number): Input {
  return { ...count(label, cell, max), unit: "money" };
}

function percent(label: string, cell: string, rates: readonly number[]): Input {
  return {
    ...count(label, cell, Math.max(...rates)), unit: "percent",
    options: rates.map((value) => ({ value, label: `${value}%` })),
  };
}

export const additionalStations: readonly Mission[] = [
  {
    id: "snacks", title: "Price the snack bundles", location: "Snack stand", phase: "Purchasing",
    skill: "Percentages", metric: "Projected snack revenue", goal: { value: 45, kind: "minimum" },
    objective: "Raise at least $45 from $5 snack bundles after the club discount.",
    outputLabels: ["Snack revenue"], source: "E2", currency: true,
    inputs: [count("Bundles", "B2", 40, 1), percent("Discount", "D2", [0, 5, 10, 15])],
    initial: [20, 0], reveal: [12, 10], eventInputs: [12, 10],
    referenceFormula: "=B2*C2*(1-D2/100)",
    faults: [
      { id: "flat-discount", label: "Treats the percent as a dollar amount", formula: "=B2*C2-D2" },
      { id: "no-discount", label: "Ignores the discount", formula: "=B2*C2" },
    ],
    requiredFaults: ["flat-discount"], requiredTests: 1, verification: [[8, 10], [18, 5], [24, 15]],
    rule: "The discount is a percentage of the entire snack subtotal. A value of 10 means 10 percent.",
    lead: "Set Discount to 10% and Bundles to 12. Compare the amount the spreadsheet takes off with 10% of $60.",
    guide: {
      edit: "Divide the percentage in D2 by 100 to get a decimal. Use that decimal to find or remove the discount on the subtotal.",
      test: "A 10 percent discount on $100 also equals $10. Try a subtotal below or above $100 to expose the flat deduction.",
    },
    takeaway: "A $100 subtotal can hide confusion between a percentage and a dollar amount.",
    createFixture: ([bundles, discount]) => ({
      sheet: [["Sale", "Bundles", "Unit price", "Discount %", "Revenue"], ["Snack packs", bundles, 5, discount, ""]],
      expected: [bundles * 5 * (1 - discount / 100)],
    }),
  },
  {
    id: "printing", title: "Check the print quote", location: "Print desk", phase: "Purchasing",
    skill: "Shared charges", metric: "Combined print quote", goal: { value: 46, kind: "budget" },
    objective: "Keep the combined poster and flyer order within $46, including setup.",
    outputLabels: ["Poster estimate", "Flyer estimate"], source: "D2", target: "D3", currency: true,
    inputs: [count("Posters", "B2", 80), count("Flyers", "B3", 100), money("Setup fee", "E2", 20)],
    initial: [20, 40, 0], reveal: [20, 40, 6], eventInputs: [20, 40, 6],
    referenceFormula: "=B2*C2+E$2",
    faults: [
      { id: "moving-fee", label: "Loses the setup fee when copied", formula: "=B2*C2+E2" },
      { id: "no-fee", label: "Omits both setup charges", formula: "=B2*C2" },
    ],
    requiredFaults: ["moving-fee"], requiredTests: 1, verification: [[30, 80, 4], [12, 52, 9.5], [9, 14, 8]],
    rule: "Every sheet costs $0.50. Each print job adds the same setup fee from E2.",
    lead: "Set Setup fee to $6. Check that both the poster and flyer bills go up by $6.",
    guide: {
      edit: "The posters and flyers need their own sheet counts. The copied formula should keep using the setup-fee row for both jobs.",
      test: "Turn on a setup fee and inspect the flyer estimate. A zero fee can conceal a blank reference in the copied formula.",
    },
    takeaway: "Use a nonzero shared charge to check that a copied formula reads the right cell.",
    createFixture: ([posters, flyers, fee]) => ({
      sheet: [["Job", "Sheets", "Per sheet", "Estimate", "Setup fee"], ["Posters", posters, 0.5, "", fee], ["Flyers", flyers, 0.5, "", ""]],
      expected: [posters * 0.5 + fee, flyers * 0.5 + fee],
    }),
  },
  {
    id: "refunds", title: "Reconcile ticket refunds", location: "Refund desk", phase: "Purchasing",
    skill: "Choosing an operation", metric: "Net ticket receipts", goal: { value: 70, kind: "minimum" },
    objective: "Check whether ticket receipts stay above $70 after refunds.",
    outputLabels: ["Net receipts"], source: "D2", currency: true,
    inputs: [money("Sales received", "B2", 180), money("Refunds issued", "C2", 60)],
    initial: [95, 0], reveal: [95, 15], eventInputs: [95, 15],
    referenceFormula: "=B2-C2",
    faults: [
      { id: "positive-refund", label: "Adds refunds to sales", formula: "=B2+C2" },
      { id: "ignored-refund", label: "Leaves refunds out", formula: "=B2" },
    ],
    requiredFaults: ["positive-refund"], requiredTests: 1, verification: [[85, 20], [60, 13], [105, 7]],
    rule: "Refunds are entered as positive amounts and reduce the money collected.",
    lead: "Set Refunds issued to $15. The money collected should go down by $15.",
    guide: {
      edit: "The refund column shows how much money went out. Choose an operation that reduces the receipts by that amount.",
      test: "Keep gross sales steady and test a positive refund. Check the direction in which net receipts move.",
    },
    takeaway: "Check the direction of a change. Money paid out should decrease the total collected.",
    createFixture: ([sales, refunds]) => ({
      sheet: [["Register", "Sales", "Refunds", "Net"], ["Ticket desk", sales, refunds, ""]],
      expected: [sales - refunds],
    }),
  },
  {
    id: "checkin", title: "Count arrivals at both gates", location: "Check-in", phase: "Event operations",
    skill: "Rectangular ranges", metric: "Guests checked in", goal: { value: 50, kind: "minimum" },
    objective: "Check whether at least 50 guests have arrived across both gates and time slots.",
    outputLabels: ["Total arrivals"], source: "B4", currency: false,
    inputs: [
      count("East gate, early", "B2", 60), count("West gate, early", "B3", 60),
      count("East gate, late", "C2", 60), count("West gate, late", "C3", 60),
    ],
    initial: [22, 18, 0, 0], reveal: [22, 18, 8, 6], eventInputs: [22, 18, 8, 6],
    referenceFormula: "=SUM(B2:C3)",
    faults: [
      { id: "first-window", label: "Counts only early arrivals", formula: "=SUM(B2:B3)" },
      { id: "first-gate", label: "Counts only the east gate", formula: "=SUM(B2:C2)" },
    ],
    requiredFaults: ["first-window"], requiredTests: 1, verification: [[12, 9, 7, 8], [7, 15, 0, 5], [32, 11, 2, 6]],
    rule: "Count every arrival from both gates, in both the early and late time slots.",
    lead: "Set East gate, late to 8. Check whether the spreadsheet counts those eight extra guests.",
    guide: {
      edit: "Choose a rectangular SUM range using the top-left and bottom-right corners of the four arrival counts.",
      test: "Enter a positive late count with early arrivals held constant. Try the west gate too if you want to expose the second mistake.",
    },
    takeaway: "Test the edges of a range in both dimensions when data spans multiple rows and columns.",
    createFixture: ([eastEarly, westEarly, eastLate, westLate]) => ({
      sheet: [["Gate", "Early", "Late"], ["East", eastEarly, eastLate], ["West", westEarly, westLate], ["Total", "", ""]],
      expected: [eastEarly + eastLate + westEarly + westLate],
    }),
  },
  {
    id: "seating", title: "Set up the seating rows", location: "Room map", phase: "Event operations",
    skill: "Grouping repeated changes", metric: "Usable seats", goal: { value: 36, kind: "minimum" },
    objective: "Leave aisle space and still provide 36 usable seats.",
    outputLabels: ["Usable seats"], source: "E2", currency: false,
    inputs: [count("Rows", "B2", 16, 1), count("Seats per row", "C2", 20, 4), count("Blocked seats per row", "D2", 3)],
    initial: [6, 8, 0], reveal: [6, 8, 2], eventInputs: [6, 8, 2],
    referenceFormula: "=B2*(C2-D2)",
    faults: [
      { id: "blocks-once", label: "Removes blocked seats only once", formula: "=B2*C2-D2" },
      { id: "blocks-none", label: "Ignores the blocked seats", formula: "=B2*C2" },
    ],
    requiredFaults: ["blocks-once"], requiredTests: 1, verification: [[9, 6, 2], [3, 14, 3], [12, 10, 1]],
    rule: "Remove the blocked seats from each row before counting the usable seats in the room.",
    lead: "Set Blocked seats per row to 2. With six rows, there should be 12 fewer usable seats.",
    guide: {
      edit: "Use parentheses to calculate the usable seats in one row. Then multiply that result by the number of rows.",
      test: "One row makes both formulas behave alike. Test several rows and a nonzero number of blocked seats.",
    },
    takeaway: "When a rule applies to each row, try multiple rows to see whether the formula applies it the right number of times.",
    createFixture: ([rows, seats, blocked]) => ({
      sheet: [["Room", "Rows", "Seats per row", "Blocked per row", "Usable"], ["Auditorium", rows, seats, blocked, ""]],
      expected: [rows * (seats - blocked)],
    }),
  },
  {
    id: "volunteers", title: "Check table staffing", location: "Volunteer desk", phase: "Event operations",
    skill: "Ratios and units", metric: "Volunteers per table", goal: { value: 2, kind: "minimum" },
    objective: "Plan for an average of at least two volunteers per table.",
    outputLabels: ["Volunteers per table"], source: "D2", currency: false,
    inputs: [count("Volunteers", "B2", 40), count("Tables", "C2", 12, 1)],
    initial: [4, 4], reveal: [12, 4], eventInputs: [12, 4],
    referenceFormula: "=B2/C2",
    faults: [
      { id: "reversed-ratio", label: "Divides tables by volunteers", formula: "=C2/B2" },
      { id: "raw-volunteers", label: "Uses the full volunteer count", formula: "=B2" },
    ],
    requiredFaults: ["reversed-ratio"], requiredTests: 1, verification: [[6, 3], [16, 4], [10, 5]],
    rule: "Volunteers per table means the number of volunteers divided by the number of tables.",
    lead: "Set Volunteers to 12 and leave Tables at 4. Check whether the spreadsheet shows 3 volunteers per table.",
    guide: {
      edit: "Read the unit aloud as “volunteers per table.” Put the volunteer count first in the division and the table count after it.",
      test: "Equal counts give 1 in both directions. Use unequal counts to test the division order.",
    },
    takeaway: "Choosing different counts makes it easier to detect a reversed ratio.",
    createFixture: ([volunteers, tables]) => ({
      sheet: [["Shift", "Volunteers", "Tables", "Volunteers per table"], ["Opening shift", volunteers, tables, ""]],
      expected: [volunteers / tables],
    }),
  },
  {
    id: "sponsors", title: "Check the sponsor match", location: "Sponsor desk", phase: "Closeout",
    skill: "Eligible subtotals", metric: "Total funds with match", goal: { value: 120, kind: "minimum" },
    objective: "Find out whether donations and the sponsor match total at least $120.",
    outputLabels: ["Funds with match"], source: "E2", currency: true,
    inputs: [money("Eligible donations", "B2", 180), money("Other donations", "C2", 120), percent("Match rate", "D2", [0, 25, 50])],
    initial: [70, 0, 50], reveal: [70, 20, 50], eventInputs: [70, 20, 50],
    referenceFormula: "=B2+C2+B2*D2/100",
    faults: [
      { id: "matches-everything", label: "Applies the match to every donation", formula: "=(B2+C2)*(1+D2/100)" },
      { id: "no-match", label: "Leaves out the sponsor match", formula: "=B2+C2" },
    ],
    requiredFaults: ["matches-everything"], requiredTests: 1, verification: [[90, 12, 25], [45, 32, 50], [60, 8, 0]],
    rule: "All donations count toward funds. The sponsor matches only the eligible donations.",
    lead: "Set Other donations to $20. The total should go up by $20 because the sponsor doesn’t match those donations.",
    guide: {
      edit: "Add both donation amounts. Calculate the sponsor contribution using the eligible amount and the match percentage.",
      test: "Keep the eligible amount steady and add a positive ineligible donation at a nonzero match rate.",
    },
    takeaway: "Change an ineligible input to check whether a percentage is applied to the proper subtotal.",
    createFixture: ([eligible, other, rate]) => ({
      sheet: [["Fund", "Eligible", "Other", "Match %", "Funds"], ["Event fund", eligible, other, rate, ""]],
      expected: [eligible + other + eligible * rate / 100],
    }),
  },
  {
    id: "closeout", title: "Verify the event balance", location: "Closeout booth", phase: "Closeout",
    skill: "Independent verification", metric: "Final event balance", goal: { value: 100, kind: "minimum" },
    objective: "Confirm the final balance reaches $100 before reporting the fundraiser results.",
    outputLabels: ["Net event balance"], source: "F2", currency: true,
    inputs: [
      money("Ticket receipts", "B2", 160), money("Merch receipts", "C2", 160),
      money("Refunds", "D2", 60), money("Booth fee", "E2", 60),
    ],
    initial: [80, 60, 0, 0], reveal: [80, 60, 10, 15], eventInputs: [80, 60, 10, 15],
    referenceFormula: "=B2+C2-D2-E2",
    faults: [
      { id: "refund-added", label: "Adds the refund back into receipts", formula: "=B2+C2+D2-E2" },
      { id: "booth-ignored", label: "Omits the booth fee", formula: "=B2+C2-D2" },
    ],
    requiredFaults: ["refund-added", "booth-ignored"], requiredTests: 2, verification: [[75, 42, 5, 12], [92, 63, 18, 7], [35, 54, 0, 14]],
    rule: "Receipts increase the balance. Refunds and booth fees decrease it.",
    lead: "Set Refunds to $10. Check whether the final balance goes down by $10.",
    guide: {
      edit: "Identify which cells contain incoming money and which contain costs. Build a balance using the correct direction for each.",
      test: "Save two distinct tests. Try a refund with no booth fee, then a booth fee with no refund, to observe each error on its own.",
    },
    takeaway: "Changing one input at a time can isolate two different mistakes in the same calculation.",
    createFixture: ([tickets, merch, refunds, booth]) => ({
      sheet: [["Event", "Tickets", "Merch", "Refunds", "Booth fee", "Balance"], ["Fundraiser", tickets, merch, refunds, booth, ""]],
      expected: [tickets + merch - refunds - booth],
    }),
  },
];
