import type { Visita } from '../../compartido/calendario'
import type { TallerDelPersonal } from '../../compartido/catalogo'
import { ESTADOS, type Estado } from '../../compartido/estados'
import { campo, leerFecha, type Celdas, type Fila } from '../../compartido/excel'
import { fechaCorta, MESES, partes, sumarMeses } from '../../compartido/fechas'
import { nombreCompleto } from '../../compartido/publico'
import type { Carga, FilaHistorial, VisitaAnterior } from './datos'

// ===== Estadísticas =====
export type Dato = [nombre: string, cantidad: number]
export type Grafica = { titulo: string; nota: string; datos: Dato[] }
export type Indicador = { titulo: string; valor: number; nota: string }
export type Periodo = { desde: string; hasta: string; exhibiciones: boolean } // meses 'AAAA-MM'
export type Estadisticas = ReturnType<typeof calcular>

const nombreMes = (mes: string) => { const p = partes(mes); return `${MESES[p.mes - 1]} ${p.anio}` }
export const mesesEntre = (desde: string, hasta: string) => {
  const meses: string[] = []
  for (let m = desde.slice(0, 7); m <= hasta.slice(0, 7); m = sumarMeses(m, 1)) meses.push(m)
  return meses.map((mes) => ({ mes, nombre: nombreMes(mes) }))
}
export function nombrePeriodo({ desde, hasta }: Periodo) {
  if (desde === hasta) return nombreMes(desde)
  const [a, b] = [partes(desde), partes(hasta)]
  return `${MESES[a.mes - 1]}${a.anio === b.anio ? '' : ` ${a.anio}`} a ${nombreMes(hasta).toLowerCase()}`
}

// Suma por grupo, de mayor a menor
function agrupar(visitas: Visita[], clave: (v: Visita) => string, cuanto: (v: Visita) => number = () => 1): Dato[] {
  const suma = new Map<string, number>()
  for (const v of visitas) suma.set(clave(v), (suma.get(clave(v)) ?? 0) + cuanto(v))
  return [...suma].sort((a, b) => b[1] - a[1])
}
const menores = (v: Visita) => v.ninas + v.ninos
const PERSONAS = ['ninas', 'ninos', 'docentes_m', 'docentes_h', 'docentes_mayores_m', 'docentes_mayores_h', 'familia_m', 'familia_h', 'familia_mayores_m', 'familia_mayores_h'] as const
const EN_ORDEN: Estado[] = ['por_atender', 'atendida', 'reagendada', 'cancelada', 'exhibicion']

// Cuenta visitas atendidas. Cada visita cuenta por separado, aunque sea la misma escuela.
export function calcular(agenda: Visita[], talleres: TallerDelPersonal[], periodo: Periodo) {
  const delPeriodo = agenda.filter((v) => v.fecha.slice(0, 7) >= periodo.desde && v.fecha.slice(0, 7) <= periodo.hasta)
  const atendidas = delPeriodo.filter((v) => v.estado === 'atendida' || (periodo.exhibiciones && v.estado === 'exhibicion' && v.ya_paso))
  const corto = (v: Visita) => talleres.find((t) => t.id === v.taller_id)?.corto ?? v.taller_id
  const t = Object.fromEntries(PERSONAS.map((p) => [p, atendidas.reduce((n, v) => n + v[p], 0)])) as Record<(typeof PERSONAS)[number], number>
  return {
    periodo: nombrePeriodo(periodo), visitas: atendidas.length, escuelas: new Set(atendidas.map((v) => v.cct)).size, personas: t,
    menores: t.ninas + t.ninos,
    docentes: t.docentes_m + t.docentes_h + t.docentes_mayores_m + t.docentes_mayores_h,
    familia: t.familia_m + t.familia_h + t.familia_mayores_m + t.familia_mayores_h,
    colonias: agrupar(atendidas, (v) => v.colonia), solicitudesPorColonia: agrupar(delPeriodo, (v) => v.colonia),
    talleres: agrupar(atendidas, corto), menoresPorTaller: agrupar(atendidas, corto, menores),
    menoresPorMes: mesesEntre(periodo.desde, periodo.hasta).map(({ mes, nombre }): Dato => [nombre, atendidas.filter((v) => v.fecha.startsWith(mes)).reduce((n, v) => n + menores(v), 0)]),
    niveles: agrupar(atendidas, (v) => v.nivel, menores), tipos: agrupar(atendidas, (v) => v.tipo_escuela), turnos: agrupar(atendidas, (v) => v.turno),
    estados: EN_ORDEN.map((e): Dato => [ESTADOS[e], delPeriodo.filter((v) => v.estado === e).length]).filter((d) => d[1] > 0),
  }
}

export const conComas = (n: number) => n.toLocaleString('es-MX')
export const tituloDe = (e: Estadisticas) => (e.menores ? `${conComas(e.menores)} niñas, niños y adolescentes atendidos` : 'Estadísticas')

export function indicadores(e: Estadisticas): Indicador[] {
  const p = e.personas, colonia = e.colonias[0], taller = e.talleres[0]
  return [
    { titulo: 'Niñas, niños y adolescentes', valor: e.menores, nota: `${conComas(p.ninas)} niñas · ${conComas(p.ninos)} niños · ${e.periodo}` },
    { titulo: 'Visitas atendidas', valor: e.visitas, nota: `${conComas(e.escuelas)} ${e.escuelas === 1 ? 'escuela' : 'escuelas distintas'}` },
    { titulo: 'Docentes', valor: e.docentes, nota: `${conComas(p.docentes_m + p.docentes_mayores_m)} mujeres · ${conComas(p.docentes_h + p.docentes_mayores_h)} hombres` },
    { titulo: 'Madres y padres', valor: e.familia, nota: `${conComas(p.familia_m + p.familia_mayores_m)} mujeres · ${conComas(p.familia_h + p.familia_mayores_h)} hombres` },
    { titulo: 'Colonias alcanzadas', valor: e.colonias.length, nota: colonia ? `Más visitada: ${colonia[0]}` : '' },
    { titulo: 'Visitas del taller más popular', valor: taller?.[1] ?? 0, nota: taller?.[0] ?? '' },
  ]
}

export function graficas(e: Estadisticas): Grafica[] {
  const p = e.personas
  return [
    { titulo: 'Colonias con más visitas atendidas', nota: `Número de visitas por colonia · ${e.periodo}`, datos: e.colonias },
    { titulo: 'Colonias con más solicitudes', nota: 'Todas las solicitudes del periodo, atendidas o no', datos: e.solicitudesPorColonia },
    { titulo: 'Talleres más populares', nota: 'Visitas atendidas por taller o actividad', datos: e.talleres },
    { titulo: 'Niñas, niños y adolescentes por taller', nota: 'Asistentes atendidos en cada taller', datos: e.menoresPorTaller },
    { titulo: 'Asistentes atendidos por mes', nota: 'Niñas, niños y adolescentes', datos: e.menoresPorMes },
    { titulo: 'Asistentes por grupo', nota: 'Suma de todas las visitas del periodo', datos: e.visitas ? [
      ['Niñas', p.ninas], ['Niños', p.ninos], ['Docentes mujeres 18 a 59', p.docentes_m], ['Docentes hombres 18 a 59', p.docentes_h], ['Docentes 60 a 100', p.docentes_mayores_m + p.docentes_mayores_h],
      ['Madres 18 a 59', p.familia_m], ['Padres 18 a 59', p.familia_h], ['Madres y padres 60 a 100', p.familia_mayores_m + p.familia_mayores_h]] : [] },
    { titulo: 'Nivel educativo', nota: 'Niñas, niños y adolescentes atendidos', datos: e.niveles },
    { titulo: 'Tipo de escuela', nota: 'Visitas atendidas', datos: e.tipos },
    { titulo: 'Turno', nota: 'Visitas atendidas', datos: e.turnos },
    { titulo: 'Estado de las solicitudes del periodo', nota: 'Incluye las que aún no se atienden', datos: e.estados },
  ]
}

export function hojasDeEstadisticas(e: Estadisticas): Record<string, Celdas[]> {
  const p = e.personas
  const hoja = (datos: Dato[], a: string, b: string) => datos.map(([x, n]) => ({ [a]: x, [b]: n }))
  return {
    Resumen: [{
      PERIODO: e.periodo, 'VISITAS ATENDIDAS': e.visitas, ESCUELAS: e.escuelas, 'NIÑAS': p.ninas, 'NIÑOS': p.ninos,
      'DOCENTES MUJERES (18-59)': p.docentes_m, 'DOCENTES HOMBRES (18-59)': p.docentes_h, 'DOCENTES MUJERES (60-100)': p.docentes_mayores_m, 'DOCENTES HOMBRES (60-100)': p.docentes_mayores_h,
      'MADRES (18-59)': p.familia_m, 'PADRES (18-59)': p.familia_h, 'MADRES (60-100)': p.familia_mayores_m, 'PADRES (60-100)': p.familia_mayores_h,
    }],
    Colonias: hoja(e.colonias, 'COLONIA', 'VISITAS ATENDIDAS'),
    'Solicitudes por colonia': hoja(e.solicitudesPorColonia, 'COLONIA', 'SOLICITUDES'),
    Talleres: e.talleres.map(([taller, visitas]) => ({ TALLER: taller, 'VISITAS ATENDIDAS': visitas, 'NIÑAS, NIÑOS Y ADOLESCENTES': e.menoresPorTaller.find((d) => d[0] === taller)?.[1] ?? 0 })),
    'Asistentes por mes': hoja(e.menoresPorMes, 'MES', 'NIÑAS, NIÑOS Y ADOLESCENTES'),
    Nivel: hoja(e.niveles, 'NIVEL', 'NIÑAS, NIÑOS Y ADOLESCENTES'),
    'Tipo de escuela': hoja(e.tipos, 'TIPO', 'VISITAS ATENDIDAS'),
    Turno: hoja(e.turnos, 'TURNO', 'VISITAS ATENDIDAS'),
    Estado: hoja(e.estados, 'ESTADO', 'SOLICITUDES'),
  }
}

// ===== Historial =====
// Igual que en la base de datos: del 29 de febrero se pasa al 28 si ese año no es bisiesto
export function repiteDesde(fecha: string) {
  const anio = partes(fecha).anio + 2, dia = fecha.slice(4)
  return `${anio}${dia === '-02-29' && anio % 4 ? '-02-28' : dia}`
}
export const cortoDe = (id: string, talleres: TallerDelPersonal[]) => talleres.find((t) => t.id === id)?.corto ?? id

export function filasParaCargar(filas: Fila[]): FilaHistorial[] | null {
  const texto = (c: Celdas, nombre: string) => String(campo(c, nombre) ?? '').trim()
  const lista = filas.map(({ celdas: c }) => ({
    cct: texto(c, 'CCT'), escuela: texto(c, 'ESCUELA'), nivel: texto(c, 'NIVEL'), turno: texto(c, 'TURNO'), taller: texto(c, 'TALLER'), fecha: leerFecha(campo(c, 'FECHA')),
  }))
  return lista.some((f) => f.cct && f.taller && f.fecha) ? lista : null
}

const MOTIVOS: Record<string, string> = {
  'CCT NO VALIDO': 'El CCT debe tener 10 caracteres, por ejemplo 14EPR0000X',
  'TALLER NO RECONOCIDO': 'El taller debe llevar su nombre corto (TEATRINO, BULLYING o PASI) o su nombre completo',
  'FECHA NO VALIDA': 'La fecha no se entiende; escríbela como DD/MM/AAAA',
  'FECHA FUTURA': 'La fecha todavía no llega',
  'TEXTO DEMASIADO LARGO': 'El nombre de la escuela, el nivel o el turno es demasiado largo',
}
const MAXIMO = 20
export function avisosDeCarga({ rechazadas }: Carga, filas: Fila[]) {
  const porMotivo = new Map<string, number[]>()
  for (const r of rechazadas) porMotivo.set(r.motivo, [...(porMotivo.get(r.motivo) ?? []), filas[r.fila - 1]?.numero ?? r.fila])
  return [...porMotivo].map(([motivo, n]) =>
    `${MOTIVOS[motivo] ?? motivo}. ${n.length === 1 ? 'Fila' : 'Filas'} ${n.slice(0, MAXIMO).join(', ')}${n.length > MAXIMO ? ` y ${n.length - MAXIMO} más` : ''}.`)
}
export const resumenDeCarga = ({ agregadas, repetidas, rechazadas }: Carga) => [
  `Registros agregados: ${conComas(agregadas)}.`, repetidas ? `Ya estaban: ${conComas(repetidas)}.` : '', rechazadas.length ? `Omitidos por corregir: ${conComas(rechazadas.length)}.` : '',
].filter(Boolean).join(' ')

// ===== Excel =====
export const filasDeHistorial = (historial: VisitaAnterior[], talleres: TallerDelPersonal[]): Celdas[] => historial.map((h) => {
  const t = talleres.find((x) => x.id === h.taller_id)
  return { CCT: h.cct, ESCUELA: h.escuela ?? '', NIVEL: h.nivel ?? '', TURNO: h.turno ?? '', TALLER: t ? nombreCompleto(t) : h.taller_id, FECHA: fechaCorta(h.fecha), 'PUEDE REPETIR DESDE': fechaCorta(repiteDesde(h.fecha)) }
})
export const filasDeTalleres = (talleres: TallerDelPersonal[]): Celdas[] => talleres.map((t) => ({
  NOMBRE: t.nombre, CORTO: t.corto, DURACION: t.duracion ? `${t.duracion} MINUTOS` : 'INDEFINIDA', DESCRIPCION: t.descripcion,
  ESTADO: t.activo ? 'HABILITADO' : 'DESHABILITADO', 'VISIBLE PARA': t.soloPersonal ? 'SOLO PERSONAL' : 'ESCUELAS Y PERSONAL',
}))
