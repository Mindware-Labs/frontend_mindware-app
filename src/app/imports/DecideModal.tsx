import { ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { Button, Modal, Segmented, Thumb } from '../../ui'
import { pieceThumb, type Piece } from '../posts/post'
import css from './Imports.module.css'
import type { Decision, Row } from './types'

/** Lo que llegó cuando ya había una foto o un video: fila por fila, se decide cuál se queda. */
export function DecideModal({
  rows,
  open,
  busy,
  onClose,
  onSave,
}: {
  rows: Row[]
  open: boolean
  busy: boolean
  onClose: () => void
  onSave: (decisions: Decision[]) => void
}) {
  const [chosen, setChosen] = useState<Record<string, Decision['what']>>({})
  const left = rows.filter(({ id }) => !chosen[id]).length
  const all = (what: Decision['what']) => setChosen(Object.fromEntries(rows.map(({ id }) => [id, what])))
  return (
    <Modal
      eyebrow="Carga masiva"
      size="ml2"
      open={open}
      onClose={onClose}
      busy={busy}
      title={rows.length === 1 ? 'Ya había una pieza. ¿Quieres cambiarla?' : `${rows.length} ya tenían una pieza. ¿Quieres cambiarlas?`}
      description="Compara la que está con la que acabas de subir. Nada cambia hasta que guardes la carga."
      footnote={
        rows.length > 1 && (
          <>
            <Button disabled={busy} onClick={() => all('cambiar')}>
              Cambiar todas
            </Button>
            <Button disabled={busy} onClick={() => all('dejar')}>
              Dejar todas
            </Button>
          </>
        )
      }
      footer={
        <>
          <Button disabled={busy} onClick={onClose}>
            Decidir después
          </Button>
          <Button
            variant="primary"
            loading={busy}
            disabled={left > 0}
            onClick={() => onSave(rows.map(({ id }) => ({ id, what: chosen[id]! })))}
          >
            {left > 0 && rows.length > 1 ? `Faltan ${left} por decidir` : 'Aplicar'}
          </Button>
        </>
      }
    >
      <ul className={css.choices}>
        {rows.map((row) => (
          <li key={row.id}>
            <div className={css.versus}>
              <Side label="La que está" pieces={row.media} />
              <ArrowRight size={16} aria-hidden />
              <Side label="La nueva" pieces={row.incoming} />
            </div>
            <div className={css.choice}>
              <strong>
                {row.code} {row.title}
              </strong>
              <p className={css.muted}>{about(row)}</p>
              <Segmented<Decision['what'] | ''>
                label={`Qué hacer con ${row.code}`}
                value={chosen[row.id] ?? ''}
                onChange={(what) => what && setChosen((now) => ({ ...now, [row.id]: what }))}
                options={[
                  { value: 'cambiar', label: 'Cambiarla' },
                  { value: 'dejar', label: 'Dejar la que está' },
                  ...(row.format === 'carrusel' ? [{ value: 'sumar' as const, label: 'Añadir al carrusel' }] : []),
                ]}
              />
            </div>
          </li>
        ))}
      </ul>
    </Modal>
  )
}

const about = ({ targetId, targetStatus }: Row) => {
  if (!targetId) return 'Se subió antes en esta misma carga y todavía no se ha guardado.'
  if (targetStatus === 'aprobada' || targetStatus === 'programada') {
    return 'Su publicación ya está aprobada. Si la cambias, vuelve a borrador y hay que aprobarla otra vez.'
  }
  return 'Su publicación ya existe. Si la cambias, se actualiza; no se crea otra.'
}

function Side({ label, pieces }: { label: string; pieces: Piece[] }) {
  const [first] = pieces
  return (
    <figure>
      <Thumb size="lg" src={first && pieceThumb(first)} video={first?.kind === 'video'} pieces={pieces.length} />
      <figcaption>
        {label}
        {pieces.length > 1 && `, ${pieces.length} piezas`}
        <small title={first?.name}>{first?.name}</small>
      </figcaption>
    </figure>
  )
}
