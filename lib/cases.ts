import { evaluateAt, type Sheet } from "./formula";
import { additionalStations } from "./stations";

export type Fixture = { sheet: Sheet; expected: readonly number[] };

export type Input = {
  label: string;
  cell: string;
  max: number;
  min: number;
  unit?: "money" | "percent";
  options?: readonly { value: number; label: string }[];
};

type Fault = { id: string; label: string; formula: string };

export type Mission = {
  id: string;
  title: string;
  location: string;
  phase: "Setup" | "Purchasing" | "Event operations" | "Closeout";
  skill: string;
  goal: { value: number; kind: "budget" | "minimum" };
  objective: string;
  metric: string;
  outputLabels: readonly string[];
  source: string;
  target?: string;
  currency: boolean;
  inputs: readonly Input[];
  initial: readonly number[];
  reveal: readonly number[];
  eventInputs: readonly number[];
  referenceFormula: string;
  guide: { edit: string; test: string };
  faults: readonly Fault[];
  requiredFaults: readonly string[];
  requiredTests: number;
  verification: readonly (readonly number[])[];
  rule: string;
  lead: string;
  takeaway: string;
  createFixture: (values: readonly number[]) => Fixture;
};

export const ORDER_BUDGET = 58;
export const SHIRT_PRICE = 12;
export const KIT_TARGET = 24;
export const TICKET_GOAL = 80;

export const missions: readonly Mission[] = [
  {
    id: "order", title: "Approve the shirt order", location: "Merch desk", metric: "Order quote",
    phase: "Setup", skill: "Order of operations", goal: { value: ORDER_BUDGET, kind: "budget" },
    objective: "Order four club shirts within the $58 budget.",
    outputLabels: ["Order total"], source: "E2", currency: true,
    inputs: [
      { label: "Shirts", cell: "B2", min: 1, max: 12 },
      { label: "Shipping", cell: "D2", min: 0, max: 8, options: [{ value: 0, label: "Free" }, { value: 5, label: "$5 shipping" }] },
    ],
    initial: [4, 0],
    reveal: [4, 5],
    eventInputs: [4, 5],
    referenceFormula: "=B2*C2+D2",
    guide: {
      edit: "Multiply the number of shirts by the price of one shirt. Then add shipping once.",
      test: "Try One shirt, then Group order. Save the example that shows the old formula charging shipping more than once.",
    },
    faults: [
      { id: "per-shirt", label: "Charges shipping per shirt", formula: "=B2*(C2+D2)" },
      { id: "missing-shipping", label: "Leaves shipping out", formula: "=B2*C2" },
    ],
    requiredFaults: ["per-shirt"], requiredTests: 1,
    verification: [[8, 3], [2, 8], [3, 0]],
    rule: "Each shirt costs $12. The shipping fee applies once to the whole order.",
    lead: "Select $5 shipping. The price should go up by $5. Watch how much it actually changes.",
    takeaway: "A one-shirt order can hide a per-shirt fee error. Try several shirts and a fee above zero.",
    createFixture: ([quantity, shipping]) => ({
      sheet: [["Item", "Shirts", "Unit price", "Shipping", "Quote"], ["Club shirts", quantity, SHIRT_PRICE, shipping, ""]],
      expected: [quantity * SHIRT_PRICE + shipping],
    }),
  },
  {
    id: "kits", title: "Pack the welcome kits", location: "Supply room", metric: "Items counted",
    phase: "Setup", skill: "Range boundaries", goal: { value: KIT_TARGET, kind: "minimum" },
    objective: "Find out whether the supply room has 24 items, enough for the welcome kits.",
    outputLabels: ["Items on hand"], source: "B5", currency: false,
    inputs: ["Markers", "Folders", "Notebooks"].map((label, index) => ({ label, cell: `B${index + 2}`, min: 0, max: 40 })),
    initial: [12, 8, 0],
    reveal: [12, 8, 7],
    eventInputs: [12, 8, 7],
    referenceFormula: "=SUM(B2:B4)",
    guide: {
      edit: "SUM adds every number from the starting cell through the ending cell. Pick the ending shelf so the formula counts all three supplies.",
      test: "Keep markers and folders the same. Save a test with notebooks on the shelf so you can see whether the old formula counted them.",
    },
    faults: [
      { id: "missing-last-row", label: "Skips the notebooks", formula: "=SUM(B2:B3)" },
      { id: "missing-first-row", label: "Skips the markers", formula: "=SUM(B3:B4)" },
    ],
    requiredFaults: ["missing-last-row"], requiredTests: 1,
    verification: [[4, 6, 15], [0, 3, 11], [7, 0, 18]],
    rule: "Each welcome kit gets one stationery item. Count every marker, folder, and notebook.",
    lead: "Set Notebooks to 7. Check whether the spreadsheet counts those seven extra items.",
    takeaway: "Give a boundary row a nonzero value to verify that the range actually includes it.",
    createFixture: ([markers, folders, notebooks]) => ({
      sheet: [["Supply", "On hand"], ["Markers", markers], ["Folders", folders], ["Notebooks", notebooks], ["Total", ""]],
      expected: [markers + folders + notebooks],
    }),
  },
  {
    id: "tickets", title: "Open ticket sales", location: "Box office", metric: "Revenue forecast",
    phase: "Setup", skill: "Fixed references", goal: { value: TICKET_GOAL, kind: "minimum" },
    objective: "Check whether ticket sales are on track for the $80 goal.",
    outputLabels: ["Adult revenue", "Student revenue"], source: "C2", target: "C3", currency: true,
    inputs: [
      { label: "Adult tickets", cell: "B2", min: 0, max: 40 },
      { label: "Student tickets", cell: "B3", min: 0, max: 40 },
      { label: "Shared price", cell: "D2", min: 0, max: 20, options: [{ value: 0, label: "Free" }, { value: 8, label: "$8 each" }, { value: 10, label: "$10 each" }] },
    ],
    initial: [6, 0, 8],
    reveal: [6, 4, 8],
    eventInputs: [6, 4, 8],
    referenceFormula: "=B2*D$2",
    guide: {
      edit: "The ticket count must change from B2 to B3 for students. Keep the price on row 2 using D$2. Choose a rule below, then compare both revenue rows.",
      test: "Check two possible mistakes: losing the shared price and reusing the adult count. Load Equal groups and save it. Then load No student sales and save that separately.",
    },
    faults: [
      { id: "moving-price", label: "Looks for the price in the blank student row", formula: "=B2*D2" },
      { id: "frozen-quantity", label: "Uses the adult count for both groups", formula: "=$B$2*D$2" },
    ],
    requiredFaults: ["moving-price", "frozen-quantity"], requiredTests: 2,
    verification: [[3, 7, 6], [10, 2, 12.5], [0, 8, 9]],
    rule: "Adult and student tickets cost the same price. Multiply each group’s own ticket count by the shared price in D2, then add the two revenues.",
    lead: "Set Student tickets to 4. Each one costs $8, so check whether the spreadsheet adds $32.",
    takeaway: "Test a copied formula with two distinguishable rows. One reference should move with the row and one should remain fixed.",
    createFixture: ([adults, students, price]) => ({
      sheet: [["Group", "Tickets", "Revenue", "Shared price"], ["Adults", adults, "", price], ["Students", students, "", ""]],
      expected: [adults * price, students * price],
    }),
  },
  ...additionalStations,
];

export function scenario(mission: Mission, values: readonly number[]): Fixture {
  return mission.createFixture(values);
}

function cents(amount: number) {
  // Shift the decimal exponent before rounding to avoid multiplication drift at half a cent.
  const [digits, exponent = "0"] = Math.abs(amount).toString().split("e");
  return Math.sign(amount) * Math.round(Number(`${digits}e${Number(exponent) + 2}`));
}

export function matches(actual: number, expected: number, currency: boolean): boolean {
  if (!currency) return actual === expected;
  const actualCents = cents(actual);
  return Number.isSafeInteger(actualCents) && actualCents === cents(expected);
}

export function runFixture(mission: Mission, fixture: Fixture, formula: string) {
  const addresses = mission.target ? [mission.source, mission.target] : [mission.source];
  return addresses.map((address, index) => {
    const reads = new Set<string>();
    const result = evaluateAt(formula, fixture.sheet, mission.source, address, reads);
    const expected = fixture.expected[index];
    return { address, expected, result, reads: [...reads], passed: "value" in result && matches(result.value, expected, mission.currency) };
  });
}

export function scenarioKey(values: readonly number[]) {
  return values.join("|");
}

export function runTest(mission: Mission, values: readonly number[], formula: string) {
  const fixture = scenario(mission, values);
  const caught = mission.faults
    .filter((fault) => runFixture(mission, fixture, fault.formula).some((output) => !output.passed))
    .map((fault) => fault.id);
  return { values, caught, outputs: runFixture(mission, fixture, formula) };
}

export function verifyMission(mission: Mission, formula: string, tests: readonly (readonly number[])[]) {
  const distinct = new Map(tests.map((values) => [scenarioKey(values), values]));
  const runs = [...distinct.values()].map((values) => runTest(mission, values, formula));
  const useful = runs.filter((run) => run.caught.some((id) => mission.requiredFaults.includes(id)));
  const caught = new Set(runs.flatMap((run) => run.caught));
  const evidencePassed = useful.length >= mission.requiredTests && mission.requiredFaults.every((id) => caught.has(id));
  const checks = mission.verification.map((values) => runTest(mission, values, formula));
  const eventCheck = runTest(mission, mission.eventInputs, formula);
  const formulaPassed = [eventCheck, ...checks, ...runs].every((run) => run.outputs.every((output) => output.passed));
  return { eventCheck, checks, runs, usefulCount: useful.length, caught, formulaPassed, evidencePassed, passed: formulaPassed && evidencePassed };
}
