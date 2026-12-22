import { expect, test } from 'vitest'
import { horasDeInicio, rangoDeHoras } from '../../compartido/publico'
import { paraEnviar, reducir, repartir, revisarAsistentes, revisarPlantel, revisarTaller, sesionesNecesarias, situacion, VACIO, type Borrador } from './reglas'

const taller = { id: 'teatrino', nombre: 'A', corto: 'Teatrino', descripcion: '', duracion: 60, imagen: '' }
const b: Borrador = {
  ...VACIO, cct: '14EPR0001A', nivel: 'PRIMARIA', tipo_escuela: 'FEDERAL', escuela: 'X', turno: 'MATUTINO', calle_numero: 'X', cruces: 'X', colonia: 'X',
  municipio: 'GUADALAJARA', director: 'X', telefono: '3312345678', whatsapp: true, taller_id: 'teatrino', grupos_1: '1', ninas: '60', ninos: '60', docentes_m: '1',
}
const SIN = { aplica: false, ultima: '', desde: '' }

test('horas cada 30 minutos y hora de término', () => {
  expect(horasDeInicio({ primero: '09:00', ultimo: '11:00' })).toEqual(['09:00', '09:30', '10:00', '10:30', '11:00'])
  expect([rangoDeHoras('09:30', 60), rangoDeHoras('09:30', null)]).toEqual(['09:30 a 10:30 h', '09:30 h, sin hora de término'])
})
test('máximo 100 por sesión y reparto parejo', () => {
  expect(['100', '101', '200', '201'].map((ninas) => sesionesNecesarias({ ...b, ninas, ninos: '0' }))).toEqual([1, 2, 2, 3])
  expect(repartir(205, 3)).toEqual([69, 68, 68])
})
test('datos del plantel', () => {
  expect(revisarPlantel(b)).toEqual([])
  expect(revisarPlantel(VACIO).length).toBe(11)
  const falla = (o: Partial<Borrador>, re: RegExp) => { const e = revisarPlantel({ ...b, ...o }); expect(e).toHaveLength(1); expect(e[0]).toMatch(re) }
  falla({ cct: '14EPR001A' }, /CCT/); falla({ municipio: 'ZAPOPAN' }, /solo atendemos/); falla({ telefono: '331234567' }, /10 dígitos/)
  falla({ tipo_escuela: 'URBANA' }, /escuela urbana/); falla({ nivel: 'CDC', tipo_escuela: 'CDC' }, /número de CDC/); falla({ whatsapp: false }, /WhatsApp/); falla({ escuela: '  ' }, /nombre de la escuela/)
})
test('asistentes', () => {
  expect(revisarAsistentes(b)).toEqual([])
  expect(revisarAsistentes(VACIO)).toHaveLength(3)
  expect(revisarAsistentes({ ...b, hayFamilia: true })[0]).toMatch(/madres y padres/)
  expect(revisarAsistentes({ ...b, ninas: '10000' })[0]).toMatch(/9999/)
})
test('cambiar nivel, turno o asistentes ajusta lo que depende de ellos', () => {
  const con = ['2027-03-10', '2027-03-09'].reduce((x, fecha) => reducir(x, { tipo: 'fecha', fecha }), b)
  expect(con.sesiones.map((s) => s.fecha)).toEqual(['2027-03-09', '2027-03-10'])
  expect(reducir(con, { tipo: 'cambiar', datos: { ninas: '10' } }).sesiones).toHaveLength(1)
  expect(reducir(con, { tipo: 'cambiar', datos: { turno: 'VESPERTINO' } }).sesiones).toEqual([])
  expect(reducir(con, { tipo: 'cambiar', datos: { nivel: 'CDC' } }).tipo_escuela).toBe('CDC')
  expect(reducir(con, { tipo: 'cambiar', datos: { nivel: 'PREESCOLAR' } }).tipo_escuela).toBe('')
  expect(reducir(con, { tipo: 'fecha', fecha: '2027-03-09' }).sesiones).toEqual([{ fecha: '2027-03-10', hora: '' }])
})
test('regla de dos años: se cuenta hasta el día de la visita', () => {
  const fechas = ['2027-03-09', '2027-04-06', '2027-04-07']
  const regla = { aplica: true, ultima: '2025-04-01', desde: '2027-04-01' }
  expect(situacion(b, fechas, SIN)).toMatchObject({ libres: fechas, espera: false, regla: null })
  expect(situacion(b, fechas, regla)).toMatchObject({ libres: ['2027-04-06', '2027-04-07'], espera: false })
  expect(situacion(b, fechas, { ...regla, desde: '2027-04-07' }).espera).toBe(true) // necesita dos fechas y solo queda una
  expect(situacion(b, undefined, SIN).lista).toBe(false)
})
test('taller, fechas y horas', () => {
  const s = situacion(b, ['2027-03-09', '2027-03-10'], SIN), t = [taller]
  const con = (...x: [string, string][]) => ({ ...b, sesiones: x.map(([fecha, hora]) => ({ fecha, hora })) })
  expect(revisarTaller({ ...b, taller_id: '' }, t, s)[0]).toMatch(/Elige un taller/)
  expect(revisarTaller(b, t, { ...s, lista: false })[0]).toMatch(/Espera/)
  expect(revisarTaller(b, t, s)[0]).toMatch(/Elige 2 fechas/)
  expect(revisarTaller(con(['2027-03-09', '09:00'], ['2027-03-11', '09:00']), t, s)[0]).toMatch(/ya no está disponible/)
  expect(revisarTaller(con(['2027-03-09', '09:00'], ['2027-03-10', '']), t, s)[0]).toMatch(/hora de inicio/)
  expect(revisarTaller(con(['2027-03-09', '09:00'], ['2027-03-10', '09:30']), t, s)).toEqual([])
  expect(revisarTaller(b, t, { ...s, espera: true })).toEqual([])
})
test('no se envía lo que quedó oculto', () => {
  const { datos, sesiones } = paraEnviar({ ...b, familia_m: '5', numero_escuela: '9', sesiones: [{ fecha: 'x', hora: 'y' }] }, true)
  expect(datos).toMatchObject({ familia_m: 0, numero_escuela: '', ninas: 60, lista_espera: true, whatsapp: true, acepta_aviso: false })
  expect(sesiones).toEqual([])
})
