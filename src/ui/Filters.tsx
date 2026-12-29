import { Search, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from './Button'
import css from './Filters.module.css'

/** Fila de filtros sobre un listado. «Quitar filtros» aparece solo si hay alguno puesto. */
export function Filters({ children, onClear }: { children: ReactNode; onClear?: () => void }) {
  return (
    <div className={css.filters} role="group" aria-label="Filtros">
      {children}
      {onClear && (
        <Button variant="ghost" icon={X} onClick={onClear}>
          Quitar filtros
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
    <label className={css.search}>
      <span>{label}</span>
      <span>
        <Search size={16} aria-hidden />
        <input type="search" value={value} onChange={(event) => onChange(event.target.value)} />
      </span>
    </label>
  )
}
