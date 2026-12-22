import type { SupabaseClient } from '@supabase/supabase-js'
import { comoResultado, falla, SIN_RED, supabase } from './supabase'
import type { Database, Json } from './tipos-bd'

const NO_SE_PUDO = 'No se pudo guardar. Intenta de nuevo; si sigue igual, sal y vuelve a entrar.'
// Llama a una función del personal. r: si se guardó o qué falló. data: la respuesta completa.
export async function llamar(hacer: (bd: SupabaseClient<Database>) => PromiseLike<{ data: Json; error: unknown; status: number }>) {
  try {
    const { data, error, status } = await hacer(await supabase())
    // Sin conexión, supabase-js no lanza el error: lo devuelve con estado 0
    if (error && status === 0) return { r: falla(SIN_RED), data: null }
    return { r: error ? falla(NO_SE_PUDO) : comoResultado(data ?? undefined, NO_SE_PUDO), data }
  } catch { return { r: falla(SIN_RED), data: null } }
}

// Supabase entrega hasta 1000 filas por consulta; esto pide las siguientes hasta terminar.
const PAGINA = 1000
export async function todas<T>(pedir: (desde: number, hasta: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const filas: T[] = []
  for (;;) {
    const { data, error } = await pedir(filas.length, filas.length + PAGINA - 1)
    if (error) throw error
    filas.push(...(data ?? []))
    if ((data?.length ?? 0) < PAGINA) return filas
  }
}
