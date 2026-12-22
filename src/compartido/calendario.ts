// El calendario del personal: días, horario y visitas. Lo usan la agenda, las fechas y el registro de actividades.
import { useQuery } from '@tanstack/react-query'
import { crearAlmacen } from './almacen'
import { TODO, useCambio } from './cambios'
import { llamar, todas } from './consultas'
import { esEstado, type Estado } from './estados'
import { esFinDeSemana, momentoCorto, sumarDias } from './fechas'
import { navegar } from './navegacion'
import { supabase, type Resultado } from './supabase'
import type { Database } from './tipos-bd'

type FilaAgenda = Database['public']['Views']['agenda']['Row']
// PostgreSQL no indica qué columnas de una vista siempre tienen valor. Estas son las únicas que pueden venir vacías.
type PuedeFaltar = 'hora_fin' | 'fecha_anterior' | 'hora_anterior' | 'nota' | 'nota_por' | 'nota_en' | 'numero_escuela' | 'registrado_por'
export type Visita = { [K in keyof FilaAgenda]: K extends PuedeFaltar ? FilaAgenda[K] : NonNullable<FilaAgenda[K]> } & { estado: Estado }

export type Horario = { matutinoInicio: string; matutinoUltimo: string; vespertinoInicio: string; vespertinoUltimo: string }
export type Dia = { activo: boolean; motivo: string; editadoPor: string; editadoEn: string }
export type CalendarioEscolar = {
  desde: string
  hasta: string
  horario: Horario
  dias: Record<string, Dia> // solo los que alguien cambió o son festivos
  agenda: Visita[] // todas, por fecha
  visitas: Record<string, Visita> // la que se muestra en cada día
}

// ===== Reglas: las mismas que la base de datos =====
// Sin registro, el día es activo de lunes a viernes
export const estaActivo = (c: CalendarioEscolar, fecha: string) => c.dias[fecha]?.activo ?? !esFinDeSemana(fecha)
export const estadoDelDia = (c: CalendarioEscolar, fecha: string): Estado => c.visitas[fecha]?.estado ?? (estaActivo(c, fecha) ? 'activa' : 'inactiva')
export const motivoDelDia = (c: CalendarioEscolar, fecha: string) =>
  estaActivo(c, fecha) ? '' : c.dias[fecha]?.motivo || (esFinDeSemana(fecha) ? 'FIN DE SEMANA' : '')
export const tieneVisita = (c: CalendarioEscolar, fecha: string) => (c.visitas[fecha]?.estado ?? 'cancelada') !== 'cancelada'
// El personal puede usar cualquier día activo, sin visita y posterior a hoy
export function diasLibres(c: CalendarioEscolar, hoy: string) {
  const libres: string[] = []
  for (let f = c.desde; f <= c.hasta; f = sumarDias(f, 1)) if (f > hoy && estaActivo(c, f) && !tieneVisita(c, f)) libres.push(f)
  return libres
}
export const mesInicial = ({ desde, hasta }: CalendarioEscolar, hoy: string) => (hoy < desde ? desde : hoy > hasta ? hasta : hoy).slice(0, 7)

// Una visita cancelada solo se muestra si ese día no tiene otra
export function porDia(agenda: Visita[]) {
  const visitas: Record<string, Visita> = {}
  for (const v of agenda) if (v.estado !== 'cancelada' || !visitas[v.fecha]) visitas[v.fecha] = v
  return visitas
}

// ===== Datos =====
const CLAVE = ['calendario']
const hora = (h: string | null) => h?.slice(0, 5) ?? ''

export async function leerCalendario(): Promise<CalendarioEscolar> {
  const bd = await supabase()
  const { data: c, error } = await bd.from('configuracion').select('matutino_inicio,matutino_ultimo,vespertino_inicio,vespertino_ultimo,calendario_desde,calendario_hasta').single()
  if (error) throw error
  const [desde, hasta] = [c.calendario_desde, c.calendario_hasta]
  const [filasDias, filasAgenda] = await Promise.all([
    todas((a, b) => bd.from('dias').select('fecha,activo,motivo,actualizado_en,perfiles(nombre)').gte('fecha', desde).lte('fecha', hasta).order('fecha').range(a, b)),
    todas((a, b) => bd.from('agenda').select('*').gte('fecha', desde).lte('fecha', hasta).order('fecha').order('id').range(a, b)),
  ])
  const dias: Record<string, Dia> = {}
  for (const d of filasDias) dias[d.fecha] = { activo: d.activo, motivo: d.motivo ?? '', editadoPor: d.perfiles?.nombre ?? '', editadoEn: momentoCorto(d.actualizado_en) }
  const agenda = (filasAgenda as Visita[]).filter((v) => esEstado(v.estado)).map((v) => ({
    ...v, hora_inicio: hora(v.hora_inicio), hora_fin: v.hora_fin && hora(v.hora_fin), hora_anterior: v.hora_anterior && hora(v.hora_anterior),
  }))
  return {
    desde, hasta, dias, agenda, visitas: porDia(agenda),
    horario: { matutinoInicio: hora(c.matutino_inicio), matutinoUltimo: hora(c.matutino_ultimo), vespertinoInicio: hora(c.vespertino_inicio), vespertinoUltimo: hora(c.vespertino_ultimo) },
  }
}
export const useCalendario = () => useQuery({ queryKey: CLAVE, queryFn: leerCalendario })

export type CambioDeDia = { fecha: string; activo: boolean; motivo?: string }
const marcarDia = async (d: CambioDeDia): Promise<Resultado> =>
  (await llamar((bd) => bd.rpc('marcar_dia', { p_fecha: d.fecha, p_activo: d.activo, p_motivo: d.motivo }))).r
export const useMarcarDia = () => useCambio(TODO, marcarDia)

// ===== Abrir el registro de una actividad, con o sin fecha elegida =====
export const registroPedido = crearAlmacen<{ fecha: string } | null>(null)
export function registrarActividad(fecha = '') {
  registroPedido.poner({ fecha })
  navegar('actividad')
}
