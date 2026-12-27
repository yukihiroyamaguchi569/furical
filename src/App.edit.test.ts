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
  document.body.append(root)
  app = createApp(App, { getStorage: fake.getStorage, createId: () => `id-${nextId++}` })
  app.mount(root)
}

function unmountApp() {
  app.unmount()
  root.remove()
}

/** Presses the buttons with these texts or names. A note can show the same text as a key. */
async function press(...texts: string[]) {
  for (const text of texts) {
    const button = [...root.querySelectorAll<HTMLButtonElement>('button:not(.note, .number)')].find(
      (b) => b.textContent?.trim() === text || b.getAttribute('aria-label') === text,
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

/** Taps the note at this place in the list. */
async function tapNote(place: number) {
  root.querySelectorAll<HTMLButtonElement>('.note')[place]?.click()
  await nextTick()
}

const textOf = (selector: string) =>
  root.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim()
const pressed = () =>
  [...root.querySelectorAll('.note')].map((note) => note.getAttribute('aria-pressed') === 'true')

describe('changing the numbers of a note', () => {
  const labels = () =>
    [...root.querySelectorAll('.note')].map((note) => note.getAttribute('aria-label'))
  const blocked = () => [...root.querySelectorAll<HTMLElement>('.card')].map((card) => card.inert)
  const answer = () => textOf('.editor output')
  const editorLabel = () => root.querySelector('.editor')?.getAttribute('aria-label')
  const texts = (selector: string) =>
    [...root.querySelectorAll(selector)].map((element) => element.textContent?.trim())
  const nameBox = () => {
    const box = root.querySelector<HTMLInputElement>('.editor .name')
    if (!box) throw new Error('No name box')
    return box
  }
  function typeName(name: string) {
    nameBox().value = name
    nameBox().dispatchEvent(new Event('input'))
  }

  /** Presses the numbers of the formula at these places. */
  async function tapNumber(place: number) {
    root.querySelectorAll<HTMLButtonElement>('.chip')[place]?.click()
    await nextTick()
  }

  // From the top: 100, お弁当 (12 + 3) × 500 = 7,500, 120 × 15 = 1,800.
  beforeEach(async () => {
    fake = createFakeStorage()
    mountApp()
    await press('1', '2', '0', '×', '1', '5', '付箋に残す')
    await press('1', '2', '+', '3', '×', '5', '00', '付箋に残す')
    await tapNote(0)
    await pressIcon('edit')
    typeName('お弁当')
    await press('決定')
    await press('1', '00', '付箋に残す')
  })
  afterEach(unmountApp)

  it('is offered only while exactly one note is selected', async () => {
    const icons = () =>
      [...root.querySelectorAll('.bar button')].map((b) => b.getAttribute('aria-label'))
    expect(icons()).toEqual([])
    await tapNote(1)
    expect(icons()).toEqual(['選んだ付箋を修正する: お弁当', '選んだ付箋を消す: お弁当'])
    await tapNote(0)
    expect(icons()).toEqual(['選んだ付箋を消す: 100、お弁当'])
    await tapNote(0)
    expect(icons()).toHaveLength(2)
    // A screen reader reads the label, not the drawing.
    expect(root.querySelectorAll('.bar button > svg[aria-hidden=true]')).toHaveLength(2)
  })

  it('changes the note, the total and the saved notes only with 決定', async () => {
    const saved = fake.items()
    await tapNote(1)
    await pressIcon('edit')
    expect(editorLabel()).toBe('「お弁当」を修正しています')
    expect(root.querySelector('.bar')).toBeNull()
    await tapNumber(1)
    await press('5')
    expect(answer()).toBe('8,500')
    expect(labels()[1]).toBe('お弁当 (12 + 3) × 500 = 7,500')
    expect(textOf('.sum')).toBe('9,400')
    expect(fake.items()).toEqual(saved)

    await press('決定')
    const changed = ['100', 'お弁当 (12 + 5) × 500 = 8,500', '120 × 15 = 1,800']
    expect(labels()).toEqual(changed)
    expect(textOf('.sum')).toBe('10,400')
    expect(pressed()).toEqual([false, false, false])
    expect(root.querySelector('.editor')).toBeNull()
    expect(document.activeElement).toBe(root.querySelectorAll('.note')[1])
    unmountApp()
    mountApp()
    expect(labels()).toEqual(changed)
  })

  it('changes nothing with やめる, and keeps the note selected', async () => {
    const saved = fake.items()
    const before = labels()
    await tapNote(1)
    await pressIcon('edit')
    await press('9')
    await press('やめる')
    expect(labels()).toEqual(before)
    expect(fake.items()).toEqual(saved)
    expect(pressed()).toEqual([false, true, false])
    expect(textOf('.bar [role=status]')).toBe('選んだ 1 枚 7,500')
    expect(document.activeElement).toBe(root.querySelectorAll('.note')[1])

    // It starts again from the note, not from what was typed before.
    await pressIcon('edit')
    expect(answer()).toBe('7,500')
  })

  it('ignores the operators and =', async () => {
    await tapNote(1)
    await pressIcon('edit')
    await press('9')
    const before = root.querySelector('.editor')?.textContent
    await press('+', '−', '×', '÷', '=')
    expect(root.querySelector('.editor')?.textContent).toBe(before)
    expect(root.querySelectorAll('.page:not([inert]) .keypad button:disabled')).toHaveLength(5)
  })

  it('changes a plain number, which still has no formula', async () => {
    await tapNote(0)
    await pressIcon('edit')
    expect(editorLabel()).toBe('「100」を修正しています')
    await press('2', '5', '決定')
    expect(labels()[0]).toBe('25')
    expect(root.querySelector('.card .note-formula')?.textContent).toBe('(12 + 3) × 500')
    expect(textOf('.sum')).toBe('9,325')
  })

  it('cannot confirm a division by 0', async () => {
    await press('6', '÷', '2', '付箋に残す')
    const saved = fake.items()
    await tapNote(0)
    await pressIcon('edit')
    await tapNumber(1)
    await press('0')
    expect(answer()).toBe('計算できません')
    await press('決定')
    expect(root.querySelector('.editor')).not.toBeNull()
    expect(labels()[0]).toBe('6 ÷ 2 = 3')
    expect(fake.items()).toEqual(saved)
  })

  it.each(['やめる', '決定'])('goes on with the calculation from before after %s', async (end) => {
    await press('7', '+', '8')
    await tapNote(1)
    await pressIcon('edit')
    await press('9')
    await press(end)
    expect(textOf('.formula')).toBe('7 + 8')
    await press('1', '=')
    expect(textOf('output')).toBe('88')
  })

  it('blocks every note while editing, and marks only the one', async () => {
    expect(blocked()).toEqual([false, false, false])
    await tapNote(1)
    await pressIcon('edit')
    expect(blocked()).toEqual([true, true, true])
    expect(root.querySelector('.bar')).toBeNull()
    const marked = [...root.querySelectorAll('.card')].map((c) => c.classList.contains('editing'))
    expect(marked).toEqual([false, true, false])
    await press('やめる')
    expect(blocked()).toEqual([false, false, false])
  })

  it('changes only the name, keeping the numbers and the order', async () => {
    await tapNote(1)
    await pressIcon('edit')
    typeName(' 夕食 ')
    await press('決定')
    expect(labels()).toEqual(['100', '夕食 (12 + 3) × 500 = 7,500', '120 × 15 = 1,800'])
  })

  it('removes the name when the box is emptied', async () => {
    await tapNote(1)
    await pressIcon('edit')
    typeName('')
    await press('決定')
    expect(labels()[1]).toBe('(12 + 3) × 500 = 7,500')
  })

  it('forgets the typed name with やめる', async () => {
    const saved = fake.items()
    await tapNote(1)
    await pressIcon('edit')
    typeName('夕食')
    await press('やめる')
    expect(fake.items()).toEqual(saved)
    await pressIcon('edit')
    expect(nameBox().value).toBe('お弁当')
  })

  it('sends the keys to the selected number while the name box is focused', async () => {
    await tapNote(1)
    await pressIcon('edit')
    await tapNumber(1)
    nameBox().focus()
    expect(texts('.chip[aria-pressed=true]')).toEqual(['3'])
    await press('5')
    expect(texts('.chip')).toEqual(['12', '5', '500'])
    expect(nameBox().value).toBe('お弁当')
  })

  it('shows the names as text, and nothing on a note without one', () => {
    expect(texts('.card')).toEqual(['100', 'お弁当(12 + 3) × 5007,500', '120 × 151,800'])
    expect(root.querySelector('.card input')).toBeNull()
  })

  it('selects a note, and lets go of it, when its name is pressed', async () => {
    const name = root.querySelector<HTMLElement>('.card .name')
    name?.click()
    await nextTick()
    expect(pressed()).toEqual([false, true, false])
    name?.click()
    await nextTick()
    expect(pressed()).toEqual([false, false, false])
  })

  it('names what the delete button deletes', async () => {
    await tapNote(0)
    await tapNote(1)
    const label = root.querySelector('.remove')?.getAttribute('aria-label')
    expect(label).toBe('選んだ付箋を消す: 100、お弁当')
  })

  it('finishes typing the name when an empty place is tapped, but not the box itself', async () => {
    await tapNote(1)
    await pressIcon('edit')
    nameBox().focus()
    nameBox().click()
    expect(document.activeElement).toBe(nameBox())
    root.querySelector<HTMLElement>('.board')?.click()
    expect(document.activeElement).not.toBe(nameBox())
  })

  it('warns when the change cannot be saved', async () => {
    fake.fail('setItem')
    await tapNote(0)
    await pressIcon('edit')
    await press('5')
    await press('決定')
    expect(labels()[0]).toBe('5')
    expect(root.querySelector('[role=alert]')).not.toBeNull()
  })
})

describe('changing the numbers of the calculation on the screen', () => {
  const formula = () => textOf('.display .formula')
  const output = () => textOf('output')
  const label = (selector: string) => root.querySelector(selector)?.getAttribute('aria-label')

  /** Presses the number at this place of the formula. */
  async function pressNumber(place: number) {
    root.querySelectorAll<HTMLButtonElement>('.number')[place]?.click()
    await nextTick()
  }

  /** Lays out the formula from 100 on: each number is 20 wide and 20 after the one before. */
  function placeFormula() {
    const place = (element: Element | null | undefined, left: number, width: number) => {
      if (element) element.getBoundingClientRect = () => new DOMRect(left, 0, width, 20)
    }
    place(root.querySelector('.display .formula bdi'), 100, 120)
    root.querySelectorAll('.number').forEach((n, index) => place(n, 100 + 40 * index, 20))
  }

  beforeEach(() => {
    fake = createFakeStorage()
    mountApp()
  })
  afterEach(unmountApp)

  it('offers every number of the formula, and nothing without a formula', async () => {
    await press('5')
    expect(root.querySelector('.number')).toBeNull()
    await press('C', '1', '2', '+', '3', '×', '5', '00')
    const labels = [...root.querySelectorAll('.number')].map((n) => n.getAttribute('aria-label'))
    expect(labels).toEqual(['12 を修正する', '3 を修正する', '500 を修正する'])
    expect(formula()).toBe('(12 + 3) × 500')
  })

  it.each([
    [83, undefined],
    [84, '12'],
    [125, '12'],
    [135, '3'],
    [400, '500'],
  ])('selects the nearest number when the line is pressed at %d', async (clientX, number) => {
    await press('1', '2', '+', '3', '×', '5', '00')
    placeFormula()
    root.querySelector('.display .formula')?.dispatchEvent(new MouseEvent('click', { clientX }))
    await nextTick()
    expect(textOf('.chip[aria-pressed=true]')).toBe(number)
  })

  it('selects nothing on the line without a formula, and the number itself for a keyboard', async () => {
    await press('5')
    root.querySelector('.display .formula')?.dispatchEvent(new MouseEvent('click'))
    await nextTick()
    expect(root.querySelector('.editor')).toBeNull()
    await press('+', '3')
    placeFormula()
    // A key press clicks a button at 0, 0.
    await pressNumber(1)
    expect(textOf('.chip[aria-pressed=true]')).toBe('3')
  })

  it('starts with the pressed number, without a name', async () => {
    await press('1', '2', '+', '3', '×', '5', '00')
    await pressNumber(1)
    expect(label('.editor')).toBe('式を修正しています')
    expect(root.querySelector('.editor .name')).toBeNull()
    expect(textOf('.chip[aria-pressed=true]')).toBe('3')
    expect(document.activeElement).toBe(root.querySelectorAll('.chip')[1])
    expect(output()).toBe('7,500')
    expect(root.querySelectorAll('.page:not([inert]) .keypad button:disabled')).toHaveLength(5)
  })

  it('goes on with the number being typed after 決定', async () => {
    await press('1', '2', '+', '3', '×', '5')
    await pressNumber(1)
    await press('8', '決定')
    expect(formula()).toBe('(12 + 8) × 5')
    expect(output()).toBe('5')
    expect(document.activeElement).toBe(root.querySelectorAll('.number')[1])
    await press('00', '=')
    expect(output()).toBe('10,000')
  })

  it('goes on after an operator', async () => {
    await press('1', '2', '+', '3', '×')
    await pressNumber(0)
    expect(textOf('.editor .formula')).toBe('12 + 3')
    await press('2', '0', '決定')
    expect(formula()).toBe('(20 + 3) ×')
    await press('2', '=')
    expect(output()).toBe('46')
  })

  it('changes the answer after =, which is kept with the new formula', async () => {
    await press('1', '2', '+', '3', '=')
    await pressNumber(1)
    await press('8', '決定')
    expect(output()).toBe('20')
    await press('付箋に残す')
    expect(label('.note')).toBe('12 + 8 = 20')
  })

  it('changes nothing with やめる', async () => {
    await press('1', '2', '+', '3', '×', '5')
    await pressNumber(0)
    await press('9', 'やめる')
    expect(formula()).toBe('(12 + 3) × 5')
    expect(document.activeElement).toBe(root.querySelectorAll('.number')[0])
    await press('0', '=')
    expect(output()).toBe('750')
  })

  it('mends a failed calculation, but cannot confirm another one', async () => {
    await press('6', '÷', '0', '=')
    expect(output()).toBe('計算できません')
    await pressNumber(1)
    await press('決定')
    expect(root.querySelector('.editor')).not.toBeNull()
    await press('2')
    await press('決定')
    expect(output()).toBe('3')
    expect(formula()).toBe('6 ÷ 2')
  })

  it('blocks the notes meanwhile, and then brings back the selection and its bar', async () => {
    await press('7', '付箋に残す', '1', '+', '2')
    await tapNote(0)
    await pressNumber(0)
    const card = root.querySelector<HTMLElement>('.card')
    expect(card?.inert).toBe(true)
    expect(card?.classList.contains('editing')).toBe(false)
    expect(root.querySelector('.bar')).toBeNull()
    await press('5', '決定')
    expect(card?.inert).toBe(false)
    expect(pressed()).toEqual([true])
    expect(textOf('.bar [role=status]')).toBe('選んだ 1 枚 7')
    expect(label('.note')).toBe('7')
  })
})
