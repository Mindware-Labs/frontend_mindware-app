/** `null` es que no se pudo comprobar. */
export type Health = { backend: boolean; database: boolean | null; storage: boolean | null }

/** El backend responde 503 cuando falla una parte, y aun así dice cuál. */
export async function getHealth(): Promise<Health> {
  try {
    const response = await fetch('/api/health')
    const { database, storage } = (await response.json()) as Omit<Health, 'backend'>
    return { backend: true, database, storage }
  } catch {
    return { backend: false, database: null, storage: null }
  }
}
