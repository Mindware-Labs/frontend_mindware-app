const zone = { timeZone: 'America/Santo_Domingo' } as const
const day = new Intl.DateTimeFormat('es-DO', { ...zone, day: 'numeric', month: 'short', year: 'numeric' })
const time = new Intl.DateTimeFormat('es-DO', { ...zone, hour: 'numeric', minute: '2-digit' })

/** Fecha y hora en República Dominicana: «hoy, 3:40 p. m.». */
export function showMoment(iso: string) {
  const moment = new Date(iso)
  const near = (offset: number) => day.format(moment) === day.format(Date.now() + offset * 86_400_000)
  const name = near(0) ? 'hoy' : near(-1) ? 'ayer' : near(1) ? 'mañana' : day.format(moment)
  return `${name}, ${time.format(moment)}`
}
