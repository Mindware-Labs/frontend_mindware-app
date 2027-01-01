import { useCallback, useEffect, useRef, useState } from 'react'
import { useToast } from '../../ui'
import { api, ApiError } from '../api'
import { usePulse } from '../pulse'

export type Item = {
  id: string
  kind: string
  title: string
  body: string
  link: string
  createdAt: string
  readAt: string | null
  resolvedAt: string | null
  resolvedBy: string | null
}
type Page = { items: Item[]; more: boolean }

/** Las notificaciones del panel. Lo que se toca cambia al momento; si el servidor no puede, se vuelve a pedir la lista. */
export function useNotices(open: boolean) {
  const toast = useToast()
  const { unread, refresh } = usePulse()
  const [onlyNew, setOnlyNew] = useState(false)
  const [page, setPage] = useState<Page>()
  const [error, setError] = useState<ApiError>()
  const [loading, setLoading] = useState(false)
  // Una respuesta vieja no pisa la de un filtro más reciente.
  const turn = useRef(0)

  const load = useCallback(async (filter: boolean, before?: string) => {
    const mine = ++turn.current
    setLoading(true)
    try {
      const query = new URLSearchParams({ unread: String(filter), ...(before && { before }) })
      const next = await api<Page>('GET', `/notices?${query}`)
      if (mine !== turn.current) return
      setPage((now) => (before && now ? { items: [...now.items, ...next.items], more: next.more } : next))
      setError(undefined)
    } catch (problem) {
      if (!(problem instanceof ApiError)) throw problem
      if (mine === turn.current) setError(problem)
    } finally {
      if (mine === turn.current) setLoading(false)
    }
  }, [])

  // Al abrir, al cambiar de filtro y cuando llega algo con el panel abierto.
  const seen = useRef(unread)
  const shown = useRef('')
  useEffect(() => {
    const now = open ? String(onlyNew) : ''
    const arrived = unread > seen.current
    seen.current = unread
    if (now && (now !== shown.current || arrived)) void load(onlyNew)
    shown.current = now
  }, [open, onlyNew, unread, load])

  const change = async (edit: (items: Item[]) => Item[], send: () => Promise<unknown>) => {
    setPage((now) => now && { ...now, items: edit(now.items) })
    try {
      await send()
    } catch (problem) {
      if (!(problem instanceof ApiError)) throw problem
      toast({ tone: 'danger', title: problem.message })
      await load(onlyNew)
    }
    await refresh()
  }

  return {
    unread,
    onlyNew,
    setOnlyNew,
    items: page?.items,
    more: page?.more ?? false,
    error,
    loading,
    reload: () => void load(onlyNew),
    loadMore: () => void load(onlyNew, page?.items.at(-1)?.id),
    mark: ({ id }: Item, read: boolean) =>
      void change(
        (items) => items.map((item) => (item.id === id ? { ...item, readAt: read ? new Date().toISOString() : null } : item)),
        () => api('POST', `/notices/${id}/${read ? 'read' : 'unread'}`),
      ),
    markAll: () =>
      void change(
        (items) => items.map((item) => ({ ...item, readAt: item.readAt ?? new Date().toISOString() })),
        () => api('POST', '/notices/read'),
      ),
    remove: ({ id }: Item) =>
      void change(
        (items) => items.filter((item) => item.id !== id),
        () => api('DELETE', `/notices/${id}`),
      ),
    clear: async () => {
      await change(
        () => [],
        () => api('DELETE', '/notices'),
      )
      await load(onlyNew)
    },
  }
}
