import { CORREO_NO_VALIDO, correoValido } from '../../compartido/texto'

export function revisarAlta({ nombre, correo }: { nombre: string; correo: string }, registrados: { correo: string }[]) {
  const errores: string[] = []
  if (!nombre) errores.push('Escribe el nombre.')
  if (!correoValido(correo)) errores.push(CORREO_NO_VALIDO)
  else if (registrados.some((a) => a.correo === correo)) errores.push('Ese correo ya está registrado.')
  return errores
}
