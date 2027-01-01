import { Bot, PanelRightClose, PanelRightOpen } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, Notice, Panel, Slide } from '../../ui'
import { cx } from '../../ui/cx'
import css from './Calendar.module.css'

/** Copiar el prompt y enseñarlo al lado. El pie de la ventana usa lo mismo que el contenido. */
export function useConvert(prompt: string) {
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
      await navigator.clipboard.writeText(prompt)
      setFailed(false)
      setCopied((times) => times + 1)
    } catch {
      // Sin permiso para copiar, se enseña para hacerlo a mano.
      setFailed(true)
      setShown(true)
    }
  }
  return { prompt, copied: copied > 0, failed, shown, copy, setShown }
}

export type ConvertStep = { title: string; text: string; points: string[] }

export const calendarSteps: ConvertStep[] = [
  {
    title: 'Copia el prompt',
    text: 'Lleva todas las reglas del Excel. No tienes que cambiarle nada.',
    points: ['Qué va en cada hoja y columna', 'Cómo escribir fechas, horas y formatos'],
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

/** Un prompt que pasa lo que ya se tiene al formato de la app con inteligencia artificial, paso a paso. El primero es copiarlo. */
export function ConvertView({ prompt, copied, failed, shown, setShown, steps }: ReturnType<typeof useConvert> & { steps: ConvertStep[] }) {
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
          {steps.map(({ title, text, points }, index) => (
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
                {index === 0 && (
                  <Button size="sm" icon={shown ? PanelRightClose : PanelRightOpen} aria-expanded={shown} onClick={() => setShown(!shown)}>
                    {shown ? 'Ocultar prompt' : 'Ver prompt'}
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>
      {shown && (
        <Slide view="prompt" turn={1}>
          <Panel icon={Bot} title="Prompt">
            <div className={css.prompt} role="region" aria-label="Texto del prompt" tabIndex={0}>
              {prompt}
            </div>
          </Panel>
        </Slide>
      )}
    </div>
  )
}
