// Sesiones de una solicitud: una fecha distinta para cada 100 asistentes.
export type Sesion = { fecha: string; hora: string }

const MAXIMO = 100
export const cuantasSesiones = (asistentes: number) => Math.max(1, Math.ceil(asistentes / MAXIMO))
// Igual que en la base de datos: las primeras sesiones llevan uno más si no es exacto
export const repartir = (total: number, n: number) => Array.from({ length: n }, (_, i) => Math.floor(total / n) + (i < total % n ? 1 : 0))

export const alternarFecha = (sesiones: Sesion[], fecha: string) =>
  (sesiones.some((s) => s.fecha === fecha) ? sesiones.filter((s) => s.fecha !== fecha) : [...sesiones, { fecha, hora: '' }])
    .sort((x, y) => x.fecha.localeCompare(y.fecha))
export const ponerHora = (sesiones: Sesion[], fecha: string, hora: string) => sesiones.map((s) => (s.fecha === fecha ? { ...s, hora } : s))

export function revisarSesiones(sesiones: Sesion[], n: number, libres: string[]) {
  if (sesiones.length !== n) return [n > 1 ? `Elige ${n} fechas, una por sesión.` : 'Elige una fecha.']
  if (sesiones.some((x) => !libres.includes(x.fecha))) return ['Una de las fechas elegidas ya no está disponible. Quítala y elige otra.']
  if (sesiones.some((x) => !x.hora)) return ['Elige la hora de inicio de cada sesión.']
  return []
}
