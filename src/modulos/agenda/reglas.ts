import type { Visita } from '../../compartido/calendario'
import type { TallerDelPersonal } from '../../compartido/catalogo'
import { ESTADOS, type Estado } from '../../compartido/estados'
import type { Celdas } from '../../compartido/excel'
import { diaLocal, fechaCorta, momentoCorto } from '../../compartido/fechas'
import { nombreCompleto } from '../../compartido/publico'
import { normalizar } from '../../compartido/texto'
import type { Cambio, Espera, Nombres } from './datos'

const DOCENTE = 'DOCENTE (FORMULARIO PUBLICO)'
export const quienRegistro = (id: string | null, nombres: Nombres) => (id ? nombres[id] ?? 'CUENTA NO ENCONTRADA' : DOCENTE)
export const nombreTaller = (id: string, talleres: TallerDelPersonal[]) => { const t = talleres.find((x) => x.id === id); return t ? nombreCompleto(t) : id }
export const tallerCorto = (id: string, talleres: TallerDelPersonal[]) => talleres.find((x) => x.id === id)?.corto ?? id
export const asistentesDe = (v: Visita) => v.ninas + v.ninos

const aMinutos = (hora: string) => { const [h = 0, m = 0] = hora.split(':').map(Number); return h * 60 + m }
// La duración con que se agendó, aunque después cambie la del taller
export const duracionDe = (v: Visita) => (v.hora_fin ? aMinutos(v.hora_fin) - aMinutos(v.hora_inicio) : null)

export function filtrar(agenda: Visita[], texto: string, estado: string) {
  const q = normalizar(texto.trim())
  return agenda.filter((v) => (!estado || v.estado === estado) && (!q || normalizar([v.folio, v.escuela, v.cct, v.director].join(' ')).includes(q)))
}
export function contar(agenda: Visita[]) {
  const n = {} as Record<Estado, number>
  for (const e of Object.keys(ESTADOS) as Estado[]) n[e] = 0
  for (const v of agenda) n[v.estado]++
  return n
}

export type Escuela = Pick<Espera, 'cct' | 'nivel' | 'tipo_escuela' | 'numero_escuela' | 'escuela' | 'turno' | 'calle_numero' | 'cruces' | 'colonia' | 'municipio' | 'director' | 'telefono'
  | 'grupos_1' | 'grupos_2' | 'grupos_3' | 'grupos_4' | 'grupos_5' | 'grupos_6' | 'docentes_m' | 'docentes_h' | 'docentes_mayores_m' | 'docentes_mayores_h'
  | 'familia_m' | 'familia_h' | 'familia_mayores_m' | 'familia_mayores_h'>
export function datosDeEscuela(e: Escuela, ninas: number, ninos: number): [string, string][] {
  const altos = e.grupos_4 + e.grupos_5 + e.grupos_6 > 0
  return [
    ['Escuela', e.escuela], ['CCT', e.cct], ['Nivel y tipo', `${e.nivel} · ${e.tipo_escuela}${e.numero_escuela ? ` NO. ${e.numero_escuela}` : ''}`],
    ['Dirección', `${e.calle_numero}, ${e.cruces}, COL. ${e.colonia}, ${e.municipio}`], ['Director o directora', e.director], ['Teléfono', e.telefono],
    ['Grupos', `1.º: ${e.grupos_1} · 2.º: ${e.grupos_2} · 3.º: ${e.grupos_3}${altos ? ` · 4.º: ${e.grupos_4} · 5.º: ${e.grupos_5} · 6.º: ${e.grupos_6}` : ''}`],
    ['Niñas / niños (total)', `${ninas} / ${ninos}`],
    ['Docentes de 18 a 59', `${e.docentes_m} mujeres · ${e.docentes_h} hombres`], ['Docentes de 60 a 100', `${e.docentes_mayores_m} mujeres · ${e.docentes_mayores_h} hombres`],
    ['Madres y padres de 18 a 59', `${e.familia_m} mujeres · ${e.familia_h} hombres`], ['Madres y padres de 60 a 100', `${e.familia_mayores_m} mujeres · ${e.familia_mayores_h} hombres`],
  ]
}

// ===== Registro de cambios =====
type Detalle = Record<string, { antes: unknown; despues: unknown } | undefined>
const detalleDe = (c: Cambio) => (c.detalle && typeof c.detalle === 'object' && !Array.isArray(c.detalle) ? c.detalle : {}) as Detalle

export function textoDelCambio(c: Cambio) {
  const d = detalleDe(c)
  if (c.accion === 'REAGENDADA') {
    const lado = (x: 'antes' | 'despues') => [d.fecha && fechaCorta(String(d.fecha[x])), d.hora_inicio && String(d.hora_inicio[x]).slice(0, 5)].filter(Boolean).join(' ')
    return d.fecha ? `REAGENDADA DEL ${lado('antes')} AL ${lado('despues')}` : `REAGENDADA DE LAS ${lado('antes')} A LAS ${lado('despues')}`
  }
  if (c.accion === 'MODIFICACION' && d.regla_omitida) return 'REGLA DE DOS AÑOS OMITIDA'
  return c.accion
}
// El registro se anota dos veces, en la solicitud y en cada sesión; se muestra solo el de la solicitud
export const cambiosVisibles = (cambios: Cambio[]) => cambios.filter((c) => !(c.tabla === 'sesiones' && c.accion === 'REGISTRO'))

// ===== Excel =====
const celdasDeEscuela = (e: Escuela, ninas: number, ninos: number): Celdas => ({
  CCT: e.cct, NIVEL: e.nivel, TIPO: e.tipo_escuela, 'NUM. URBANA O CDC': e.numero_escuela ?? '', ESCUELA: e.escuela, 'CALLE Y NUMERO': e.calle_numero, CRUCES: e.cruces, COLONIA: e.colonia,
  MUNICIPIO: e.municipio, 'DIRECTOR(A)': e.director, TELEFONO: e.telefono, 'GRUPOS 1o': e.grupos_1, 'GRUPOS 2o': e.grupos_2, 'GRUPOS 3o': e.grupos_3, 'GRUPOS 4o': e.grupos_4, 'GRUPOS 5o': e.grupos_5, 'GRUPOS 6o': e.grupos_6,
  'NIÑAS': ninas, 'NIÑOS': ninos, 'DOCENTES MUJERES (18-59)': e.docentes_m, 'DOCENTES HOMBRES (18-59)': e.docentes_h, 'DOCENTES MUJERES (60-100)': e.docentes_mayores_m, 'DOCENTES HOMBRES (60-100)': e.docentes_mayores_h,
  'MADRES (18-59)': e.familia_m, 'PADRES (18-59)': e.familia_h, 'MADRES (60-100)': e.familia_mayores_m, 'PADRES (60-100)': e.familia_mayores_h,
})
export type Contexto = { talleres: TallerDelPersonal[]; nombres: Nombres }

export function filasDeSolicitudes(agenda: Visita[], cambios: Cambio[], { talleres, nombres }: Contexto): Celdas[] {
  const ultimo = new Map(cambiosVisibles(cambios).map((c) => [c.registro_id, c])) // vienen en orden
  return agenda.map((v) => {
    const u = [ultimo.get(v.id), ultimo.get(v.solicitud_id)].filter((c) => c !== undefined).sort((a, b) => b.id - a.id)[0]
    return {
      FOLIO: v.folio, SESION: `${v.numero}/${v.total}`, FECHA: fechaCorta(v.fecha), 'HORA INICIO': v.hora_inicio, 'HORA FIN': v.hora_fin ?? 'INDEFINIDA', TURNO: v.turno,
      'TALLER O ACTIVIDAD': nombreTaller(v.taller_id, talleres), ESTADO: normalizar(ESTADOS[v.estado]), 'FECHA ANTERIOR': fechaCorta(v.fecha_anterior ?? ''), 'HORA ANTERIOR': v.hora_anterior ?? '',
      'NIÑAS EN ESTA SESION': v.ninas, 'NIÑOS EN ESTA SESION': v.ninos, 'ASISTENTES EN ESTA SESION': asistentesDe(v), ...celdasDeEscuela(v, v.ninas_total, v.ninos_total),
      'REGLA DE DOS AÑOS': v.regla_omitida ? 'OMITIDA' : '', 'NOTA INTERNA': v.nota ?? '', 'NOTA EDITADA POR': v.nota_por ? nombres[v.nota_por] ?? '' : '',
      REGISTRO: fechaCorta(diaLocal(v.registrado_en)), 'REGISTRADO POR': quienRegistro(v.registrado_por, nombres),
      'ULTIMO CAMBIO': u ? textoDelCambio(u) : '', 'ULTIMO CAMBIO POR': u ? quienRegistro(u.realizado_por, nombres) : '',
    }
  })
}

const SITUACION: Record<string, string> = { en_espera: 'EN ESPERA', agendada: 'AGENDADA', retirada: 'RETIRADA' }
export const filasDeEspera = (espera: Espera[], { talleres, nombres }: Contexto): Celdas[] => espera.map((s) => ({
  FOLIO: s.folio, SITUACION: SITUACION[s.situacion] ?? s.situacion, TALLER: nombreTaller(s.taller_id, talleres), 'ULTIMA VISITA': fechaCorta(s.ultima_visita ?? ''), 'FECHA APROXIMADA': fechaCorta(s.fecha_estimada ?? ''),
  'FECHA DE SOLICITUD': fechaCorta(diaLocal(s.registrado_en)), 'REGISTRADO POR': quienRegistro(s.registrado_por, nombres), TURNO: s.turno, ...celdasDeEscuela(s, s.ninas, s.ninos),
}))

const SECCIONES: Record<string, string> = {
  solicitudes: 'SOLICITUDES', sesiones: 'VISITAS', dias: 'FECHAS', perfiles: 'PERSONAL', talleres: 'TALLERES', configuracion: 'HORARIOS', historial_visitas: 'HISTORIAL',
}
const valor = (x: unknown) => (x === null || x === undefined ? 'VACIO' : String(x))
export const filasDeBitacora = (cambios: Cambio[], nombres: Nombres): Celdas[] => cambios.map((c) => ({
  'FECHA Y HORA DEL CAMBIO': momentoCorto(c.realizado_en), REALIZO: c.realizado_por || c.folio ? quienRegistro(c.realizado_por, nombres) : 'CARGA INICIAL',
  SECCION: SECCIONES[c.tabla] ?? c.tabla, FOLIO: c.folio ?? '', REGISTRO: c.tabla === 'dias' ? fechaCorta(c.registro_id) : c.registro_id, ACCION: textoDelCambio(c),
  DETALLE: Object.entries(detalleDe(c)).map(([campo, x]) => (x && typeof x === 'object' ? `${campo}: ${valor(x.antes)} → ${valor(x.despues)}` : `${campo}: ${valor(x)}`)).join('; ').slice(0, 32000),
}))
