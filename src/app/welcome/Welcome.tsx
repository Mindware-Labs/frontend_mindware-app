import { ArrowLeft, ArrowRight, BookOpen, Compass, LayoutGrid, Plus, Route } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, Chapters, Modal, type Chapter } from '../../ui'
import { Creating, Journey, Screens, Start, What } from './chapters'

/** Donde se vuelve a abrir: la persona, al pie del menú. */
const personButton = () => document.querySelector('[data-person] > button')

/** Qué es la app y cómo se usa. Sale sola la primera vez y se vuelve a abrir desde el menú de la persona. */
export function Welcome({ open, name, first, onClose }: { open: boolean; name: string; first: boolean; onClose: () => void }) {
  const [current, setCurrent] = useState(0)
  const [greeting, setGreeting] = useState(first)
  // Siempre se abre por el principio. Mientras se cierra no cambia nada, ni siquiera el saludo.
  useEffect(() => {
    if (!open) return
    setCurrent(0)
    setGreeting(first)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const chapters: Chapter[] = [
    { title: 'Qué es', icon: BookOpen, content: <What /> },
    { title: 'Cómo se publica', icon: Route, content: <Journey /> },
    { title: 'Las pantallas', icon: LayoutGrid, content: <Screens /> },
    { title: 'Crear contenido', icon: Plus, content: <Creating /> },
    { title: 'Para empezar', icon: Compass, content: <Start onLeave={onClose} /> },
  ]
  const last = current === chapters.length - 1

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      announce={personButton}
      stage={String(current)}
      eyebrow="Mindware App"
      title={greeting ? `Te damos la bienvenida, ${name.split(' ')[0]}` : 'Guía de la app'}
      description={
        greeting
          ? 'Lo que necesitas saber para empezar, en cinco temas cortos.'
          : 'Qué es, cómo se publica y dónde está cada cosa.'
      }
      footnote={`${current + 1} de ${chapters.length}`}
      footer={
        <>
          {current > 0 ? (
            <Button icon={ArrowLeft} onClick={() => setCurrent(current - 1)}>
              Atrás
            </Button>
          ) : (
            <Button onClick={onClose}>{greeting ? 'Ver después' : 'Cerrar'}</Button>
          )}
          {/* El mismo botón en todos los temas: no pierde el foco al avanzar. */}
          <Button
            variant="primary"
            data-first-focus
            icon={last ? undefined : ArrowRight}
            onClick={() => (last ? onClose() : setCurrent(current + 1))}
          >
            {last ? (greeting ? 'Empezar' : 'Entendido') : 'Siguiente'}
          </Button>
        </>
      }
    >
      <Chapters label="Temas" chapters={chapters} current={current} onChange={setCurrent} />
    </Modal>
  )
}
