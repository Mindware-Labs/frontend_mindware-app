import type { LucideIcon } from 'lucide-react'
import { cx } from './cx'
import css from './Kind.module.css'

/** Formatos con color propio. */
export type Kind = 'imagen' | 'carrusel' | 'reel' | 'historia'

/** Clase que deja listos `--kind`, `--kind-soft` y `--kind-line`. */
export const kindClass = (kind: Kind) => css[kind]

/** Formato de una publicación, con su color, su icono y su nombre. */
export function KindBadge({ kind, icon: Icon, label }: { kind: Kind; icon: LucideIcon; label: string }) {
  return (
    <span className={cx(css.badge, css[kind])}>
      <Icon size={12} aria-hidden />
      {label}
    </span>
  )
}
