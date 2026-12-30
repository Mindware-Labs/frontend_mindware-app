import { useState } from 'react'
import { ConfirmModal } from '../ui'

/** Cierra un formulario; si hay cambios sin guardar, pregunta antes. */
export function useDiscard(dirty: boolean, onClose: () => void, eyebrow: string) {
  const [asking, setAsking] = useState(false)
  return {
    leave: () => (dirty ? setAsking(true) : onClose()),
    question: (
      <ConfirmModal
        eyebrow={eyebrow}
        open={asking}
        onClose={() => setAsking(false)}
        title="¿Descartar los cambios?"
        description="Lo que escribiste no se ha guardado."
        confirmLabel="Descartar"
        onConfirm={() => {
          setAsking(false)
          onClose()
        }}
      />
    ),
  }
}
