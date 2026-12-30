import { useState } from 'react'
import { LogIn, Mail, UserRound } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Button, Notice, SuccessSeal } from '../../ui'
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
  const navigate = useNavigate()
  const [email, setEmail] = useState<string>()
  const form = useSubmit(async () => {
    setEmail((await api<{ email: string }>('POST', '/email/confirm', { token })).email)
    await refresh()
  })
  if (email) {
    const inside = status?.step === 'ready'
    return (
      <AccessPage title="Correo confirmado" intro={`Desde ahora entras con ${email}.`}>
        <SuccessSeal icon={Mail} />
        <Button
          variant="primary"
          icon={inside ? UserRound : LogIn}
          className={css.wide}
          onClick={() => void navigate(inside ? '/perfil' : '/entrar', { state: inside ? undefined : { email } })}
        >
          {inside ? 'Ir a mi perfil' : 'Iniciar sesión'}
        </Button>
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
