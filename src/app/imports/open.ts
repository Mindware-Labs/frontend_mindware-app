import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../api'
import type { ImportDetail } from './types'

/** Lo que tarda en irse la pantalla; lo mismo que duran `off` y `away` en los estilos. */
const LEAVE = 240

/** Despide la pantalla y después va a la siguiente. Con movimiento reducido, va al momento. */
export function useLeaving() {
  const [leaving, setLeaving] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const leave = useCallback((go: () => void) => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return go()
    clearTimeout(timer.current)
    setLeaving(true)
    timer.current = setTimeout(go, LEAVE)
  }, [])
  return { leaving, leave }
}

const ahead = new Map<string, Promise<ImportDetail>>()
const ask = (id: string) => api<ImportDetail>('GET', `/imports/${id}`)

/** Pide la carga mientras la pantalla anterior se va, para que la nueva entre ya con sus datos. */
export function askAhead(id: string) {
  const answer = ask(id)
  // Si falla, lo cuenta la pantalla que la abre.
  answer.catch(() => {})
  ahead.set(id, answer)
}

/** La carga que ya se pidió, una sola vez; si no, la pide ahora. */
export function loadImport(id: string) {
  const answer = ahead.get(id) ?? ask(id)
  ahead.delete(id)
  return answer
}
