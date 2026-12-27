// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, h, type App } from 'vue'
import { version } from '../../package.json'
import { emptyBody, type BodyState, type BodyTopic } from '../body/bodyEntry'
import BodyResults from './BodyResults.vue'

let app: App
let root: HTMLElement
const onClear = vi.fn()

function mount(state: BodyState, topic: BodyTopic = 'weight') {
  root = document.createElement('div')
  app = createApp({ render: () => h(BodyResults, { topic, state, onClear }) })
  app.mount(root)
}

afterEach(() => {
  app.unmount()
  onClear.mockReset()
})

const results = () =>
  [...root.querySelectorAll('.result')].map((e) => e.textContent?.replace(/\s+/g, ' ').trim())
const clearButton = () => root.querySelector<HTMLButtonElement>('.clear')

describe('BodyResults', () => {
  it('shows every figure with one decimal and its unit', () => {
    const entries = { height: '200', weight: '80', age: '60', creatinine: '0.9' }
    mount({ ...emptyBody, entries, sex: 'male' })
    expect(results()).toEqual(['BMI 普通体重20.0', '標準体重 88.0kg'])
    app.unmount()
    mount({ ...emptyBody, entries, sex: 'male' }, 'kidney')
    expect(results()).toEqual(['eGFR G267.2mL/分/1.73㎡', 'Ccr 98.8mL/分'])
  })

  it('shows a dash for each figure without its values, and no class', () => {
    mount(emptyBody)
    expect(results()).toEqual(['BMI —', '標準体重 —'])
    app.unmount()
    mount(emptyBody, 'kidney')
    expect(results()).toEqual(['eGFR —', 'Ccr —'])
  })

  it('has the name and the version of the app', () => {
    mount(emptyBody)
    expect(root.querySelector('h1')?.textContent).toBe('ふりかる')
    expect(root.querySelector('.version')?.textContent).toBe(version)
  })

  it('offers to clear only when there is something to clear', () => {
    mount(emptyBody)
    clearButton()?.click()
    expect(clearButton()?.disabled).toBe(true)
    expect(onClear).not.toHaveBeenCalled()
    app.unmount()
    mount({ ...emptyBody, sex: 'female' })
    clearButton()?.click()
    expect(onClear).toHaveBeenCalledOnce()
  })
})
