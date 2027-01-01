import { useState } from 'react'
import { Button, Modal, Notice, PostPreview } from '../../ui'
import { api, ApiError } from '../api'
import { usePulse } from '../pulse'
import { forPreview, isByHand, pieceThumb, type Post } from './post'
import css from './Posts.module.css'

/** Publicar ya mismo, viendo antes cómo queda. */
export function PublishModal({
  post,
  open,
  onClose,
  onDone,
}: {
  post: Post
  open: boolean
  onClose: () => void
  onDone: (post: Post) => void
}) {
  const { username } = usePulse()
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<ApiError>()
  const repeated = problem?.field === 'repeat'
  const byHand = isByHand(post)

  const publish = async () => {
    setBusy(true)
    try {
      onDone(await api<Post>('POST', `/posts/${post.id}/publish`, { version: post.version, repeat: repeated }))
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      setProblem(error)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      eyebrow="Publicaciones"
      open={open}
      onClose={onClose}
      busy={busy}
      title={byHand ? '¿Publicarla ahora a mano?' : `¿Publicar ahora en @${username}?`}
      description={
        byHand
          ? 'Lleva algo que Instagram no deja poner desde una app, así que la publicas tú. Quedarás como quien la aprobó.'
          : 'Sale en unos segundos y desde aquí no se puede borrar de Instagram. Quedarás como quien la aprobó.'
      }
      footer={
        <>
          <Button data-first-focus onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <Button variant="primary" loading={busy} onClick={() => void publish()}>
            {byHand ? (repeated ? 'Aprobar de todos modos' : 'Aprobar') : repeated ? 'Publicar otra vez' : 'Publicar ahora'}
          </Button>
        </>
      }
    >
      <div className={css.form}>
        {problem && <Notice tone={repeated ? 'warn' : 'danger'} title={problem.message} />}
        <div className={css.center}>
          <PostPreview
            username={username}
            caption={post.caption}
            interaction={post.interaction}
            format={post.format}
            pieces={forPreview(post.media)}
            cover={(post.cover && pieceThumb(post.cover)) ?? undefined}
          />
        </div>
      </div>
    </Modal>
  )
}
