import { Bot, PanelRightClose, PanelRightOpen } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, Notice, Panel } from '../../ui'
import { cx } from '../../ui/cx'
import css from './Calendar.module.css'
import { calendarPrompt } from './calendarPrompt'

/** Copiar el prompt y enseñarlo al lado. El pie de la ventana usa lo mismo que el contenido. */
export function useConvert() {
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
  return { copied: copied > 0, failed, shown, copy, setShown }
}

/** Para quien ya tiene su calendario en otro formato: un prompt que lo pasa a la plantilla con inteligencia artificial. */
export function ConvertView({ copied, failed, shown, setShown }: ReturnType<typeof useConvert>) {
  const steps = [
    {
      title: 'Copia el prompt',
      text: 'Lleva todas las reglas del Excel. No tienes que cambiarle nada.',
      points: ['Qué va en cada hoja y columna', 'Cómo escribir fechas, horas y formatos'],
      action: (
        <Button size="sm" icon={shown ? PanelRightClose : PanelRightOpen} aria-expanded={shown} onClick={() => setShown(!shown)}>
          {shown ? 'Ocultar prompt' : 'Ver prompt'}
        </Button>
      ),
    },
    {
      title: 'Pégalo en la inteligencia artificial que uses',
      text: 'En el mismo mensaje, adjunta dos archivos:',
      points: ['La plantilla, sin llenar', 'Tu calendario: Word, PDF, una imagen u otro Excel'],
    },
    {
      title: 'Revisa el Excel que te devuelva',
      text: 'Después vuelve y súbelo en «Cargar». Verás los errores antes de guardar.',
      points: ['Que estén todas las publicaciones', 'Que las fechas sean las tuyas', 'Lo que la IA dice que faltaba o interpretó'],
    },
  ]
  return (
    <div className={css.convert} data-open={shown || undefined}>
      <div className={css.form}>
        <span role="status" className="sr-only">
          {copied ? 'Prompt copiado' : ''}
        </span>
        {failed && (
          <Notice tone="danger" title="No pudimos copiarlo">
            Selecciona el texto del prompt y cópialo a mano.
          </Notice>
        )}
        <ol className={cx(css.scenes, css.tall)}>
          {steps.map(({ title, text, points, action }, index) => (
            <li key={title}>
              <span>
                <b>{index + 1}</b>
              </span>
              <div className={css.step}>
                <div>
                  <strong>{title}</strong>
                  <p>{text}</p>
                  <ul>
                    {points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </div>
                {action}
              </div>
            </li>
          ))}
        </ol>
      </div>
      {shown && (
        <div className={css.view} data-turn={1}>
          <Panel icon={Bot} title="Prompt">
            <div className={css.prompt} role="region" aria-label="Texto del prompt" tabIndex={0}>
              {calendarPrompt}
            </div>
          </Panel>
        </div>
      )}
    </div>
  )
}
