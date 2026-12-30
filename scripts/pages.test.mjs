import assert from 'node:assert/strict'
import { test } from 'node:test'
import { pageSlots } from '../src/ui/pages.ts'

test('las páginas a la vista no pasan del máximo, no se repiten y siempre incluyen la actual', () => {
  for (const max of [5, 7])
    for (let total = 1; total <= 30; total++)
      for (let page = 1; page <= total; page++) {
        const slots = pageSlots(page, total, max)
        const numbers = slots.filter((slot) => slot !== null)
        const where = `${page}/${total}, ${max}: ${slots}`
        assert.ok(slots.length <= max, where)
        assert.deepEqual(numbers, [...new Set(numbers)].toSorted((a, b) => a - b), where)
        assert.ok([1, page, total].every((n) => numbers.includes(n)), where)
        // Los puntos solo salen donde de verdad falta alguna página.
        slots.forEach((slot, i) => slot === null && assert.ok(slots[i + 1] - slots[i - 1] > 1, where))
        numbers.forEach((n, i) => i && slots[slots.indexOf(n) - 1] !== null && assert.equal(n - numbers[i - 1], 1, where))
      }
})
