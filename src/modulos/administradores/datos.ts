import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { diaLocal } from '../../compartido/fechas'
import { comoResultado, falla, SIN_RED, supabase, type Resultado } from '../../compartido/supabase'

export type Administrador = { id: string; correo: string; nombre: string; esSuper: boolean; activo: boolean; alta: string }
export type ConContrasena = Resultado<{ contrasena: string }>

const LISTA = ['administradores']

export async function listarAdministradores(): Promise<Administrador[]> {
  const { data, error } = await (await supabase()).from('perfiles').select('id,correo,nombre,rol,activo,creado_en').order('creado_en')
  if (error) throw error
  return data.map((p) => ({ id: p.id, correo: p.correo, nombre: p.nombre, esSuper: p.rol === 'super', activo: p.activo, alta: diaLocal(p.creado_en) }))
}

// Función de servidor: crear cuentas requiere la clave secreta, que nunca llega a la página.
async function administrarPersonal(cuerpo: Record<string, string>): Promise<ConContrasena> {
  const NO_SE_PUDO = 'No se pudo completar. Intenta de nuevo; si sigue igual, sal y vuelve a entrar.'
  try {
    const { data, error } = await (await supabase()).functions.invoke('administrar_personal', { body: cuerpo })
    if (error) return falla(NO_SE_PUDO)
    const r = comoResultado(data, NO_SE_PUDO)
    if (!r.ok) return r
    return typeof data.contrasena === 'string' ? { ok: true, contrasena: data.contrasena } : falla(NO_SE_PUDO)
  } catch { return falla(SIN_RED) }
}

async function cambiarAcceso({ id, activo }: { id: string; activo: boolean }): Promise<Resultado> {
  const NO_SE_PUDO = 'No se pudo cambiar el acceso. Intenta de nuevo.'
  try {
    const { data, error } = await (await supabase()).rpc('cambiar_acceso', { p_id: id, p_activo: activo })
    return error ? falla(NO_SE_PUDO) : comoResultado(data, NO_SE_PUDO)
  } catch { return falla(SIN_RED) }
}

export const useAdministradores = () => useQuery({ queryKey: LISTA, queryFn: listarAdministradores })

// Después de cada cambio se vuelve a consultar la lista.
function useCambio<D, R>(hacer: (datos: D) => Promise<R>) {
  const cache = useQueryClient()
  // gcTime 0: la contraseña temporal no se queda en memoria
  return useMutation({ mutationFn: hacer, gcTime: 0, onSettled: () => cache.invalidateQueries({ queryKey: LISTA }) })
}
export const useAlta = () => useCambio((d: { nombre: string; correo: string }) => administrarPersonal({ accion: 'alta', ...d }))
export const useRestablecer = () => useCambio((id: string) => administrarPersonal({ accion: 'restablecer', id }))
export const useCambiarAcceso = () => useCambio(cambiarAcceso)
