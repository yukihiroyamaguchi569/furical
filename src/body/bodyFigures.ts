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
  /** The class of the BMI by the Japan Society for the Study of Obesity. For adults only. */
  bmiClass: string | null
  standardWeight: number | null
  egfr: number | null
  ccr: number | null
}

const ADULT_AGE = 18
const STANDARD_BMI = 22

const bmiClasses = [
  { below: 18.5, name: '低体重' },
  { below: 25, name: '普通体重' },
  { below: 30, name: '肥満（1度）' },
  { below: 35, name: '肥満（2度）' },
  { below: 40, name: '肥満（3度）' },
  { below: Infinity, name: '肥満（4度）' },
]

export function bodyFigures(values: BodyValues): BodyFigures {
  const { height, weight, age } = values
  const squareMeters = height === null ? null : (height / 100) ** 2
  const bmi = squareMeters === null || weight === null ? null : figure(weight / squareMeters)
  const isChild = age !== null && age < ADULT_AGE
  return {
    bmi,
    bmiClass: bmi === null || isChild ? null : classOf(bmi),
    standardWeight: squareMeters === null ? null : figure(squareMeters * STANDARD_BMI),
    ...kidneyFigures(values),
  }
}

/** eGFR is for a body of 1.73 m², by the Japanese Society of Nephrology. Ccr is by Cockcroft-Gault. */
function kidneyFigures({ weight, age, creatinine, sex }: BodyValues) {
  if (age === null || age < ADULT_AGE || creatinine === null || sex === null) {
    return { egfr: null, ccr: null }
  }
  const factor = sex === 'female' ? { egfr: 0.739, ccr: 0.85 } : { egfr: 1, ccr: 1 }
  return {
    egfr: figure(194 * creatinine ** -1.094 * age ** -0.287 * factor.egfr),
    ccr: weight === null ? null : figure((((140 - age) * weight) / (72 * creatinine)) * factor.ccr),
  }
}

/** A figure of the body is more than 0, so anything else comes from a value that makes no sense. */
function figure(value: number): number | null {
  // Rounding to 12 digits first keeps 24.95 from becoming 24.9.
  const rounded = Math.round(roundForDisplay(value * 10)) / 10
  return Number.isFinite(rounded) && rounded > 0 ? rounded : null
}

/** `bmi` is rounded, so the class always agrees with the number on the screen. */
function classOf(bmi: number): string | null {
  return bmiClasses.find(({ below }) => bmi < below)?.name ?? null
}
