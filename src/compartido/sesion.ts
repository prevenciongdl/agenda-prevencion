import type { User } from '@supabase/supabase-js'
import { crearAlmacen, useAlmacen } from './almacen'
import { configurado, LLAVE_SESION, supabase } from './supabase'

export type Perfil = { id: string; correo: string; nombre: string; rol: 'admin' | 'super'; debeCambiar: boolean }

// Quién entró. null: nadie. La base de datos vuelve a revisar el rol en cada acción.
export const sesion = crearAlmacen<Perfil | null>(null)
export const useSesion = () => useAlmacen(sesion)

let vigilando = false
async function vigilarSalida() {
  if (vigilando) return
  vigilando = true
  // Cubre la sesión vencida y la salida desde otra pestaña
  ;(await supabase()).auth.onAuthStateChange((evento) => { if (evento === 'SIGNED_OUT') sesion.poner(null) })
}

// Abre la sesión solo si la cuenta tiene un perfil activo.
export async function abrirSesion(usuario: User): Promise<boolean> {
  const { data, error } = await (await supabase()).from('perfiles').select('id,correo,nombre,rol,activo').eq('id', usuario.id).maybeSingle()
  if (error) throw error
  if (!data?.activo) { await salir(); return false }
  await vigilarSalida()
  sesion.poner({
    id: data.id, correo: data.correo, nombre: data.nombre,
    rol: data.rol === 'super' ? 'super' : 'admin',
    debeCambiar: usuario.user_metadata.debe_cambiar === true,
  })
  return true
}

function haySesionGuardada() {
  try { return configurado && localStorage.getItem(LLAVE_SESION) !== null } catch { return false }
}

// Al recargar la página, recupera la sesión y revisa que la cuenta siga activa.
export async function restaurarSesion() {
  if (!haySesionGuardada()) return
  try {
    const { data } = await (await supabase()).auth.getUser()
    if (data.user) await abrirSesion(data.user)
  } catch { /* sin conexión: se ve la parte pública y la sesión queda guardada */ }
}

export async function salir() {
  try { await (await supabase()).auth.signOut({ scope: 'local' }) } catch { /* abajo se quita de todos modos */ }
  try { localStorage.removeItem(LLAVE_SESION) } catch { /* sin almacenamiento */ }
  sesion.poner(null)
}
