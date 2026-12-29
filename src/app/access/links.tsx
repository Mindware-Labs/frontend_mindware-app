import { useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { Notice, Skeleton } from '../../ui'
import { api, ApiError } from '../api'
import { AccessPage } from './AccessPage'

/** El secreto del enlace va tras la almohadilla: esa parte no llega a los registros del servidor. */
export const useToken = () => useLocation().hash.slice(1)

/** Comprueba un enlace del correo antes de mostrar la pantalla que abre. */
export function CheckedLink<T>({
  path,
  help,
  children,
}: {
  path: string
  /** Qué hacer si el enlace ya no sirve. */
  help: ReactNode
  children: (data: T, token: string) => ReactNode
}) {
  const token = useToken()
  const [result, setResult] = useState<{ token: string; data?: T; error?: ApiError }>()

  useEffect(() => {
    let current = true
    api<T>('POST', path, { token }).then(
      (data) => current && setResult({ token, data }),
      (error: ApiError) => current && setResult({ token, error }),
    )
    return () => {
      current = false
    }
  }, [path, token])

  if (result?.token !== token) {
    return (
      <AccessPage title="Comprobando el enlace">
        <Skeleton />
      </AccessPage>
    )
  }
  if (result.error) {
    const dead = result.error.status === 410
    return (
      <AccessPage title={dead ? 'Este enlace ya no sirve' : 'No pudimos comprobar el enlace'}>
        {dead ? <p>{help}</p> : <Notice tone="danger" title={result.error.message} />}
        <Link to="/entrar">Ir a la entrada</Link>
      </AccessPage>
    )
  }
  return children(result.data as T, token)
}
