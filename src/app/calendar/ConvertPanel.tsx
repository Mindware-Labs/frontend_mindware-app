import { Check, ChevronDown, ChevronUp, Copy, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, Panel } from '../../ui'
import css from './Calendar.module.css'
import { calendarPrompt } from './calendarPrompt'

/** Para quien ya tiene su calendario en otro formato: un prompt que lo pasa a la plantilla con inteligencia artificial. */
export function ConvertPanel() {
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
    <Panel icon={Sparkles} title="¿Lo tienes en otro formato?">
      <div className={css.form}>
        <p>
          Una inteligencia artificial puede pasarlo a la plantilla, esté en Word, PDF, una imagen u otro Excel. Copia el prompt, pégalo en la que uses y adjunta
          dos cosas: la plantilla y tu calendario. Revisa el Excel que te devuelva y súbelo en «Cargar».
        </p>
        <div className={css.row}>
          <Button variant="primary" size="sm" icon={copied ? Check : Copy} onClick={() => void copy()}>
            {copied ? 'Prompt copiado' : 'Copiar prompt'}
          </Button>
          <Button size="sm" icon={shown ? ChevronUp : ChevronDown} aria-expanded={shown} onClick={() => setShown(!shown)}>
            {shown ? 'Ocultar prompt' : 'Ver prompt'}
          </Button>
          <span role="status" className={failed ? undefined : 'sr-only'}>
            {failed ? 'No pudimos copiarlo. Selecciona el texto y cópialo a mano.' : copied ? 'Prompt copiado' : ''}
          </span>
        </div>
        {shown && <p className={css.prompt}>{calendarPrompt}</p>}
      </div>
    </Panel>
  )
}
