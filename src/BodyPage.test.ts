// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createApp, nextTick, type App } from 'vue'
import BodyPage from './BodyPage.vue'

let app: App
let root: HTMLElement

beforeEach(() => {
  root = document.createElement('div')
  app = createApp(BodyPage)
  app.mount(root)
})

afterEach(() => app.unmount())

const buttons = () => [...root.querySelectorAll('button')]
const nameOf = (button: Element) => button.getAttribute('aria-label') ?? button.textContent?.trim()

/** Presses the buttons with these names. The name of a box has its value after a space. */
async function press(...names: string[]) {
  for (const name of names) {
    const button = buttons().find((b) => nameOf(b)?.split(' ')[0] === name)
    if (!button) throw new Error(`No button: ${name}`)
    button.click()
    await nextTick()
  }
}

const boxes = () => [...root.querySelectorAll('.entry')].map(nameOf)
const pressed = () => [...root.querySelectorAll('.fields [aria-pressed=true]')].map(nameOf)
const values = () => [...root.querySelectorAll('.value, .none')].map((e) => e.textContent)

const fillIn = () =>
  press('1', '7', '0', '次の欄へ', '6', '5', '次の欄へ', '6', '0', '次の欄へ', '0', '小数点', '9')

describe('BodyPage', () => {
  it('starts with the height selected, and nothing entered', () => {
    expect(boxes()).toEqual(['身長 未入力', '体重 未入力', '年齢 未入力', 'クレアチニン 未入力'])
    expect(pressed()).toEqual(['身長 未入力'])
    expect(values()).toEqual(['—', '—', '—', '—'])
  })

  it('tells the figures as the values are typed, box by box', async () => {
    await fillIn()
    expect(boxes()).toEqual(['身長 170cm', '体重 65kg', '年齢 60歳', 'クレアチニン 0.9mg/dL'])
    expect(values()).toEqual(['22.5', '63.6', '—', '—'])
    await press('男')
    expect(values()).toEqual(['22.5', '63.6', '67.2', '80.2'])
    await press('女')
    expect(values()).toEqual(['22.5', '63.6', '49.7', '68.2'])
    expect(pressed()).toEqual(['女', 'クレアチニン 0.9mg/dL'])
  })

  it('changes only the pressed box', async () => {
    await fillIn()
    await press('体重', '選んだ欄を消す', '7', '1', '1文字消す')
    expect(boxes()).toEqual(['身長 170cm', '体重 7kg', '年齢 60歳', 'クレアチニン 0.9mg/dL'])
    expect(pressed()).toEqual(['体重 7kg'])
  })

  it('starts again with 全部消す', async () => {
    await fillIn()
    await press('男', '全部消す')
    expect(boxes()).toEqual(['身長 未入力', '体重 未入力', '年齢 未入力', 'クレアチニン 未入力'])
    expect(pressed()).toEqual(['身長 未入力'])
  })
})
