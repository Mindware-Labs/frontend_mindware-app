import { useSearchParams } from 'react-router'

/** Filtros guardados en la dirección: al volver atrás, siguen puestos. */
export function useFilters<K extends string>(keys: readonly K[]) {
  const [params, setParams] = useSearchParams()
  const values = Object.fromEntries(keys.map((key) => [key, params.get(key) ?? ''])) as Record<K, string>
  const update = (part: Partial<Record<K, string>>) =>
    setParams(
      (now) => {
        const next = new URLSearchParams(now)
        for (const [key, value] of Object.entries(part) as [K, string][]) {
          if (value) next.set(key, value)
          else next.delete(key)
        }
        return next
      },
      { replace: true },
    )
  const active = keys.some((key) => values[key])
  const clear = () => update(Object.fromEntries(keys.map((key) => [key, ''])) as Record<K, string>)
  return { values, update, active, clear: active ? clear : undefined }
}
