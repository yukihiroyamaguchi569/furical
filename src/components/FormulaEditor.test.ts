// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, h, type App, type VNode } from 'vue'
import { pressEditKey, selectNumber, startEdit, type FormulaEdit } from '../calc/formulaEdit'
import CalculatorKeypad from './CalculatorKeypad.vue'
import FormulaEditor from './FormulaEditor.vue'

let app: App
let root: HTMLElement

function mount(node: () => VNode) {
  root = document.createElement('div')
  document.body.append(root)
  app = createApp({ render: node })
  app.mount(root)
}

afterEach(() => {
  app.unmount()
  root.remove()
})

const texts = (selector: string) =>
  [...root.querySelectorAll(selector)].map((element) => element.textContent?.trim())

const lunch = startEdit({
  value: 7500,
  formula: {
    first: 12,
    steps: [
      { operator: 'add', operand: 3 },
      { operator: 'multiply', operand: 500 },
    ],
  },
})

describe('FormulaEditor', () => {
  function mountEditor(edit: FormulaEdit, name?: string) {
    const events = { onSelect: vi.fn(), onCancel: vi.fn(), onConfirm: vi.fn() }
    const note = { id: 'a', value: 7500, ...(name === undefined ? {} : { name }) }
    mount(() => h(FormulaEditor, { note, edit, ...events }))
    return events
  }
  const action = (place: number) => root.querySelectorAll<HTMLButtonElement>('.action')[place]

  it('shows every number as a button, focuses the selected one, and shows the new answer', () => {
    mountEditor(pressEditKey(selectNumber(lunch, 1), '5'))
    expect(texts('.formula > *')).toEqual(['(', '12', '+', '5', ') ×', '500'])
    expect(texts('.chip')).toEqual(['12', '5', '500'])
    expect(texts('[aria-pressed=true]')).toEqual(['5'])
    expect(document.activeElement?.getAttribute('aria-label')).toBe('2 番目の数 5')
    expect(texts('output')).toEqual(['8,500'])
  })

  it('has an icon and a name on each of the two buttons', () => {
    mountEditor(lunch)
    const actions = [...root.querySelectorAll('.action')]
    expect(actions.map((button) => button.getAttribute('aria-label'))).toEqual(['やめる', '決定'])
    const icons = actions.map((button) => button.querySelectorAll('svg[aria-hidden=true]').length)
    expect(icons).toEqual([1, 1])
  })

  it('tells which number was pressed, and 決定 and やめる', () => {
    const events = mountEditor(lunch)
    root.querySelectorAll<HTMLButtonElement>('.chip')[2]?.click()
    expect(events.onSelect).toHaveBeenCalledExactlyOnceWith(2)
    action(0)?.click()
    expect(events.onCancel).toHaveBeenCalledOnce()
    expect(events.onConfirm).not.toHaveBeenCalled()
    action(1)?.click()
    expect(events.onConfirm).toHaveBeenCalledExactlyOnceWith('')
  })

  const nameBox = () => {
    const box = root.querySelector<HTMLInputElement>('input.name')
    if (!box) throw new Error('No name box')
    return box
  }
  const groupLabel = () => root.querySelector('[role=group]')?.getAttribute('aria-label')

  it('starts with the name of the note, and hands over the typed one with 決定', () => {
    const events = mountEditor(lunch, 'お弁当')
    expect(nameBox().value).toBe('お弁当')
    expect(nameBox().maxLength).toBe(20)
    expect(groupLabel()).toBe('「お弁当」を修正しています')
    nameBox().value = '夕食'
    nameBox().dispatchEvent(new Event('input'))
    action(1)?.click()
    expect(events.onConfirm).toHaveBeenCalledExactlyOnceWith('夕食')
  })

  it('hands over a Japanese conversion that is still going on', () => {
    const events = mountEditor(lunch)
    nameBox().dispatchEvent(new Event('compositionstart'))
    nameBox().value = '夕食'
    nameBox().dispatchEvent(new Event('input'))
    action(1)?.click()
    expect(events.onConfirm).toHaveBeenCalledExactlyOnceWith('夕食')
  })

  it('has no name for the calculation on the screen', () => {
    const onConfirm = vi.fn()
    mount(() => h(FormulaEditor, { edit: lunch, onConfirm }))
    expect(root.querySelector('input')).toBeNull()
    expect(groupLabel()).toBe('式を修正しています')
    action(1)?.click()
    expect(onConfirm).toHaveBeenCalledOnce()
  })

  it('starts empty for a note without a name, which is told by its number', () => {
    mountEditor(lunch)
    expect(nameBox().value).toBe('')
    expect(nameBox().placeholder).toBe('名前…')
    expect(groupLabel()).toBe('「7,500」を修正しています')
  })

  // Safari reports the Enter that confirms a conversion with key code 229 and isComposing false.
  it.each([
    ['ends typing', { keyCode: 13 }, false],
    ['goes on typing while converting', { keyCode: 13, isComposing: true }, true],
    ['goes on typing after converting in Safari', { keyCode: 229 }, true],
  ])('%s on Enter, without 決定', (_, init, staysFocused) => {
    const events = mountEditor(lunch)
    nameBox().focus()
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, ...init })
    nameBox().dispatchEvent(enter)
    expect(document.activeElement === nameBox()).toBe(staysFocused)
    expect(events.onConfirm).not.toHaveBeenCalled()
  })

  it('cannot be confirmed without an answer', () => {
    const formula = { first: 5, steps: [{ operator: 'divide', operand: 0 } as const] }
    const events = mountEditor(startEdit({ value: 0, formula }))
    expect(texts('output')).toEqual(['計算できません'])
    expect(action(1)?.disabled).toBe(true)
    action(1)?.click()
    expect(events.onConfirm).not.toHaveBeenCalled()
  })
})

describe('CalculatorKeypad', () => {
  it.each([
    ['calculate', []],
    ['edit', ['÷', '×', '−', '+', '=']],
    ['body', ['±', '÷', '×', '−', '+']],
  ] as const)('in the mode %s, disables %j', (mode, disabled) => {
    mount(() => h(CalculatorKeypad, { mode }))
    expect(texts('button:disabled')).toEqual(disabled)
  })

  it.each([
    ['calculate', 'すべて消す'],
    ['edit', '選んだ数を 0 にする'],
    ['body', '選んだ欄を消す'],
  ] as const)('in the mode %s, names C %s', (mode, label) => {
    mount(() => h(CalculatorKeypad, { mode }))
    expect(root.querySelector('.key')?.getAttribute('aria-label')).toBe(label)
  })
})
