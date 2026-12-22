import { expect, test } from 'vitest'
import type { Visita } from '../../compartido/calendario'
import { porDia } from '../../compartido/calendario'
import type { Cambio, Espera } from './datos'
import { cambiosVisibles, contar, duracionDe, filasDeBitacora, filasDeEspera, filasDeSolicitudes, filtrar, textoDelCambio } from './reglas'

const taller = { id: 'teatrino', nombre: 'Aprendiendo', corto: 'Teatrino', descripcion: '', duracion: 60, imagen: '', soloPersonal: false, activo: true, archivo: null }
const visita = (o: Partial<Visita> = {}) => ({
  id: 'v1', solicitud_id: 's1', folio: 'PE-27-0001', numero: 1, total: 1, fecha: '2027-03-02', hora_inicio: '09:00', hora_fin: '10:00', estado: 'por_atender', taller_id: 'teatrino', cct: '14EPR0001A',
  escuela: 'NIÑOS HEROES', director: 'ANA', turno: 'MATUTINO', ninas: 10, ninos: 5, ninas_total: 10, ninos_total: 5, registrado_por: null, registrado_en: '2026-12-22T03:05:00Z', ...o,
}) as Visita
const cambio = (o: Partial<Cambio>) => ({ id: 1, tabla: 'sesiones', registro_id: 'v1', folio: 'PE-27-0001', accion: 'REAGENDADA', detalle: null, realizado_por: 'u1', realizado_en: '2026-12-22T03:05:00Z', ...o }) as Cambio
const contexto = { talleres: [taller], nombres: { u1: 'LUZ' } }

test('un día muestra la visita vigente antes que las canceladas', () => {
  const c = visita({ id: 'c', estado: 'cancelada' }), a = visita({ id: 'a' })
  expect(porDia([c, a])['2027-03-02']?.id).toBe('a')
  expect(porDia([a, c])['2027-03-02']?.id).toBe('a')
  expect(porDia([c])['2027-03-02']?.id).toBe('c')
})
test('buscar sin importar acentos y filtrar por estado', () => {
  const lista = [visita(), visita({ id: 'v2', folio: 'EX-27-0001', escuela: 'JUSTO SIERRA', estado: 'exhibicion' })]
  expect(filtrar(lista, ' niños héroes ', '').map((v) => v.id)).toEqual(['v1'])
  expect(filtrar(lista, 'ex-27', '').map((v) => v.id)).toEqual(['v2'])
  expect(filtrar(lista, '', 'exhibicion').map((v) => v.id)).toEqual(['v2'])
  expect(contar(lista)).toMatchObject({ por_atender: 1, exhibicion: 1, cancelada: 0 })
  expect([duracionDe(visita()), duracionDe(visita({ hora_fin: null }))]).toEqual([60, null])
})
test('registro de cambios en palabras claras', () => {
  const fecha = { antes: '2027-03-02', despues: '2027-03-09' }, hora_inicio = { antes: '09:00:00', despues: '10:30:00' }
  expect(textoDelCambio(cambio({ detalle: { fecha, hora_inicio } }))).toBe('REAGENDADA DEL 02/03/2027 09:00 AL 09/03/2027 10:30')
  expect(textoDelCambio(cambio({ detalle: { fecha } }))).toBe('REAGENDADA DEL 02/03/2027 AL 09/03/2027')
  expect(textoDelCambio(cambio({ detalle: { hora_inicio } }))).toBe('REAGENDADA DE LAS 09:00 A LAS 10:30')
  expect(textoDelCambio(cambio({ accion: 'MODIFICACION', detalle: { regla_omitida: { antes: false, despues: true } } }))).toBe('REGLA DE DOS AÑOS OMITIDA')
  expect(cambiosVisibles([cambio({ accion: 'REGISTRO' }), cambio({ tabla: 'solicitudes', accion: 'REGISTRO' })])).toHaveLength(1)
})
test('Excel: solicitudes, lista de espera y bitácora', () => {
  const cambios = [cambio({ id: 1, tabla: 'solicitudes', registro_id: 's1', accion: 'REGISTRO', realizado_por: null }), cambio({ id: 5, accion: 'CANCELADA' })]
  expect(filasDeSolicitudes([visita({ hora_fin: null })], cambios, contexto)[0]).toMatchObject({
    FOLIO: 'PE-27-0001', SESION: '1/1', FECHA: '02/03/2027', 'HORA FIN': 'INDEFINIDA', 'TALLER O ACTIVIDAD': 'Aprendiendo; Teatrino', ESTADO: 'POR ATENDER', 'ASISTENTES EN ESTA SESION': 15,
    REGISTRO: '21/12/2026', 'REGISTRADO POR': 'DOCENTE (FORMULARIO PUBLICO)', 'ULTIMO CAMBIO': 'CANCELADA', 'ULTIMO CAMBIO POR': 'LUZ' })
  expect(filasDeEspera([{ ...visita(), folio: 'LE-27-0001', situacion: 'retirada', ultima_visita: '2026-02-17', fecha_estimada: '2028-02-17' } as unknown as Espera], contexto)[0]).toMatchObject({ FOLIO: 'LE-27-0001', SITUACION: 'RETIRADA', 'FECHA APROXIMADA': '17/02/2028' })
  expect(filasDeBitacora([cambio({ tabla: 'dias', registro_id: '2027-01-01', folio: null, accion: 'REGISTRO', realizado_por: null }), cambio({ detalle: { nota: { antes: null, despues: 'X' } }, accion: 'NOTA ACTUALIZADA' })], { u1: 'LUZ' })).toMatchObject([
    { REALIZO: 'CARGA INICIAL', SECCION: 'FECHAS', REGISTRO: '01/01/2027' }, { REALIZO: 'LUZ', SECCION: 'VISITAS', ACCION: 'NOTA ACTUALIZADA', DETALLE: 'nota: VACIO → X' }])
})
