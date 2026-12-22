// Las fechas se manejan como texto 'AAAA-MM-DD' y los meses como 'AAAA-MM': así no cambian con la zona horaria.
export const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const ZONA = 'America/Mexico_City'
const pad = (n: number) => String(n).padStart(2, '0')

export const partes = (fecha: string) => {
  const [anio = 0, mes = 1, dia = 1] = fecha.split('-').map(Number)
  return { anio, mes, dia }
}
const aDate = (fecha: string) => { const { anio, mes, dia } = partes(fecha); return new Date(anio, mes - 1, dia) }
const aTexto = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

// '2027-03-01' → '01/03/2027'
export const fechaCorta = (fecha: string) => (fecha ? fecha.split('-').reverse().join('/') : '')
// '2027-03-01' → 'lunes 1 de marzo de 2027'
export const fechaLarga = (fecha: string) => { const { anio, mes, dia } = partes(fecha); return `${nombreDelDia(fecha)} ${dia} de ${MESES[mes - 1]?.toLowerCase()} de ${anio}` }

// 0 es domingo y 6 es sábado
export const diaDeLaSemana = (fecha: string) => aDate(fecha).getDay()
export const nombreDelDia = (fecha: string) => DIAS[diaDeLaSemana(fecha)] ?? ''
export const esFinDeSemana = (fecha: string) => diaDeLaSemana(fecha) % 6 === 0

export const sumarDias = (fecha: string, n: number) => { const d = aDate(fecha); d.setDate(d.getDate() + n); return aTexto(d) }
export const sumarMeses = (mes: string, n: number) => { const p = partes(mes); return aTexto(new Date(p.anio, p.mes - 1 + n, 1)).slice(0, 7) }
export const diasDelMes = (mes: string) => {
  const { anio, mes: m } = partes(mes)
  return Array.from({ length: new Date(anio, m, 0).getDate() }, (_, i) => `${mes}-${pad(i + 1)}`)
}

// Día en Guadalajara de un momento guardado por la base de datos, como 'AAAA-MM-DD'
export const diaLocal = (momento: string) => new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }).format(new Date(momento))
export const hoy = () => diaLocal(new Date().toISOString())
// '2026-12-22T03:05:00Z' → '21/12/2026 21:05'
export const momentoCorto = (momento: string) =>
  `${fechaCorta(diaLocal(momento))} ${new Intl.DateTimeFormat('es-MX', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(momento))}`
