import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Button, IconButton } from './Button'
import { cx } from './cx'
import css from './Modal.module.css'

type ModalProps = {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  size?: 'sm' | 'md' | 'lg'
  children?: ReactNode
  /** Botones: cancelar primero, acción principal al final. */
  footer?: ReactNode
  /** Nota breve a la izquierda del pie. */
  footnote?: ReactNode
  /** Impide cerrar mientras hay algo en marcha. */
  busy?: boolean
}

export function Modal({
  open,
  onClose,
  title,
  description,
  size = 'md',
  children,
  footer,
  footnote,
  busy = false,
}: ModalProps) {
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const node = dialog.current
    if (!node) return
    if (open && !node.open) {
      node.showModal()
      // Primero lo marcado; si no, el primer campo. Nunca la equis.
      const target =
        node.querySelector<HTMLElement>('[data-first-focus]') ??
        node.querySelector<HTMLElement>('input:not([type=hidden]), [role=combobox], textarea') ??
        node.querySelector<HTMLElement>('footer button')
      target?.focus()
    }
    if (!open && node.open) node.close()
  }, [open])

  const dismiss = () => !busy && onClose()

  return (
    <dialog
      ref={dialog}
      className={cx(css.modal, css[size])}
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-text` : undefined}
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
            <h2 id={`${id}-title`}>{title}</h2>
            {description && <p id={`${id}-text`}>{description}</p>}
          </div>
          <IconButton icon={X} label="Cerrar" size="sm" disabled={busy} onClick={dismiss} />
        </header>
        {children && <div className={css.body}>{children}</div>}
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

/** Confirmación de algo que no se puede deshacer. El foco empieza en Cancelar. */
export function ConfirmModal({
  confirmLabel,
  onConfirm,
  busy,
  onClose,
  ...rest
}: Omit<ModalProps, 'footer' | 'footnote' | 'size'> & { confirmLabel: string; onConfirm: () => void }) {
  return (
    <Modal
      {...rest}
      size="sm"
      busy={busy}
      onClose={onClose}
      footer={
        <>
          <Button data-first-focus disabled={busy} onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="danger" loading={busy} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    />
  )
}
