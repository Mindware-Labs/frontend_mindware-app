import { useCallback, useEffect, useRef, useState } from 'react'
import { api, ApiError } from '../api'
import { refreshScreens } from '../hooks'
import type { Format, Piece, Post } from './post'

/** Lo que se escribe en el editor. */
export type Draft = {
  title: string
  format: Format
  caption: string
  note: string
  media: Piece[]
  cover: Piece | null
  campaignId: string | null
  aiUsed: boolean
}

export type Saving = 'saved' | 'pending' | 'saving' | 'failed' | 'conflict'

export const draftOf = (post: Post): Draft => ({
  title: post.title,
  format: post.format,
  caption: post.caption,
  note: post.note,
  media: post.media,
  cover: post.cover,
  campaignId: post.campaignId,
  aiUsed: false,
})

const toSend = ({ media, cover, ...rest }: Draft) => ({
  ...rest,
  media: media.map(({ id, alt }) => ({ id, alt })),
  coverId: cover?.id ?? null,
})

const WAIT = 900

/** Guarda solo, un poco después de dejar de escribir. Los guardados van de uno en uno. */
export function useDraft(
  start: Draft,
  post: Post | undefined,
  onSaved: (post: Post) => void,
  /** Fecha con la que nace una publicación nueva. */
  scheduledAt?: string | null,
  /** Lo planeado de lo que nace. */
  plannedId?: string,
) {
  const [draft, setDraft] = useState(start)
  const [state, setState] = useState<Saving>('saved')
  const [problem, setProblem] = useState<string>()
  // Lo último escrito y lo último que confirmó el backend, para no depender del dibujado.
  const now = useRef({ draft: start, dirty: false, saving: false, post, queue: Promise.resolve<Post | undefined>(post) })
  now.current.post = newest(now.current.post, post)
  const closed = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const saved = useRef(onSaved)
  saved.current = onSaved

  /** Guarda lo pendiente y devuelve la publicación al día. Falla si no se pudo. */
  const flush = useCallback((): Promise<Post | undefined> => {
    clearTimeout(timer.current)
    const run = async () => {
      const work = now.current
      if (!work.dirty) return work.post
      work.dirty = false
      work.saving = true
      setState('saving')
      try {
        const body = toSend(work.draft)
        const result = work.post
          ? await api<Post>('PATCH', `/posts/${work.post.id}`, { ...body, revision: work.post.revision })
          : await api<Post>('POST', '/posts', { ...body, scheduledAt, plannedId })
        work.post = result
        work.draft = { ...work.draft, aiUsed: false }
        saved.current(result)
        setProblem(undefined)
        setState(work.dirty ? 'pending' : 'saved')
        return result
      } catch (error) {
        if (!(error instanceof ApiError)) throw error
        work.dirty = true
        setProblem(error.message)
        setState(error.status === 409 ? 'conflict' : 'failed')
        throw error
      } finally {
        work.saving = false
      }
    }
    const next = now.current.queue.catch(() => undefined).then(run)
    now.current.queue = next
    return next
  }, [scheduledAt, plannedId])

  const change = useCallback(
    (part: Partial<Draft>, save = true) => {
      // Una subida puede terminar después de cerrar.
      if (closed.current) return
      const work = now.current
      work.draft = { ...work.draft, ...part }
      // Elegir el tipo no basta para crear un borrador: se guardará con lo primero que se añada.
      if (!save && !work.post && !work.dirty && !work.saving) return setDraft(work.draft)
      work.dirty = true
      setDraft(work.draft)
      setState('pending')
      clearTimeout(timer.current)
      timer.current = setTimeout(() => void flush().catch(() => {}), WAIT)
    },
    [flush],
  )

  /** Olvida lo que no se ha guardado. */
  const drop = useCallback(() => {
    clearTimeout(timer.current)
    now.current.dirty = false
  }, [])

  // Al salir de la pantalla se guarda lo que falte; al cerrar la pestaña, se avisa.
  useEffect(() => {
    closed.current = false
    const warn = (event: BeforeUnloadEvent) => now.current.dirty && event.preventDefault()
    addEventListener('beforeunload', warn)
    return () => {
      removeEventListener('beforeunload', warn)
      closed.current = true
      if (now.current.dirty || now.current.saving) void flush().then(refreshScreens, () => {})
    }
  }, [flush])

  return { draft, change, flush, drop, state, problem }
}

const newest = (a: Post | undefined, b: Post | undefined) => (a && b && a.id === b.id && a.revision > b.revision ? a : (b ?? a))
