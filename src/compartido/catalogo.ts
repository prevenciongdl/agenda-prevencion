import { useQuery } from '@tanstack/react-query'
import { aTaller, type Taller } from './publico'
import { supabase } from './supabase'

// archivo: nombre de su imagen en Supabase
export type TallerDelPersonal = Taller & { activo: boolean; archivo: string | null }

// Todos los talleres y actividades, también los deshabilitados y los que solo registra el personal
export async function leerCatalogo(): Promise<TallerDelPersonal[]> {
  const bd = await supabase()
  const { data, error } = await bd.from('talleres').select('id,nombre,nombre_corto,descripcion,duracion_min,imagen,activo,solo_personal').order('orden')
  if (error) throw error
  return data.map((t) => ({ ...aTaller(bd, t), soloPersonal: t.solo_personal, activo: t.activo, archivo: t.imagen }))
}
export const useCatalogo = () => useQuery({ queryKey: ['catalogo'], queryFn: leerCatalogo })
