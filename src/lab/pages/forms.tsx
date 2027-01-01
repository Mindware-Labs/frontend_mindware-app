import { CalendarDays, Clock, CircleDashed, Film, Image, Images, KeyRound, List, Send } from 'lucide-react'
import { useState } from 'react'
import {
  Checkbox,
  ChoiceCards,
  CodeField,
  DateField,
  PasswordField,
  PasswordStrength,
  Segmented,
  SuccessSeal,
  SelectField,
  Switch,
  TextArea,
  TextField,
  TimeField,
  today,
  type SelectOption,
} from '../../ui'
import type { LabPage } from '../page'
import { Row, Specimen, Stack } from '../Specimen'

type Format = 'imagen' | 'carrusel' | 'reel' | 'historia'

const formats: SelectOption<Format>[] = [
  { value: 'imagen', label: 'Imagen', icon: Image },
  { value: 'carrusel', label: 'Carrusel', icon: Images },
  { value: 'reel', label: 'Reel', icon: Film },
  { value: 'historia', label: 'Historia', icon: CircleDashed },
]

const months = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
].map((label) => ({ value: label.toLowerCase(), label }))

function Selects() {
  const [format, setFormat] = useState<Format | ''>('carrusel')
  const [month, setMonth] = useState('')
  const [campaign, setCampaign] = useState('')
  const [touched, setTouched] = useState(false)
  return (
    <>
      <Specimen title="Con iconos" note="Ábrelo y ciérralo para ver la animación.">
        <SelectField label="Formato" options={formats} value={format} onChange={setFormat} />
      </Specimen>
      <Specimen title="Lista larga" note="Con el campo abierto, teclea «sep» para saltar a septiembre.">
        <SelectField label="Mes" placeholder="Elige un mes" options={months} value={month} onChange={setMonth} />
      </Specimen>
      <Specimen title="Con error y sin disponibilidad" note="Sal del primero sin elegir para ver el error.">
        <Stack>
          <SelectField
            label="Campaña"
            placeholder="Elige una campaña"
            options={[
              { value: 'presentacion', label: 'Presentación de enero' },
              { value: 'procesos', label: 'Procesos que viven en Excel' },
            ]}
            value={campaign}
            onChange={setCampaign}
            onBlur={() => setTouched(true)}
            error={touched && !campaign ? 'Elige la campaña a la que pertenece la publicación.' : undefined}
          />
          <SelectField
            label="Cuenta"
            hint="Solo hay una cuenta conectada."
            options={[{ value: 'mindware', label: '@labsmindware' }]}
            value="mindware"
            onChange={() => {}}
            disabled
          />
        </Stack>
      </Specimen>
    </>
  )
}

function Dates() {
  const [date, setDate] = useState('')
  const [time, setTime] = useState('12:30')
  const [end, setEnd] = useState('')
  const [touched, setTouched] = useState(false)
  return (
    <>
      <Specimen title="Fecha" note="Los días pasados no se pueden elegir. El punto marca hoy.">
        <DateField
          label="Fecha de publicación"
          min={today()}
          value={date}
          onChange={setDate}
          onBlur={() => setTouched(true)}
          error={touched && !date ? 'Elige el día en que se publica.' : undefined}
        />
      </Specimen>
      <Specimen title="Hora" note="Con el campo enfocado, teclea «630» para poner las 6:30.">
        <TimeField label="Hora de publicación" hint="Hora de República Dominicana." value={time} onChange={setTime} />
      </Specimen>
      <Specimen title="Opcional y sin disponibilidad" note="Si es opcional, se puede quitar lo elegido.">
        <Stack>
          <DateField
            label="Fin de la campaña"
            optional
            placeholder="Sin fecha de fin"
            min={date || today()}
            value={end}
            onChange={setEnd}
          />
          <TimeField label="Hora de cierre" value="18:00" onChange={() => {}} disabled />
        </Stack>
      </Specimen>
    </>
  )
}

function Fields() {
  const [format, setFormat] = useState<Format | ''>('carrusel')
  const [name, setName] = useState('')
  const [text, setText] = useState(
    'Si hay varias versiones del archivo y solo una persona lo entiende, ya dependes de un sistema. ¿Te suena? Escríbenos.',
  )
  const [touched, setTouched] = useState(false)
  return (
    <>
      <Specimen title="Campos" note="Deja vacío el nombre y sal del campo para ver el error.">
        <Stack>
          <TextField
            label="Nombre de la campaña"
            placeholder="Presentación de enero"
            value={name}
            onChange={(event) => setName(event.target.value)}
            onBlur={() => setTouched(true)}
            error={touched && !name.trim() ? 'Escribe un nombre para encontrar la campaña después.' : undefined}
          />
          <SelectField
            label="Formato"
            hint="El carrusel admite hasta 20 elementos."
            options={formats}
            value={format}
            onChange={setFormat}
          />
          <TextArea
            label="Texto de la publicación"
            limit={2200}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <TextField label="Texto alternativo" optional hint="Describe la imagen a quien no puede verla." />
          <TextField label="Cuenta" value="@labsmindware" disabled readOnly />
        </Stack>
      </Specimen>
    </>
  )
}

function Choices() {
  const [view, setView] = useState<'mes' | 'lista'>('mes')
  const [when, setWhen] = useState<'programar' | 'ahora'>('programar')
  const [kind, setKind] = useState<Format>('imagen')
  const [notify, setNotify] = useState(true)
  const [checks, setChecks] = useState([true, false, false])
  const count = checks.filter(Boolean).length
  return (
    <>
      <Specimen title="Tarjetas de opción" note="Cuando cada opción necesita una explicación.">
        <ChoiceCards
          label="¿Cuándo se publica?"
          value={when}
          onChange={setWhen}
          options={[
            { value: 'programar', label: 'En una fecha', detail: 'Sale sola a la hora que elijas.', icon: Clock },
            { value: 'ahora', label: 'Ahora', detail: 'Se publica en cuanto confirmes.', icon: Send },
          ]}
        />
      </Specimen>
      <Specimen title="Opciones en fila" note="Con `tiles`, para elegir un tipo. El color es el de cada formato.">
        <ChoiceCards
          tiles
          label="¿Qué vas a publicar?"
          value={kind}
          onChange={setKind}
          options={[
            { value: 'imagen', label: 'Imagen', detail: 'Una sola imagen.', icon: Image, kind: 'imagen' },
            { value: 'carrusel', label: 'Carrusel', detail: 'De 2 a 20 piezas.', icon: Images, kind: 'carrusel' },
            { value: 'reel', label: 'Reel', detail: 'Un video vertical.', icon: Film, kind: 'reel' },
            { value: 'historia', label: 'Historia', detail: 'Se ve 24 horas.', icon: CircleDashed, kind: 'historia' },
          ]}
        />
      </Specimen>
      <Specimen title="Selector de vista" note="El cambio se ve al momento.">
        <Segmented
          label="Vista"
          value={view}
          onChange={setView}
          options={[
            { value: 'mes', label: 'Calendario', icon: CalendarDays },
            { value: 'lista', label: 'Lista', icon: List },
          ]}
        />
      </Specimen>
      <Specimen title="Casillas" note="Para elegir varias cosas antes de actuar.">
        <Stack>
          <Checkbox
            label="Todas las piezas"
            checked={count === 3}
            indeterminate={count > 0 && count < 3}
            onChange={(all) => setChecks([all, all, all])}
          />
          <Row>
            {['Portada', 'Carrusel', 'Reel'].map((label, index) => (
              <Checkbox
                key={label}
                label={label}
                checked={checks[index]!}
                onChange={(on) => setChecks(checks.map((value, i) => (i === index ? on : value)))}
              />
            ))}
          </Row>
        </Stack>
      </Specimen>
      <Specimen title="Interruptor" note="Se aplica al momento, sin guardar.">
        <Switch
          label="Avisarme si una publicación falla"
          detail="Llega al correo de Mindware."
          checked={notify}
          onChange={setNotify}
        />
      </Specimen>
    </>
  )
}

function Access() {
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  return (
    <>
      <Specimen title="Contraseña" note="El ojo la muestra y la oculta.">
        <Stack>
          <PasswordField
            label="Contraseña nueva"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <PasswordStrength value={password} />
          <PasswordField
            label="Tu contraseña actual"
            autoComplete="current-password"
            defaultValue="ejemplo"
            error="La contraseña no es correcta."
          />
        </Stack>
      </Specimen>
      <Specimen title="Tarea terminada" note="Cuando la pantalla entera es la confirmación.">
        <SuccessSeal icon={KeyRound} />
      </Specimen>
      <Specimen title="Código de seis cifras" note="Prueba a pegar «123 456».">
        <CodeField label="Código" value={code} onChange={setCode} />
      </Specimen>
    </>
  )
}

export const forms: LabPage[] = [
  {
    id: 'campos',
    name: 'Campos',
    intro: 'Cada campo dice qué espera y, si algo falla, cómo arreglarlo.',
    Demo: Fields,
    rules: [
      'La etiqueta siempre está visible, encima del campo.',
      'El error aparece al salir del campo, no al escribir.',
      'El error explica cómo corregirlo.',
      'En formularios largos, marca los opcionales; en la entrada, los obligatorios.',
    ],
    avoid: ['El ejemplo gris en lugar de la etiqueta.', '«Campo inválido».', 'Borrar lo escrito cuando hay un error.'],
    code: `<TextField\n  label="Nombre de la campaña"\n  value={nombre}\n  onChange={cambiar}\n  error={error}\n/>`,
  },
  {
    id: 'desplegables',
    name: 'Desplegables',
    intro: 'La lista sale del propio campo y se recoge en él al elegir.',
    Demo: Selects,
    rules: [
      'De cinco opciones en adelante, o menos si el espacio es corto.',
      'El texto inicial dice qué elegir: «Elige un mes».',
      'Ordena por uso o por un orden conocido, como los meses.',
      'Con teclado: flechas, Inicio, Fin, Intro y Escape, o teclea el nombre.',
    ],
    avoid: [
      'El desplegable del navegador.',
      'Usarlo para acciones: eso es un menú.',
      'Iconos solo en algunas opciones.',
    ],
    code: `<SelectField\n  label="Formato"\n  value={formato}\n  onChange={setFormato}\n  options={[\n    { value: 'imagen',\n      label: 'Imagen',\n      icon: Image },\n    { value: 'reel',\n      label: 'Reel',\n      icon: Film },\n  ]}\n/>`,
  },
  {
    id: 'fechas',
    name: 'Fecha y hora',
    intro: 'El calendario y el reloj se abren desde el campo, como los desplegables.',
    Demo: Dates,
    rules: [
      'Limita con min y max lo que no se puede elegir.',
      'Di la zona horaria cerca de la hora.',
      'Fecha: flechas para el día y RePág o AvPág para el mes.',
      'Hora: flechas para mover y cambiar de columna, o teclea «630» y «p».',
    ],
    avoid: [
      'El calendario o el reloj del navegador.',
      'Pedir la fecha escrita a mano.',
      'La hora en formato de 24 horas.',
    ],
    code: `<DateField\n  label="Fecha"\n  min={today()}\n  value={fecha}\n  onChange={setFecha}\n/>\n<TimeField\n  label="Hora"\n  value={hora}\n  onChange={setHora}\n/>`,
  },
  {
    id: 'acceso',
    name: 'Contraseña y código',
    intro: 'Campos de la entrada y de las acciones que piden confirmar quién eres.',
    Demo: Access,
    rules: [
      'Los requisitos se ven antes de escribir y se marcan al cumplirse.',
      'La contraseña nueva se escribe dos veces; la actual, una.',
      'autoComplete distingue la contraseña actual de una nueva.',
      'El código admite pegarlo con espacios.',
    ],
    avoid: ['Una casilla por cifra: impide pegar bien.'],
    code: `<PasswordField\n  label="Contraseña"\n  autoComplete="current-password"\n  value={clave}\n  onChange={cambiar}\n/>\n<CodeField\n  label="Código"\n  value={codigo}\n  onChange={setCodigo}\n/>`,
  },
  {
    id: 'seleccion',
    name: 'Selección',
    intro: 'La forma de elegir depende de cuántas opciones hay y de cuándo se aplican.',
    Demo: Choices,
    rules: [
      'Una opción con explicación: tarjetas.',
      'Una opción que cambia la vista: selector.',
      'Una opción entre muchas: campo desplegable.',
      'Varias a la vez: casillas.',
      'Encender algo al momento: interruptor.',
    ],
    avoid: ['Interruptores en formularios que se guardan.', 'Más de cuatro opciones en el selector.'],
    code: `<Segmented\n  label="Vista"\n  value={vista}\n  onChange={setVista}\n  options={[\n    { value: 'mes',\n      label: 'Calendario' },\n    { value: 'lista',\n      label: 'Lista' },\n  ]}\n/>`,
  },
]
