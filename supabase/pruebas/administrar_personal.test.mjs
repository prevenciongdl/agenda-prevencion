// Pruebas de la función de servidor con cuentas simuladas: no se conectan a Supabase.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { administrar, contrasenaTemporal } from '../functions/administrar_personal/logica.ts'

function simular({ esSuper = true, perfil = { data: { ok: true } }, errorAlta = null, permiso = { data: { ok: true } } } = {}) {
  const hechos = []
  const usuario = { rpc: async (n, p) => { hechos.push([n, p]); return n === 'soy_super' ? { data: esSuper } : n === 'registrar_administrador' ? perfil : permiso } }
  const servidor = { auth: { admin: {
    createUser: async d => { hechos.push(['createUser', d]); return errorAlta ? { error: errorAlta } : { data: { user: { id: 'u1' } } } },
    deleteUser: async id => { hechos.push(['deleteUser', id]); return {} },
    updateUserById: async (id, d) => { hechos.push(['updateUserById', id, d]); return {} } } } }
  return { hechos, llamar: d => administrar(d, usuario, servidor), nombres: () => hechos.map(h => h[0]) }
}
const alta = { accion: 'alta', nombre: 'Ana', correo: 'ana1@prueba.mx' }

test('quien no es super no crea ni restablece nada', async () => {
  for (const esSuper of [false, null, 'true']) for (const d of [alta, { accion: 'restablecer', id: 'x' }, null]) {
    const s = simular({ esSuper })
    assert.equal((await s.llamar(d)).ok, false); assert.deepEqual(s.nombres(), ['soy_super'])
  }
})
test('alta: crea la cuenta, el perfil y una contraseña que debe cambiarse', async () => {
  const s = simular(), r = await s.llamar(alta)
  assert.equal(r.ok, true); assert.match(r.contrasena, /^[a-z0-9]{14}$/)
  const d = s.hechos.find(h => h[0] === 'createUser')[1]
  assert.equal(d.password, r.contrasena); assert.equal(d.email_confirm, true); assert.equal(d.user_metadata.debe_cambiar, true)
})
test('si el perfil falla, no deja una cuenta suelta', async () => {
  for (const perfil of [{ error: {} }, { data: { ok: false, errores: ['x'] } }]) {
    const s = simular({ perfil }); assert.equal((await s.llamar(alta)).ok, false); assert.equal(s.nombres().at(-1), 'deleteUser')
  }
})
test('correo repetido o no válido', async () => {
  assert.match((await simular({ errorAlta: { code: 'email_exists' } }).llamar(alta)).errores[0], /ya está registrado/)
  for (const correo of ['', 'ANA@prueba.mx', 'ana', 'a na@prueba.mx']) { const s = simular(); assert.equal((await s.llamar({ ...alta, correo })).ok, false); assert.ok(!s.nombres().includes('createUser')) }
})
test('restablecer: solo a administradores', async () => {
  const no = simular({ permiso: { data: { ok: false, errores: ['No se encontró al administrador.'] } } })
  assert.equal((await no.llamar({ accion: 'restablecer', id: 'x' })).ok, false); assert.ok(!no.nombres().includes('updateUserById'))
  const si = simular(), r = await si.llamar({ accion: 'restablecer', id: 'u2' })
  assert.equal(r.ok, true); assert.equal(si.hechos.at(-1)[1], 'u2'); assert.equal(si.hechos.at(-1)[2].password, r.contrasena)
})
test('las contraseñas temporales no se repiten', () => assert.equal(new Set(Array.from({ length: 1000 }, contrasenaTemporal)).size, 1000))
