import type { LucideIcon } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Button, Modal, Panel } from '../../ui'
import css from './Posts.module.css'

/** Un texto en su panel, sin barra de desplazamiento. Si no cabe, se corta y se lee entero en una modal. */
export function Excerpt({
  icon,
  title,
  text,
  name,
  description,
  action,
}: {
  icon: LucideIcon
  title: string
  text: string
  /** De qué publicación es. */
  name: string
  description?: string
  action?: ReactNode
}) {
  const clip = useRef<HTMLDivElement>(null)
  const [cut, setCut] = useState(false)
  const [open, setOpen] = useState(false)

  // Depende del alto que deje el resto de la ficha, así que se mide cada vez que cambia.
  useLayoutEffect(() => {
    const node = clip.current
    if (!node) return
    const measure = () => setCut(node.scrollHeight > node.clientHeight + 1)
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(node)
    watch.observe(node.firstElementChild!)
    return () => watch.disconnect()
  }, [])

  return (
    <>
      <Panel
        icon={icon}
        title={title}
        action={
          <>
            {action}
            {cut && (
              <Button size="xs" onClick={() => setOpen(true)}>
                Ver completo
              </Button>
            )}
          </>
        }
      >
        <div ref={clip} className={css.clip} data-cut={cut || undefined}>
          <p className={css.body}>{text}</p>
        </div>
      </Panel>
      <Modal
        size="ml"
        eyebrow={name}
        title={title}
        description={description}
        open={open}
        onClose={() => setOpen(false)}
        footer={
          <Button data-first-focus onClick={() => setOpen(false)}>
            Cerrar
          </Button>
        }
      >
        <p className={css.body}>{text}</p>
      </Modal>
    </>
  )
}
