import type { TallerDelPersonal } from '../../compartido/catalogo'

export type Textos = { nombre: string; corto: string; duracion: string; descripcion: string }
export const textosDe = (t: TallerDelPersonal): Textos => ({ nombre: t.nombre, corto: t.corto, duracion: t.duracion ? String(t.duracion) : '', descripcion: t.descripcion })

export function revisarTextos(x: Textos, soloPersonal: boolean) {
  const e: string[] = []
  if (!x.nombre.trim()) e.push('Escribe el nombre.')
  if (!x.corto.trim()) e.push('Escribe el nombre corto.')
  if (!x.descripcion.trim()) e.push('Escribe la carta descriptiva.')
  const minutos = Number(x.duracion)
  if (x.duracion ? minutos < 5 || minutos > 480 : !soloPersonal) e.push('La duración va de 5 a 480 minutos.')
  return e
}

export type Cambios = { nombre?: string; nombre_corto?: string; descripcion?: string; duracion_min?: number | null }
// Solo lo que cambió, para no pisar lo que otra persona haya editado mientras tanto
export function cambiosDe(t: TallerDelPersonal, x: Textos): Cambios {
  const nombre = x.nombre.trim(), corto = x.corto.trim(), descripcion = x.descripcion.trim(), duracion = x.duracion ? Number(x.duracion) : null
  return {
    ...(nombre !== t.nombre && { nombre }), ...(corto !== t.corto && { nombre_corto: corto }),
    ...(descripcion !== t.descripcion && { descripcion }), ...(duracion !== t.duracion && { duracion_min: duracion }),
  }
}

// Los mismos tipos y tamaño que acepta el espacio de imágenes en Supabase
export const EXTENSIONES: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }
export function revisarImagen({ type, size }: { type: string; size: number }) {
  if (!Object.hasOwn(EXTENSIONES, type)) return ['La imagen debe ser PNG, JPG o WEBP.']
  return size > 1.5e6 ? ['La imagen debe pesar menos de 1.5 MB.'] : []
}
