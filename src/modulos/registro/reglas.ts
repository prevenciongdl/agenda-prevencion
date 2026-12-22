import { fechaLarga } from '../../compartido/fechas'
import { nombreCompleto, rangoDeHoras, type Regla, type Taller, type Turno } from '../../compartido/publico'
import { cuantasSesiones, repartir, revisarSesiones, type Sesion } from '../../compartido/sesiones'

const TEXTOS = {
  cct: '', nivel: '', tipo_escuela: '', numero_escuela: '', escuela: '', turno: '' as Turno | '', calle_numero: '', cruces: '', colonia: '',
  municipio: '', director: '', telefono: '', taller_id: '',
}
// Como se escriben en el formulario; se convierten en número al revisar y al enviar
const CANTIDADES = {
  grupos_1: '0', grupos_2: '0', grupos_3: '0', grupos_4: '0', grupos_5: '0', grupos_6: '0', ninas: '0', ninos: '0', docentes_m: '0', docentes_h: '0', docentes_mayores_m: '0', docentes_mayores_h: '0',
  familia_m: '0', familia_h: '0', familia_mayores_m: '0', familia_mayores_h: '0',
}
export type CampoTextoId = keyof typeof TEXTOS
export type Cantidad = keyof typeof CANTIDADES
export type Borrador = Record<Exclude<CampoTextoId, 'turno'>, string> & Record<Cantidad, string> & {
  turno: Turno | ''; whatsapp: boolean; hayFamilia: boolean; aviso: boolean; sesiones: Sesion[]
  personal: boolean // lo captura el personal
  exhibicion: boolean // actividad que solo registra el personal: sin límite de 100 ni regla de dos años
  omitir: boolean // omitir la regla de dos años
}
export const VACIO: Borrador = { ...TEXTOS, ...CANTIDADES, whatsapp: false, hayFamilia: false, aviso: false, sesiones: [], personal: false, exhibicion: false, omitir: false }

export const numero = (texto: string) => Math.max(0, Number.parseInt(texto, 10) || 0)
export const sumar = (b: Borrador, ...campos: Cantidad[]) => campos.reduce((n, c) => n + numero(b[c]), 0)
export const asistentes = (b: Borrador) => sumar(b, 'ninas', 'ninos')
export const sesionesNecesarias = (b: Borrador) => (b.exhibicion ? 1 : cuantasSesiones(asistentes(b)))
// De 4.º a 6.º solo en registros del personal para primaria
export const conGradosAltos = (b: Borrador) => b.personal && b.nivel === 'PRIMARIA'
export const grupos = (b: Borrador) => sumar(b, 'grupos_1', 'grupos_2', 'grupos_3') + (conGradosAltos(b) ? sumar(b, 'grupos_4', 'grupos_5', 'grupos_6') : 0)
export const pideNumero = (b: Borrador) => b.nivel === 'CDC' || b.tipo_escuela === 'URBANA'
export const TIPOS: Record<string, string[]> = { PRIMARIA: ['URBANA', 'FEDERAL', 'COLEGIO'], PREESCOLAR: ['OFICIAL', 'COLEGIO'] }

// Cambia lo escrito y ajusta lo que depende de ello
export function ajustar(b: Borrador, datos: Partial<Borrador>): Borrador {
  const n = { ...b, ...datos }
  if (n.nivel !== b.nivel) { n.tipo_escuela = n.nivel === 'CDC' ? 'CDC' : ''; n.numero_escuela = '' }
  // Cada turno tiene otras horas y, para los docentes, otros días
  if (n.turno !== b.turno) n.sesiones = n.personal ? n.sesiones.map((s) => ({ ...s, hora: '' })) : []
  // Con menos asistentes se necesitan menos fechas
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
  if (!b.personal && !b.whatsapp) e.push('Confirma que el número tiene WhatsApp.')
  return e
}

export function revisarAsistentes(b: Borrador) {
  const e: string[] = []
  if ((Object.keys(CANTIDADES) as Cantidad[]).some((c) => numero(b[c]) > 9999)) e.push('Las cantidades deben ser números enteros de 0 a 9999.')
  if (!grupos(b)) e.push('Indica cuántos grupos recibirán el taller.')
  if (!asistentes(b)) e.push('Indica cuántas niñas, niños y adolescentes asistirán.')
  if (!sumar(b, 'docentes_m', 'docentes_h', 'docentes_mayores_m', 'docentes_mayores_h')) e.push('Indica cuántos docentes estarán presentes.')
  if (b.hayFamilia && !sumar(b, 'familia_m', 'familia_h', 'familia_mayores_m', 'familia_mayores_h')) e.push('Indica cuántas madres y padres asistirán, o desmarca la casilla.')
  return e
}

export const SIN_REGLA: Regla = { aplica: false, ultima: '', desde: '' }
export type Situacion = { lista: boolean; libres: string[]; espera: boolean; regla: Regla | null }
// Pasa a lista de espera solo si no alcanzan las fechas después de cumplirse el plazo
export function situacion(b: Borrador, fechas: string[] | undefined, regla: Regla | undefined): Situacion {
  if (!fechas || !regla) return { lista: false, libres: [], espera: false, regla: null }
  const aplica = regla.aplica && !b.omitir
  const libres = aplica ? fechas.filter((f) => f >= regla.desde) : fechas
  return { lista: true, libres, espera: aplica && libres.length < sesionesNecesarias(b), regla: regla.aplica ? regla : null }
}

export function revisarTaller(b: Borrador, talleres: Taller[], s: Situacion) {
  if (!talleres.some((t) => t.id === b.taller_id)) return ['Elige un taller o actividad.']
  if (!s.lista) return ['Espera a que se carguen las fechas disponibles.']
  return s.espera ? [] : revisarSesiones(b.sesiones, sesionesNecesarias(b), s.libres)
}

export function textoDeSesiones(b: Borrador, taller: Taller) {
  const partes = repartir(asistentes(b), b.sesiones.length)
  return b.sesiones.map((s, i) => ({
    titulo: `Sesión ${i + 1}`, fecha: fechaLarga(s.fecha),
    detalle: `${rangoDeHoras(s.hora, taller.duracion)}${b.sesiones.length > 1 ? ` · ${partes[i]} asistentes` : ''}`,
  }))
}

export function resumen(b: Borrador, taller: Taller, s: Situacion, quien = ''): [string, string][] {
  const n = (c: Cantidad) => numero(b[c])
  const filas: [string, string][] = []
  if (b.personal) filas.push(['Tipo de registro', b.exhibicion ? 'EXHIBICION (CASILLA AZUL)' : 'TALLER CAPTURADO POR EL PERSONAL (CASILLA AMARILLA)'], ['Registra', quien])
  filas.push(
    ['CCT', b.cct], ['Nivel', b.nivel], ['Tipo', b.tipo_escuela + (pideNumero(b) ? ` NO. ${b.numero_escuela}` : '')], ['Escuela', b.escuela], ['Turno', b.turno],
    ['Dirección', `${b.calle_numero}, ${b.cruces}, COL. ${b.colonia}, ${b.municipio}`], ['Director o directora', b.director], ['Teléfono', b.telefono],
    ['Grupos', `1.º: ${n('grupos_1')} · 2.º: ${n('grupos_2')} · 3.º: ${n('grupos_3')}${conGradosAltos(b) ? ` · 4.º: ${n('grupos_4')} · 5.º: ${n('grupos_5')} · 6.º: ${n('grupos_6')}` : ''}`], ['Niñas, niños y adolescentes', `${n('ninas')} niñas · ${n('ninos')} niños`],
    ['Docentes de 18 a 59', `${n('docentes_m')} mujeres · ${n('docentes_h')} hombres`], ['Docentes de 60 a 100', `${n('docentes_mayores_m')} mujeres · ${n('docentes_mayores_h')} hombres`],
  )
  if (b.hayFamilia) filas.push(['Madres y padres de 18 a 59', `${n('familia_m')} mujeres · ${n('familia_h')} hombres`], ['Madres y padres de 60 a 100', `${n('familia_mayores_m')} mujeres · ${n('familia_mayores_h')} hombres`])
  filas.push(['Taller o actividad', nombreCompleto(taller)])
  if (s.espera && s.regla) filas.push(['Resultado', `LISTA DE ESPERA hasta el ${fechaLarga(s.regla.desde)}`])
  else textoDeSesiones(b, taller).forEach((x) => filas.push([x.titulo, `${x.fecha}, ${x.detalle}`]))
  if (s.regla && b.omitir) filas.push(['Regla de dos años', 'OMITIDA POR EL PERSONAL'])
  return filas
}

// Lo que recibe la función de servidor. Lo oculto en el formulario no se envía.
export function paraEnviar(b: Borrador, espera: boolean) {
  const datos: Record<string, string | number | boolean> = { whatsapp: b.whatsapp, acepta_aviso: b.aviso, lista_espera: espera }
  for (const c of Object.keys(TEXTOS) as CampoTextoId[]) datos[c] = b[c]
  for (const c of Object.keys(CANTIDADES) as Cantidad[]) datos[c] = !b.hayFamilia && c.startsWith('familia') ? 0 : numero(b[c])
  if (!conGradosAltos(b)) datos.grupos_4 = datos.grupos_5 = datos.grupos_6 = 0
  if (!pideNumero(b)) datos.numero_escuela = ''
  return { datos, sesiones: espera ? [] : b.sesiones }
}
