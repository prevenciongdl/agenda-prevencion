import { CORREO_NO_VALIDO, correoValido } from '../../compartido/texto'

export function revisarAcceso(correo: string, contrasena: string) {
  const errores: string[] = []
  if (!correoValido(correo)) errores.push(CORREO_NO_VALIDO)
  if (!contrasena) errores.push('Escribe tu contraseña.')
  return errores
}

export function revisarContrasenaNueva(nueva: string, repetida: string) {
  if (!/^[a-z0-9]{8,}$/.test(nueva)) return ['La contraseña debe tener al menos 8 caracteres, solo letras minúsculas y números.']
  return nueva === repetida ? [] : ['Las contraseñas no coinciden.']
}
