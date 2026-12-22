import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database, Json } from './tipos-bd'

const URL_BASE = (import.meta.env.VITE_SUPABASE_URL ?? '').trim()
const CLAVE = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim()
export const LLAVE_SESION = 'agenda-prevencion-sesion'
export const configurado = Boolean(URL_BASE && CLAVE)

// Conexión única. La librería se descarga solo cuando hace falta.
let conexion: Promise<SupabaseClient<Database>> | undefined
export function supabase() {
  conexion ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient<Database>(new URL(URL_BASE).origin, CLAVE, { auth: { storageKey: LLAVE_SESION, detectSessionInUrl: false } }))
  // Si la descarga falla, el siguiente intento vuelve a probar
  conexion.catch(() => { conexion = undefined })
  return conexion
}

export type Falla = { ok: false; errores: string[] }
export type Resultado<T = object> = ({ ok: true } & T) | Falla

export const SIN_RED = 'No se pudo conectar. Revisa tu conexión e intenta de nuevo.'
export const falla = (...errores: string[]): Falla => ({ ok: false, errores })

// Las funciones de la base de datos responden {ok, errores}; aquí se comprueba antes de confiar en la respuesta.
export function comoResultado(respuesta: Json | undefined, siFalla: string): Resultado {
  if (respuesta && typeof respuesta === 'object' && !Array.isArray(respuesta)) {
    if (respuesta.ok === true) return { ok: true }
    if (Array.isArray(respuesta.errores)) return falla(...respuesta.errores.map(String))
  }
  return falla(siFalla)
}
