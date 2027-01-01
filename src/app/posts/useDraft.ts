import { useCallback, useEffect, useRef, useState } from 'react'
import { api, ApiError } from '../api'
import { refreshScreens } from '../hooks'
import type { Format, Piece, Post } from './post'

/** Lo que se escribe en el editor. */
export type Draft = {
  title: string
  format: Format
  caption: string
  interaction: string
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
  interaction: post.interaction,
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

type Dated = { warnings: string[]; post?: Post }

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
  const [warnings, setWarnings] = useState<string[]>([])
  // Lo último escrito y lo último que confirmó el backend, para no depender del dibujado.
  const now = useRef({
    draft: start,
    dirty: false,
    saving: false,
    post,
    /** Fecha elegida que falta guardar; `at` nulo la quita. */
    date: undefined as { at: string | null } | undefined,
    queue: Promise.resolve<Post | undefined>(post),
  })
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
      if (!work.dirty && !work.date) return work.post
      const writing = work.dirty || !work.post
      const { date } = work
      let written = false
      work.dirty = false
      work.date = undefined
      work.saving = true
      setState('saving')
      try {
        if (writing) {
          const body = toSend(work.draft)
          const result = work.post
            ? await api<Post>('PATCH', `/posts/${work.post.id}`, { ...body, revision: work.post.revision })
            : await api<Post>('POST', '/posts', { ...body, scheduledAt: date ? null : scheduledAt, plannedId })
          work.post = result
          work.draft = { ...work.draft, aiUsed: false }
          saved.current(result)
        }
        written = true
        if (date) {
          const url = `/posts/${work.post!.id}/schedule`
          // Aquí los avisos solo informan: se guarda igual y se ven junto a la fecha.
          let result = await api<Dated>('POST', url, { at: date.at })
          const found = result.warnings
          if (!result.post) result = await api<Dated>('POST', url, { at: date.at, confirm: true })
          work.post = result.post!
          saved.current(work.post)
          if (!work.date) setWarnings(found)
        }
        setProblem(undefined)
        setState(work.dirty || work.date ? 'pending' : 'saved')
        return work.post
      } catch (error) {
        if (!(error instanceof ApiError)) throw error
        if (!written) work.dirty = true
        // Si mientras tanto se eligió otra, manda esa.
        work.date ??= date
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

  /** Guarda la fecha con lo demás. En una nueva, también crea el borrador. */
  const setDate = useCallback(
    (at: string | null) => {
      if (closed.current) return
      now.current.date = { at }
      setWarnings([])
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
    now.current.date = undefined
  }, [])

  // Al salir de la pantalla se guarda lo que falte; al cerrar la pestaña, se avisa.
  useEffect(() => {
    closed.current = false
    const warn = (event: BeforeUnloadEvent) => (now.current.dirty || now.current.date) && event.preventDefault()
    addEventListener('beforeunload', warn)
    return () => {
      removeEventListener('beforeunload', warn)
      closed.current = true
      if (now.current.dirty || now.current.date || now.current.saving) void flush().then(refreshScreens, () => {})
    }
  }, [flush])

  return { draft, change, setDate, warnings, flush, drop, state, problem }
}

const newest = (a: Post | undefined, b: Post | undefined) => (a && b && a.id === b.id && a.revision > b.revision ? a : (b ?? a))
