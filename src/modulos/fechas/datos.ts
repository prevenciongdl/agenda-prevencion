import type { SupabaseClient } from '@supabase/supabase-js'
import { useQuery } from '@tanstack/react-query'
import { useCambio } from '../../compartido/cambios'
import { esEstado } from '../../compartido/estados'
import { momentoCorto } from '../../compartido/fechas'
import { comoResultado, falla, SIN_RED, supabase, type Resultado } from '../../compartido/supabase'
import type { Database, Json } from '../../compartido/tipos-bd'
import type { CalendarioEscolar, FilaSep, Horario } from './reglas'

const CLAVE = ['fechas']
const hora = (h: string | null) => h?.slice(0, 5) ?? ''

export async function leerCalendario(): Promise<CalendarioEscolar> {
  const bd = await supabase()
  const { data: c, error } = await bd.from('configuracion').select('matutino_inicio,matutino_ultimo,vespertino_inicio,vespertino_ultimo,calendario_desde,calendario_hasta').single()
  if (error) throw error
  const [desde, hasta] = [c.calendario_desde, c.calendario_hasta]
  const [dias, visitas] = await Promise.all([
    bd.from('dias').select('fecha,activo,motivo,actualizado_en,perfiles(nombre)').gte('fecha', desde).lte('fecha', hasta),
    bd.from('agenda').select('fecha,estado,folio,hora_inicio,escuela').gte('fecha', desde).lte('fecha', hasta),
  ])
  if (dias.error) throw dias.error
  if (visitas.error) throw visitas.error

  const r: CalendarioEscolar = {
    desde, hasta, dias: {}, visitas: {},
    horario: { matutinoInicio: hora(c.matutino_inicio), matutinoUltimo: hora(c.matutino_ultimo), vespertinoInicio: hora(c.vespertino_inicio), vespertinoUltimo: hora(c.vespertino_ultimo) },
  }
  for (const d of dias.data) r.dias[d.fecha] = { activo: d.activo, motivo: d.motivo ?? '', editadoPor: d.perfiles?.nombre ?? '', editadoEn: momentoCorto(d.actualizado_en) }
  for (const v of visitas.data) {
    if (!v.fecha || !esEstado(v.estado)) continue
    // Una cancelada solo se muestra si ese día no tiene otra visita
    if (v.estado === 'cancelada' && r.visitas[v.fecha]) continue
    r.visitas[v.fecha] = { estado: v.estado, folio: v.folio ?? '', hora: hora(v.hora_inicio), escuela: v.escuela ?? '' }
  }
  return r
}

const NO_SE_PUDO = 'No se pudo guardar. Intenta de nuevo; si sigue igual, sal y vuelve a entrar.'
async function guardar(llamar: (bd: SupabaseClient<Database>) => PromiseLike<{ data: Json; error: unknown } | { data: null; error: unknown }>) {
  try {
    const { data, error } = await llamar(await supabase())
    return { r: error ? falla(NO_SE_PUDO) : comoResultado(data ?? undefined, NO_SE_PUDO), data }
  } catch { return { r: falla(SIN_RED), data: null } }
}

export type CambioDeDia = { fecha: string; activo: boolean; motivo?: string }
const marcarDia = async (d: CambioDeDia): Promise<Resultado> =>
  (await guardar((bd) => bd.rpc('marcar_dia', { p_fecha: d.fecha, p_activo: d.activo, p_motivo: d.motivo }))).r

const guardarHorario = async (h: Horario): Promise<Resultado> =>
  (await guardar((bd) => bd.rpc('guardar_horario', { p_matutino_inicio: h.matutinoInicio, p_matutino_ultimo: h.matutinoUltimo, p_vespertino_inicio: h.vespertinoInicio, p_vespertino_ultimo: h.vespertinoUltimo }))).r

// rechazadas: posición de cada fila rechazada, contando desde 1
export type ResultadoSep = Resultado<{ dias: number; rechazadas: number[]; conVisita: string[] }>
async function cargarSep(filas: Partial<FilaSep>[]): Promise<ResultadoSep> {
  const { r, data } = await guardar((bd) => bd.rpc('cargar_calendario_sep', { p_filas: filas }))
  if (!r.ok) return r
  const d = data as { dias?: Json; filas_rechazadas?: Json; con_visita?: Json }
  const lista = (x: Json | undefined) => (Array.isArray(x) ? x : [])
  return { ok: true, dias: Number(d.dias ?? 0), rechazadas: lista(d.filas_rechazadas).map(Number), conVisita: lista(d.con_visita).map(String) }
}

export const useCalendario = () => useQuery({ queryKey: CLAVE, queryFn: leerCalendario })
export const useMarcarDia = () => useCambio(CLAVE, marcarDia)
export const useGuardarHorario = () => useCambio(CLAVE, guardarHorario)
export const useCargarSep = () => useCambio(CLAVE, cargarSep)
