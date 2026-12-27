import { expect, it } from 'vitest'
import { swipeDirection } from './swipe'

it.each([
  ['50px to the left', -50, 0, 'left'],
  ['50px to the right', 50, 0, 'right'],
  ['less than 50px', 49, 0, null],
  ['less than 50px to the left', -49, 0, null],
  ['a tap', 0, 0, null],
  ['just flat enough', -90, 60, 'left'],
  ['just flat enough upwards', 90, -60, 'right'],
  ['too steep', -90, 61, null],
  ['too steep upwards', 90, -61, null],
  ['straight down', 0, 300, null],
])('%s', (_, across, down, direction) => {
  const from = { x: 200, y: 400 }
  expect(swipeDirection(from, { x: from.x + across, y: from.y + down })).toBe(direction)
})
