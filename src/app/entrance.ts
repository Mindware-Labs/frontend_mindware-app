import { useLayoutEffect, useRef } from 'react'
import type { NavigationType } from 'react-router'

/** Lo que dura la entrada de una pantalla, contando la cascada. */
const ENTER = 1600
const LOADING = '[data-skeleton], [aria-busy="true"]:not(button)'

/**
 * La entrada de cada pantalla: marca `main` con `data-enter` al cambiar de dirección y la quita cuando ya se vio,
 * para que un filtro o un aviso nuevo no la repitan. El movimiento está en `App.module.css`.
 * Al volver a la pantalla de la que cuelga esta, entra por la izquierda. Al recargar no hay entrada.
 */
export function useEntrance(pathname: string, type: `${NavigationType}`) {
  const main = useRef<HTMLElement>(null)
  const last = useRef<{ path: string; enter?: 'right' | 'left' }>(undefined)
  useLayoutEffect(() => {
    if (last.current?.path !== pathname) {
      const before = last.current?.path
      const enter = before === undefined ? (type === 'POP' ? undefined : 'right') : before.startsWith(`${pathname}/`) ? 'left' : 'right'
      last.current = { path: pathname, enter }
    }
    const node = main.current
    const { enter } = last.current
    if (!node || !enter) return
    node.dataset.enter = enter
    // Mientras se cargan los datos la entrada espera: lo que llegue con ellos también tiene que verse entrar.
    let timer: ReturnType<typeof setTimeout> | undefined
    const look = () => {
      if (node.querySelector(LOADING)) {
        clearTimeout(timer)
        timer = undefined
      } else timer ??= setTimeout(finish, ENTER)
    }
    const watch = new MutationObserver(look)
    const finish = () => {
      watch.disconnect()
      delete node.dataset.enter
    }
    watch.observe(node, { childList: true, subtree: true, attributeFilter: ['aria-busy'] })
    look()
    return () => {
      clearTimeout(timer)
      finish()
    }
    // Solo al cambiar de pantalla: un filtro cambia la búsqueda de la dirección, no la pantalla.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])
  return main
}
