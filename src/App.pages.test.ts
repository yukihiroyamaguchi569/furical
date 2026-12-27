// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createApp, nextTick, type App as VueApp } from 'vue'
import App from './App.vue'
import { createFakeStorage } from './notes/fakeStorage'

let app: VueApp
let root: HTMLElement
let fake: ReturnType<typeof createFakeStorage>

beforeEach(() => {
  const notes = [{ id: 'a', value: 5 }]
  fake = createFakeStorage({ 'furical:notes': JSON.stringify({ version: 1, notes }) })
  root = document.createElement('div')
  document.body.append(root)
  app = createApp(App, { getStorage: fake.getStorage, createId: () => 'new' })
  app.mount(root)
})

afterEach(() => {
  app.unmount()
  root.remove()
})

const find = (selector: string) => {
  const element = root.querySelector<HTMLElement>(selector)
  if (!element) throw new Error(`Not found: ${selector}`)
  return element
}

async function tap(selector: string) {
  find(selector).click()
  await nextTick()
}

/** Presses the keys with these texts on the page in view. */
async function type(...texts: string[]) {
  const keys = [...root.querySelectorAll<HTMLElement>('.page:not([inert]) .keypad button')]
  for (const text of texts) {
    keys.find((key) => key.textContent?.trim() === text)?.click()
    await nextTick()
  }
}

/** The names of the pages that can be used, by the switch and by what is not inert. */
const shown = () => [
  find('.switch [aria-pressed=true]').textContent?.trim(),
  ...[...root.querySelectorAll('.page:not([inert]) .calculator')].map((page) =>
    page.getAttribute('aria-label'),
  ),
]
const onCalculator = ['電卓', '電卓']
const onWeight = ['体重', '体重の計算']
const onKidney = ['腎機能', '腎機能の計算']
const entry = '.page:not([inert]) .entry'

type Finger = { clientX: number; clientY: number }

/** happy-dom has no touches, so they are put on a plain event. Tells whether a click may follow. */
function touch(element: Element, name: string, touches: Finger[], changedTouches = touches) {
  const event = new Event(name, { bubbles: true, cancelable: true })
  return element.dispatchEvent(Object.assign(event, { touches, changedTouches }))
}

async function swipe(selector: string, across: number, down = 0) {
  const element = find(selector)
  touch(element, 'touchstart', [{ clientX: 200, clientY: 300 }])
  const end = { clientX: 200 + across, clientY: 300 + down }
  const canClick = touch(element, 'touchend', [], [end])
  await nextTick()
  return canClick
}

describe('switching between the pages', () => {
  it('starts with the calculator, and shows the page that is pressed', async () => {
    expect(shown()).toEqual(onCalculator)
    await tap('.switch button:last-child')
    expect(shown()).toEqual(onKidney)
    await tap('.switch button:last-child')
    expect(shown()).toEqual(onKidney)
    await tap('.switch button:nth-child(2)')
    expect(shown()).toEqual(onWeight)
    await tap('.switch button:first-child')
    expect(shown()).toEqual(onCalculator)
  })

  it('follows a swipe to the page beside, and stays at the ends', async () => {
    await swipe('.key', 100)
    expect(shown()).toEqual(onCalculator)
    await swipe('.key', -100)
    expect(shown()).toEqual(onWeight)
    await swipe(entry, -100)
    expect(shown()).toEqual(onKidney)
    await swipe(entry, -100)
    expect(shown()).toEqual(onKidney)
    await swipe(entry, 100)
    expect(shown()).toEqual(onWeight)
    await swipe(entry, 100)
    expect(shown()).toEqual(onCalculator)
  })

  it('does not let a swipe press what it started on, and lets a tap', async () => {
    expect(await swipe('.key', -100)).toBe(false)
    expect(await swipe('.entry', 100)).toBe(false)
    expect(await swipe('.key', -20)).toBe(true)
    expect(await swipe('.note', -60, 200)).toBe(true)
    expect(shown()).toEqual(onCalculator)
  })

  it('is not a swipe with two fingers, or when the system takes the touch over', async () => {
    const key = find('.key')
    const [left, right] = [
      { clientX: 20, clientY: 300 },
      { clientX: 300, clientY: 300 },
    ]
    touch(key, 'touchstart', [right])
    touch(key, 'touchstart', [right, left], [left])
    touch(key, 'touchend', [right], [left])
    touch(key, 'touchend', [], [right])
    touch(key, 'touchstart', [right])
    touch(key, 'touchcancel', [], [right])
    touch(key, 'touchend', [], [left])
    await nextTick()
    expect(shown()).toEqual(onCalculator)
  })

  it('keeps the calculation, the selection and the body, and saves nothing', async () => {
    const saved = fake.items()
    await tap('.note')
    await type('1', '2', '+', '3')
    await swipe('.key', -100)
    await type('1', '7', '0', '次へ', '6', '5')
    await swipe(entry, -100)
    await type('6', '0', '次へ', '次へ', '1')
    expect(find(entry).getAttribute('aria-label')).toBe('年齢 60歳')
    await swipe(entry, 100)
    await swipe(entry, 100)
    expect(find('.formula').textContent).toBe('12 + 3')
    expect(find('.note').getAttribute('aria-pressed')).toBe('true')
    await swipe('.key', -100)
    expect(find(entry).getAttribute('aria-label')).toBe('身長 170cm')
    expect(fake.items()).toEqual(saved)
  })

  it('keeps an edit that is going on, and ends typing the name', async () => {
    await tap('.note')
    await tap('.bar .edit')
    const name = root.querySelector('input')
    if (!name) throw new Error('No name box')
    name.value = 'りんご'
    name.dispatchEvent(new Event('input'))
    name.focus()
    expect(await swipe('input', -100)).toBe(true)
    expect(shown()).toEqual(onCalculator)
    expect(document.activeElement).toBe(name)

    await type('8')
    name.focus()
    await swipe('.key', -100)
    expect(document.activeElement).not.toBe(name)
    await type('9')
    await swipe('.entry', 100)
    await tap('.confirm')
    expect(find('.note').getAttribute('aria-label')).toBe('りんご 8')
  })
})
