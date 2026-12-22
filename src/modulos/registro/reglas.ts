import { fechaLarga } from '../../compartido/fechas'
import { nombreCompleto, rangoDeHoras, type Taller, type Turno } from '../../compartido/publico'

const TEXTOS = {
  cct: '', nivel: '', tipo_escuela: '', numero_escuela: '', escuela: '', turno: '' as Turno | '', calle_numero: '', cruces: '', colonia: '',
  municipio: '', director: '', telefono: '', taller_id: '',
}
// Como se escriben en el formulario; se convierten en número al revisar y al enviar
const CANTIDADES = {
  grupos_1: '0', grupos_2: '0', grupos_3: '0', ninas: '0', ninos: '0', docentes_m: '0', docentes_h: '0', docentes_mayores_m: '0', docentes_mayores_h: '0',
  familia_m: '0', familia_h: '0', familia_mayores_m: '0', familia_mayores_h: '0',
}
export type CampoTextoId = keyof typeof TEXTOS
export type Cantidad = keyof typeof CANTIDADES
export type Sesion = { fecha: string; hora: string }
export type Borrador = Record<Exclude<CampoTextoId, 'turno'>, string> & Record<Cantidad, string> & {
  turno: Turno | ''; whatsapp: boolean; hayFamilia: boolean; aviso: boolean; sesiones: Sesion[]
}
export const VACIO: Borrador = { ...TEXTOS, ...CANTIDADES, whatsapp: false, hayFamilia: false, aviso: false, sesiones: [] }

const MAXIMO = 100
export const numero = (texto: string) => Math.max(0, Number.parseInt(texto, 10) || 0)
export const sumar = (b: Borrador, ...campos: Cantidad[]) => campos.reduce((n, c) => n + numero(b[c]), 0)
export const asistentes = (b: Borrador) => sumar(b, 'ninas', 'ninos')
export const sesionesNecesarias = (b: Borrador) => Math.max(1, Math.ceil(asistentes(b) / MAXIMO))
// Igual que en la base de datos: las primeras sesiones llevan uno más si no es exacto
export const repartir = (total: number, n: number) => Array.from({ length: n }, (_, i) => Math.floor(total / n) + (i < total % n ? 1 : 0))
export const pideNumero = (b: Borrador) => b.nivel === 'CDC' || b.tipo_escuela === 'URBANA'
export const TIPOS: Record<string, string[]> = { PRIMARIA: ['URBANA', 'FEDERAL', 'COLEGIO'], PREESCOLAR: ['OFICIAL', 'COLEGIO'] }

export type Accion =
  | { tipo: 'cambiar'; datos: Partial<Borrador> }
  | { tipo: 'fecha'; fecha: string } // la agrega o la quita
  | { tipo: 'hora'; fecha: string; hora: string }
  | { tipo: 'disponibles'; fechas: string[] } // quita las que ya se ocuparon

export function reducir(b: Borrador, a: Accion): Borrador {
  if (a.tipo === 'fecha') {
    const quitar = b.sesiones.some((s) => s.fecha === a.fecha)
    const sesiones = quitar ? b.sesiones.filter((s) => s.fecha !== a.fecha) : [...b.sesiones, { fecha: a.fecha, hora: '' }]
    return { ...b, sesiones: sesiones.sort((x, y) => x.fecha.localeCompare(y.fecha)) }
  }
  if (a.tipo === 'hora') return { ...b, sesiones: b.sesiones.map((s) => (s.fecha === a.fecha ? { ...s, hora: a.hora } : s)) }
  if (a.tipo === 'disponibles') return { ...b, sesiones: b.sesiones.filter((s) => a.fechas.includes(s.fecha)) }
  const n = { ...b, ...a.datos }
  if (n.nivel !== b.nivel) { n.tipo_escuela = n.nivel === 'CDC' ? 'CDC' : ''; n.numero_escuela = '' }
  // Cada turno tiene otros días; y con menos asistentes se necesitan menos fechas
  if (n.turno !== b.turno) n.sesiones = []
  n.sesiones = n.sesiones.slice(0, sesionesNecesarias(n))
  return n
}

export const CCT = /^[0-9]{2}[A-Z]{3}[0-9]{4}[A-Z]$/

export function revisarPlantel(b: Borrador) {
  const e: string[] = []
  if (!CCT.test(b.cct)) e.push('El CCT debe tener 10 caracteres, por ejemplo 14EPR0000X.')
  if (!b.nivel) e.push('Elige el nivel educativo.')
  else if (!b.tipo_escuela) e.push('Elige el tipo de escuela.')
  if (pideNumero(b) && !b.numero_escuela) e.push(b.nivel === 'CDC' ? 'Escribe el número de CDC.' : 'Escribe el número de escuela urbana.')
  if (!b.escuela.trim()) e.push('Escribe el nombre de la escuela.')
  if (!b.turno) e.push('Elige el turno.')
  if (!b.calle_numero.trim()) e.push('Escribe calle y número.')
  if (!b.cruces.trim()) e.push('Escribe los cruces.')
  if (!b.colonia.trim()) e.push('Escribe la colonia.')
  if (!b.municipio) e.push('Elige el municipio.')
  else if (b.municipio !== 'GUADALAJARA') e.push('Por ahora solo atendemos planteles ubicados en el municipio de Guadalajara.')
  if (!b.director.trim()) e.push('Escribe el nombre del director o directora.')
  if (!/^[0-9]{10}$/.test(b.telefono)) e.push('El teléfono debe tener 10 dígitos.')
  if (!b.whatsapp) e.push('Confirma que el número tiene WhatsApp.')
  return e
}

export function revisarAsistentes(b: Borrador) {
  const e: string[] = []
  if ((Object.keys(CANTIDADES) as Cantidad[]).some((c) => numero(b[c]) > 9999)) e.push('Las cantidades deben ser números enteros de 0 a 9999.')
  if (!sumar(b, 'grupos_1', 'grupos_2', 'grupos_3')) e.push('Indica cuántos grupos recibirán el taller.')
  if (!asistentes(b)) e.push('Indica cuántas niñas, niños y adolescentes asistirán.')
  if (!sumar(b, 'docentes_m', 'docentes_h', 'docentes_mayores_m', 'docentes_mayores_h')) e.push('Indica cuántos docentes estarán presentes.')
  if (b.hayFamilia && !sumar(b, 'familia_m', 'familia_h', 'familia_mayores_m', 'familia_mayores_h')) e.push('Indica cuántas madres y padres asistirán, o desmarca la casilla.')
  return e
}

// Regla de dos años. ultima: última visita del mismo taller; desde: día en que se cumple el plazo.
export type Regla = { aplica: boolean; ultima: string; desde: string }
export type Situacion = { lista: boolean; libres: string[]; espera: boolean; regla: Regla | null }
// Pasa a lista de espera solo si no alcanzan las fechas después de cumplirse el plazo
export function situacion(b: Borrador, fechas: string[] | undefined, regla: Regla | undefined): Situacion {
  if (!fechas || !regla) return { lista: false, libres: [], espera: false, regla: null }
  const libres = regla.aplica ? fechas.filter((f) => f >= regla.desde) : fechas
  return { lista: true, libres, espera: regla.aplica && libres.length < sesionesNecesarias(b), regla: regla.aplica ? regla : null }
}

export function revisarTaller(b: Borrador, talleres: Taller[], s: Situacion) {
  if (!talleres.some((t) => t.id === b.taller_id)) return ['Elige un taller o actividad.']
  if (!s.lista) return ['Espera a que se carguen las fechas disponibles.']
  if (s.espera) return []
  const n = sesionesNecesarias(b)
  if (b.sesiones.length !== n) return [n > 1 ? `Elige ${n} fechas, una por sesión.` : 'Elige una fecha.']
  if (b.sesiones.some((x) => !s.libres.includes(x.fecha))) return ['Una de las fechas elegidas ya no está disponible. Quítala y elige otra.']
  if (b.sesiones.some((x) => !x.hora)) return ['Elige la hora de inicio de cada sesión.']
  return []
}

export function textoDeSesiones(b: Borrador, taller: Taller) {
  const partes = repartir(asistentes(b), b.sesiones.length)
  return b.sesiones.map((s, i) => ({
    titulo: `Sesión ${i + 1}`, fecha: fechaLarga(s.fecha),
    detalle: `${rangoDeHoras(s.hora, taller.duracion)}${b.sesiones.length > 1 ? ` · ${partes[i]} asistentes` : ''}`,
  }))
}

export function resumen(b: Borrador, taller: Taller, s: Situacion): [string, string][] {
  const n = (c: Cantidad) => numero(b[c])
  const filas: [string, string][] = [
    ['CCT', b.cct], ['Nivel', b.nivel], ['Tipo', b.tipo_escuela + (pideNumero(b) ? ` NO. ${b.numero_escuela}` : '')], ['Escuela', b.escuela], ['Turno', b.turno],
    ['Dirección', `${b.calle_numero}, ${b.cruces}, COL. ${b.colonia}, ${b.municipio}`], ['Director o directora', b.director], ['Teléfono', b.telefono],
    ['Grupos', `1.º: ${n('grupos_1')} · 2.º: ${n('grupos_2')} · 3.º: ${n('grupos_3')}`], ['Niñas, niños y adolescentes', `${n('ninas')} niñas · ${n('ninos')} niños`],
    ['Docentes de 18 a 59', `${n('docentes_m')} mujeres · ${n('docentes_h')} hombres`], ['Docentes de 60 a 100', `${n('docentes_mayores_m')} mujeres · ${n('docentes_mayores_h')} hombres`],
  ]
  if (b.hayFamilia) filas.push(['Madres y padres de 18 a 59', `${n('familia_m')} mujeres · ${n('familia_h')} hombres`], ['Madres y padres de 60 a 100', `${n('familia_mayores_m')} mujeres · ${n('familia_mayores_h')} hombres`])
  filas.push(['Taller o actividad', nombreCompleto(taller)])
  if (s.espera && s.regla) filas.push(['Resultado', `LISTA DE ESPERA hasta el ${fechaLarga(s.regla.desde)}`])
  else textoDeSesiones(b, taller).forEach((x) => filas.push([x.titulo, `${x.fecha}, ${x.detalle}`]))
  return filas
}

// Lo que recibe la función de servidor. Lo oculto en el formulario no se envía.
export function paraEnviar(b: Borrador, espera: boolean) {
  const { sesiones, hayFamilia, whatsapp, aviso, ...textos } = b
  const datos: Record<string, string | number | boolean> = { ...textos, whatsapp, acepta_aviso: aviso, lista_espera: espera }
  for (const c of Object.keys(CANTIDADES) as Cantidad[]) datos[c] = !hayFamilia && c.startsWith('familia') ? 0 : numero(b[c])
  if (!pideNumero(b)) datos.numero_escuela = ''
  return { datos, sesiones: espera ? [] : sesiones }
}
