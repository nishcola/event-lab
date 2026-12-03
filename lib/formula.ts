export type Cell = string | number;
export type Sheet = readonly (readonly Cell[])[];

type Reference = { row: number; column: number; fixedRow: boolean; fixedColumn: boolean };
type Operator = "+" | "-" | "*" | "/";
type Expression =
  | { kind: "number"; value: number }
  | { kind: "cell"; reference: Reference }
  | { kind: "sum"; start: Reference; end: Reference }
  | { kind: "unary"; operator: "+" | "-"; operand: Expression }
  | { kind: "binary"; operator: Operator; left: Expression; right: Expression };

export type FormulaResult = { value: number } | { error: string };

const tokenPattern = /\s+|\$?[A-Z]+\$?\d+|\d+(?:\.\d*)?|\.\d+|[A-Z]+|[()+*/:-]/iy;

function tokenize(input: string): string[] {
  if (input.length > 256) throw new Error("Keep the formula to 256 characters or fewer.");
  const source = input.trim().toUpperCase();
  if (!source.startsWith("=")) throw new Error("Start your formula with an equals sign.");
  const tokens: string[] = [];
  let position = 1;
  while (position < source.length) {
    tokenPattern.lastIndex = position;
    const match = tokenPattern.exec(source);
    if (!match) throw new Error(`Unsupported character “${source[position]}”.`);
    if (match[0].trim()) tokens.push(match[0]);
    position = tokenPattern.lastIndex;
  }
  return tokens;
}

function parseReference(token = ""): Reference {
  const match = /^(\$?)([A-Z]{1,3})(\$?)([1-9]\d{0,5})$/.exec(token);
  if (!match) throw new Error("Use a cell address such as B2 or $B$2.");
  const [, fixedColumn, letters, fixedRow, row] = match;
  const column = [...letters].reduce((value, letter) => value * 26 + letter.charCodeAt(0) - 64, 0);
  return { row: Number(row) - 1, column: column - 1, fixedRow: Boolean(fixedRow), fixedColumn: Boolean(fixedColumn) };
}

export function columnLabel(index: number): string {
  let label = "";
  for (let number = index + 1; number > 0; number = Math.floor((number - 1) / 26)) {
    label = String.fromCharCode(65 + (number - 1) % 26) + label;
  }
  return label;
}

function parse(input: string): Expression {
  return parseTokens(tokenize(input));
}

function parseTokens(tokens: string[]): Expression {
  let cursor = 0;

  function consume(expected: string) {
    if (tokens[cursor] !== expected) throw new Error(`Expected “${expected}” in the formula.`);
    cursor += 1;
  }

  function atom(): Expression {
    const token = tokens[cursor++];
    if (token === "+" || token === "-") return { kind: "unary", operator: token, operand: atom() };
    if (token === "(") {
      const expression = binary(1);
      consume(")");
      return expression;
    }
    if (token === "SUM") {
      consume("(");
      const start = parseReference(tokens[cursor++]);
      consume(":");
      const end = parseReference(tokens[cursor++]);
      consume(")");
      return { kind: "sum", start, end };
    }
    if (token && /^(?:\d|\.)/.test(token)) return { kind: "number", value: Number(token) };
    if (token && /\d/.test(token)) return { kind: "cell", reference: parseReference(token) };
    throw new Error(token ? `“${token}” is unsupported here. See Formula guide.` : "Add a number, cell address, or SUM range.");
  }

  function binary(minimumPrecedence: number): Expression {
    let left = atom();
    for (;;) {
      const operator = tokens[cursor];
      const precedence = operator === "*" || operator === "/" ? 2 : operator === "+" || operator === "-" ? 1 : 0;
      if (precedence < minimumPrecedence) return left;
      cursor += 1;
      left = { kind: "binary", operator: operator as Operator, left, right: binary(precedence + 1) };
    }
  }

  const expression = binary(1);
  if (cursor !== tokens.length) throw new Error(`Unexpected “${tokens[cursor]}”. Check your operators and parentheses.`);
  return expression;
}

function shiftReference(reference: Reference, from: Reference, to: Reference): Reference {
  return {
    row: reference.row + (reference.fixedRow ? 0 : to.row - from.row),
    column: reference.column + (reference.fixedColumn ? 0 : to.column - from.column),
    fixedRow: reference.fixedRow,
    fixedColumn: reference.fixedColumn,
  };
}

export function copiedFormula(formula: string, source: string, target: string): string | null {
  try {
    const tokens = tokenize(formula);
    parseTokens(tokens);
    const from = parseReference(source);
    const to = parseReference(target);
    return "=" + tokens.map((token) => {
      if (!/^\$?[A-Z]+\$?\d+$/.test(token)) return token;
      const { row, column, fixedRow, fixedColumn } = shiftReference(parseReference(token), from, to);
      if (row < 0 || column < 0) return "#REF!";
      return `${fixedColumn ? "$" : ""}${columnLabel(column)}${fixedRow ? "$" : ""}${row + 1}`;
    }).join("");
  } catch {
    return null;
  }
}

export function evaluateAt(formula: string, sheet: Sheet, source: string, target = source, reads?: Set<string>): FormulaResult {
  try {
    const from = parseReference(source);
    const to = parseReference(target);
    if (sheet[from.row]?.[from.column] === undefined || sheet[to.row]?.[to.column] === undefined) {
      throw new Error("The formula output cell is outside this worksheet.");
    }
    const sourceAddress = columnLabel(from.column) + (from.row + 1);
    const targetAddress = columnLabel(to.column) + (to.row + 1);

    // Copy offsets apply independently to each dimension, including both ends of a range.
    function translate(reference: Reference) {
      const { row, column } = shiftReference(reference, from, to);
      if (row < 0 || column < 0 || sheet[row]?.[column] === undefined) {
        throw new Error("A cell reference is outside this worksheet.");
      }
      return { row, column };
    }

    function read(row: number, column: number, inRange = false): number {
      const value = sheet[row]?.[column];
      const address = columnLabel(column) + (row + 1);
      if (value === undefined) throw new Error("A cell reference is outside this worksheet.");
      if (address === sourceAddress || address === targetAddress) throw new Error(`The formula refers to its own output at ${address}.`);
      reads?.add(address);
      if (typeof value === "number") return value;
      if (inRange || value === "") return 0;
      throw new Error(`${address} contains text. Use a numeric cell.`);
    }

    function evaluate(expression: Expression): number {
      switch (expression.kind) {
        case "number": return expression.value;
        case "cell": {
          const cell = translate(expression.reference);
          return read(cell.row, cell.column);
        }
        case "sum": {
          const start = translate(expression.start);
          const end = translate(expression.end);
          let total = 0;
          for (let row = Math.min(start.row, end.row); row <= Math.max(start.row, end.row); row += 1) {
            for (let column = Math.min(start.column, end.column); column <= Math.max(start.column, end.column); column += 1) {
              total += read(row, column, true);
            }
          }
          return total;
        }
        case "unary": return expression.operator === "-" ? -evaluate(expression.operand) : evaluate(expression.operand);
        case "binary": {
          const left = evaluate(expression.left);
          const right = evaluate(expression.right);
          switch (expression.operator) {
            case "+": return left + right;
            case "-": return left - right;
            case "*": return left * right;
            case "/":
              if (right === 0) throw new Error("This formula divides by zero.");
              return left / right;
          }
        }
      }
    }

    const value = evaluate(parse(formula));
    if (!Number.isFinite(value)) throw new Error("The formula result is outside the supported number range.");
    return { value };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Unable to calculate the formula." };
  }
}
