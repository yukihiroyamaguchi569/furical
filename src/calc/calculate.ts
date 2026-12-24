export const operators = ['add', 'subtract', 'multiply', 'divide'] as const
export type Operator = (typeof operators)[number]

export type CalculationResult =
  { ok: true; value: number } | { ok: false; reason: 'divide-by-zero' | 'not-finite' }

/** An exact decimal: coefficient × 10^exponent. */
type Decimal = { coefficient: bigint; exponent: number }

/**
 * Quotient digits to keep. A coefficient has at most 17 digits (below 2^57), so a quotient that
 * terminates does so within 57 digits and stays exact, which rounding a halfway value needs.
 */
const QUOTIENT_DIGITS = 60

/** Reads the shortest decimal that identifies the number, which is what the user typed. */
function toDecimal(value: number): Decimal {
  const [mantissa = '', exponent = ''] = value.toExponential().split('e')
  const [, fraction = ''] = mantissa.split('.')
  return {
    coefficient: BigInt(mantissa.replace('.', '')),
    exponent: Number(exponent) - fraction.length,
  }
}

/** Rounds to the nearest number. Beyond the range of a number this gives ±Infinity. */
function toNumber({ coefficient, exponent }: Decimal): number {
  const value = Number(`${coefficient}e${exponent}`)
  // A tiny negative value underflows to -0.
  return value === 0 ? 0 : value
}

function add(a: Decimal, b: Decimal): Decimal {
  const exponent = Math.min(a.exponent, b.exponent)
  const scale = (d: Decimal) => d.coefficient * 10n ** BigInt(d.exponent - exponent)
  return { coefficient: scale(a) + scale(b), exponent }
}

function negate({ coefficient, exponent }: Decimal): Decimal {
  return { coefficient: -coefficient, exponent }
}

function multiply(a: Decimal, b: Decimal): Decimal {
  return { coefficient: a.coefficient * b.coefficient, exponent: a.exponent + b.exponent }
}

function divide(a: Decimal, b: Decimal): Decimal {
  return {
    coefficient: (a.coefficient * 10n ** BigInt(QUOTIENT_DIGITS)) / b.coefficient,
    exponent: a.exponent - b.exponent - QUOTIENT_DIGITS,
  }
}

const operations: Record<Operator, (a: Decimal, b: Decimal) => Decimal> = {
  add,
  subtract: (a, b) => add(a, negate(b)),
  multiply,
  divide,
}

/**
 * Calculates in decimal, so 0.1 + 0.2 is exactly 0.3. A result that needs more digits than a
 * number can hold (1 ÷ 3, or an integer above 2^53) is the nearest number; rounding it for
 * display is left to the caller.
 */
export function calculate(left: number, operator: Operator, right: number): CalculationResult {
  if (!Number.isFinite(left) || !Number.isFinite(right)) return { ok: false, reason: 'not-finite' }
  if (operator === 'divide' && right === 0) return { ok: false, reason: 'divide-by-zero' }

  const value = toNumber(operations[operator](toDecimal(left), toDecimal(right)))
  return Number.isFinite(value) ? { ok: true, value } : { ok: false, reason: 'not-finite' }
}

/**
 * Divides by a whole number above 0 and rounds to a whole number, or to 2 significant digits below
 * 10, with halves away from 0. Rounds the exact quotient: one that was first cut to a number could
 * fall on the wrong side of a half.
 */
export function divideRounded(value: number, count: number): number {
  const { coefficient, exponent } = toDecimal(value)
  const size = coefficient < 0n ? -coefficient : coefficient
  const bottom = BigInt(count) * 10n ** BigInt(Math.max(-exponent, 0))
  let top = size * 10n ** BigInt(Math.max(exponent, 0))
  let decimals = 0
  while (top > 0n && top < 10n * bottom) {
    top *= 10n
    decimals++
  }
  // BigInt division cuts, so first add half of the divisor.
  const rounded = (2n * top + bottom) / (2n * bottom)
  return toNumber({ coefficient: coefficient < 0n ? -rounded : rounded, exponent: -decimals })
}
