import { IconButton } from './Button'
import type { MenuItem } from './Menu'
import css from './RowActions.module.css'

/** Acciones de una fila, a la vista. Cada icono dice qué hace al señalarlo o enfocarlo. */
export function RowActions({ label, items }: { label: string; items: MenuItem[] }) {
  return (
    <div role="group" aria-label={label} className={css.actions}>
      {items.map(({ label: text, icon, onSelect, danger, disabled }) => (
        <IconButton
          key={text}
          size="xs"
          icon={icon}
          label={text}
          disabled={disabled}
          className={danger ? css.danger : undefined}
          onClick={onSelect}
        />
      ))}
    </div>
  )
}
