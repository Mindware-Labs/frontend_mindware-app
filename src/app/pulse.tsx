import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api } from './api'

/** Lo que el menú muestra siempre. */
type Pulse = {
  unread: number
  review: number
  stopped: boolean
  connected: boolean
  /** La ayuda de IA está configurada. */
  writer: boolean
  username: string
}

const nothing: Pulse = { unread: 0, review: 0, stopped: false, connected: true, writer: false, username: 'labsmindware' }
const EVERY = 30_000

const PulseContext = createContext<Pulse & { refresh: () => Promise<void> }>({ ...nothing, refresh: async () => {} })

export const usePulse = () => useContext(PulseContext)

export function PulseProvider({ children }: { children: ReactNode }) {
  const [pulse, setPulse] = useState(nothing)
  // Si una vuelta falla, se queda lo anterior y se prueba en la siguiente.
  const refresh = useCallback(async () => {
    const next = await api<Pulse>('GET', '/pulse').catch(() => null)
    if (next) setPulse(next)
  }, [])

  useEffect(() => {
    void refresh()
    const look = () => document.visibilityState === 'visible' && void refresh()
    const timer = setInterval(look, EVERY)
    document.addEventListener('visibilitychange', look)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', look)
    }
  }, [refresh])

  return <PulseContext value={{ ...pulse, refresh }}>{children}</PulseContext>
}
