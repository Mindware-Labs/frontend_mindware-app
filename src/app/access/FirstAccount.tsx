import { useState } from 'react'
import { Button, Notice, PasswordField, TextField } from '../../ui'
import { api } from '../api'
import { useSubmit } from '../hooks'
import { NewPasswordFields, useNewPassword } from '../NewPassword'
import type { SessionStatus } from '../session'
import css from './Access.module.css'
import { AccessPage } from './AccessPage'

/** Solo con la base vacía y `SETUP_CODE` puesto en el servidor. Las demás personas entran por invitación. */
export function FirstAccount({ onDone }: { onDone: (status: SessionStatus) => void }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const password = useNewPassword()
  const form = useSubmit(async () => {
    password.check()
    onDone(await api('POST', '/session/first', { name, email, password: password.value, code }))
  })
  return (
    <AccessPage title="Crea la primera cuenta" intro="Todavía no hay ninguna. Las demás personas entrarán por invitación.">
      <form className={css.form} noValidate onSubmit={form.submit}>
        <TextField
          label="Nombre"
          placeholder="Laura Gómez"
          autoComplete="name"
          autoFocus
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={form.of('name')}
        />
        <TextField
          label="Correo"
          type="email"
          placeholder="nombre@mindwarelabs.net"
          autoComplete="username"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={form.of('email')}
        />
        <NewPasswordFields form={password} errorOf={form.of} />
        <PasswordField
          label="Código de instalación"
          hint="El que pusiste en SETUP_CODE, en Railway."
          autoComplete="off"
          required
          value={code}
          onChange={(event) => setCode(event.target.value)}
          error={form.of('code')}
        />
        {form.general && <Notice tone="danger" title={form.general} />}
        <Button type="submit" variant="primary" loading={form.busy} problem={password.problem}>
          Crear cuenta
        </Button>
      </form>
    </AccessPage>
  )
}
