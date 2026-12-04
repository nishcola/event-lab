import { describe, expect, it } from "vitest";
import { missions, runTest, verifyMission } from "../lib/cases";
import { walkthroughs } from "../lib/walkthroughs";

describe("Event Lab missions", () => {
  it("opens on a matching $48 quote and changing shipping exposes the $68 quote", () => {
    expect(missions.slice(0, 3).map((mission) => mission.id)).toEqual(["order", "kits", "tickets"]);
    const order = missions[0];
    const starter = order.faults[0].formula;
    expect(runTest(order, order.initial, starter).outputs[0].result).toEqual({ value: 48 });
    expect(runTest(order, [4, 5], starter).outputs[0]).toMatchObject({ expected: 53, result: { value: 68 } });
  });

  it("distinguishes a weak shipping test from a test that exposes the fee bug", () => {
    const [order] = missions;
    expect(runTest(order, [1, 5], "=B2*C2+D2").caught).toEqual(["missing-shipping"]);
    expect(runTest(order, [4, 5], "=B2*C2+D2").caught).toEqual(["per-shirt", "missing-shipping"]);
  });

  it("uses the last stock row when predicting physical inventory", () => {
    const kits = missions[1];
    expect(runTest(kits, [12, 8, 7], "=SUM(B2:B3)").outputs[0]).toMatchObject({ expected: 27, result: { value: 20 } });
    expect(verifyMission(kits, "=SUM(B2:B4)", [[12, 8, 7]]).passed).toBe(true);
  });

  it("traces the shifted input in the copied formula and the anchored input in its repair", () => {
    const tickets = missions[2];
    expect(runTest(tickets, [5, 5, 8], "=B2*D2").outputs[1].reads).toEqual(["B3", "D3"]);
    expect(runTest(tickets, [5, 5, 8], "=B2*D$2").outputs[1].reads).toEqual(["B3", "D2"]);
  });

  it("grades formula and evidence separately", () => {
    const order = missions[0];
    expect(verifyMission(order, "=B2*C2+D2", [[1, 5]])).toMatchObject({
      formulaPassed: true, evidencePassed: false, passed: false,
    });
    expect(verifyMission(order, "=53", [[4, 5]])).toMatchObject({
      formulaPassed: false, evidencePassed: true, passed: false,
    });
    expect(verifyMission(order, "=D2+C2*B2", [[4, 5]]).passed).toBe(true);
  });

  it("requires the repair to work for the actual event order as well as test inputs", () => {
    const order = missions[0];
    const overfitted = "=B2*C2+D2+(B2-8)*(B2-2)*(B2-3)*(B2-5)";
    expect(verifyMission(order, overfitted, [[5, 5]]).formulaPassed).toBe(false);
  });

  it("credits optional faults exposed by saved tests in the event report", () => {
    const kits = missions[1];
    const report = verifyMission(kits, "=SUM(B2:B4)", [[0, 8, 7], [12, 8, 0]]);
    expect(report.passed).toBe(true);
    expect(report.usefulCount).toBe(1);
    expect([...report.caught]).toEqual(["missing-last-row", "missing-first-row"]);
  });

  it("requires two distinct useful ticket tests and checks the copied output", () => {
    const tickets = missions[2];
    const fix = "=B2*D$2";
    expect(runTest(tickets, [5, 5, 8], fix).caught).toEqual(["moving-price"]);
    expect(runTest(tickets, [5, 0, 8], fix).caught).toEqual(["frozen-quantity"]);
    expect(verifyMission(tickets, fix, [[5, 2, 8], [5, 2, 8]]).evidencePassed).toBe(false);
    expect(verifyMission(tickets, fix, [[5, 2, 8], [0, 0, 8]]).evidencePassed).toBe(false);
    expect(verifyMission(tickets, fix, [[5, 5, 8], [5, 0, 8]]).passed).toBe(true);
    expect(verifyMission(tickets, "=B2*D2", [[5, 5, 8], [5, 0, 8]]).formulaPassed).toBe(false);
  });

  it("gives all eleven stations a guided way to expose and repair the starter formula", () => {
    for (const mission of missions) {
      expect(mission.guide.edit, mission.id).toBeTruthy();
      expect(mission.guide.test, mission.id).toBeTruthy();
      const starter = mission.faults[0].formula;
      expect(runTest(mission, mission.initial, starter).outputs.every((item) => item.passed), mission.id).toBe(true);
      expect(runTest(mission, mission.reveal, starter).caught, mission.id).toContain(mission.faults[0].id);
      expect(runTest(mission, mission.reveal, mission.referenceFormula).outputs.every((item) => item.passed), mission.id).toBe(true);
      const evidence = mission.requiredTests === 2 ? [mission.reveal, mission.verification[0]] : [mission.reveal];
      expect(verifyMission(mission, mission.referenceFormula, evidence).passed, mission.id).toBe(true);
    }
  });

  it("gives every authored bug an input that exposes it", () => {
    expect(missions).toHaveLength(11);
    for (const mission of missions) {
      const caught = new Set(mission.verification.flatMap((values) => runTest(mission, values, "=0").caught));
      expect(mission.faults.every((fault) => caught.has(fault.id))).toBe(true);
    }
  });

  it("lets each station finish using its suggested test inputs and a guided repair", () => {
    for (const mission of missions) {
      const guide = walkthroughs[mission.id];
      expect(guide, mission.id).toBeDefined();
      expect(guide.tests.length, mission.id).toBeGreaterThanOrEqual(mission.requiredTests);
      for (const { values } of guide.tests) {
        expect(values, mission.id).toHaveLength(mission.inputs.length);
        mission.inputs.forEach((input, index) => {
          expect(values[index], mission.id).toBeGreaterThanOrEqual(input.min);
          expect(values[index], mission.id).toBeLessThanOrEqual(input.max);
          if (input.options) expect(input.options.map((option) => option.value), mission.id).toContain(values[index]);
        });
      }
      expect(verifyMission(mission, mission.referenceFormula, guide.tests.map((test) => test.values)).passed, mission.id).toBe(true);
      if (mission.id !== "order" && mission.id !== "kits") {
        expect(guide.repair.some((choice) => choice.formula === mission.referenceFormula), mission.id).toBe(true);
      }
    }
  });
});
