// These examples are teaching inputs, separate from the unseen verification cases.
export type Walkthrough = {
  notice: string;
  explanation: string;
  repair: { label: string; formula: string }[];
  tests: { label: string; values: number[]; why: string }[];
};

export const walkthroughs: Record<string, Walkthrough> = {
  order: {
    notice: "With 4 shirts and $5 shipping, the total should be $53. The old spreadsheet says $68.",
    explanation: "Shipping is charged once per order. The parentheses in the old formula multiply the shipping charge by the number of shirts too.",
    repair: [],
    tests: [{ label: "Group order", values: [4, 5], why: "Several shirts and a shipping fee reveal whether shipping is being charged more than once." }],
  },
  kits: {
    notice: "12 markers + 8 folders + 7 notebooks should make 27 items. The old total stays at 20.",
    explanation: "The SUM range stops at row 3. Notebooks are in row 4, just outside that range.",
    repair: [],
    tests: [{ label: "Include notebooks", values: [12, 8, 7], why: "Seven notebooks make it possible to tell whether the last row is included." }],
  },
  tickets: {
    notice: "6 adult tickets and 4 student tickets at $8 should bring in $80: $48 from adults and $32 from students.",
    explanation: "You edit the adult formula in C2. The app copies it one row down into C3 for students. B2 should move to B3 to use the student count. D2 must stay on row 2, where the shared price is stored. Without the dollar sign, D2 becomes the blank D3, which this spreadsheet treats as zero.",
    repair: [
      { label: "Use each group’s count; keep the price in row 2", formula: "=B2*D$2" },
      { label: "Keep the adult count and the price fixed", formula: "=$B$2*D$2" },
      { label: "Move both the count and price to the next row", formula: "=B2*D2" },
    ],
    tests: [
      { label: "Equal groups", values: [6, 6, 8], why: "Both groups should earn $48. This catches a price that moves to the blank row. Equal counts alone cannot catch a formula that reuses the adult count." },
      { label: "No student sales", values: [6, 0, 8], why: "Student revenue must be $0 while adult revenue stays $48. This catches a formula that incorrectly uses the adult count for students." },
    ],
  },
  snacks: {
    notice: "12 bundles at $5 make $60. A 10% discount removes $6, so revenue should be $54, not $50.",
    explanation: "A percentage is a share of the subtotal. Subtracting the number 10 removes $10, which is different from taking 10% off $60.",
    repair: [
      { label: "Subtotal × (1 − discount ÷ 100)", formula: "=B2*C2*(1-D2/100)" },
      { label: "Subtotal − discount number", formula: "=B2*C2-D2" },
      { label: "Subtotal with no discount", formula: "=B2*C2" },
    ],
    tests: [{ label: "Discount a $60 subtotal", values: [12, 10], why: "10% of $60 is $6, so this distinguishes a percentage from a flat $10 deduction." }],
  },
  printing: {
    notice: "With a $6 setup fee for each job, posters should cost $16 and flyers $26. The combined quote should be $42.",
    explanation: "You edit the poster formula in D2. The app copies it into D3 for flyers. The sheet count and per-sheet price should move to the flyer row. The shared setup fee must stay in E2; the next cell, E3, is blank and counts as zero.",
    repair: [
      { label: "Sheets × unit price + setup fee kept in row 2", formula: "=B2*C2+E$2" },
      { label: "Sheets × unit price + fee from the next row", formula: "=B2*C2+E2" },
      { label: "Sheets × unit price with no setup fee", formula: "=B2*C2" },
    ],
    tests: [{ label: "Charge setup on both jobs", values: [20, 40, 6], why: "A nonzero setup fee shows whether both jobs include their $6 charge." }],
  },
  refunds: {
    notice: "$95 received − $15 refunded should leave $80. The old total goes up to $110 instead.",
    explanation: "A refund is money leaving the fundraiser. The amount is entered as a positive number, so the formula must subtract it.",
    repair: [
      { label: "Sales received − refunds issued", formula: "=B2-C2" },
      { label: "Sales received + refunds issued", formula: "=B2+C2" },
      { label: "Sales received only", formula: "=B2" },
    ],
    tests: [{ label: "Issue a $15 refund", values: [95, 15], why: "A positive refund must reduce the amount collected. A zero refund would hide the mistake." }],
  },
  checkin: {
    notice: "22 + 18 early arrivals and 8 + 6 late arrivals should total 54. The old total counts only the 40 early guests.",
    explanation: "The arrival counts form a two-by-two rectangle. The old range covers only column B, so it misses the late arrivals in column C.",
    repair: [
      { label: "Sum both gates and both time slots: B2 through C3", formula: "=SUM(B2:C3)" },
      { label: "Sum only early arrivals: B2 through B3", formula: "=SUM(B2:B3)" },
      { label: "Sum only the east gate: B2 through C2", formula: "=SUM(B2:C2)" },
    ],
    tests: [{ label: "Arrivals in all four cells", values: [22, 18, 8, 6], why: "Positive counts at both gates and both times make a missing row or column visible." }],
  },
  seating: {
    notice: "6 rows with 8 seats each, minus 2 blocked seats in every row, should leave 36 seats. The old total says 46.",
    explanation: "Two seats are blocked in each row, not just once in the whole room. Work out the usable seats in one row before multiplying by the row count.",
    repair: [
      { label: "Rows × (seats per row − blocked per row)", formula: "=B2*(C2-D2)" },
      { label: "Rows × seats per row − blocked once", formula: "=B2*C2-D2" },
      { label: "Rows × seats per row without blocking seats", formula: "=B2*C2" },
    ],
    tests: [{ label: "Block seats in six rows", values: [6, 8, 2], why: "Six rows should lose 12 seats altogether. One row would hide the repeated-change mistake." }],
  },
  volunteers: {
    notice: "12 volunteers shared across 4 tables should give 3 volunteers per table.",
    explanation: "Read “per table” as “divided by the number of tables.” Reversing the division answers a different question: tables per volunteer.",
    repair: [
      { label: "Volunteers ÷ tables", formula: "=B2/C2" },
      { label: "Tables ÷ volunteers", formula: "=C2/B2" },
      { label: "Volunteer count without dividing", formula: "=B2" },
    ],
    tests: [{ label: "Share 12 volunteers across 4 tables", values: [12, 4], why: "Unequal counts reveal reversed division. Equal counts give 1 in either direction." }],
  },
  sponsors: {
    notice: "$70 eligible + $20 other donations + a $35 sponsor match should total $125. The old total incorrectly reaches $135.",
    explanation: "Both kinds of donations count toward the total, but only eligible donations earn the 50% sponsor match.",
    repair: [
      { label: "Both donations + match on eligible donations only", formula: "=B2+C2+B2*D2/100" },
      { label: "Both donations + match on every donation", formula: "=(B2+C2)*(1+D2/100)" },
      { label: "Both donations without a sponsor match", formula: "=B2+C2" },
    ],
    tests: [{ label: "Include donations that cannot be matched", values: [70, 20, 50], why: "The $20 of other donations should add only $20 to the total, with no extra sponsor money." }],
  },
  closeout: {
    notice: "$80 in tickets + $60 in merch − $10 in refunds − $15 booth fee should leave $115. The old total says $135.",
    explanation: "Ticket and merch receipts bring money in. Refunds and the booth fee take money out. Test the two outgoing amounts separately so neither mistake can hide behind the other.",
    repair: [
      { label: "Ticket receipts + merch receipts − refunds − booth fee", formula: "=B2+C2-D2-E2" },
      { label: "Ticket receipts + merch receipts + refunds − booth fee", formula: "=B2+C2+D2-E2" },
      { label: "Ticket receipts + merch receipts − refunds only", formula: "=B2+C2-D2" },
    ],
    tests: [
      { label: "Refund with no booth fee", values: [80, 60, 10, 0], why: "The $10 refund should reduce $140 to $130. With no booth fee, this isolates the refund mistake." },
      { label: "Booth fee with no refund", values: [80, 60, 0, 15], why: "The $15 booth fee should reduce $140 to $125. With no refund, this catches a missing booth charge." },
    ],
  },
};
