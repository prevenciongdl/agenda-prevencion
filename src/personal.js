// Acceso y cuentas del personal en Supabase. La librería se carga solo cuando hace falta.
const URL_BASE = (import.meta.env.VITE_SUPABASE_URL || '').trim()
const CLAVE = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim()
const SESION = 'agenda-prevencion-sesion'

export const configurado = !!(URL_BASE && CLAVE)
export const haySesionGuardada = () => { try { return configurado && !!localStorage.getItem(SESION) } catch { return false } }

let cliente = null
async function sb() {
  if (!configurado) throw new Error('sin configurar')
  if (!cliente) {
    const { createClient } = await import('@supabase/supabase-js')
    cliente = createClient(new URL(URL_BASE).origin, CLAVE, { auth: { storageKey: SESION, detectSessionInUrl: false } })
  }
  return cliente
}

const SIN_RED = 'No se pudo conectar. Revisa tu conexión e intenta de nuevo.'
const falla = (...errores) => ({ ok: false, errores })

async function perfilDe(usuario) {
  const { data, error } = await (await sb()).from('perfiles').select('id,correo,nombre,rol,activo').eq('id', usuario.id).maybeSingle()
  if (error) throw error
  return data?.activo ? { ...data, debeCambiar: usuario.user_metadata?.debe_cambiar === true } : null
}

export async function entrar(correo, contrasena) {
  try {
    const c = await sb()
    const { data, error } = await c.auth.signInWithPassword({ email: correo, password: contrasena })
    if (error) {
      if (error.code === 'invalid_credentials') return falla('El correo o la contraseña no son correctos.')
      if (error.status === 429) return falla('Demasiados intentos. Espera unos minutos e intenta de nuevo.')
      return falla(SIN_RED)
    }
    const perfil = await perfilDe(data.user)
    if (!perfil) { await salir(); return falla('Esta cuenta no tiene acceso o fue dada de baja.') }
    return { ok: true, perfil }
  } catch { return falla(configurado ? SIN_RED : 'El acceso del personal todavía no está configurado en este sitio.') }
}

// Recupera la sesión al recargar la página; revisa de nuevo que la cuenta siga activa
export async function sesionActual() {
  try {
    const c = await sb()
    const { data, error } = await c.auth.getUser()
    if (error || !data.user) return null
    const perfil = await perfilDe(data.user)
    if (!perfil) await salir()
    return perfil
  } catch { return null }
}

export async function salir() {
  try { await (await sb()).auth.signOut({ scope: 'local' }) } catch { /* la sesión local se quita abajo */ }
  try { localStorage.removeItem(SESION) } catch { /* sin almacenamiento */ }
}

export async function cambiarContrasena(nueva) {
  try {
    const { error } = await (await sb()).auth.updateUser({ password: nueva, data: { debe_cambiar: false } })
    if (!error) return { ok: true }
    if (error.code === 'same_password') return falla('La contraseña nueva debe ser distinta de la actual.')
    if (error.code === 'weak_password') return falla('Esa contraseña es muy fácil de adivinar. Elige otra.')
    if (error.code === 'reauthentication_needed' || error.status === 401 || error.status === 403) return falla('Por seguridad, sal, vuelve a entrar e intenta de nuevo.')
    return falla('No se pudo cambiar la contraseña. Intenta de nuevo.')
  } catch { return falla(SIN_RED) }
}

export async function listarPersonal() {
  const { data, error } = await (await sb()).from('perfiles').select('id,correo,nombre,rol,activo,creado_en').order('creado_en')
  if (error) throw error
  return data
}

async function administrar(cuerpo) {
  try {
    const { data, error } = await (await sb()).functions.invoke('administrar_personal', { body: cuerpo })
    return error || !data ? falla('No se pudo completar. Intenta de nuevo; si sigue igual, sal y vuelve a entrar.') : data
  } catch { return falla(SIN_RED) }
}
export const darDeAlta = (nombre, correo) => administrar({ accion: 'alta', nombre, correo })
export const restablecer = id => administrar({ accion: 'restablecer', id })

export async function cambiarAcceso(id, activo) {
  try {
    const { data, error } = await (await sb()).rpc('cambiar_acceso', { p_id: id, p_activo: activo })
    return error ? falla('No se pudo cambiar el acceso. Intenta de nuevo.') : data
  } catch { return falla(SIN_RED) }
}
