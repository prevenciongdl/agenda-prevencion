import { useQuery } from '@tanstack/react-query'
import { TODO, useCambio } from '../../compartido/cambios'
import { llamar, todas } from '../../compartido/consultas'
import { supabase, type Resultado } from '../../compartido/supabase'
import type { Database, Json } from '../../compartido/tipos-bd'

export type VisitaAnterior = Pick<Database['public']['Tables']['historial_visitas']['Row'], 'id' | 'cct' | 'escuela' | 'nivel' | 'turno' | 'taller_id' | 'fecha'>
export async function leerHistorial(): Promise<VisitaAnterior[]> {
  const bd = await supabase()
  return todas((a, b) => bd.from('historial_visitas').select('id,cct,escuela,nivel,turno,taller_id,fecha').order('fecha', { ascending: false }).order('id').range(a, b))
}
export const useHistorial = () => useQuery({ queryKey: ['historial'], queryFn: leerHistorial })

export type FilaHistorial = { cct: string; escuela: string; nivel: string; turno: string; taller: string; fecha: string }
// fila: posición de la fila rechazada, contando desde 1
export type Rechazada = { fila: number; motivo: string }
export type Carga = { agregadas: number; repetidas: number; rechazadas: Rechazada[] }
async function cargarHistorial(filas: FilaHistorial[]): Promise<Resultado<Carga>> {
  const { r, data } = await llamar((bd) => bd.rpc('cargar_historial', { p_filas: filas }))
  if (!r.ok) return r
  const d = data as { agregadas?: Json; repetidas?: Json; rechazadas?: Json }
  return { ok: true, agregadas: Number(d.agregadas ?? 0), repetidas: Number(d.repetidas ?? 0), rechazadas: Array.isArray(d.rechazadas) ? d.rechazadas as Rechazada[] : [] }
}
export const useCargarHistorial = () => useCambio(TODO, cargarHistorial)
