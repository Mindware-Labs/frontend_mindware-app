import { ListFilter, Search, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Button } from './Button'
import css from './Filters.module.css'
import { Modal } from './Modal'
import { usePhone } from './useNarrow'

/**
 * Barra sobre un listado: buscador, filtros y «Limpiar», que aparece solo si hay alguno puesto.
 * En un teléfono los filtros se abren en un modal.
 */
export function Filters({
  search,
  children,
  onClear,
  count = 0,
}: {
  search?: ReactNode
  children?: ReactNode
  onClear?: () => void
  /** Cuántos filtros hay puestos, sin contar el buscador. */
  count?: number
}) {
  const phone = usePhone()
  const [open, setOpen] = useState(false)

  if (phone)
    return (
      <div className={css.filters} role="group" aria-label="Filtros">
        {search}
        {children && (
          <>
            <Button size="sm" icon={ListFilter} onClick={() => setOpen(true)}>
              {count ? `Filtros (${count})` : 'Filtros'}
            </Button>
            <Modal
              open={open}
              onClose={() => setOpen(false)}
              title="Filtros"
              size="sm"
              footer={
                <>
                  {onClear && (
                    <Button icon={X} onClick={onClear}>
                      Limpiar
                    </Button>
                  )}
                  <Button variant="primary" data-first-focus onClick={() => setOpen(false)}>
                    Ver resultados
                  </Button>
                </>
              }
            >
              <div className={css.sheet}>{children}</div>
            </Modal>
          </>
        )}
      </div>
    )

  return (
    <div className={css.filters} role="group" aria-label="Filtros">
      {search}
      {children}
      {onClear && (
        <Button size="sm" icon={X} className={css.clear} onClick={onClear}>
          Limpiar
        </Button>
      )}
    </div>
  )
}

/** Busca mientras se escribe. */
export function SearchField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className={css.search}>
      <Search size={14} aria-hidden />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {value && (
        <button
          type="button"
          aria-label="Borrar la búsqueda"
          onClick={(event) => {
            event.currentTarget.parentElement?.querySelector('input')?.focus()
            onChange('')
          }}
        >
          <X size={14} aria-hidden />
        </button>
      )}
    </div>
  )
}
