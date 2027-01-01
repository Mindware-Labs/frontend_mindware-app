import { LockKeyhole, MessagesSquare, Plus, Undo2 } from 'lucide-react'
import { useId, useState } from 'react'
import { Avatar, Badge, Button, Modal, Panel, TextArea, useToast } from '../../ui'
import { api } from '../api'
import { showAgo, showMoment } from '../dates'
import { useSubmit } from '../hooks'
import { usePerson } from '../session'
import type { Post } from './post'
import css from './Posts.module.css'

/** Lo mismo que admite el servidor. */
const MAX = 2000

/** Conversación interna del equipo sobre una publicación. Cada comentario se escribe en su modal. */
export function Comments({ post, onChange }: { post: Post; onChange: (post: Post) => void }) {
  const person = usePerson()
  const [writing, setWriting] = useState(false)
  const { comments } = post
  const add = (
    <Button size="sm" icon={Plus} onClick={() => setWriting(true)}>
      Añadir comentario
    </Button>
  )
  return (
    <div className={css.talk}>
      <Panel icon={MessagesSquare} title="Comentarios" action={comments.length > 0 && add}>
        {comments.length === 0 ? (
          <div className={css.silence}>
            <span aria-hidden>
              <LockKeyhole size={16} />
            </span>
            <h4>Nada comentado todavía</h4>
            <p>Aquí queda lo que el equipo necesita saber: qué falta, qué se cambió y por qué. Nunca se publica en Instagram.</p>
            {add}
          </div>
        ) : (
          <ol className={css.comments}>
            {comments.map(({ id, author, authorId, body, returned, createdAt }) => (
              <li key={id}>
                <header>
                  <Avatar name={author} />
                  <strong>{author}</strong>
                  {authorId === person.id && <Badge tone="accent">Tú</Badge>}
                  {returned && (
                    <Badge tone="warn" icon={Undo2}>
                      La devolvió
                    </Badge>
                  )}
                  <time dateTime={createdAt} title={showMoment(createdAt)}>
                    {showAgo(createdAt)}
                  </time>
                </header>
                <p className={css.body}>{body}</p>
              </li>
            ))}
          </ol>
        )}
      </Panel>
      <CommentModal post={post} open={writing} onClose={() => setWriting(false)} onChange={onChange} />
    </div>
  )
}

/** Queda montado para que lo escrito sobreviva al cerrar sin guardar. */
function CommentModal({
  post,
  open,
  onClose,
  onChange,
}: {
  post: Post
  open: boolean
  onClose: () => void
  onChange: (post: Post) => void
}) {
  const id = useId()
  const toast = useToast()
  const [body, setBody] = useState('')
  const form = useSubmit(async () => {
    onChange(await api<Post>('POST', `/posts/${post.id}/comments`, { body }))
    setBody('')
    onClose()
    toast({ title: 'Comentario guardado', detail: post.name })
  })
  const ready = body.trim() !== '' && body.length <= MAX
  return (
    <Modal
      size="ml"
      open={open}
      onClose={onClose}
      busy={form.busy}
      eyebrow={post.name}
      title="Añadir comentario"
      description="Privado: solo lo ve el equipo. No se publica en Instagram."
      footnote="Ctrl + Enter para guardar"
      footer={
        <>
          <Button disabled={form.busy} onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form={id} variant="primary" loading={form.busy} disabled={!ready}>
            Guardar comentario
          </Button>
        </>
      }
    >
      <form id={id} className={css.form} onSubmit={form.submit} noValidate>
        <TextArea
          label="Mensaje interno"
          placeholder="Lo que el equipo debe saber sobre esta publicación…"
          limit={MAX}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey)) return
            event.preventDefault()
            if (ready) event.currentTarget.form?.requestSubmit()
          }}
          error={form.of('body') ?? form.general}
        />
      </form>
    </Modal>
  )
}
