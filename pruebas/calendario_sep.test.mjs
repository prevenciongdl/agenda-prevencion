// Pruebas del lector del calendario SEP con calendarios dibujados, sin el PDF original.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { leerImagen, periodos, cicloDelNombre } from '../src/calendario-sep.js'

const C = { verde: [31, 91, 78], guinda: [105, 28, 50], rosa: [200, 120, 140], gris: [152, 153, 155], azul: [0, 158, 226], dorado: [196, 152, 80], negro: [0, 0, 0], tinta: [20, 20, 20], raro: [120, 60, 200] }
const HOY = new Date(2026, 11, 21)

// marcas: {fecha: color | 'circulo' | 'flecha' | 'anillo'}
function dibujar(anio, marcas = {}, { ancho = 1500, dx = 0, meses = 12 } = {}) {
  const alto = Math.round(ancho * 1.4), data = new Uint8ClampedArray(ancho * alto * 4).fill(255)
  const punto = (x, y, [r, g, b]) => { const i = (Math.round(y) * ancho + Math.round(x)) * 4; data[i] = r; data[i + 1] = g; data[i + 2] = b }
  const caja = (x0, y0, x1, y1, c) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) punto(x, y, c) }
  const w = ancho * 0.217, paso = w / 7, h = w * 0.1105
  for (let i = 0; i < meses; i++) {
    const m = (7 + i) % 12, a = anio + (i > 4 ? 1 : 0), x0 = ancho * (0.029 + (i % 3) * 0.232) + dx, y0 = ancho * (0.3 + Math.floor(i / 3) * 0.2)
    caja(x0, y0, x0 + w, y0 + h, C.guinda); caja(x0, y0 + h, x0 + w, y0 + 2 * h, C.dorado)
    const ini = new Date(a, m, 1).getDay(), n = new Date(a, m + 1, 0).getDate()
    for (let d = 1; d <= n; d++) {
      const p = ini + d - 1, cx = x0 + paso * (p % 7 + 0.5), cy = y0 + 2 * h + h * (Math.floor(p / 7) + 0.5)
      const k = `${a}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`, q = marcas[k]
      if (q === 'circulo' || q === 'anillo') { const r = h * 0.47; for (let y = -r; y < r; y++) for (let x = -r; x < r; x++) { const z = Math.hypot(x, y); if (z < r && (q === 'circulo' || z > r * 0.85)) punto(cx + x, cy + y, C.negro) } }
      else if (q === 'flecha') caja(cx - paso * 0.5, cy - h * 0.45, cx + paso * 0.3, cy + h * 0.45, C.negro)
      else if (q) caja(cx - paso / 2, cy - h / 2, cx + paso / 2, cy + h / 2, C[q])
      caja(cx - paso * 0.15, cy - h * 0.2, cx - paso * 0.05, cy + h * 0.2, q && q !== 'anillo' ? [255, 255, 255] : C.tinta)
    }
  }
  return { data, width: ancho, height: alto }
}
const tipo = (r, k) => r.dias.find(d => d.fecha === k)?.tipo

test('reconoce cada tipo de día y deja con clases lo demás', () => {
  const r = leerImagen(dibujar(2026, { '2026-08-31': 'flecha', '2026-09-07': 'anillo', '2026-09-16': 'circulo', '2026-08-24': 'guinda', '2027-01-29': 'rosa', '2027-03-22': 'gris', '2027-03-05': 'azul', '2027-07-12': 'verde', '2027-05-01': 'circulo' }), 2026, HOY)
  assert.equal(r.ciclo, '2026-2027'); assert.deepEqual(r.dudosos, [])
  assert.deepEqual(Object.fromEntries(r.dias.map(d => [d.fecha, d.tipo])), { '2026-08-24': 'cte_intensivo', '2026-09-16': 'suspension', '2027-01-29': 'cte', '2027-03-05': 'calificaciones', '2027-03-22': 'vacaciones', '2027-07-12': 'receso' })
})
test('funciona con otros tamaños y márgenes', () => {
  for (const o of [{ ancho: 900 }, { ancho: 2200 }, { dx: 40 }]) assert.equal(tipo(leerImagen(dibujar(2026, { '2027-01-06': 'circulo' }, o), 2026, HOY), '2027-01-06'), 'suspension')
})
test('deduce el ciclo por el acomodo de los días, aunque el nombre del archivo esté mal', () => {
  for (const [anio, pista] of [[2026, undefined], [2027, undefined], [2025, undefined], [2026, 2025], [2027, 2026]]) assert.equal(leerImagen(dibujar(anio), pista, HOY).ciclo, `${anio}-${anio + 1}`)
})
test('un color desconocido se avisa; no se adivina', () => {
  const r = leerImagen(dibujar(2026, { '2027-02-10': 'raro' }), 2026, HOY)
  assert.deepEqual(r.dudosos, ['2027-02-10']); assert.equal(r.dias.length, 0)
})
test('rechaza archivos que no son el calendario', () => {
  assert.equal(leerImagen({ data: new Uint8ClampedArray(400 * 400 * 4).fill(255), width: 400, height: 400 }, 2026, HOY).ok, false)
  assert.equal(leerImagen(dibujar(2026, {}, { meses: 11 }), 2026, HOY).ok, false)
})
test('junta periodos saltando fines de semana y nombra los festivos', () => {
  const d = (fecha, tipo) => ({ fecha, tipo })
  const p = periodos([d('2027-03-15', 'suspension'), d('2027-03-25', 'vacaciones'), d('2027-03-26', 'vacaciones'), d('2027-03-29', 'vacaciones'), d('2027-03-31', 'vacaciones'), d('2027-01-06', 'suspension')])
  assert.deepEqual(p.map(x => [x.desde, x.hasta, x.dias.length]), [['2027-03-15', '2027-03-15', 1], ['2027-03-25', '2027-03-29', 3], ['2027-03-31', '2027-03-31', 1], ['2027-01-06', '2027-01-06', 1]])
  assert.match(p[0].motivo, /BENITO JUAREZ/); assert.equal(p[3].motivo, 'SUSPENSION DE LABORES DOCENTES')
})
test('lee el ciclo del nombre del archivo', () => {
  assert.equal(cicloDelNombre('calendario_escolar_2026_2027.pdf'), 2026); assert.equal(cicloDelNombre('Calendario 2027-28.pdf'), 2027)
  for (const n of ['calendario.pdf', 'calendario_2026_2029.pdf', '20260715.pdf']) assert.equal(cicloDelNombre(n), undefined)
})
