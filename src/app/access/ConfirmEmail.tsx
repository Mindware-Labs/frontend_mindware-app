import { useState } from 'react'
import { Link } from 'react-router'
import { Button, Notice } from '../../ui'
import { api } from '../api'
import { useSubmit } from '../hooks'
import { useSession } from '../session'
import css from './Access.module.css'
import { AccessPage } from './AccessPage'
import { useToken } from './links'

/** Pide un clic porque algunos correos abren los enlaces solos para revisarlos. */
export function ConfirmEmail() {
  const token = useToken()
  const { status, refresh } = useSession()
  const [email, setEmail] = useState<string>()
  const form = useSubmit(async () => {
    setEmail((await api<{ email: string }>('POST', '/email/confirm', { token })).email)
    await refresh()
  })
  if (email) {
    return (
      <AccessPage title="Correo confirmado" intro={`Desde ahora entras con ${email}.`}>
        <Link to="/perfil">{status?.step === 'ready' ? 'Ir a mi perfil' : 'Entrar'}</Link>
      </AccessPage>
    )
  }
  return (
    <AccessPage title="Confirma tu correo nuevo" intro="Al confirmarlo, el anterior deja de servir para entrar.">
      <form className={css.form} onSubmit={form.submit}>
        {form.general && (
          <Notice tone="danger" title={form.general}>
            Puedes pedir otro enlace desde Mi perfil.
          </Notice>
        )}
        <Button type="submit" variant="primary" loading={form.busy}>
          Confirmar correo
        </Button>
      </form>
    </AccessPage>
  )
}
