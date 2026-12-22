import { configurado, falla, SIN_RED, supabase, type Resultado } from '../../compartido/supabase'
import { abrirSesion, sesion } from '../../compartido/sesion'

export async function entrar(correo: string, contrasena: string): Promise<Resultado> {
  if (!configurado) return falla('El acceso del personal todavía no está configurado en este sitio.')
  try {
    const { data, error } = await (await supabase()).auth.signInWithPassword({ email: correo, password: contrasena })
    if (error) {
      if (error.code === 'invalid_credentials') return falla('El correo o la contraseña no son correctos.')
      if (error.status === 429) return falla('Demasiados intentos. Espera unos minutos e intenta de nuevo.')
      return falla(SIN_RED)
    }
    return (await abrirSesion(data.user)) ? { ok: true } : falla('Esta cuenta no tiene acceso o fue dada de baja.')
  } catch { return falla(SIN_RED) }
}

export async function cambiarContrasena(nueva: string): Promise<Resultado> {
  try {
    const { error } = await (await supabase()).auth.updateUser({ password: nueva, data: { debe_cambiar: false } })
    if (!error) {
      const perfil = sesion.leer()
      if (perfil) sesion.poner({ ...perfil, debeCambiar: false })
      return { ok: true }
    }
    if (error.code === 'same_password') return falla('La contraseña nueva debe ser distinta de la actual.')
    if (error.code === 'weak_password') return falla('Esa contraseña es muy fácil de adivinar. Elige otra.')
    if (error.code === 'reauthentication_needed' || error.status === 401 || error.status === 403) return falla('Por seguridad, sal, vuelve a entrar e intenta de nuevo.')
    return falla('No se pudo cambiar la contraseña. Intenta de nuevo.')
  } catch { return falla(SIN_RED) }
}
