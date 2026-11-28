/**
 * Utility for parsing and evaluating arithmetic formulas (Excel-style)
 * and calculating shift-based daily wages for workers.
 *
 * Example: Base Salary ₹1000 for 8 hour shift, worked 4 hours:
 * 1000 / 8 * 4 = 500
 */

export function evaluateExcelFormula(expr: string): number | null {
  if (!expr) return null;
  let s = expr.trim();
  if (s.startsWith("=")) {
    s = s.slice(1).trim();
  }
  if (!s) return null;

  // Tokenize numbers, decimals, and operators (+, -, *, /, (, ))
  const tokens: string[] = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === "+" || ch === "-" || ch === "*" || ch === "/" || ch === "(" || ch === ")") {
      tokens.push(ch);
      i++;
      continue;
    }
    if (/[\d\.]/.test(ch)) {
      let numStr = "";
      while (i < s.length && /[\d\.]/.test(s[i])) {
        numStr += s[i];
        i++;
      }
      tokens.push(numStr);
      continue;
    }
    // Any unrecognized character (letters, etc.) makes the formula invalid
    return null;
  }

  let pos = 0;

  function parseExpression(): number {
    let val = parseTerm();
    while (pos < tokens.length && (tokens[pos] === "+" || tokens[pos] === "-")) {
      const op = tokens[pos++];
      const nextVal = parseTerm();
      if (op === "+") val += nextVal;
      else val -= nextVal;
    }
    return val;
  }

  function parseTerm(): number {
    let val = parseFactor();
    while (pos < tokens.length && (tokens[pos] === "*" || tokens[pos] === "/")) {
      const op = tokens[pos++];
      const nextVal = parseFactor();
      if (op === "*") {
        val *= nextVal;
      } else {
        if (nextVal === 0) throw new Error("Divide by zero");
        val /= nextVal;
      }
    }
    return val;
  }

  function parseFactor(): number {
    if (pos >= tokens.length) throw new Error("Unexpected end of formula");
    const t = tokens[pos++];
    if (t === "+") return parseFactor();
    if (t === "-") return -parseFactor();
    if (t === "(") {
      const val = parseExpression();
      if (pos >= tokens.length || tokens[pos++] !== ")") {
        throw new Error("Missing closing parenthesis");
      }
      return val;
    }
    const num = parseFloat(t);
    if (isNaN(num)) throw new Error("Invalid number token");
    return num;
  }

  try {
    const res = parseExpression();
    if (pos !== tokens.length) return null;
    if (isNaN(res) || !isFinite(res)) return null;
    return Math.round((res + Number.EPSILON) * 100) / 100;
  } catch {
    return null;
  }
}

export function calculateShiftWage(
  baseSalary: number,
  shiftHours: number = 8,
  hoursWorked: number = 8
): number {
  if (baseSalary <= 0 || shiftHours <= 0 || hoursWorked <= 0) return 0;
  const wage = (baseSalary / shiftHours) * hoursWorked;
  return Math.round((wage + Number.EPSILON) * 100) / 100;
}
