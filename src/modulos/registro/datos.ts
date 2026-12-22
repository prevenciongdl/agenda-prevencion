import { useMutation, useQuery } from '@tanstack/react-query'
import { llamar } from '../../compartido/consultas'
import type { Turno } from '../../compartido/publico'
import { comoResultado, falla, SIN_RED, supabase, type Falla } from '../../compartido/supabase'
import type { paraEnviar } from './reglas'

async function leerFechas(turno: Turno) {
  const { data, error } = await (await supabase()).rpc('fechas_disponibles', { p_turno: turno })
  if (error) throw error
  return data
}
export const useFechasLibres = (turno: Turno | '') => useQuery({ queryKey: ['publico', 'fechas', turno], queryFn: () => leerFechas(turno as Turno), enabled: turno !== '' })

export type Resultado = { ok: true; folio: string; ultima: string; estimada: string }
export type Respuesta = Resultado | Falla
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

// Registro del personal. Si se corta la conexión no se sabe si se guardó: hay que verlo en la agenda antes de repetirlo.
type Registro = ReturnType<typeof paraEnviar> & { omitir: boolean }
async function registrar({ datos, sesiones, omitir }: Registro): Promise<Resultado | Falla> {
  const { r, data } = await llamar((bd) => bd.rpc('registrar_actividad', { p_datos: datos, p_sesiones: sesiones, p_omitir_regla: omitir }))
  if (!r.ok) return r.errores[0] === SIN_RED ? falla('No recibimos respuesta. Revisa en la agenda si el registro quedó guardado antes de intentarlo de nuevo.') : r
  const d = data as { folio?: string; ultima_visita?: string; fecha_estimada?: string }
  return { ok: true, folio: d.folio ?? '', ultima: d.ultima_visita ?? '', estimada: d.fecha_estimada ?? '' }
}
export const useRegistrar = () => useMutation({ mutationFn: registrar, gcTime: 0 })
