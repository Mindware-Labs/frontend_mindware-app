import { useSyncExternalStore } from 'react'

// La misma medida que usa `App.module.css`.
const query = matchMedia('(max-width: 63.9375rem)')

const watch = (change: () => void) => {
  query.addEventListener('change', change)
  return () => query.removeEventListener('change', change)
}

/** Pantalla sin sitio para el menú fijo: teléfonos y tabletas en vertical. */
export const useNarrow = () => useSyncExternalStore(watch, () => query.matches)
