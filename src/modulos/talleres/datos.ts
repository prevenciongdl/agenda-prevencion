import { TODO, useCambio } from '../../compartido/cambios'
import { llamar } from '../../compartido/consultas'
import { falla, SIN_RED, supabase, type Resultado } from '../../compartido/supabase'
import { EXTENSIONES, type Cambios } from './reglas'

const guardar = async (id: string, datos: Cambios | { imagen: string | null }) => (await llamar((bd) => bd.rpc('guardar_taller', { p_id: id, p_datos: datos }))).r

// anterior: archivo que se deja de usar. archivo nulo: volver a la ilustración incluida en la página.
async function cambiarImagen({ id, anterior, archivo }: { id: string; anterior: string | null; archivo: File | null }): Promise<Resultado> {
  try {
    const espacio = (await supabase()).storage.from('talleres')
    // Nombre nuevo en cada cambio: con el mismo, los navegadores seguirían mostrando la imagen anterior
    const nombre = archivo && `${id}-${Date.now()}.${EXTENSIONES[archivo.type]}`
    if (nombre) {
      const { error } = await espacio.upload(nombre, archivo, { contentType: archivo.type, cacheControl: '31536000' })
      if (error) return falla('No se pudo subir la imagen. Revisa tu conexión e intenta de nuevo.')
    }
    const r = await guardar(id, { imagen: nombre })
    // Se borra la que quedó sin uso. Si no se puede, solo ocupa espacio: no se avisa.
    // Sin conexión no se sabe si el cambio llegó a guardarse, así que no se borra ninguna.
    const sobra = r.ok ? anterior : r.errores.includes(SIN_RED) ? null : nombre
    if (sobra) await espacio.remove([sobra]).catch(() => {})
    return r
  } catch { return falla(SIN_RED) }
}

export const useGuardarTextos = () => useCambio(TODO, ({ id, cambios }: { id: string; cambios: Cambios }) => guardar(id, cambios))
export const useCambiarImagen = () => useCambio(TODO, cambiarImagen)
export const useCambiarEstado = () => useCambio(TODO, async ({ id, activo }: { id: string; activo: boolean }) => (await llamar((bd) => bd.rpc('cambiar_estado_taller', { p_id: id, p_activo: activo }))).r)
