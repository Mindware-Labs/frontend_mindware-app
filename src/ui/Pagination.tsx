import { ChevronLeft, ChevronRight } from 'lucide-react'
import { pageSlots } from './pages'
import css from './Pagination.module.css'
import { SelectField } from './Select'
import { usePhone } from './useNarrow'

export type Noun = readonly [singular: string, plural: string]

export const PAGE_SIZES = [10, 25, 50] as const

/** Pie de un listado: cuántos hay, cuántas filas se ven y en qué página se está. */
export function Pagination({
  page,
  size,
  total,
  noun,
  onPage,
  onSize,
}: {
  page: number
  size: number
  total: number
  noun: Noun
  onPage: (page: number) => void
  onSize: (size: number) => void
}) {
  const phone = usePhone()
  const pages = Math.max(1, Math.ceil(total / size))
  if (total === 0) return null

  const from = (page - 1) * size
  const width = Math.max(8, (Math.min(size, total - from) / total) * 100)
  const left = Math.min((from / total) * 100, 100 - width)

  return (
    <div className={css.pagination}>
      <p>
        <span>
          <strong>{total}</strong> {total === 1 ? noun[0] : noun[1]}
        </span>
        {/* Qué parte del total está a la vista. */}
        <span className={css.range} aria-hidden>
          <span style={{ left: `${left}%`, width: `${width}%` }} />
        </span>
      </p>
      <div className={css.controls}>
        <div className={css.size}>
          <span aria-hidden>Filas</span>
          <SelectField
            compact
            minWidth={72}
            label="Filas por página"
            value={String(size)}
            options={PAGE_SIZES.map((count) => ({ value: String(count), label: String(count) }))}
            onChange={(count) => onSize(Number(count))}
          />
        </div>
        {pages > 1 && (
          <nav aria-label="Paginación" className={css.pages}>
            <button type="button" aria-label="Página anterior" disabled={page === 1} onClick={() => onPage(page - 1)}>
              <ChevronLeft size={14} aria-hidden />
            </button>
            {pageSlots(page, pages, phone ? 5 : 7).map((slot, index) =>
              slot === null ? (
                <span key={`gap-${index}`} aria-hidden>
                  …
                </span>
              ) : (
                <button
                  key={slot}
                  type="button"
                  aria-label={`Página ${slot}`}
                  aria-current={slot === page ? 'page' : undefined}
                  onClick={() => onPage(slot)}
                >
                  {slot}
                </button>
              ),
            )}
            <button type="button" aria-label="Página siguiente" disabled={page === pages} onClick={() => onPage(page + 1)}>
              <ChevronRight size={14} aria-hidden />
            </button>
          </nav>
        )}
      </div>
    </div>
  )
}
