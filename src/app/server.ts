/** Dónde está el servidor. Vacío en esta computadora: Vite lo sirve en la misma dirección. */
export const server = import.meta.env.VITE_API_URL ?? ''

/** Enlace a algo que entrega el servidor, como una foto. */
export const serverUrl = (path: string) => `${server}/api${path}`

/** En internet el servidor tiene otra dirección: sin esto, el navegador no le enviaría la sesión. */
export const credentials = 'include' as const

/** La foto de una persona llega del servidor como ruta: aquí se completa. */
export const photoUrl = (photo?: string | null) => photo && `${server}${photo}`
