import { useMutation, useQuery } from '@tanstack/react-query'
import type { Turno } from '../../compartido/publico'
import { comoResultado, falla, supabase, type Falla } from '../../compartido/supabase'
import { CCT, type paraEnviar, type Regla } from './reglas'

async function leerFechas(turno: Turno) {
  const { data, error } = await (await supabase()).rpc('fechas_disponibles', { p_turno: turno })
  if (error) throw error
  return data
}
async function leerRegla(cct: string, taller: string): Promise<Regla> {
  const { data, error } = await (await supabase()).rpc('revisar_regla', { p_cct: cct, p_taller: taller })
  if (error) throw error
  const r = data as { aplica?: boolean; ultima_visita?: string | null; disponible_desde?: string | null } | null
  return { aplica: r?.aplica === true, ultima: r?.ultima_visita ?? '', desde: r?.disponible_desde ?? '' }
}
export const useFechasLibres = (turno: Turno | '') => useQuery({ queryKey: ['publico', 'fechas', turno], queryFn: () => leerFechas(turno as Turno), enabled: turno !== '' })
export const useRegla = (cct: string, taller: string) => useQuery({ queryKey: ['publico', 'regla', cct, taller], queryFn: () => leerRegla(cct, taller), enabled: CCT.test(cct) && taller !== '' })

export type Resultado = { ok: true; folio: string; ultima: string; estimada: string }
type Envio = ReturnType<typeof paraEnviar> & { verificacion: string }

// La misma solicitud lleva siempre la misma clave: si se cortó la conexión, repetirla devuelve el folio ya guardado.
let anterior = { contenido: '', clave: '' }
function claveDe(contenido: string) {
  if (anterior.contenido !== contenido) anterior = { contenido, clave: crypto.randomUUID() }
  return anterior.clave
}

const SIN_RESPUESTA = 'No recibimos respuesta. Revisa tu conexión y vuelve a tocar "Enviar solicitud"; no se duplicará.'
async function enviar({ datos, sesiones, verificacion }: Envio): Promise<Resultado | Falla> {
  const clave = claveDe(JSON.stringify({ datos, sesiones }))
  try {
    const { data, error } = await (await supabase()).functions.invoke('enviar_solicitud', { body: { datos: { ...datos, clave }, sesiones, verificacion } })
    if (error) return falla(SIN_RESPUESTA)
    const r = comoResultado(data, SIN_RESPUESTA)
    if (!r.ok) return r
    if (typeof data.folio !== 'string') return falla(SIN_RESPUESTA)
    anterior = { contenido: '', clave: '' }
    return { ok: true, folio: data.folio, ultima: data.ultima_visita ?? '', estimada: data.fecha_estimada ?? '' }
  } catch { return falla(SIN_RESPUESTA) }
}
export const useEnviar = () => useMutation({ mutationFn: enviar, gcTime: 0 })
