const zone = { timeZone: 'America/Santo_Domingo' } as const
const day = new Intl.DateTimeFormat('es-DO', { ...zone, day: 'numeric', month: 'short', year: 'numeric' })
const hour = new Intl.DateTimeFormat('es-DO', { ...zone, hour: 'numeric', minute: '2-digit' })
/** Con espacios fijos, para que «p. m.» no se parta en dos líneas. */
const time = { format: (moment: Date) => hour.format(moment).replace(/\s/g, '\u00a0') }

/** El día en República Dominicana: «hoy», «ayer» o la fecha. */
export function showDate(iso: string) {
  const moment = new Date(iso)
  const near = (offset: number) => day.format(moment) === day.format(Date.now() + offset * 86_400_000)
  return near(0) ? 'hoy' : near(-1) ? 'ayer' : near(1) ? 'mañana' : day.format(moment)
}

/** Fecha y hora en República Dominicana: «hoy, 3:40 p. m.». */
export const showMoment = (iso: string) => `${showDate(iso)}, ${time.format(new Date(iso))}`

const utc = { timeZone: 'UTC' } as const
const dayKey = new Intl.DateTimeFormat('en-CA', zone)
const clock = new Intl.DateTimeFormat('en-GB', { ...zone, hour: '2-digit', minute: '2-digit' })
const shortDay = new Intl.DateTimeFormat('es-DO', { ...utc, weekday: 'short', day: 'numeric', month: 'short' })
const longDay = new Intl.DateTimeFormat('es-DO', { ...utc, weekday: 'long', day: 'numeric', month: 'long' })
const fullDay = new Intl.DateTimeFormat('es-DO', { ...utc, day: 'numeric', month: 'short', year: 'numeric' })
const monthName = new Intl.DateTimeFormat('es-DO', { ...utc, month: 'long', year: 'numeric' })

const atMidnight = (day: string) => new Date(`${day}T00:00:00Z`)

/* Un día es un texto AAAA-MM-DD y una hora, HH:MM. Los dos son de República Dominicana. */
export const dayOf = (iso: string) => dayKey.format(new Date(iso))
export const timeOf = (iso: string) => clock.format(new Date(iso))
/** El país no cambia la hora: siempre está a cuatro horas de UTC. */
export const momentAt = (day: string, time: string) => new Date(`${day}T${time.slice(0, 5)}:00-04:00`).toISOString()

export const addDays = (day: string, count: number) => {
  const date = atMidnight(day)
  date.setUTCDate(date.getUTCDate() + count)
  return date.toISOString().slice(0, 10)
}
/** De 0, domingo, a 6, sábado. */
export const weekdayOf = (day: string) => atMidnight(day).getUTCDay()

export const showDay = (day: string) => shortDay.format(atMidnight(day))
export const showLongDay = (day: string) => longDay.format(atMidnight(day))
export const showFullDay = (day: string) => fullDay.format(atMidnight(day))
export const showMonth = (day: string) => {
  const name = monthName.format(atMidnight(day))
  return name.charAt(0).toUpperCase() + name.slice(1)
}
export const showTime = (iso: string) => time.format(new Date(iso))
/** «9:00 a. m.» a partir de «09:00». */
export const showClock = (at: string) => showTime(momentAt('2000-01-01', at))
/** Termina en punto, así que no se le añade otro: «mié, 6 ene, 12:30 p. m.»: para lo que sale en las próximas semanas. */
export const showSlot = (iso: string) => `${showDay(dayOf(iso))}, ${showTime(iso)}`

/** Para lo que acaba de pasar: «hace 5 min». */
export function showAgo(iso: string) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60_000)
  if (minutes < 1) return 'ahora mismo'
  if (minutes < 60) return `hace ${minutes} min`
  if (minutes < 720) return `hace ${Math.round(minutes / 60)} h`
  return showMoment(iso)
}
