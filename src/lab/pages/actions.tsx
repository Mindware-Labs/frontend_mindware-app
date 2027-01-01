import { CalendarClock, Copy, Ellipsis, Pencil, Plus, Send, Trash2, Upload } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, IconButton, Menu, useToast } from '../../ui'
import type { LabPage } from '../page'
import { Row, Specimen } from '../Specimen'

function Buttons() {
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(true)
  useEffect(() => {
    if (!saving) return
    const timer = setTimeout(() => setSaving(false), 1800)
    return () => clearTimeout(timer)
  }, [saving])

  return (
    <>
      <Specimen title="Jerarquía" note="Principal, secundario, discreto y destructivo.">
        <Row>
          <Button variant="primary" icon={CalendarClock}>
            Programar
          </Button>
          <Button>Guardar borrador</Button>
          <Button variant="ghost">Descartar</Button>
          <Button variant="danger" icon={Trash2}>
            Eliminar
          </Button>
        </Row>
      </Specimen>
      <Specimen title="Tamaños" note="El pequeño es para tablas y barras. En el teléfono, ambos crecen a 44 px.">
        <Row>
          <Button icon={Plus}>Nueva publicación</Button>
          <Button size="sm" icon={Plus}>
            Nueva publicación
          </Button>
        </Row>
      </Specimen>
      <Specimen title="Estados" note="Pulsa «Guardar cambios» para ver la espera.">
        <Row>
          <Button variant="primary" loading={saving} onClick={() => setSaving(true)}>
            {saving ? 'Guardando…' : 'Guardar cambios'}
          </Button>
          <Button variant="primary" disabled>
            No disponible
          </Button>
          <Button disabled>No disponible</Button>
        </Row>
      </Specimen>
      <Specimen title="El envío no prosperó" note="Lo cuenta el propio botón, sin mover el formulario.">
        <Row>
          <Button variant="primary" problem={failed ? 'El correo o la contraseña no coinciden.' : undefined} onClick={() => setFailed(!failed)}>
            Iniciar sesión
          </Button>
        </Row>
      </Specimen>
      <Specimen title="Solo icono" note="Señala o enfoca uno para ver su nombre.">
        <Row>
          <IconButton icon={Pencil} label="Editar" />
          <IconButton icon={Copy} label="Duplicar" />
          <IconButton icon={Upload} label="Cargar archivos" variant="secondary" />
          <IconButton icon={Send} label="Publicar ahora" variant="primary" />
        </Row>
      </Specimen>
    </>
  )
}

function Menus() {
  const toast = useToast()
  return (
    <Specimen title="Menú de acciones" note="Funciona con flechas, Inicio, Fin y Escape.">
      <Row>
        <Menu
          label="Más acciones"
          icon={Ellipsis}
          items={[
            { label: 'Editar', icon: Pencil, onSelect: () => toast({ title: 'Elegiste Editar' }) },
            { label: 'Duplicar', icon: Copy, onSelect: () => toast({ title: 'Elegiste Duplicar' }) },
            { label: 'Publicar ahora', icon: Send, disabled: true, onSelect: () => {} },
            { label: 'Eliminar', icon: Trash2, danger: true, onSelect: () => toast({ title: 'Elegiste Eliminar' }) },
          ]}
        />
        <span>Pulsa los tres puntos</span>
        <Menu
          text
          label="Editar"
          icon={Pencil}
          items={[
            { label: 'Editar el contenido', icon: Pencil, onSelect: () => toast({ title: 'Elegiste Editar' }) },
            { label: 'Duplicar', icon: Copy, onSelect: () => toast({ title: 'Elegiste Duplicar' }) },
          ]}
        />
      </Row>
    </Specimen>
  )
}

export const actions: LabPage[] = [
  {
    id: 'botones',
    name: 'Botones',
    intro: 'El texto dice exactamente qué va a pasar al pulsar.',
    Demo: Buttons,
    rules: [
      'Un solo botón principal por pantalla o modal.',
      'Empieza con un verbo: «Programar», «Guardar borrador».',
      'Si tarda, usa loading y cambia el texto.',
      'La acción principal va al final, a la derecha.',
    ],
    avoid: [
      '«Aceptar», «Sí» o «Enviar» sin decir qué.',
      'Rojo para algo que se puede deshacer.',
      'Un icono solo cuando la acción no sea evidente.',
    ],
    code: `<Button\n  variant="primary"\n  icon={CalendarClock}\n  loading={guardando}\n  onClick={programar}\n>\n  Programar\n</Button>`,
  },
  {
    id: 'menus',
    name: 'Menús',
    intro: 'Guardan las acciones secundarias de un elemento para no llenar la pantalla.',
    Demo: Menus,
    rules: [
      'De dos a siete acciones.',
      'Lo destructivo va al final y separado.',
      'Lo destructivo abre una confirmación.',
    ],
    avoid: ['Esconder la acción principal.', 'Menús dentro de menús.', 'Usarlo para elegir un valor: eso es un campo.'],
    code: `<Menu\n  label="Más acciones"\n  icon={Ellipsis}\n  items={[\n    { label: 'Editar',\n      icon: Pencil,\n      onSelect: editar },\n  ]}\n/>`,
  },
]
