import { describe, expect, it } from "vitest";
import { matches } from "../lib/cases";
import { copiedFormula, evaluateAt } from "../lib/formula";

const sheet = [[1, 2, 3, ""], [4, 5, 6, ""], [7, 8, 9, ""]];

describe("formula evaluator", () => {
  it.each([
    ["=2+3*4", 14], ["=(2+3)*4", 20], ["=12/3/2", 2], ["=1-2-3", -4],
    ["= -a1 + +.5 ", -0.5], ["=sum(b2:a1)", 12],
  ])("evaluates %s", (formula, expected) => {
    expect(evaluateAt(formula, sheet, "D1")).toEqual({ value: expected });
  });

  it("translates relative rows and columns independently", () => {
    const grid = [[1, 2, ""], [4, 5, ""], [7, "", ""]];
    expect(evaluateAt("=A1+A$1+$A1+$A$1", grid, "B3", "C4")).toHaveProperty("error");
    const extended = [...grid, [0, 0, ""]];
    expect(evaluateAt("=A1+A$1+$A1+$A$1", extended, "B3", "C4")).toEqual({ value: 12 });
    expect(evaluateAt("=SUM(A1:B$2)", sheet, "D1", "D2")).toEqual({ value: 9 });
    expect(evaluateAt("=SUM(A1:C3)", [["Title", "", 1], [2, 3, 4], [5, 6, 7], [""]], "A4")).toEqual({ value: 28 });
    expect(copiedFormula("=A1+A$1+$A1+$A$1", "B3", "C4")).toBe("=B2+B$1+$A2+$A$1");
    expect(copiedFormula("=SUM(A1:B$2)", "D1", "D2")).toBe("=SUM(A2:B$2)");
  });

  it.each([
    ["B1+1", /equals sign/], ["=(A1+2", /Expected/], ["=COUNT(A1)", /unsupported/],
    ["=A1/0", /zero/], ["=Z99", /outside/], ["=D1", /own output/],
    ["=A1 A2", /Unexpected/], ["=1,2", /Unsupported character/],
    ["=" + "1+".repeat(130) + "1", /256 characters/],
  ])("reports useful errors for %s", (formula, message) => {
    expect(evaluateAt(formula, sheet, "D1")).toEqual({ error: expect.stringMatching(message) });
  });
});

describe("number comparison", () => {
  it("rounds currency to cents and compares inventory exactly", () => {
    expect(matches(31.25001, 31.25, true)).toBe(true);
    expect(matches(1.005, 1.01, true)).toBe(true);
    expect(matches(-1.005, -1.01, true)).toBe(true);
    expect(matches(25.00001, 25, false)).toBe(false);
  });
});
