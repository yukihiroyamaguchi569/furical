// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createApp, h, nextTick, ref, type App } from 'vue'
import { emptyBody, type BodyState, type BodyTopic } from './body/bodyEntry'
import BodyPage from './BodyPage.vue'

let app: App
let root: HTMLElement

beforeEach(() => {
  root = document.createElement('div')
  const state = ref(emptyBody)
  const page = (topic: BodyTopic) =>
    h(BodyPage, {
      topic,
      modelValue: state.value,
      'onUpdate:modelValue': (next: BodyState) => (state.value = next),
    })
  app = createApp({ render: () => [page('weight'), page('kidney')] })
  app.mount(root)
})

afterEach(() => app.unmount())

type Name = '体重の計算' | '腎機能の計算'

/** One of the two pages, which share the state. */
function pageOf(name: Name) {
  const page = root.querySelector(`[aria-label=${name}]`)?.closest('.page')
  if (!page) throw new Error(`No page: ${name}`)
  const all = (selector: string) => [...page.querySelectorAll<HTMLElement>(selector)]
  const nameOf = (e: Element) => e.getAttribute('aria-label') ?? e.textContent?.trim()
  return {
    /** Presses the buttons with these names. The name of a box has its value after a space. */
    async press(...names: string[]) {
      for (const text of names) {
        const button = all('button').find((b) => nameOf(b)?.split(' ')[0] === text)
        if (!button) throw new Error(`No button: ${text}`)
        button.click()
        await nextTick()
      }
    },
    boxes: () => all('.entry').map(nameOf),
    pressed: () => all('.fields [aria-pressed=true]').map(nameOf),
    values: () => all('.value, .none').map((e) => e.textContent),
  }
}

const weight = () => pageOf('体重の計算')
const kidney = () => pageOf('腎機能の計算')

async function fillIn() {
  await weight().press('1', '7', '0', '次の欄へ', '6', '5')
  await kidney().press('6', '0', '次の欄へ', '次の欄へ', '0', '小数点', '9')
}

const emptyBoxes = [
  ['身長 未入力', '体重 未入力'],
  ['年齢 未入力', '体重 未入力', 'クレアチニン 未入力'],
]

describe('BodyPage', () => {
  it('starts with the first box selected, and nothing entered', () => {
    expect([weight().boxes(), kidney().boxes()]).toEqual(emptyBoxes)
    expect(weight().pressed()).toEqual(['身長 未入力'])
    expect(kidney().pressed()).toEqual(['年齢 未入力'])
    expect(weight().values()).toEqual(['—', '—'])
    expect(kidney().values()).toEqual(['—', '—'])
  })

  it('tells the figures as the values are typed, box by box', async () => {
    await fillIn()
    expect(weight().boxes()).toEqual(['身長 170cm', '体重 65kg'])
    expect(kidney().boxes()).toEqual(['年齢 60歳', '体重 65kg', 'クレアチニン 0.9mg/dL'])
    expect(weight().values()).toEqual(['22.5', '63.6'])
    expect(kidney().values()).toEqual(['—', '—'])
    await kidney().press('男')
    expect(kidney().values()).toEqual(['67.2', '80.2'])
    await kidney().press('女')
    expect(kidney().values()).toEqual(['49.7', '68.2'])
    expect(kidney().pressed()).toEqual(['女', 'クレアチニン 0.9mg/dL'])
  })

  it('has the same weight on both pages', async () => {
    await fillIn()
    await kidney().press('男', '体重', '選んだ欄を消す', '7', '0')
    expect(weight().boxes()).toEqual(['身長 170cm', '体重 70kg'])
    expect(weight().values()).toEqual(['24.2', '63.6'])
    await weight().press('1文字消す')
    expect(kidney().boxes()).toEqual(['年齢 60歳', '体重 7kg', 'クレアチニン 0.9mg/dL'])
    expect(kidney().values()).toEqual(['67.2', '8.6'])
  })

  it.each([weight, kidney])('clears both pages with 全部消す on one', async (page) => {
    await fillIn()
    await kidney().press('男')
    await page().press('全部消す')
    expect([weight().boxes(), kidney().boxes()]).toEqual(emptyBoxes)
    expect(weight().pressed()).toEqual(['身長 未入力'])
    expect(kidney().pressed()).toEqual(['年齢 未入力'])
  })
})
