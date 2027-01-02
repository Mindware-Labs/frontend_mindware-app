import { TriangleAlert, X, type LucideIcon } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react'
import { Button, IconButton } from './Button'
import { cx } from './cx'
import css from './Modal.module.css'

type ModalProps = {
  open: boolean
  onClose: () => void
  title: string
  /** Línea corta sobre el título: sitúa la acción dentro del módulo. */
  eyebrow?: string
  description?: string
  /** `side` es un cajón a la derecha, de arriba abajo: para consultar algo largo sin perder la pantalla. */
  size?: 'sm' | 'md' | 'ml' | 'ml2' | 'lg' | 'xl' | 'side'
  /** Parte que se está viendo. Al cambiar, la ventana pasa con suavidad a su nuevo tamaño. */
  stage?: string
  children?: ReactNode
  /** Botones: cancelar primero, acción principal al final. */
  footer?: ReactNode
  /** Nota breve a la izquierda del pie. */
  footnote?: ReactNode
  /** Anuncio que sale solo: llega con más calma. Al cerrarse se recoge hacia el elemento que da, donde se vuelve a abrir. */
  announce?: () => Element | null
  /** Impide cerrar mientras hay algo en marcha. */
  busy?: boolean
}

/** Al cambiar de parte, lleva la ventana de la medida que tenía a la que pide lo nuevo. */
function useResize(dialog: RefObject<HTMLDialogElement | null>, body: RefObject<HTMLDivElement | null>, stage?: string) {
  const last = useRef({ width: 0, height: 0 })
  const moving = useRef<Animation>(undefined)
  const before = useRef(stage)

  // Va antes que el observador: aquí `last` aún guarda la medida anterior, también a medio camino.
  useLayoutEffect(() => {
    const node = dialog.current
    if (before.current === stage || !node) return
    before.current = stage
    const from = last.current
    moving.current?.cancel()
    delete node.dataset.moving
    if (body.current) body.current.scrollTop = 0
    const to = { width: node.offsetWidth, height: node.offsetHeight }
    if (!from.width || !to.width || (from.width === to.width && from.height === to.height)) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // Si al final cabe todo, no asoma una barra de desplazamiento por el camino.
    const area = body.current
    if (area && area.scrollHeight <= area.clientHeight) node.dataset.moving = ''
    const frame = ({ width, height }: typeof to) => ({ width: `${width}px`, maxWidth: `${width}px`, height: `${height}px` })
    const animation = node.animate([frame(from), frame(to)], {
      duration: 400,
      easing: getComputedStyle(node).getPropertyValue('--ease').trim() || 'ease-out',
    })
    animation.onfinish = () => delete node.dataset.moving
    moving.current = animation
  }, [stage])

  useEffect(() => {
    const node = dialog.current
    if (!node) return
    const watch = new ResizeObserver(() => {
      last.current = { width: node.offsetWidth, height: node.offsetHeight }
    })
    watch.observe(node)
    return () => watch.disconnect()
  }, [])
}

/** Deja dicho cuánto hay del centro de la ventana al de `target`. Si no está a la vista, la ventana solo baja un poco. */
function aim(node: HTMLElement, target: Element | null) {
  const to = target?.getBoundingClientRect()
  const from = node.getBoundingClientRect()
  const set = (name: string, value?: string) => (value ? node.style.setProperty(name, value) : node.style.removeProperty(name))
  const seen = to && to.width > 0 && to.right > 0
  set('--to-x', seen ? `${to.left + to.width / 2 - from.left - from.width / 2}px` : undefined)
  set('--to-y', seen ? `${to.top + to.height / 2 - from.top - from.height / 2}px` : undefined)
  set('--to-scale', seen ? '0.12' : undefined)
}

export function Modal({
  open,
  onClose,
  title,
  eyebrow,
  description,
  size = 'md',
  stage,
  children,
  footer,
  footnote,
  announce,
  busy = false,
  describedBy,
}: ModalProps & { describedBy?: string }) {
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const body = useRef<HTMLDivElement>(null)
  useResize(dialog, body, stage)

  useEffect(() => {
    const node = dialog.current
    if (!node) return
    if (open && !node.open) {
      node.showModal()
      // Primero lo marcado; si no, el primer campo. Nunca la equis.
      const target =
        node.querySelector<HTMLElement>('[data-first-focus]') ??
        node.querySelector<HTMLElement>('input:not([type=hidden], [type=file]), [role=combobox], textarea') ??
        node.querySelector<HTMLElement>('footer button')
      target?.focus()
    }
    if (!open && node.open) {
      if (announce) aim(node, announce())
      node.close()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const dismiss = () => !busy && onClose()

  return (
    <dialog
      ref={dialog}
      className={cx(css.modal, css[size], announce && css.announce)}
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-text` : describedBy}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return
        event.preventDefault()
        dismiss()
      }}
      onClose={(event) => {
        if (event.target === event.currentTarget && open) onClose()
      }}
      onPointerDown={(event) => event.target === event.currentTarget && dismiss()}
    >
      <div className={css.content}>
        <header className={css.header}>
          <div>
            {eyebrow && <p className={css.eyebrow}>{eyebrow}</p>}
            <h2 id={`${id}-title`}>{title}</h2>
            {description && <p id={`${id}-text`}>{description}</p>}
          </div>
          <IconButton icon={X} label="Cerrar" size="sm" disabled={busy} onClick={dismiss} />
        </header>
        {children && <div ref={body} className={css.body}>{children}</div>}
        {footer && (
          <footer className={css.footer}>
            {footnote && <p>{footnote}</p>}
            <div>{footer}</div>
          </footer>
        )}
      </div>
    </dialog>
  )
}

/** Confirmación de algo que no se puede deshacer. El foco empieza en Cancelar. Con `tone="primary"`, de algo que no borra nada. */
export function ConfirmModal({
  confirmLabel,
  onConfirm,
  busy,
  onClose,
  description,
  children,
  tone = 'danger',
  icon: Icon = TriangleAlert,
  ...rest
}: Omit<ModalProps, 'footer' | 'footnote' | 'size'> & {
  confirmLabel: string
  onConfirm: () => void
  tone?: 'danger' | 'primary'
  icon?: LucideIcon
}) {
  const id = useId()
  return (
    <Modal
      {...rest}
      describedBy={description ? id : undefined}
      size="sm"
      busy={busy}
      onClose={onClose}
      footer={
        <>
          <Button data-first-focus disabled={busy} onClick={onClose}>
            Cancelar
          </Button>
          <Button variant={tone} loading={busy} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className={css.confirm} data-tone={tone}>
        <span aria-hidden>
          <Icon size={20} />
        </span>
        <div>
          {description && <p id={id}>{description}</p>}
          {children}
        </div>
      </div>
    </Modal>
  )
}
