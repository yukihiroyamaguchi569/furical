// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createApp, nextTick, type App as VueApp } from 'vue'
import App from './App.vue'
import { version } from '../package.json'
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

/** Presses the buttons that show these texts. A note can show the same text as a key. */
async function press(...texts: string[]) {
  for (const text of texts) {
    const button = [...root.querySelectorAll<HTMLButtonElement>('button:not(.note, .number)')].find(
      (b) => b.textContent?.trim() === text,
    )
    if (!button) throw new Error(`No button: ${text}`)
    button.click()
  }
  await nextTick()
}

/** Presses the button with this class in the bar of the selected notes. It shows an icon. */
async function pressIcon(name: 'edit' | 'remove') {
  const button = root.querySelector<HTMLButtonElement>(`.bar .${name}`)
  if (!button) throw new Error(`No button in the bar: ${name}`)
  button.click()
  await nextTick()
}

/** Closes the app and opens it again with the same storage. */
function reopen() {
  app.unmount()
  mountApp()
}

const keepButton = () => root.querySelector<HTMLButtonElement>('.keep')
const notes = () => [...root.querySelectorAll('.amount')].map((note) => note.textContent?.trim())
const bar = () => root.querySelector('.bar [role=status]')?.textContent?.replace(/\s+/g, ' ').trim()
const pressed = () =>
  [...root.querySelectorAll('.note')].map((note) => note.getAttribute('aria-pressed') === 'true')

/** Taps the notes at these places in the list. */
async function tapNotes(...places: number[]) {
  for (const place of places) root.querySelectorAll<HTMLButtonElement>('.note')[place]?.click()
  await nextTick()
}
const total = () => root.querySelector('.sum')?.textContent
const value = () => root.querySelector('output')?.textContent
const formula = () => root.querySelector('.formula')?.textContent?.trim()

describe('calculator screen', () => {
  it('shows the version', () => {
    expect(root.querySelector('.version')?.textContent).toBe(version)
  })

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

  it('shows the whole formula in the order typed, with parentheses', async () => {
    await press('1', '2', '+', '3', '×')
    expect(formula()).toBe('(12 + 3) ×')
    await press('5', '00')
    expect(formula()).toBe('(12 + 3) × 500')
    await press('=')
    expect(formula()).toBe('(12 + 3) × 500')
    expect(value()).toBe('7,500')
  })

  it('has the whole text of a long formula, for a screen reader', async () => {
    await press('1')
    for (let i = 0; i < 40; i++) await press('+', '1')
    expect(formula()).toBe(`1${' + 1'.repeat(40)}`)
  })

  it('says that it cannot divide by 0, and recovers with C', async () => {
    await press('5', '÷', '0', '=')
    expect(value()).toBe('計算できません')
    expect(formula()).toBe('5 ÷ 0')

    await press('C')
    expect(value()).toBe('0')
  })

  it('lays the keys out in the decided order', () => {
    const texts = [...root.querySelectorAll('.page:not([inert]) .keypad button')].map((b) =>
      b.textContent?.trim(),
    )
    expect(texts.join(' ')).toBe('C ⌫ ± ÷ 7 8 9 × 4 5 6 − 1 2 3 + 0 00 . =')
  })

  it('names every symbol key in Japanese', () => {
    const symbols = [...root.querySelectorAll('.page:not([inert]) .keypad button')].filter(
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

describe('formulas on notes', () => {
  const formulas = () =>
    [...root.querySelectorAll('.card')].map(
      (card) => card.querySelector('.note-formula')?.textContent,
    )
  const label = () => root.querySelector('.note')?.getAttribute('aria-label')

  it('shows the formula above the amount, and none for a plain number', async () => {
    await press('5', '付箋に残す', '1', '2', '+', '3', '×', '5', '00', '=', '付箋に残す')
    expect(formulas()).toEqual(['(12 + 3) × 500', undefined])
    expect(notes()).toEqual(['7,500', '5'])
    expect(fake.items()['furical:notes']).toMatch(/\{"id":"[^"]+","value":5\}/)
  })

  it('leaves out an operator without a right number', async () => {
    await press('5', '×', '付箋に残す', '1', '2', '+', '3', '×', '付箋に残す')
    expect(formulas()).toEqual(['12 + 3', undefined])
  })

  it('still has the formula after it is opened again', async () => {
    await press('1', '2', '+', '3', '×', '5', '00', '付箋に残す')
    expect(label()).toBe('(12 + 3) × 500 = 7,500')
    reopen()
    expect(formulas()).toEqual(['(12 + 3) × 500'])
    expect(label()).toBe('(12 + 3) × 500 = 7,500')
  })
})

describe('the total and the average', () => {
  const heading = () => root.querySelector('h2')?.textContent?.replace(/\s+/g, ' ').trim()

  it('shows no average until there is a note', async () => {
    expect(heading()).toBe('合計 0')
    await press('0', '.', '1', '付箋に残す')
    expect(heading()).toBe('合計 0.1 平均 0.1')
    await press('0', '.', '2', '付箋に残す')
    expect(heading()).toBe('合計 0.3 平均 0.15')
  })

  it('shows no average when there is no total', () => {
    const notes = ['a', 'b'].map((id) => ({ id, value: Number.MAX_VALUE }))
    fake = createFakeStorage({ 'furical:notes': JSON.stringify({ version: 1, notes }) })
    reopen()
    expect(heading()).toBe('合計 計算できません')
  })

  it('averages all notes, also while some are selected', async () => {
    await press('1', '付箋に残す', '2', '付箋に残す', '2', '付箋に残す')
    await tapNotes(0, 1)
    expect(heading()).toBe('合計 5 平均 1.7')
    expect(bar()).toBe('選んだ 2 枚 4')
  })
})

describe('selecting notes', () => {
  beforeEach(async () => {
    await press('5', '00', '付箋に残す', '9', '8', '0', '付箋に残す', '3', '付箋に残す')
  })

  it('shows no bar until a note is selected', () => {
    expect(pressed()).toEqual([false, false, false])
    expect(bar()).toBeUndefined()
  })

  it('adds up the selected notes, and marks them with more than a color', async () => {
    await tapNotes(1, 2)
    expect(pressed()).toEqual([false, true, true])
    expect(root.querySelectorAll('.check')).toHaveLength(2)
    expect(bar()).toBe('選んだ 2 枚 1,480')
    expect(total()).toBe('1,483')
  })

  it('takes a note out of the selection when it is tapped again', async () => {
    await tapNotes(1, 2)
    await tapNotes(1)
    expect(bar()).toBe('選んだ 1 枚 500')
    await tapNotes(2)
    expect(bar()).toBeUndefined()
  })

  it('keeps the selection on the same notes when a new note is added', async () => {
    await tapNotes(0)
    await press('7', '付箋に残す')
    expect(pressed()).toEqual([false, true, false, false])
    expect(bar()).toBe('選んだ 1 枚 3')
  })

  it('does not save the selection', async () => {
    const saved = fake.items()
    await tapNotes(0)
    expect(fake.items()).toEqual(saved)
    reopen()
    expect(pressed()).toEqual([false, false, false])
  })

  it('scrolls to the top for a new note, but not for a selection', async () => {
    const list = root.querySelector('.notes')
    if (!list) throw new Error('No list')
    list.scrollTop = 40
    await tapNotes(2)
    expect(list.scrollTop).toBe(40)
    await press('7', '付箋に残す')
    expect(list.scrollTop).toBe(0)
  })
})

describe('deleting the selected notes', () => {
  beforeEach(async () => {
    await press('5', '00', '付箋に残す', '9', '8', '0', '付箋に残す', '3', '付箋に残す')
  })

  it('deletes only the selected notes, for good, and ends the selection', async () => {
    await tapNotes(0, 2)
    await pressIcon('remove')
    expect(notes()).toEqual(['980'])
    expect(total()).toBe('980')
    expect(pressed()).toEqual([false])
    expect(bar()).toBeUndefined()
    reopen()
    expect(notes()).toEqual(['980'])
  })

  it('moves the focus to the new total, which a screen reader then reads', async () => {
    document.body.append(root)
    await tapNotes(0, 2)
    await pressIcon('remove')
    expect(document.activeElement?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      '合計 980 平均 980',
    )
    root.remove()
  })

  it('explains itself again when every note is deleted', async () => {
    await tapNotes(0, 1, 2)
    await pressIcon('remove')
    expect(notes()).toEqual([])
    expect(total()).toBe('0')
    expect(root.querySelector('.empty')).not.toBeNull()
    reopen()
    expect(notes()).toEqual([])
  })

  it('warns when the deletion cannot be saved', async () => {
    const saved = fake.items()
    fake.fail('setItem')
    await tapNotes(0)
    await pressIcon('remove')
    expect(notes()).toEqual(['980', '500'])
    expect(root.querySelector('[role=alert]')).not.toBeNull()
    expect(fake.items()).toEqual(saved)
  })

  it('leaves the calculator and the scroll position as they are', async () => {
    const list = root.querySelector('.notes')
    if (!list) throw new Error('No list')
    list.scrollTop = 40
    await press('1', '2', '+', '3')
    await tapNotes(0)
    await pressIcon('remove')
    expect(formula()).toBe('12 + 3')
    expect(list.scrollTop).toBe(40)
  })
})
