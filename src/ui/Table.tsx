import { ChevronDown, ChevronsUpDown, ChevronUp, X } from 'lucide-react'
import { useMemo, useRef, useState, type ReactNode } from 'react'
import { IconButton } from './Button'
import { Checkbox } from './Choice'
import { cx } from './cx'
import { Skeleton } from './Layout'
import { PAGE_SIZES, Pagination, type Noun } from './Pagination'
import { SelectField } from './Select'
import css from './Table.module.css'
import { usePhone } from './useNarrow'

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
  toolbar,
  action,
  noun,
  pageKey = '',
  remote,
  fill = false,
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
  /** Acciones sobre lo seleccionado. Ocupan el sitio de los filtros. */
  bulkActions?: ReactNode
  /** Acciones de una fila, con `RowActions`. */
  rowActions?: (row: T) => ReactNode
  loading?: boolean
  /** Qué mostrar sin filas. */
  empty: ReactNode
  /** Filtros del listado. */
  toolbar?: ReactNode
  /** Botón a la derecha de los filtros. */
  action?: ReactNode
  /** Cómo se llaman las filas. Con él, la tabla se reparte en páginas. */
  noun?: Noun
  /** Al cambiar, vuelve a la primera página. Lo normal es pasar los filtros. */
  pageKey?: string
  /** El servidor reparte las páginas: `rows` trae solo la que se ve. Necesita `noun`. Así no se ordena por columnas. */
  remote?: { page: number; size: number; total: number; onPage: (page: number) => void; onSize: (size: number) => void }
  /** La tarjeta llega hasta donde termine lo que tiene al lado. Dentro de una columna flexible. */
  fill?: boolean
}) {
  const phone = usePhone()
  const region = useRef<HTMLDivElement>(null)
  const [order, setOrder] = useState<{ id: string; down: boolean } | null>(null)
  const [view, setView] = useState({ page: 1, key: pageKey })
  const [size, setSize] = useState<number>(PAGE_SIZES[0])

  const sorted = useMemo(() => {
    const by = columns.find((column) => column.id === order?.id)?.sort
    if (!by || !order) return rows
    return rows.toSorted((a, b) => {
      const [x, y] = [by(a), by(b)]
      const result = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'es')
      return order.down ? -result : result
    })
  }, [columns, order, rows])

  const pages = Math.max(1, Math.ceil(rows.length / size))
  const page = view.key === pageKey ? Math.min(view.page, pages) : 1
  const goTo = (next: number) => setView({ page: next, key: pageKey })
  const shown = noun && !remote ? sorted.slice((page - 1) * size, page * size) : sorted

  const sortBy = (next: typeof order) => {
    setOrder(next)
    goTo(1)
  }

  const selectable = selected !== undefined && onSelect !== undefined
  const chosen = selectable ? rows.filter((row) => selected.has(getId(row))).length : 0
  const onPage = selectable ? shown.filter((row) => selected.has(getId(row))).length : 0
  const width = columns.length + Number(selectable) + Number(!!rowActions)
  const none = !loading && rows.length === 0

  /** Marca o desmarca unas filas sin tocar lo elegido en otras páginas. */
  const mark = (ids: string[], on: boolean) => {
    const next = new Set(selected)
    for (const row of ids) {
      if (on) next.add(row)
      else next.delete(row)
    }
    onSelect?.(next)
  }

  const pageBox = selectable && (
    <Checkbox
      label={noun ? 'Seleccionar esta página' : 'Seleccionar todas'}
      hideLabel
      disabled={loading || none}
      checked={onPage > 0 && onPage === shown.length}
      indeterminate={onPage > 0 && onPage < shown.length}
      onChange={(all) => mark(shown.map(getId), all)}
    />
  )

  const rowBox = (row: T) => (
    <Checkbox
      label={`Seleccionar ${rowLabel(row)}`}
      hideLabel
      checked={selected?.has(getId(row)) ?? false}
      onChange={(on) => mark([getId(row)], on)}
    />
  )

  const open = (row: T) => (event: { target: EventTarget }) => {
    // Las casillas, los botones de la fila y sus listas no la abren.
    if (onOpen && !(event.target as Element).closest('[data-control]')) onOpen(row)
  }

  const first = (row: T, cell: ReactNode) =>
    onOpen ? (
      // El clic sube hasta la fila; aquí solo da acceso con teclado.
      <button type="button" className={css.link} aria-pressed={activeId === getId(row)}>
        {cell}
      </button>
    ) : (
      cell
    )

  const sortable = columns.filter((column) => column.sort)

  return (
    <div className={cx(css.list, fill && css.fill)}>
      {selectable && (
        <span className="sr-only" aria-live="polite">
          {chosen > 0 && `${chosen} ${chosen === 1 ? 'seleccionada' : 'seleccionadas'}`}
        </span>
      )}

      {chosen > 0 && bulkActions ? (
        <div key="selection" className={css.selection} role="group" aria-label="Acciones sobre lo seleccionado">
          {phone && pageBox}
          <p>
            <strong>{chosen}</strong> {chosen === 1 ? 'seleccionada' : 'seleccionadas'}
          </p>
          <div className={css.bulk}>{bulkActions}</div>
          <IconButton
            size="xs"
            icon={X}
            label="Quitar la selección"
            onClick={() => {
              onSelect?.(new Set())
              region.current?.focus({ preventScroll: true })
            }}
          />
        </div>
      ) : (
        (toolbar || action || (phone && sortable.length > 0 && !none)) && (
          <div key="tools" className={css.tools}>
            {toolbar}
            {phone && sortable.length > 0 && !none && (
              <SelectField
                compact
                label="Ordenar"
                value={order ? `${order.id}:${order.down ? 'z' : 'a'}` : ''}
                options={[
                  { value: '', label: 'Orden habitual' },
                  ...sortable.flatMap((column) => [
                    { value: `${column.id}:a`, label: `${column.header}, ascendente` },
                    { value: `${column.id}:z`, label: `${column.header}, descendente` },
                  ]),
                ]}
                onChange={(next) => {
                  const [column, way] = next.split(':')
                  sortBy(column ? { id: column, down: way === 'z' } : null)
                }}
              />
            )}
            {action && <div className={css.action}>{action}</div>}
          </div>
        )
      )}

      {none ? (
        <div className={css.frame}>{empty}</div>
      ) : phone ? (
        <div ref={region} role="region" aria-label={caption} tabIndex={-1} aria-busy={loading || undefined}>
          <ul className={css.cards}>
            {loading
              ? Array.from({ length: 3 }, (_, index) => (
                  <li key={index} className={css.card}>
                    <Skeleton width="70%" />
                    <Skeleton width="45%" />
                  </li>
                ))
              : shown.map((row) => {
                  const [title, ...rest] = columns
                  return (
                    <li
                      key={getId(row)}
                      className={cx(
                        css.card,
                        onOpen && css.open,
                        (selected?.has(getId(row)) || activeId === getId(row)) && css.marked,
                      )}
                      onClick={open(row)}
                    >
                      <div className={css.top}>
                        {selectable && <span data-control>{rowBox(row)}</span>}
                        <div>{title && first(row, title.cell(row))}</div>
                      </div>
                      <dl>
                        {rest.map((column) => (
                          <div key={column.id}>
                            <dt>{column.header}</dt>
                            <dd>{column.cell(row)}</dd>
                          </div>
                        ))}
                      </dl>
                      {rowActions && (
                        <div className={css.foot} data-control>
                          {rowActions(row)}
                        </div>
                      )}
                    </li>
                  )
                })}
          </ul>
        </div>
      ) : (
        <div className={css.frame}>
          <div ref={region} className={css.scroll} role="region" aria-label={caption} tabIndex={0}>
            <table className={css.table} aria-busy={loading || undefined}>
              <caption className="sr-only">{caption}</caption>
              <thead>
                <tr>
                  {selectable && <th className={css.tight}>{pageBox}</th>}
                  {columns.map((column) => {
                    const active = order?.id === column.id
                    const Icon = !active ? ChevronsUpDown : order.down ? ChevronDown : ChevronUp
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
                            onClick={() => sortBy({ id: column.id, down: active && !order.down })}
                          >
                            {column.header}
                            <Icon size={12} aria-hidden />
                          </button>
                        ) : (
                          column.header
                        )}
                      </th>
                    )
                  })}
                  {rowActions && (
                    <th scope="col" className={cx(css.tight, css.numeric)}>
                      Acciones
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
                  : shown.map((row) => (
                      <tr
                        key={getId(row)}
                        className={cx(
                          onOpen && css.open,
                          selected?.has(getId(row)) && css.checked,
                          activeId === getId(row) && css.active,
                        )}
                        onClick={open(row)}
                      >
                        {selectable && (
                          <td className={css.tight} data-control>
                            {rowBox(row)}
                          </td>
                        )}
                        {columns.map((column, index) => (
                          <td key={column.id} className={cx(column.numeric && css.numeric)}>
                            {index === 0 ? first(row, column.cell(row)) : column.cell(row)}
                          </td>
                        ))}
                        {rowActions && (
                          <td className={css.tight} data-control>
                            {rowActions(row)}
                          </td>
                        )}
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {noun && !loading && (
        <Pagination
          page={page}
          size={size}
          total={rows.length}
          noun={noun}
          onPage={goTo}
          onSize={(next) => {
            setSize(next)
            goTo(1)
          }}
          {...remote}
        />
      )}
    </div>
  )
}
