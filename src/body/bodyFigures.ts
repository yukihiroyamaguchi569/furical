import { roundForDisplay } from '../calc/formatNumber'

export type Sex = 'male' | 'female'

/** Height in cm, weight in kg, age in years and creatinine in mg/dL. `null` is not entered yet. */
export type BodyValues = {
  height: number | null
  weight: number | null
  age: number | null
  creatinine: number | null
  sex: Sex | null
}

/** Rounded to one decimal, as they are displayed. `null` is a figure that cannot be told. */
export type BodyFigures = {
  bmi: number | null
  /** The class of the BMI by the Japan Society for the Study of Obesity. */
  bmiClass: string | null
  standardWeight: number | null
  /** In kg. A lighter body is 低体重. */
  underweightBelow: number | null
  /** In kg. A body of this weight or more is 肥満. */
  obeseFrom: number | null
  egfr: number | null
  gfrCategory: GfrCategory | null
  ccr: number | null
}

export type GfrCategory = { below: number; code: string; name: string }

const ADULT_AGE = 18
const STANDARD_BMI = 22
const UNDERWEIGHT_BELOW = 18.5
const OBESE_FROM = 25

export const bmiClasses = [
  { below: UNDERWEIGHT_BELOW, name: '低体重' },
  { below: OBESE_FROM, name: '普通体重' },
  { below: 30, name: '肥満（1度）' },
  { below: 35, name: '肥満（2度）' },
  { below: 40, name: '肥満（3度）' },
  { below: Infinity, name: '肥満（4度）' },
]

/** By table 2 of the CKD guide 2012 of the Japanese Society of Nephrology. */
export const gfrCategories: GfrCategory[] = [
  { below: 15, code: 'G5', name: '末期腎不全' },
  { below: 30, code: 'G4', name: '高度低下' },
  { below: 45, code: 'G3b', name: '中等度〜高度低下' },
  { below: 60, code: 'G3a', name: '軽度〜中等度低下' },
  { below: 90, code: 'G2', name: '正常または軽度低下' },
  { below: Infinity, code: 'G1', name: '正常または高値' },
]

export function bodyFigures(values: BodyValues): BodyFigures {
  const { height, weight } = values
  const squareMeters = height === null ? null : (height / 100) ** 2
  const bmi = squareMeters === null || weight === null ? null : figure(weight / squareMeters)
  const weightAt = (level: number) => (squareMeters === null ? null : figure(squareMeters * level))
  return {
    bmi,
    bmiClass: bmi === null ? null : (bandOf(bmiClasses, bmi)?.name ?? null),
    standardWeight: weightAt(STANDARD_BMI),
    underweightBelow: weightAt(UNDERWEIGHT_BELOW),
    obeseFrom: weightAt(OBESE_FROM),
    ...kidneyFigures(values),
  }
}

/** eGFR is for a body of 1.73 m², by the Japanese Society of Nephrology. Ccr is by Cockcroft-Gault. */
function kidneyFigures({ weight, age, creatinine, sex }: BodyValues) {
  if (age === null || age < ADULT_AGE || creatinine === null || sex === null) {
    return { egfr: null, gfrCategory: null, ccr: null }
  }
  const factor = sex === 'female' ? { egfr: 0.739, ccr: 0.85 } : { egfr: 1, ccr: 1 }
  const egfr = figure(194 * creatinine ** -1.094 * age ** -0.287 * factor.egfr)
  return {
    egfr,
    gfrCategory: egfr === null ? null : bandOf(gfrCategories, egfr),
    ccr: weight === null ? null : figure((((140 - age) * weight) / (72 * creatinine)) * factor.ccr),
  }
}

/** A figure of the body is more than 0, so anything else comes from a value that makes no sense. */
function figure(value: number): number | null {
  // Rounding to 12 digits first keeps 24.95 from becoming 24.9.
  const rounded = Math.round(roundForDisplay(value * 10)) / 10
  return Number.isFinite(rounded) && rounded > 0 ? rounded : null
}

/** `value` is rounded, so the band always agrees with the number on the screen. */
function bandOf<Band extends { below: number }>(bands: Band[], value: number): Band | null {
  return bands.find(({ below }) => value < below) ?? null
}

const oneDecimal = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

export function formatFigure(value: number | null): string | null {
  return value === null ? null : oneDecimal.format(value)
}
