import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Checkbox } from './Choice'
import { cx } from './cx'
import { Skeleton } from './Layout'
import css from './Table.module.css'

export type Column<T> = {
  id: string
  header: string
  cell: (row: T) => ReactNode
  /** Valor por el que se ordena. Sin él, la columna no se puede ordenar. */
  sort?: (row: T) => string | number
  /** Números y cantidades. */
  numeric?: boolean
}

export function Table<T>({
  caption,
  columns,
  rows,
  getId,
  rowLabel,
  activeId,
  onOpen,
  selected,
  onSelect,
  bulkActions,
  rowActions,
  loading = false,
  empty,
}: {
  caption: string
  columns: Column<T>[]
  rows: T[]
  getId: (row: T) => string
  /** Nombre de la fila para lectores de pantalla. */
  rowLabel: (row: T) => string
  activeId?: string
  /** Abre el detalle. La primera columna pasa a ser el botón. */
  onOpen?: (row: T) => void
  selected?: ReadonlySet<string>
  onSelect?: (ids: Set<string>) => void
  /** Acciones que aparecen al seleccionar. */
  bulkActions?: ReactNode
  rowActions?: (row: T) => ReactNode
  loading?: boolean
  /** Qué mostrar sin filas. */
  empty: ReactNode
}) {
  const [order, setOrder] = useState<{ id: string; down: boolean } | null>(null)

  const sorted = useMemo(() => {
    const by = columns.find((column) => column.id === order?.id)?.sort
    if (!by || !order) return rows
    return rows.toSorted((a, b) => {
      const [x, y] = [by(a), by(b)]
      const result = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'es')
      return order.down ? -result : result
    })
  }, [columns, order, rows])

  const selectable = selected !== undefined && onSelect !== undefined
  const chosen = selectable ? rows.filter((row) => selected.has(getId(row))).length : 0
  const width = columns.length + Number(selectable) + Number(!!rowActions)

  if (!loading && rows.length === 0) return <div className={css.frame}>{empty}</div>

  return (
    <div className={css.frame}>
      {selectable && bulkActions && (
        <div className={css.bulk} data-open={chosen > 0 || undefined} inert={chosen === 0}>
          <div>
            <span aria-live="polite">{chosen === 1 ? '1 seleccionada' : `${chosen} seleccionadas`}</span>
            {bulkActions}
          </div>
        </div>
      )}
      <div className={css.scroll} role="region" aria-label={caption} tabIndex={0}>
        <table className={css.table} aria-busy={loading || undefined}>
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              {selectable && (
                <th className={css.tight}>
                  <Checkbox
                    label="Seleccionar todas"
                    hideLabel
                    disabled={loading}
                    checked={chosen > 0 && chosen === rows.length}
                    indeterminate={chosen > 0 && chosen < rows.length}
                    onChange={(all) => onSelect(new Set(all ? rows.map(getId) : []))}
                  />
                </th>
              )}
              {columns.map((column) => {
                const active = order?.id === column.id
                const Icon = !active ? ChevronsUpDown : order.down ? ArrowDown : ArrowUp
                return (
                  <th
                    key={column.id}
                    scope="col"
                    className={cx(column.numeric && css.numeric)}
                    aria-sort={active ? (order.down ? 'descending' : 'ascending') : undefined}
                  >
                    {column.sort ? (
                      <button
                        type="button"
                        className={cx(css.sort, active && css.sorted)}
                        onClick={() => setOrder({ id: column.id, down: active && !order.down })}
                      >
                        {column.header}
                        <Icon size={13} aria-hidden />
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                )
              })}
              {rowActions && (
                <th className={css.tight}>
                  <span className="sr-only">Acciones</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: 5 }, (_, index) => (
                  <tr key={index}>
                    <td colSpan={width}>
                      <Skeleton width={`${88 - index * 9}%`} />
                    </td>
                  </tr>
                ))
              : sorted.map((row) => {
                  const id = getId(row)
                  const checked = selected?.has(id) ?? false
                  return (
                    <tr
                      key={id}
                      className={cx(onOpen && css.open, checked && css.checked, activeId === id && css.active)}
                      onClick={(event) => {
                        // Las casillas, los menús y sus listas no abren la fila.
                        const target = event.target as Element
                        if (onOpen && !target.closest('[data-control]')) onOpen(row)
                      }}
                    >
                      {selectable && (
                        <td className={css.tight} data-control>
                          <Checkbox
                            label={`Seleccionar ${rowLabel(row)}`}
                            hideLabel
                            checked={checked}
                            onChange={(on) => {
                              const next = new Set(selected)
                              if (on) next.add(id)
                              else next.delete(id)
                              onSelect(next)
                            }}
                          />
                        </td>
                      )}
                      {columns.map((column, index) => (
                        <td key={column.id} className={cx(column.numeric && css.numeric)}>
                          {index === 0 && onOpen ? (
                            // El clic sube hasta la fila; aquí solo da acceso con teclado.
                            <button type="button" className={css.link} aria-pressed={activeId === id}>
                              {column.cell(row)}
                            </button>
                          ) : (
                            column.cell(row)
                          )}
                        </td>
                      ))}
                      {rowActions && (
                        <td className={css.tight} data-control>
                          {rowActions(row)}
                        </td>
                      )}
                    </tr>
                  )
                })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
