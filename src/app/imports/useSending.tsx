import { Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button, Panel, Progress } from '../../ui'
import { ApiError } from '../api'
import css from './Imports.module.css'
import type { Sending } from './send'

/** Una subida larga: avisa antes de cerrar la pestaña y se detiene al salir de la pantalla. */
export function useSending() {
  const [sending, setSending] = useState<Sending>()
  const [problem, setProblem] = useState<string>()
  const control = useRef<AbortController>(null)

  useEffect(() => {
    if (!sending) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    addEventListener('beforeunload', warn)
    return () => removeEventListener('beforeunload', warn)
  }, [sending])
  useEffect(() => () => control.current?.abort(), [])

  const send = async (total: number, task: (onProgress: (state: Sending) => void, signal: AbortSignal) => Promise<void>) => {
    const now = new AbortController()
    control.current = now
    setProblem(undefined)
    setSending({ done: 0, total, ignored: 0 })
    try {
      await task(setSending, now.signal)
    } catch (failure) {
      if (!(failure instanceof ApiError)) throw failure
      setProblem(failure.message)
    } finally {
      setSending(undefined)
    }
  }
  return { sending, problem, send, cancel: () => control.current?.abort() }
}

export function SendingPanel({ sending, onCancel, children }: { sending: Sending; onCancel: () => void; children: string }) {
  return (
    <Panel
      icon={Upload}
      title={sending.total ? `Subiendo ${Math.min(sending.done + 1, sending.total)} de ${sending.total}` : 'Leyendo el Excel'}
      action={
        <Button size="sm" onClick={onCancel}>
          Cancelar
        </Button>
      }
    >
      <div className={css.form}>
        <Progress label="Archivos subidos" total={sending.total} legend={false} parts={[{ label: 'Subidos', value: sending.done, tone: 'accent' }]} />
        <p className={css.muted}>{children}</p>
      </div>
    </Panel>
  )
}
