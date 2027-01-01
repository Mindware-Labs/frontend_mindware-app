import type { MouseEvent } from 'react'

/**
 * Para despedir la pantalla antes de irse: quien pone `onLeave` se encarga de navegar.
 * Abrir el enlace en otra pestaña sigue funcionando como siempre.
 */
export const leaveBy = (onLeave: () => void) => (event: MouseEvent) => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  onLeave()
}
