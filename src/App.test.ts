// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createApp, nextTick, type App as VueApp } from 'vue'
import App from './App.vue'
import { createFakeStorage } from './notes/fakeStorage'

let app: VueApp
let root: HTMLElement
let nextId = 1
let fake: ReturnType<typeof createFakeStorage>

function mountApp() {
  root = document.createElement('div')
  app = createApp(App, {
    getStorage: fake.getStorage,
    createId: () => `id-${nextId++}`,
  })
  app.mount(root)
}

beforeEach(() => {
  fake = createFakeStorage()
  mountApp()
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

/** Closes the app and opens it again with the same storage. */
function reopen() {
  app.unmount()
  mountApp()
}

const keepButton = () => root.querySelector<HTMLButtonElement>('.keep')
const notes = () => [...root.querySelectorAll('.note')].map((note) => note.textContent?.trim())
const total = () => root.querySelector('.sum')?.textContent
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
    const texts = [...root.querySelectorAll('.keypad button')].map((b) => b.textContent?.trim())
    expect(texts.join(' ')).toBe('C ⌫ ± ÷ 7 8 9 × 4 5 6 − 1 2 3 + 0 00 . =')
  })

  it('names every symbol key in Japanese', () => {
    const symbols = [...root.querySelectorAll('.keypad button')].filter(
      (b) => !/^\d+$/.test(b.textContent?.trim() ?? ''),
    )
    expect(symbols).toHaveLength(9)
    for (const button of symbols)
      expect(button.getAttribute('aria-label')).toMatch(/[ぁ-ん]|小数点/)
  })
})

describe('sticky notes', () => {
  it('explains itself while there are no notes', () => {
    expect(root.querySelector('.empty')?.textContent).toContain('付箋に残す')
    expect(total()).toBe('0')
  })

  it('keeps the value before = is pressed, clears the calculator, and puts new notes first', async () => {
    await press('0', '.', '1', '付箋に残す')
    expect(value()).toBe('0')
    expect(formula()).toBe('')
    await press('1', '−', '0', '.', '8', '付箋に残す')
    expect(notes()).toEqual(['0.2', '0.1'])
    expect(total()).toBe('0.3')
    expect(root.querySelector('.empty')).toBeNull()
  })

  it('can keep 0', async () => {
    await press('付箋に残す')
    expect(notes()).toEqual(['0'])
  })

  it.each([
    ['before =', ['5', '÷', '0']],
    ['after =', ['5', '÷', '0', '=']],
  ])('cannot keep a failure %s', async (_, keys) => {
    await press(...keys)
    expect(keepButton()?.disabled).toBe(true)
    await press('付箋に残す')
    expect(notes()).toEqual([])
    expect(fake.items()).toEqual({})
  })

  it('still has the notes after it is closed and opened', async () => {
    await press('5', '付箋に残す', '7', '付箋に残す')
    reopen()
    expect(notes()).toEqual(['7', '5'])
    expect(total()).toBe('12')
  })

  it('warns when saving fails, and stops once saving works again', async () => {
    fake.fail('setItem')
    await press('5', '付箋に残す')
    expect(notes()).toEqual(['5'])
    expect(root.querySelector('[role=alert]')?.textContent).toContain('消えるおそれ')

    fake.recover('setItem')
    await press('7', '付箋に残す')
    expect(root.querySelector('[role=alert]')).toBeNull()
    reopen()
    expect(notes()).toEqual(['7', '5'])
  })

  it('does not overwrite notes that could not be read', async () => {
    const saved = { 'furical:notes': '{"version":1,"notes":[{"id":"a","value":9}]}' }
    fake = createFakeStorage(saved)
    fake.fail('getItem')
    reopen()
    await press('5', '付箋に残す')
    expect(notes()).toEqual(['5'])
    expect(root.querySelector('[role=alert]')).not.toBeNull()
    expect(fake.items()).toEqual(saved)
  })
})
