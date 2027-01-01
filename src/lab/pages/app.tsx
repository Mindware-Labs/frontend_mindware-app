import { CalendarDays, Camera, House, LogOut, ShieldCheck, Upload, UserRound, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { MemoryRouter } from 'react-router'
import { Avatar, FileButton, SideNav } from '../../ui'
import type { LabPage } from '../page'
import { Row, Specimen } from '../Specimen'
import css from './app.module.css'

function Navigation() {
  return (
    <Specimen title="Menú de la app" note="Pulsa las opciones y el botón que lo contrae. En pantallas pequeñas es un cajón." plain>
      <div className={css.frame}>
        <MemoryRouter initialEntries={['/equipo']}>
          <SideNav
            sections={[
              {
                title: 'General',
                items: [
                  { to: '/', label: 'Inicio', icon: House },
                  { to: '/calendario', label: 'Calendario', icon: CalendarDays },
                  { to: '/aprobaciones', label: 'Aprobaciones', icon: ShieldCheck, count: 3 },
                ],
              },
              {
                title: 'Administración',
                items: [
                  { to: '/instagram', label: 'Instagram', icon: Camera, alert: 'Sin conectar' },
                  { to: '/equipo', label: 'Equipo', icon: Users },
                ],
              },
            ]}
            bell={{ count: 2, children: () => <p className={css.notices}>Aquí va la lista de notificaciones.</p> }}
            person={{ name: 'Ana Rosario', email: 'ana@example.com' }}
            personMenu={[
              { label: 'Mi perfil', icon: UserRound, onSelect: () => {} },
              { label: 'Cerrar sesión', icon: LogOut, onSelect: () => {}, danger: true },
            ]}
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
    rules: ['Un módulo, una opción.', 'Icono y nombre. Contraído, el nombre sale al señalar.', 'La persona y la campana van al pie. La campana abre su panel al lado, sin cambiar de pantalla.'],
    avoid: ['Acciones en el menú: solo lleva a pantallas.', 'Opciones de módulos que todavía no existen.'],
    code: `<SideNav\n  sections={[\n    { title: 'General',\n      items: [{ to: '/equipo',\n        label: 'Equipo',\n        icon: Users }] },\n  ]}\n  bell={{ count: sinLeer, children: (panel) => <Lista {...panel} /> }}\n  person={persona}\n  personMenu={opciones}\n/>`,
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
