import { useSyncExternalStore } from 'react'

const media = (condition: string) => {
  const query = matchMedia(condition)
  const watch = (change: () => void) => {
    query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }
  return () => useSyncExternalStore(watch, () => query.matches)
}

/** Pantalla sin sitio para el menú fijo: teléfonos y tabletas en vertical. Misma medida que `App.module.css`. */
export const useNarrow = media('(max-width: 63.9375rem)')

/** Teléfono: las tablas pasan a tarjetas y los filtros, a un modal. */
export const usePhone = media('(max-width: 40rem)')
