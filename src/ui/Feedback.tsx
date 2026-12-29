import { CircleAlert, CircleCheck, Info, TriangleAlert, X, type LucideIcon } from 'lucide-react'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { IconButton } from './Button'
import { cx } from './cx'
import css from './Feedback.module.css'

type FeedbackTone = 'info' | 'ok' | 'warn' | 'danger'

const icons: Record<FeedbackTone, LucideIcon> = {
  info: Info,
  ok: CircleCheck,
  warn: TriangleAlert,
  danger: CircleAlert,
}

/** Aviso fijo, junto a lo que afecta. */
export function Notice({
  tone = 'info',
  title,
  children,
  action,
}: {
  tone?: FeedbackTone
  title: string
  children?: ReactNode
  action?: ReactNode
}) {
  const Icon = icons[tone]
  return (
    <div className={cx(css.notice, css[tone])} role={tone === 'danger' ? 'alert' : undefined}>
      <Icon size={18} aria-hidden />
      <div>
        <strong>{title}</strong>
        {children && <p>{children}</p>}
      </div>
      {action}
    </div>
  )
}

type ToastInput = { tone?: FeedbackTone; title: string; detail?: string }
type ToastItem = ToastInput & { id: number; leaving?: boolean }

const ToastContext = createContext<((toast: ToastInput) => void) | null>(null)

/** Devuelve la función que muestra un aviso breve. */
export function useToast() {
  const show = useContext(ToastContext)
  if (!show) throw new Error('useToast necesita ToastProvider')
  return show
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const nextId = useRef(0)

  const show = useCallback((toast: ToastInput) => {
    const id = nextId.current++
    setItems((all) => [...all.slice(-2), { ...toast, id }])
  }, [])

  const leave = useCallback((id: number) => {
    setItems((all) => all.map((item) => (item.id === id ? { ...item, leaving: true } : item)))
  }, [])

  const remove = useCallback((id: number) => {
    setItems((all) => all.filter((item) => item.id !== id))
  }, [])

  return (
    <ToastContext value={show}>
      {children}
      <div className={css.toasts} role="status">
        {items.map((item) => (
          <Toast key={item.id} item={item} onLeave={leave} onGone={remove} />
        ))}
      </div>
    </ToastContext>
  )
}

function Toast({
  item,
  onLeave,
  onGone,
}: {
  item: ToastItem
  onLeave: (id: number) => void
  onGone: (id: number) => void
}) {
  const { id, tone = 'ok', title, detail, leaving } = item
  const [paused, setPaused] = useState(false)
  const Icon = icons[tone]

  // Los errores esperan a que alguien los cierre.
  useEffect(() => {
    if (paused || leaving || tone === 'danger') return
    const timer = setTimeout(() => onLeave(id), 5000)
    return () => clearTimeout(timer)
  }, [id, leaving, onLeave, paused, tone])

  return (
    <div
      className={cx(css.toast, css[tone], leaving && css.leaving)}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onAnimationEnd={(event) => leaving && event.target === event.currentTarget && onGone(id)}
    >
      <Icon size={18} aria-hidden />
      <div>
        <strong>{title}</strong>
        {detail && <p>{detail}</p>}
      </div>
      <IconButton icon={X} label="Cerrar aviso" size="sm" onClick={() => onLeave(id)} />
    </div>
  )
}
