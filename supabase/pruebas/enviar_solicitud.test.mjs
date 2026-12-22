// Pruebas de la función de servidor enviar_solicitud, sin conectarse a Cloudflare ni a Supabase.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { enviar } from '../functions/enviar_solicitud/logica.ts'

const cuerpo = (o = {}) => JSON.stringify({ datos: { cct: 'X' }, sesiones: [], verificacion: 'ficha', ...o })
function preparar(respuesta = { success: true, action: 'solicitud' }, guardado = { data: { ok: true, folio: 'PE-27-0001' }, error: null }) {
  const pedidos = [], creadas = []
  return {
    pedidos, creadas, secreto: 'secreto', ip: '1.2.3.4',
    pedir: async (url, o) => { pedidos.push([url, JSON.parse(o.body)]); if (respuesta instanceof Error) throw respuesta; return Response.json(respuesta) },
    crear: async (d, s) => { creadas.push([d, s]); return guardado },
  }
}

test('verifica con Cloudflare y después guarda', async () => {
  const s = preparar()
  assert.deepEqual(await enviar(cuerpo(), s), { ok: true, folio: 'PE-27-0001' })
  assert.deepEqual(s.pedidos, [['https://challenges.cloudflare.com/turnstile/v0/siteverify', { secret: 'secreto', response: 'ficha', remoteip: '1.2.3.4' }]])
  assert.deepEqual(s.creadas, [[{ cct: 'X' }, []]])
})
test('no guarda nada si la verificación falta, falla o es de otra página', async () => {
  for (const [texto, respuesta] of [[cuerpo({ verificacion: '' })], [cuerpo({ verificacion: 5 })], [cuerpo({ verificacion: 'x'.repeat(2049) })],
    [cuerpo(), { success: false }], [cuerpo(), { success: true, action: 'otra' }], [cuerpo(), new Error('sin red')], ['no es json'], ['null'], [cuerpo({ datos: null })], ['x'.repeat(20_001)]]) {
    const s = preparar(respuesta), r = await enviar(texto, s)
    assert.equal(r.ok, false); assert.equal(r.errores.length, 1); assert.equal(s.creadas.length, 0)
  }
})
test('sin la clave secreta no acepta solicitudes', async () => {
  const s = { ...preparar(), secreto: '' }
  assert.equal((await enviar(cuerpo(), s)).ok, false); assert.equal(s.creadas.length, 0)
})
test('no muestra errores internos de la base de datos', async () => {
  const r = await enviar(cuerpo(), preparar(undefined, { data: null, error: { message: 'detalle interno' } }))
  assert.equal(r.ok, false); assert.doesNotMatch(r.errores[0], /interno/)
})
test('devuelve tal cual los rechazos de las reglas', async () => {
  const rechazo = { ok: false, errores: ['El 01/06/2027 ya está ocupado, elige otra fecha.'] }
  assert.deepEqual(await enviar(cuerpo(), preparar(undefined, { data: rechazo, error: null })), rechazo)
})
