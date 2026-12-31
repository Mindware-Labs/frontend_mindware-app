import { Check, ChevronDown, ChevronUp, Copy, Download } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, ButtonLink, Modal, Notice } from '../../ui'
import css from './Calendar.module.css'
import { TEMPLATE } from './CalendarGuide'
import { calendarPrompt } from './calendarPrompt'

const steps = [
  ['Copia el prompt', 'Lleva todas las reglas del Excel.'],
  ['Pégalo en la inteligencia artificial que uses', 'Adjunta la plantilla y tu calendario: Word, PDF, una imagen u otro Excel.'],
  ['Revisa el Excel que te devuelva', 'Después súbelo en «Cargar». Verás los errores antes de guardar.'],
] as const

/** Para quien ya tiene su calendario en otro formato: un prompt que lo pasa a la plantilla con inteligencia artificial. */
export function ConvertModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [copied, setCopied] = useState(0)
  const [failed, setFailed] = useState(false)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(0), 2500)
    return () => clearTimeout(timer)
  }, [copied])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(calendarPrompt)
      setFailed(false)
      setCopied((times) => times + 1)
    } catch {
      // Sin permiso para copiar, se enseña para hacerlo a mano.
      setFailed(true)
      setShown(true)
    }
  }

  return (
    <Modal
      eyebrow="Calendario"
      size="ml"
      stage={shown ? 'texto' : 'pasos'}
      open={open}
      onClose={onClose}
      title="Convertir tu calendario con IA"
      description="Pasa a la plantilla un calendario que ya tienes en otro formato."
      footer={
        <>
          <Button onClick={onClose}>Cerrar</Button>
          <ButtonLink to={TEMPLATE} external icon={Download}>
            Descargar plantilla
          </ButtonLink>
          <Button variant="primary" icon={copied ? Check : Copy} onClick={() => void copy()}>
            {copied ? 'Prompt copiado' : 'Copiar prompt'}
          </Button>
        </>
      }
    >
      <span role="status" className="sr-only">
        {copied ? 'Prompt copiado' : ''}
      </span>
      {failed && (
        <Notice tone="danger" title="No pudimos copiarlo">
          Selecciona el texto de abajo y cópialo a mano.
        </Notice>
      )}
      <ol className={css.scenes}>
        {steps.map(([title, text], index) => (
          <li key={title}>
            <span>
              <b>{index + 1}</b>
            </span>
            <div>
              <strong>{title}</strong>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <div>
        <Button size="sm" icon={shown ? ChevronUp : ChevronDown} aria-expanded={shown} onClick={() => setShown(!shown)}>
          {shown ? 'Ocultar prompt' : 'Ver prompt'}
        </Button>
      </div>
      {shown && <p className={css.prompt}>{calendarPrompt}</p>}
    </Modal>
  )
}
