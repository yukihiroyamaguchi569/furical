// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import { createApp, h, type App } from 'vue'
import type { BodyTopic } from '../body/bodyEntry'
import { bodyFigures, type BodyValues } from '../body/bodyFigures'
import BodyStandards from './BodyStandards.vue'

let app: App
let root: HTMLElement

const empty: BodyValues = { height: null, weight: null, age: null, creatinine: null, sex: null }

function mount(values: Partial<BodyValues>, topic: BodyTopic = 'weight') {
  root = document.createElement('div')
  const figures = bodyFigures({ ...empty, ...values })
  app = createApp({ render: () => h(BodyStandards, { topic, figures }) })
  app.mount(root)
}

afterEach(() => app.unmount())

const texts = (selector: string) =>
  [...root.querySelectorAll(selector)].map((e) => e.textContent?.replace(/\s+/g, ' ').trim())
const markAt = () => root.querySelector<HTMLElement>('.mark')?.style.left

describe('the standards of the weight', () => {
  it('tells the limits in kg, and marks the BMI', () => {
    mount({ height: 200, weight: 120 })
    expect(texts('.term')).toEqual(['やせ 74.0kg 未満', '肥満 100.0kg 以上'])
    expect(texts('.current')).toEqual(['肥満2度'])
    expect(markAt()).toBe('50%')
  })

  it('has every band and bound, and tells them in words', () => {
    mount({})
    expect(texts('.band')).toEqual([
      '低体重',
      '普通体重',
      '肥満1度',
      '肥満2度',
      '肥満3度',
      '肥満4度',
    ])
    expect(texts('.bound')).toEqual(['18.5', '25', '30', '35', '40'])
    expect(texts('.spoken')).toEqual([
      'BMI の区分: 低体重 18.5 未満、普通体重 18.5 以上 25 未満、肥満1度 25 以上 30 未満、肥満2度 30 以上 35 未満、肥満3度 35 以上 40 未満、肥満4度 40 以上',
    ])
    expect(root.querySelector('.scale')?.getAttribute('aria-hidden')).toBe('true')
  })

  it('tells the limits by the height alone, and marks nothing without a BMI', () => {
    mount({ height: 170 })
    expect(texts('.term')).toEqual(['やせ 53.5kg 未満', '肥満 72.3kg 以上'])
    expect(texts('.mark, .current')).toEqual([])
    app.unmount()
    mount({ weight: 65 })
    expect(texts('.term')).toEqual(['やせ —', '肥満 —'])
    expect(texts('.mark, .current')).toEqual([])
  })
})

describe('the categories of the GFR', () => {
  const man: Partial<BodyValues> = { age: 60, sex: 'male' }

  it.each([
    [0.9, 'G2', '正常または軽度低下'],
    [1.2, 'G3a', '軽度〜中等度低下'],
    [9, 'G5', '末期腎不全'],
  ])('with a creatinine of %d, tells the name of %s', (creatinine, code, name) => {
    mount({ ...man, creatinine }, 'kidney')
    expect(texts('.term')).toEqual([`GFR 区分 ${name}`])
    expect(texts('.current')).toEqual([code])
  })

  it('has every category and bound, and marks nothing without an eGFR', () => {
    mount({ ...man, age: 17, creatinine: 0.9 }, 'kidney')
    expect(texts('.band')).toEqual(['G5', 'G4', 'G3b', 'G3a', 'G2', 'G1'])
    expect(texts('.bound')).toEqual(['15', '30', '45', '60', '90'])
    expect(texts('.spoken')).toEqual([
      'eGFR の区分: G5 15 未満、G4 15 以上 30 未満、G3b 30 以上 45 未満、G3a 45 以上 60 未満、G2 60 以上 90 未満、G1 90 以上',
    ])
    expect(texts('.term')).toEqual(['GFR 区分 —'])
    expect(texts('.mark, .current')).toEqual([])
  })

  it('keeps the mark on the bar', () => {
    mount({ ...man, creatinine: 0.1 }, 'kidney')
    expect(markAt()).toBe('100%')
  })
})
