import type { Horario } from '../../compartido/calendario'
import { TODO, useCambio } from '../../compartido/cambios'
import { llamar } from '../../compartido/consultas'
import type { Resultado } from '../../compartido/supabase'
import type { Json } from '../../compartido/tipos-bd'
import type { FilaSep } from './reglas'

const guardarHorario = async (h: Horario): Promise<Resultado> =>
  (await llamar((bd) => bd.rpc('guardar_horario', { p_matutino_inicio: h.matutinoInicio, p_matutino_ultimo: h.matutinoUltimo, p_vespertino_inicio: h.vespertinoInicio, p_vespertino_ultimo: h.vespertinoUltimo }))).r

// rechazadas: posición de cada fila rechazada, contando desde 1
export type ResultadoSep = Resultado<{ dias: number; rechazadas: number[]; conVisita: string[] }>
async function cargarSep(filas: Partial<FilaSep>[]): Promise<ResultadoSep> {
  const { r, data } = await llamar((bd) => bd.rpc('cargar_calendario_sep', { p_filas: filas }))
  if (!r.ok) return r
  const d = data as { dias?: Json; filas_rechazadas?: Json; con_visita?: Json }
  const lista = (x: Json | undefined) => (Array.isArray(x) ? x : [])
  return { ok: true, dias: Number(d.dias ?? 0), rechazadas: lista(d.filas_rechazadas).map(Number), conVisita: lista(d.con_visita).map(String) }
}

export const useGuardarHorario = () => useCambio(TODO, guardarHorario)
export const useCargarSep = () => useCambio(TODO, cargarSep)
