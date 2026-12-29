import { CalendarDays, LogOut, Upload, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { MemoryRouter } from 'react-router'
import { Avatar, FileButton, IconButton, NavPerson, SideNav } from '../../ui'
import type { LabPage } from '../page'
import { Row, Specimen } from '../Specimen'
import css from './app.module.css'

function Navigation() {
  return (
    <Specimen title="Menú de la app" note="Pulsa las opciones. En pantallas pequeñas pasa a una barra arriba." plain>
      <div className={css.frame}>
        <MemoryRouter initialEntries={['/equipo']}>
          <SideNav
            items={[
              { to: '/calendario', label: 'Calendario', icon: CalendarDays },
              { to: '/equipo', label: 'Equipo', icon: Users },
            ]}
            footer={
              <>
                <NavPerson to="/perfil" name="Ana Rosario" avatar={<Avatar name="Ana Rosario" />} />
                <IconButton icon={LogOut} label="Cerrar sesión" />
              </>
            }
          />
        </MemoryRouter>
      </div>
    </Specimen>
  )
}

function People() {
  const [photo, setPhoto] = useState<string>()
  useEffect(() => () => {
    if (photo) URL.revokeObjectURL(photo)
  }, [photo])
  return (
    <>
      <Specimen title="Tamaños" note="Con una o dos iniciales.">
        <Row>
          <Avatar name="Ana Rosario" />
          <Avatar name="Luis" />
          <Avatar name="Ana Rosario" size="lg" />
        </Row>
      </Specimen>
      <Specimen title="Elegir una foto" note="Aquí no se sube a ningún sitio.">
        <Row>
          <Avatar name="Ana Rosario" photo={photo} size="lg" />
          <FileButton icon={Upload} accept="image/*" onPick={(file) => setPhoto(URL.createObjectURL(file))}>
            Subir foto
          </FileButton>
        </Row>
      </Specimen>
    </>
  )
}

export const app: LabPage[] = [
  {
    id: 'navegacion',
    name: 'Navegación',
    intro: 'Siempre visible: dónde estás, a dónde puedes ir y quién está dentro.',
    Demo: Navigation,
    rules: ['Un módulo, una opción.', 'Icono y nombre, siempre los dos.', 'El perfil y la salida van al final.'],
    avoid: ['Acciones en el menú: solo lleva a pantallas.', 'Opciones de módulos que todavía no existen.'],
    code: `<SideNav\n  items={[\n    { to: '/equipo',\n      label: 'Equipo',\n      icon: Users },\n  ]}\n  footer={…}\n/>`,
  },
  {
    id: 'personas',
    name: 'Personas',
    intro: 'La foto ayuda a reconocer a alguien; el nombre es quien lo identifica.',
    Demo: People,
    rules: ['El nombre va escrito al lado.', 'Sin foto se muestran las iniciales.', 'Grande solo en el perfil.'],
    avoid: ['Usar solo las iniciales para decir quién hizo algo.', 'Un color distinto por persona.'],
    code: `<Avatar\n  name={persona.name}\n  photo={persona.photo}\n/>`,
  },
]
