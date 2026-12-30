import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { ApiError } from './api'

/** Envío de un formulario: evita el doble envío y lleva el foco al campo que falló. */
export function useSubmit(send: () => Promise<void>) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    setBusy(true)
    setError(null)
    try {
      await send()
    } catch (problem) {
      if (!(problem instanceof ApiError)) throw problem
      setError(problem)
      setTimeout(() => form.querySelector<HTMLElement>('[aria-invalid]')?.focus())
    } finally {
      setBusy(false)
    }
  }

  return {
    busy,
    submit,
    /** Error de un campo. */
    of: (field: string) => (error?.field === field ? error.message : undefined),
    /** Error que no es de ningún campo. */
    general: error && !error.field ? error.message : undefined,
  }
}

const screens = new Set<() => Promise<void>>()
/** Vuelve a pedir lo que se está viendo, por ejemplo al cerrar un formulario abierto encima. */
export const refreshScreens = () => screens.forEach((reload) => void reload())

/** Apunta una carga para que `refreshScreens` la repita. */
function useRefreshed(reload: () => Promise<void>) {
  useEffect(() => {
    screens.add(reload)
    return () => void screens.delete(reload)
  }, [reload])
}

/** Carga datos al abrir la pantalla. `reload` los actualiza sin quitar los que ya se ven. */
export function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T>()
  const [error, setError] = useState<ApiError | null>(null)
  const latest = useRef(load)
  latest.current = load

  const reload = useCallback(async () => {
    try {
      setData(await latest.current())
      setError(null)
    } catch (problem) {
      if (!(problem instanceof ApiError)) throw problem
      setError(problem)
    }
  }, [])

  useEffect(() => void reload(), [reload])
  useRefreshed(reload)
  return { data, error, reload }
}

/** Como `useLoad`, y vuelve a pedirlos cuando cambia `key`, por ejemplo al filtrar. */
export function useLoadBy<T>(key: string, load: () => Promise<T>) {
  const [result, setResult] = useState<{ data?: T; error: ApiError | null }>({ error: null })
  const latest = useRef({ key, load })
  latest.current = { key, load }

  const reload = useCallback(async () => {
    const asked = latest.current.key
    try {
      const data = await latest.current.load()
      // Si entretanto se pidió otra cosa, esta respuesta ya no sirve.
      if (asked === latest.current.key) setResult({ data, error: null })
    } catch (problem) {
      if (!(problem instanceof ApiError)) throw problem
      if (asked === latest.current.key) setResult(({ data }) => ({ data, error: problem }))
    }
  }, [])

  useEffect(() => {
    // Al escribir en un buscador cambia varias veces seguidas.
    const timer = setTimeout(() => void reload(), 150)
    return () => clearTimeout(timer)
  }, [key, reload])
  useRefreshed(reload)
  return { ...result, reload }
}

/** Modal que necesita saber sobre qué actúa. Cada vez que se abre, empieza limpio. */
export function useDialog<T>() {
  const [state, setState] = useState<{ open: boolean; value?: T; key: number }>({ open: false, key: 0 })
  return {
    ...state,
    show: (value: T) => setState(({ key }) => ({ open: true, value, key: key + 1 })),
    close: () => setState((now) => ({ ...now, open: false })),
  }
}

export function useTitle(title: string) {
  useEffect(() => {
    document.title = `${title} | Mindware App`
  }, [title])
}
