// deno-lint-ignore-file no-explicit-any
const falla = (...errores: string[]) => ({ ok: false, errores })
const VERIFICAR = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

type Servicios = {
  secreto: string
  ip?: string
  crear: (datos: any, sesiones: any) => PromiseLike<{ data: any; error: any }>
  pedir?: typeof fetch
}

export async function enviar(texto: string, { secreto, ip, crear, pedir = fetch }: Servicios) {
  if (texto.length > 20_000) return falla('La solicitud es demasiado grande.')
  let cuerpo: any
  try { cuerpo = JSON.parse(texto) } catch { cuerpo = null }
  const { datos, sesiones, verificacion } = cuerpo ?? {}
  if (!datos || typeof datos !== 'object') return falla('Faltan los datos de la solicitud.')
  // Sin la clave configurada no se acepta nada
  if (!secreto) return falla('El envío de solicitudes todavía no está configurado.')
  if (typeof verificacion !== 'string' || !verificacion || verificacion.length > 2048) return falla('Completa la verificación de seguridad.')

  try {
    const r = await pedir(VERIFICAR, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ secret: secreto, response: verificacion, remoteip: ip }),
      signal: AbortSignal.timeout(10_000),
    })
    const v = await r.json()
    if (v.success !== true || (v.action && v.action !== 'solicitud')) return falla('La verificación de seguridad venció o no es válida. Complétala de nuevo.')
  } catch { return falla('No se pudo comprobar la verificación de seguridad. Intenta de nuevo en unos minutos.') }

  const { data, error } = await crear(datos, sesiones ?? null)
  return error || !data ? falla('No se pudo guardar la solicitud. Intenta de nuevo en unos minutos.') : data
}
