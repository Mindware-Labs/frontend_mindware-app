import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, whenSessionEnds } from './api'

export type Person = { id: string; name: string; email: string; photo: string | null }

/** Qué falta para entrar: contraseña, configurar los dos pasos, código o nada. */
export type SessionStatus =
  /** `ended`: estaba dentro y la sesión terminó sola. */
  | { step: 'password'; ended?: true; person?: undefined }
  /** `first`: todavía no hay ninguna cuenta y se puede crear la primera. */
  | { step: 'first' | 'setup' | 'code'; person?: undefined }
  | { step: 'ready'; person: Person }

type Session = {
  /** `undefined` mientras se comprueba; `null` si el backend no responde. */
  status: SessionStatus | null | undefined
  setStatus: (status: SessionStatus) => void
  refresh: () => Promise<void>
}

const SessionContext = createContext<Session | null>(null)

export function useSession() {
  const session = useContext(SessionContext)
  if (!session) throw new Error('useSession necesita SessionProvider')
  return session
}

/** La persona que está dentro. Solo en pantallas privadas. */
export function usePerson() {
  const { status } = useSession()
  if (!status?.person) throw new Error('usePerson solo sirve en pantallas privadas')
  return status.person
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Session['status']>()

  const refresh = useCallback(async () => {
    setStatus(await api<SessionStatus>('GET', '/session').catch(() => null))
  }, [])

  useEffect(() => {
    whenSessionEnds(() => setStatus({ step: 'password', ended: true }))
    void refresh()
  }, [refresh])

  return <SessionContext value={{ status, setStatus, refresh }}>{children}</SessionContext>
}
