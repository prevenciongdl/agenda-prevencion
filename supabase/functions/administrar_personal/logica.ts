// deno-lint-ignore-file no-explicit-any
const falla = (...errores: string[]) => ({ ok: false, errores })

// 32 caracteres sin letras que se confundan (l, o, 0, 1)
const LETRAS = 'abcdefghijkmnpqrstuvwxyz23456789'
export const contrasenaTemporal = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(14)), (b) => LETRAS[b % 32]).join('')

const correoValido = (c: string) => /^[a-z0-9]+([.][a-z0-9]+)*@[a-z0-9]+([.][a-z0-9]+)+$/.test(c)

// comoUsuario: actúa con los permisos de quien llama. comoServidor: puede crear cuentas.
export async function administrar(datos: any, comoUsuario: any, comoServidor: any) {
  const { data: esSuper, error } = await comoUsuario.rpc('soy_super')
  if (error || esSuper !== true) return falla('Solo el super administrador puede hacer esto.')

  if (datos?.accion === 'alta') {
    const nombre = String(datos.nombre ?? '').trim()
    const correo = String(datos.correo ?? '').trim()
    if (!nombre || nombre.length > 200) return falla('Escribe el nombre.')
    if (!correoValido(correo)) return falla('El correo solo admite letras minúsculas, números, punto y arroba.')
    const contrasena = contrasenaTemporal()
    const alta = await comoServidor.auth.admin.createUser({
      email: correo, password: contrasena, email_confirm: true, user_metadata: { debe_cambiar: true },
    })
    if (alta.error) {
      return falla(alta.error.code === 'email_exists' ? 'Ese correo ya está registrado.' : 'No se pudo crear la cuenta. Intenta de nuevo.')
    }
    const id = alta.data.user.id
    const perfil = await comoUsuario.rpc('registrar_administrador', { p_id: id, p_nombre: nombre })
    if (perfil.error || !perfil.data?.ok) {
      // Sin perfil la cuenta no sirve: se quita para poder repetir el alta
      await comoServidor.auth.admin.deleteUser(id)
      return perfil.data?.errores ? perfil.data : falla('No se pudo registrar al administrador. Intenta de nuevo.')
    }
    return { ok: true, contrasena }
  }

  if (datos?.accion === 'restablecer') {
    // Comprueba que sea un administrador y lo anota en la bitácora
    const permiso = await comoUsuario.rpc('anotar_restablecimiento', { p_id: datos.id })
    if (permiso.error || !permiso.data?.ok) return permiso.data?.errores ? permiso.data : falla('No se encontró al administrador.')
    const contrasena = contrasenaTemporal()
    const cambio = await comoServidor.auth.admin.updateUserById(datos.id, { password: contrasena, user_metadata: { debe_cambiar: true } })
    if (cambio.error) return falla('No se pudo restablecer la contraseña. Intenta de nuevo.')
    return { ok: true, contrasena }
  }

  return falla('Acción no reconocida.')
}
