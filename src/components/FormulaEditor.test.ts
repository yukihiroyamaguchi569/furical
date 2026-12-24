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
  function mountEditor(edit: FormulaEdit) {
    const events = { onSelect: vi.fn(), onCancel: vi.fn(), onConfirm: vi.fn() }
    mount(() => h(FormulaEditor, { edit, ...events }))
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

  it('tells which number was pressed, and 決定 and やめる', () => {
    const events = mountEditor(lunch)
    root.querySelectorAll<HTMLButtonElement>('.chip')[2]?.click()
    expect(events.onSelect).toHaveBeenCalledExactlyOnceWith(2)
    action(0)?.click()
    expect(events.onCancel).toHaveBeenCalledOnce()
    expect(events.onConfirm).not.toHaveBeenCalled()
    action(1)?.click()
    expect(events.onConfirm).toHaveBeenCalledOnce()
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
    [false, []],
    [true, ['÷', '×', '−', '+', '=']],
  ])('while editing is %s, disables %j', (editing, disabled) => {
    mount(() => h(CalculatorKeypad, { editing }))
    expect(texts('button:disabled')).toEqual(disabled)
  })

  it.each([
    [false, 'すべて消す'],
    [true, '選んだ数を 0 にする'],
  ])('while editing is %s, names C %s', (editing, label) => {
    mount(() => h(CalculatorKeypad, { editing }))
    expect(root.querySelector('.key')?.getAttribute('aria-label')).toBe(label)
  })
})
