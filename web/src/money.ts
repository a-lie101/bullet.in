const dollars = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' })

// AI costs come from the API in micros: millionths of a US dollar.
export function formatMicros(micros: number): string {
  if (micros > 0 && micros < 10_000) return `less than ${dollars.format(0.01)}`
  return dollars.format(micros / 1_000_000)
}
