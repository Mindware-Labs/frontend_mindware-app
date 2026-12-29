import {
  CalendarClock,
  Check,
  CircleAlert,
  CircleCheck,
  Hourglass,
  PencilLine,
  type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'
import css from './Badge.module.css'
import { cx } from './cx'

export type Tone = 'neutral' | 'accent' | 'ok' | 'warn' | 'danger'

export function Badge({ tone = 'neutral', icon: Icon, children }: { tone?: Tone; icon?: LucideIcon; children: ReactNode }) {
  return (
    <span className={cx(css.badge, css[tone])}>
      {Icon && <Icon size={13} aria-hidden />}
      {children}
    </span>
  )
}

/** Estados de una publicación. Es la única lista: no se inventan otros en las pantallas. */
export const postStatus = {
  borrador: { label: 'Borrador', tone: 'neutral', icon: PencilLine },
  en_revision: { label: 'En revisión', tone: 'warn', icon: Hourglass },
  aprobada: { label: 'Aprobada', tone: 'accent', icon: Check },
  programada: { label: 'Programada', tone: 'accent', icon: CalendarClock },
  publicada: { label: 'Publicada', tone: 'ok', icon: CircleCheck },
  fallida: { label: 'Fallida', tone: 'danger', icon: CircleAlert },
} satisfies Record<string, { label: string; tone: Tone; icon: LucideIcon }>

export type PostStatus = keyof typeof postStatus

export function StatusBadge({ status }: { status: PostStatus }) {
  const { label, tone, icon } = postStatus[status]
  return (
    <Badge tone={tone} icon={icon}>
      {label}
    </Badge>
  )
}
