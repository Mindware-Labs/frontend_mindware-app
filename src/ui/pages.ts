/** Números de página a la vista, con `null` donde se saltan algunos. */
export function pageSlots(page: number, total: number, max = 7): (number | null)[] {
  if (total <= max) return Array.from({ length: total }, (_, index) => index + 1)
  const inner = max - 4
  const start = Math.max(3, Math.min(page - Math.floor(inner / 2), total - 1 - inner))
  const end = start + inner - 1
  const middle = Array.from({ length: inner }, (_, index) => start + index)
  return [
    1,
    start === 3 && page <= Math.ceil(max / 2) ? 2 : null,
    ...middle,
    end === total - 2 && page > total - Math.ceil(max / 2) ? total - 1 : null,
    total,
  ]
}
