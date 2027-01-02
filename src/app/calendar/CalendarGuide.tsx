import { CalendarClock, CircleAlert, Download, FilePenLine, FileSpreadsheet, ListOrdered, RefreshCw } from 'lucide-react'
import { Badge, ButtonLink, Details, Panel, Table } from '../../ui'
import css from './Calendar.module.css'

/* Dice lo mismo que comprueba el servidor en `backend/src/calendar_sheet.rs` y `routes/calendars.rs`. Si allí cambia una regla, cambia aquí. */

export const TEMPLATE = '/plantilla-cargar-calendario.xlsx'

type Need = 'si' | 'recomendada' | 'no'
export type Field = { name: string; need: Need; what: string; example: string }

const needs = {
  si: { label: 'Obligatoria', tone: 'accent' },
  recomendada: { label: 'Recomendada', tone: 'warn' },
  no: { label: 'Opcional', tone: 'neutral' },
} as const

const steps = [
  ['Descarga la plantilla', 'Ya trae las hojas y los títulos de las columnas.'],
  ['Llena la hoja «Calendario»', 'Una fila por cada publicación o historia.'],
  ['Añade láminas y feriados, si los hay', 'Van en sus propias hojas. Las dos son opcionales.'],
  ['Guarda el archivo y súbelo', 'Suéltalo en la pestaña «Cargar».'],
  ['Revisa y confirma', 'Verás qué es nuevo, qué cambia y qué tiene errores. Nada se guarda hasta que confirmas.'],
] as const

const main: Field[] = [
  { name: 'Código', need: 'si', what: 'Uno distinto por fila, de hasta 40 caracteres. No lo cambies después: con él se reconoce la fila.', example: 'P1' },
  { name: 'Fecha', need: 'si', what: 'El día en que sale. También puede llevar la hora: 06/01/2027 12:30 PM.', example: '06/01/2027' },
  { name: 'Hora', need: 'no', what: 'Hora de República Dominicana. Si la dejas vacía y la fecha no la trae, queda sin hora.', example: '12:30 PM' },
  { name: 'Formato', need: 'si', what: 'Uno de estos cuatro: Imagen, Carrusel, Reel o Historia.', example: 'Carrusel' },
  { name: 'Título', need: 'si', what: 'El nombre con el que la verás en el calendario. Hasta 120 caracteres.', example: '5 preguntas antes de cotizar tu app' },
  {
    name: 'Concepto',
    need: 'recomendada',
    what: 'La idea: qué se cuenta y qué se ve. Hasta 2,000 caracteres. La celda puede ir vacía, pero la columna tiene que estar.',
    example: 'Una pregunta grande por lámina y un solo dibujo.',
  },
  {
    name: 'Caption',
    need: 'recomendada',
    what: 'El texto que se publica, con sus hashtags. Hasta 2,200 caracteres. Una historia no lleva. Si falta, lo escribes después en la publicación.',
    example: '5 preguntas antes de cotizar tu app. #software',
  },
]

const extra: Field[] = [
  { name: 'Pilar', need: 'no', what: 'Tema o intención.', example: 'Problema' },
  { name: 'Situación de compra', need: 'no', what: 'Qué le pasa a quien la lee.', example: 'Los pedidos se pierden en WhatsApp' },
  { name: 'Llamada a la acción', need: 'no', what: 'Qué se pide al final.', example: 'Guárdalo para tu próxima reunión.' },
  { name: 'Red', need: 'no', what: 'Dónde se publica.', example: 'Instagram y LinkedIn' },
  { name: 'Duración o láminas', need: 'no', what: 'Segundos del reel o cantidad de láminas.', example: '7 láminas' },
  { name: 'Interacción', need: 'no', what: 'Encuesta, pregunta o enlace de una historia. Si la lleva, la publica una persona; si no, sale sola.', example: 'Encuesta: Una sola / Perdí la cuenta' },
  { name: 'Acompaña a', need: 'no', what: 'Código de la publicación a la que apoya.', example: 'P1' },
  { name: 'Texto en pantalla', need: 'no', what: 'Lo que va escrito en la imagen. Separa las líneas con una barra.', example: 'Título / Remate' },
  { name: 'Composición', need: 'no', what: 'Cómo se ordena la pieza.', example: 'Título arriba, dibujo al centro.' },
  { name: 'Colores', need: 'no', what: 'Qué colores lleva.', example: 'Fondo blanco y título morado.' },
  { name: 'Notas', need: 'no', what: 'Cualquier aviso para el equipo.', example: 'Pieza ligera, por el feriado.' },
]

const scenes: Field[] = [
  { name: 'Código', need: 'si', what: 'El mismo código de su publicación en la hoja «Calendario». Se repite en cada lámina.', example: 'P2' },
  { name: 'Orden', need: 'no', what: 'Un número: 1, 2, 3. Sin él, vale el orden de las filas.', example: '1' },
  { name: 'Momento', need: 'no', what: 'En un reel, los segundos de la escena.', example: '0 a 3 s' },
  { name: 'Texto en pantalla', need: 'no', what: 'Lo que se lee en la lámina o escena.', example: 'Antes de pedir precio.' },
  { name: 'Qué se ve', need: 'no', what: 'El dibujo, la foto o la acción.', example: 'Hoja, tabla y teléfono en fila.' },
]

const holidays: Field[] = [
  { name: 'Fecha', need: 'si', what: 'El día. No repitas fechas.', example: '04/01/2027' },
  { name: 'Nombre', need: 'si', what: 'Lo que se verá junto al número del día. Hasta 80 caracteres.', example: 'Feriado, Reyes' },
]

export function Fields({ title, note, caption, rows }: { title: string; note: string; caption: string; rows: Field[] }) {
  return (
    <section className={css.fields}>
      <h3>{title}</h3>
      <p>{note}</p>
      <Table
        caption={caption}
        rows={rows}
        getId={({ name }) => name}
        rowLabel={({ name }) => name}
        columns={[
          { id: 'name', header: 'Columna', cell: ({ name }) => <strong>{name}</strong> },
          { id: 'need', header: 'Uso', cell: ({ need }) => <Badge tone={needs[need].tone}>{needs[need].label}</Badge> },
          { id: 'what', header: 'Qué poner', cell: ({ what }) => <span className={css.wrap}>{what}</span> },
          { id: 'example', header: 'Ejemplo', cell: ({ example }) => <span className={css.wrap}>{example}</span> },
        ]}
        empty={null}
      />
    </section>
  )
}

/** Cómo tiene que ser el Excel de un calendario, de principio a fin. */
export function CalendarGuide() {
  return (
    <div className={css.form}>
      <Panel icon={ListOrdered} title="Paso a paso">
        <ol className={css.scenes}>
          {steps.map(([title, text], index) => (
            <li key={title}>
              <span>
                <b>{index + 1}</b>
              </span>
              <div className={css.step}>
                <div>
                  <strong>{title}</strong>
                  <p>{text}</p>
                </div>
                {index === 0 && (
                  <ButtonLink to={TEMPLATE} external size="sm" variant="primary" icon={Download}>
                    Descargar plantilla
                  </ButtonLink>
                )}
              </div>
            </li>
          ))}
        </ol>
      </Panel>
      <Panel icon={FileSpreadsheet} title="El archivo">
        <Details
          strong
          items={[
            { label: 'Tipo', value: 'Excel .xlsx, de hasta 5 MB. No sirven .xls, .csv ni PDF.' },
            { label: 'Hojas', value: '«Calendario» es obligatoria. «Láminas» y «Feriados» son opcionales. Las demás no se leen.' },
            { label: 'Títulos', value: 'Deja los nombres de las columnas como en la plantilla. Su orden, las mayúsculas y las tildes no importan.' },
            { label: 'Cantidad', value: 'Hasta 300 filas en «Calendario».' },
            { label: 'Periodo', value: 'Un mes o varios, sin pasar de un año entre la primera y la última fecha.' },
          ]}
        />
      </Panel>
      <Fields
        title="Hoja «Calendario»"
        note="Una fila por publicación o historia. Estas son las columnas principales."
        caption="Columnas principales de la hoja Calendario"
        rows={main}
      />
      <Fields
        title="Más columnas de «Calendario»"
        note="Salen en «Detalles» al abrir la publicación. Puedes quitar las que no uses o añadir otras, como «Responsable»: se guardan con su título. Cada celda admite hasta 2,000 caracteres."
        caption="Columnas opcionales de la hoja Calendario"
        rows={extra}
      />
      <Fields
        title="Hoja «Láminas»"
        note="Una fila por cada lámina de un carrusel o escena de un reel. Cada celda admite hasta 2,000 caracteres."
        caption="Columnas de la hoja Láminas"
        rows={scenes}
      />
      <Fields
        title="Hoja «Feriados»"
        note="Los días que quieres ver con nombre en el calendario."
        caption="Columnas de la hoja Feriados"
        rows={holidays}
      />
      <Panel icon={CalendarClock} title="Fechas y horas">
        <Details
          strong
          items={[
            { label: 'Fechas que valen', value: '06/01/2027, 06-01-2027 o 2027-01-06. Primero va el día y después el mes.' },
            { label: 'Fechas que no', value: '«6 de enero», «lunes» o una fecha sin año.' },
            { label: 'Horas que valen', value: '12:30 PM, 9 am o 14:00. Van en la columna «Hora» o junto a la fecha, como 06/01/2027 12:30 PM.' },
            { label: 'A la misma hora', value: 'Si dos publicaciones coinciden en día y hora, te avisamos antes de guardar. Las historias no cuentan.' },
            { label: 'Horas que no', value: 'Un «9» solo, porque no dice si es de la mañana o de la noche.' },
          ]}
        />
      </Panel>
      <Panel icon={RefreshCw} title="Si lo subes otra vez">
        <Details
          strong
          items={[
            { label: 'Mismas fechas', value: 'Si coinciden con las de un calendario cargado, se actualiza ese. No se crea otro.' },
            { label: 'Mismo código', value: 'La fila se actualiza. Con un código nuevo, se añade.' },
            { label: 'Filas que faltan', value: 'Se quedan como están, salvo que marques «Quitar también las que ya no vienen».' },
            { label: 'Columnas que faltan', value: 'Se conserva lo que había en ellas. En las columnas que sí vienen, una celda vacía lo borra.' },
            { label: 'Ya creadas', value: 'Si una fila ya tiene su publicación, cambia lo planeado, pero la publicación no se toca.' },
          ]}
        />
      </Panel>
      <Panel icon={FilePenLine} title="Si solo quieres cambiar algo">
        <Details
          strong
          items={[
            { label: 'Dónde', value: 'En «Cargados», pulsa «Editar con Excel» en el calendario.' },
            { label: 'El Excel', value: 'La columna «Código» y las que cambian. Por ejemplo, solo «Código» y «Caption». Las celdas vacías no borran nada.' },
            { label: 'Ya creadas', value: 'Los cambios llegan también a sus publicaciones, menos a las que ya salieron.' },
            { label: 'Si choca', value: 'Cuando una publicación se cambió en la app o está aprobada, ves las dos versiones y eliges. Si no eliges, se queda como está.' },
          ]}
        />
      </Panel>
      <Panel icon={CircleAlert} title="Si hay errores">
        <Details
          strong
          items={[
            { label: 'En una fila', value: 'Esa fila no se carga y se dice por qué. Las demás sí se pueden cargar.' },
            {
              label: 'En todo el archivo',
              value: 'No se carga nada si falta la hoja «Calendario», falta una de sus columnas principales (la única que puede faltar es «Hora») o ninguna fila es válida.',
            },
            { label: 'Varios calendarios', value: 'Si el Excel toca más de un calendario ya cargado, divídelo y sube uno cada vez.' },
            { label: 'Láminas sueltas', value: 'Las que llevan un código que no está en «Calendario» no se cargan. Te avisamos de cuáles son.' },
          ]}
        />
      </Panel>
    </div>
  )
}
