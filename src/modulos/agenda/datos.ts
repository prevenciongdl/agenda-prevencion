import { useQuery } from '@tanstack/react-query'
import type { Visita } from '../../compartido/calendario'
import { TODO, useCambio } from '../../compartido/cambios'
import { llamar, todas } from '../../compartido/consultas'
import type { Sesion } from '../../compartido/sesiones'
import { supabase, type Resultado } from '../../compartido/supabase'
import type { Database } from '../../compartido/tipos-bd'

export type { Resultado }
export type Espera = Database['public']['Tables']['solicitudes']['Row']
export type Cambio = Database['public']['Tables']['bitacora']['Row']
export type Nombres = Record<string, string>

export async function leerNombres(): Promise<Nombres> {
  const { data, error } = await (await supabase()).from('perfiles').select('id,nombre')
  if (error) throw error
  return Object.fromEntries(data.map((p) => [p.id, p.nombre]))
}
// Todas las que entraron a la lista de espera, también las ya agendadas o retiradas
export async function leerEspera(): Promise<Espera[]> {
  const bd = await supabase()
  return todas((a, b) => bd.from('solicitudes').select('*').like('folio', 'LE-%').order('folio').range(a, b))
}
export async function leerBitacora(): Promise<Cambio[]> {
  const bd = await supabase()
  return todas((a, b) => bd.from('bitacora').select('*').order('id').range(a, b))
}
async function leerCambiosDe(v: Visita): Promise<Cambio[]> {
  const { data, error } = await (await supabase()).from('bitacora').select('*').in('registro_id', [v.id, v.solicitud_id]).order('id')
  if (error) throw error
  return data
}

export const useNombres = () => useQuery({ queryKey: ['nombres'], queryFn: leerNombres })
export const useEspera = () => useQuery({ queryKey: ['espera'], queryFn: leerEspera })
export const useCambiosDe = (v: Visita) => useQuery({ queryKey: ['bitacora', v.id], queryFn: () => leerCambiosDe(v) })

// disponibleDesde: la base de datos rechazó la fecha por la regla de dos años
export type Reagendada = { r: Resultado; disponibleDesde: string }
type Reagendar = { id: string; fecha: string; hora: string; omitir: boolean }
async function reagendar(d: Reagendar): Promise<Reagendada> {
  const { r, data } = await llamar((bd) => bd.rpc('reagendar_sesion', { p_id: d.id, p_fecha: d.fecha, p_hora: d.hora, p_omitir_regla: d.omitir }))
  return { r, disponibleDesde: (data as { disponible_desde?: string } | null)?.disponible_desde ?? '' }
}
const cancelar = async (id: string) => (await llamar((bd) => bd.rpc('cancelar_sesion', { p_id: id }))).r
const guardarNota = async (d: { id: string; nota: string }) => (await llamar((bd) => bd.rpc('guardar_nota', { p_id: d.id, p_nota: d.nota }))).r
const agendarEspera = async (d: { id: string; sesiones: Sesion[]; omitir: boolean }) =>
  (await llamar((bd) => bd.rpc('agendar_de_espera', { p_id: d.id, p_sesiones: d.sesiones, p_omitir_regla: d.omitir }))).r
const retirarEspera = async (id: string) => (await llamar((bd) => bd.rpc('retirar_de_espera', { p_id: id }))).r

export const useReagendar = () => useCambio(TODO, reagendar)
export const useCancelar = () => useCambio(TODO, cancelar)
export const useGuardarNota = () => useCambio(TODO, guardarNota)
export const useAgendarEspera = () => useCambio(TODO, agendarEspera)
export const useRetirarEspera = () => useCambio(TODO, retirarEspera)
