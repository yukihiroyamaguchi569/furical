// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createApp, nextTick, type App as VueApp } from 'vue'
import App from './App.vue'

let app: VueApp
let root: HTMLElement

beforeEach(() => {
  root = document.createElement('div')
  app = createApp(App)
  app.mount(root)
})

afterEach(() => app.unmount())

/** Presses the buttons that show these texts. */
async function press(...texts: string[]) {
  for (const text of texts) {
    const button = [...root.querySelectorAll('button')].find((b) => b.textContent?.trim() === text)
    if (!button) throw new Error(`No button: ${text}`)
    button.click()
  }
  await nextTick()
}

const value = () => root.querySelector('output')?.textContent
const formula = () => root.querySelector('.formula')?.textContent

describe('calculator screen', () => {
  it('starts at 0 without a formula', () => {
    expect(value()).toBe('0')
    expect(formula()).toBe('')
  })

  it('shows the number and the formula while typing, and then the result', async () => {
    await press('1', '2', '00', '−', '2', '2', '0')
    expect(value()).toBe('220')
    expect(formula()).toBe('1,200 − 220')

    await press('=')
    expect(value()).toBe('980')
  })

  it('says that it cannot divide by 0, and recovers with C', async () => {
    await press('5', '÷', '0', '=')
    expect(value()).toBe('計算できません')
    expect(formula()).toBe('5 ÷ 0')

    await press('C')
    expect(value()).toBe('0')
  })

  it('lays the keys out in the decided order', () => {
    const texts = [...root.querySelectorAll('button')].map((b) => b.textContent?.trim())
    expect(texts.join(' ')).toBe('C ⌫ ± ÷ 7 8 9 × 4 5 6 − 1 2 3 + 0 00 . =')
  })

  it('names every symbol key in Japanese', () => {
    const symbols = [...root.querySelectorAll('button')].filter(
      (b) => !/^\d+$/.test(b.textContent?.trim() ?? ''),
    )
    expect(symbols).toHaveLength(9)
    for (const button of symbols)
      expect(button.getAttribute('aria-label')).toMatch(/[ぁ-ん]|小数点/)
  })
})
