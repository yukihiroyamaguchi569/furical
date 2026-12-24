const DISPLAY_DIGITS = 12
/** From 13 integer digits on, a number is shown as 1.5E12. */
const SCIENTIFIC_FROM = 1e12
/** Below this, leading zeros would take up the display, so a number is shown as 1.5E-7. */
const SCIENTIFIC_BELOW = 1e-6

const rounding = { maximumSignificantDigits: DISPLAY_DIGITS } as const
const plain = new Intl.NumberFormat('en-US', rounding)
const scientific = new Intl.NumberFormat('en-US', { ...rounding, notation: 'scientific' })
const hundredths = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })

/** Rounds to the digits that formatNumber shows. */
export function roundForDisplay(value: number): number {
  return Number(scientific.format(value))
}

export function formatNumber(value: number): string {
  const size = Math.abs(roundForDisplay(value))
  const isScientific = size >= SCIENTIFIC_FROM || (size > 0 && size < SCIENTIFIC_BELOW)
  return (isScientific ? scientific : plain).format(value)
}

/** Shows both decimals of a number rounded to 2, even where formatNumber has no digits left. */
export function formatHundredths(value: number): string {
  return Math.abs(value) < SCIENTIFIC_FROM ? hundredths.format(value) : formatNumber(value)
}

/** Groups the integer digits of a number being typed and keeps the rest as typed. */
export function formatEntry(entry: string): string {
  const sign = entry.startsWith('-') ? '-' : ''
  const [integer = '', fraction] = entry.slice(sign.length).split('.')
  const grouped = sign + plain.format(Number(integer))
  return fraction === undefined ? grouped : `${grouped}.${fraction}`
}
