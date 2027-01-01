import { credentials, serverUrl } from './server'

/** Error listo para mostrar. `field` dice a qué campo pertenece. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly field?: string,
  ) {
    super(message)
  }
}

const unreachable = 'No pudimos conectar con la app. Revisa tu conexión e inténtalo otra vez.'

let onSessionEnd = () => {}

/** Para las peticiones que no pasan por `api`. */
export const sessionEnded = () => onSessionEnd()

/** Qué hacer cuando la sesión termina a mitad de una tarea. */
export const whenSessionEnds = (action: () => void) => {
  onSessionEnd = action
}

export async function api<T = void>(method: string, path: string, body?: unknown): Promise<T> {
  const file = body instanceof Blob
  let response: Response
  try {
    response = await fetch(serverUrl(path), {
      method,
      credentials,
      body: body === undefined ? undefined : file ? body : JSON.stringify(body),
      headers: body === undefined || file ? undefined : { 'Content-Type': 'application/json' },
    })
  } catch {
    throw new ApiError(0, unreachable)
  }
  const data = await response.json().catch(() => null)
  if (response.ok) return data as T
  // En las rutas de entrada, un 401 es una contraseña equivocada o un código que tardó demasiado.
  if (response.status === 401 && !path.startsWith('/session')) onSessionEnd()
  throw new ApiError(response.status, data?.message ?? unreachable, data?.field)
}

/** `null` es que no se pudo comprobar. */
export type Health = { backend: boolean; database: boolean | null; storage: boolean | null }

/** El backend responde 503 cuando falla una parte, y aun así dice cuál. */
export async function getHealth(): Promise<Health> {
  try {
    const response = await fetch(serverUrl('/health'))
    const { database, storage } = (await response.json()) as Omit<Health, 'backend'>
    return { backend: true, database, storage }
  } catch {
    return { backend: false, database: null, storage: null }
  }
}
