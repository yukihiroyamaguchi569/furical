import { describe, expect, it } from 'vitest'
import { bodyFigures, type BodyValues } from './bodyFigures'

const man: BodyValues = { height: 170, weight: 65, age: 60, creatinine: 0.9, sex: 'male' }
const empty: BodyValues = { height: null, weight: null, age: null, creatinine: null, sex: null }

describe('bodyFigures', () => {
  it('tells every figure of a man', () => {
    expect(bodyFigures(man)).toEqual({
      bmi: 22.5,
      bmiClass: '普通体重',
      standardWeight: 63.6,
      egfr: 67.2,
      ccr: 80.2,
    })
  })

  // 194 × 0.7^-1.094 × 72^-0.287 × 0.739 = 62.05 and (140 - 72) × 48 ÷ (72 × 0.7) × 0.85 = 55.05
  it('tells every figure of a woman', () => {
    const woman: BodyValues = { height: 155, weight: 48, age: 72, creatinine: 0.7, sex: 'female' }
    expect(bodyFigures(woman)).toEqual({
      bmi: 20,
      bmiClass: '普通体重',
      standardWeight: 52.9,
      egfr: 62.1,
      ccr: 55,
    })
  })

  // At 100 cm, the BMI is the weight.
  it.each([
    [18.4, 18.4, '低体重'],
    [18.44, 18.4, '低体重'],
    [18.45, 18.5, '普通体重'],
    [18.5, 18.5, '普通体重'],
    [24.94, 24.9, '普通体重'],
    [24.95, 25, '肥満（1度）'],
    [29.9, 29.9, '肥満（1度）'],
    [30, 30, '肥満（2度）'],
    [34.9, 34.9, '肥満（2度）'],
    [35, 35, '肥満（3度）'],
    [39.9, 39.9, '肥満（3度）'],
    [40, 40, '肥満（4度）'],
    [99999, 99999, '肥満（4度）'],
  ])('for %d kg at 100 cm, shows %d and classes it by that: %s', (weight, bmi, bmiClass) => {
    expect(bodyFigures({ ...empty, height: 100, weight })).toMatchObject({ bmi, bmiClass })
  })

  it('tells nothing without values', () => {
    const none = { bmi: null, bmiClass: null, standardWeight: null, egfr: null, ccr: null }
    expect(bodyFigures(empty)).toEqual(none)
  })

  it.each([
    ['height', ['egfr', 'ccr']],
    ['weight', ['standardWeight', 'egfr']],
    ['age', ['bmi', 'bmiClass', 'standardWeight']],
    ['creatinine', ['bmi', 'bmiClass', 'standardWeight']],
    ['sex', ['bmi', 'bmiClass', 'standardWeight']],
  ] as const)('without the %s, tells only %j', (missing, told) => {
    const figures = Object.entries(bodyFigures({ ...man, [missing]: null }))
    expect(figures.filter(([, value]) => value !== null).map(([name]) => name)).toEqual(told)
  })

  it('has no class and no kidney figures below 18', () => {
    const child = { bmi: 22.5, bmiClass: null, standardWeight: 63.6, egfr: null, ccr: null }
    expect(bodyFigures({ ...man, age: 17 })).toEqual(child)
    expect(bodyFigures({ ...man, age: 17.9 })).toEqual(child)
    expect(bodyFigures({ ...man, age: 0 })).toEqual(child)
    expect(bodyFigures({ ...man, age: 18 })).toMatchObject({
      bmiClass: '普通体重',
      egfr: 95,
      ccr: 122.4,
    })
  })

  it.each([
    [{ height: 0 }, { bmi: null, bmiClass: null, standardWeight: null }],
    [{ weight: 0 }, { bmi: null, bmiClass: null, ccr: null }],
    [
      { height: 0, weight: 0 },
      { bmi: null, bmiClass: null, standardWeight: null },
    ],
    [{ creatinine: 0 }, { egfr: null, ccr: null }],
    [{ age: 140 }, { ccr: null }],
    [{ age: 141 }, { ccr: null }],
    [{ weight: 0.01 }, { bmi: null, bmiClass: null, ccr: null }],
  ])('cannot tell %j', (values, untold) => {
    expect(bodyFigures({ ...man, ...values })).toMatchObject(untold)
  })
})
