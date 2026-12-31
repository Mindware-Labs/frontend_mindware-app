import { MessageSquare, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { Avatar, Badge, Button, Panel, TextArea, useToast } from '../../ui'
import { api } from '../api'
import { showAgo } from '../dates'
import { useSubmit } from '../hooks'
import type { Post } from './post'
import css from './Posts.module.css'

type Props = { post: Post; onChange: (post: Post) => void }

export function Comments(props: Props) {
  const draft = useState('')
  return (
    <Panel icon={MessageSquare} title="Comentarios">
      <Thread {...props} draft={draft} />
    </Panel>
  )
}

/** Los comentarios sin su panel. Quien los muestra guarda lo que se está escribiendo, para no perderlo al cambiar de pestaña. */
export function Thread({ post, onChange, draft: [body, setBody] }: Props & { draft: [string, (body: string) => void] }) {
  const toast = useToast()
  const form = useSubmit(async () => {
    onChange(await api<Post>('POST', `/posts/${post.id}/comments`, { body }))
    setBody('')
    toast({ title: 'Comentario enviado' })
  })
  return (
    <div className={css.form}>
      {post.comments.length > 0 && (
        <ol className={css.comments}>
          {post.comments.map((comment) => (
            <li key={comment.id}>
              <Avatar name={comment.author} />
              <div>
                <p>
                  <strong>{comment.author}</strong> <span>{showAgo(comment.createdAt)}</span>{' '}
                  {comment.returned && (
                    <Badge tone="warn" icon={Undo2}>
                      La devolvió
                    </Badge>
                  )}
                </p>
                <p className={css.body}>{comment.body}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
      <form className={css.form} onSubmit={form.submit} noValidate>
        <TextArea
          label="Comentario nuevo"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          error={form.of('body') ?? form.general}
        />
        <div className={css.end}>
          <Button type="submit" icon={MessageSquare} loading={form.busy} disabled={!body.trim()}>
            Comentar
          </Button>
        </div>
      </form>
    </div>
  )
}
