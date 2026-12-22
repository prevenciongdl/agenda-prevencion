const MARCA = '\u0001'

// MAYÚSCULAS sin acentos; la Ñ se conserva. La base de datos lo repite al guardar.
export const normalizar = (texto: unknown) =>
  String(texto).toUpperCase().replaceAll('Ñ', MARCA).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll(MARCA, 'Ñ')

export const correoValido = (correo: string) => /^[a-z0-9]+([.][a-z0-9]+)*@[a-z0-9]+([.][a-z0-9]+)+$/.test(correo)
export const CORREO_NO_VALIDO = 'El correo solo admite letras minúsculas, números, punto y arroba.'
