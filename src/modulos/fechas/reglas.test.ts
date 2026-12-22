import { expect, test } from 'vitest'
import { diasDelMes, fechaLarga, momentoCorto, sumarDias, sumarMeses } from '../../compartido/fechas'
import { diasLibres, estadoDelDia, motivoDelDia, tieneVisita, type CalendarioEscolar, type Visita } from '../../compartido/calendario'
import { leerFecha } from '../../compartido/excel'
import { filasDeFechas, filasSep, horarioValido } from './reglas'

const horario = { matutinoInicio: '09:00', matutinoUltimo: '11:00', vespertinoInicio: '15:00', vespertinoUltimo: '16:00' }
const dia = (activo: boolean, motivo = '') => ({ activo, motivo, editadoPor: '', editadoEn: '' })
const visita = (estado: 'por_atender' | 'cancelada') => ({ estado, folio: 'PE-27-0001', hora_inicio: '09:00', escuela: 'X' }) as Visita
const c: CalendarioEscolar = {
  desde: '2027-01-01', hasta: '2027-12-31', horario, agenda: [],
  dias: { '2027-02-01': dia(false, 'DIA FESTIVO'), '2027-02-06': dia(true) },
  visitas: { '2027-02-03': visita('por_atender'), '2027-02-04': visita('cancelada') },
}

test('fechas: meses, años bisiestos y horas de Guadalajara', () => {
  expect(sumarDias('2027-12-31', 1)).toBe('2028-01-01')
  expect([sumarMeses('2027-01', -1), sumarMeses('2027-12', 1)]).toEqual(['2026-12', '2028-01'])
  expect([diasDelMes('2027-02').length, diasDelMes('2028-02').length]).toEqual([28, 29])
  expect(fechaLarga('2027-03-01')).toBe('lunes 1 de marzo de 2027')
  expect(momentoCorto('2027-01-01T05:59:00Z')).toBe('31/12/2026 23:59')
})
test('estado y motivo de cada día', () => {
  expect(['2027-02-02', '2027-02-01', '2027-02-07', '2027-02-06', '2027-02-03', '2027-02-04'].map((f) => estadoDelDia(c, f)))
    .toEqual(['activa', 'inactiva', 'inactiva', 'activa', 'por_atender', 'cancelada'])
  expect([motivoDelDia(c, '2027-02-01'), motivoDelDia(c, '2027-02-07'), motivoDelDia(c, '2027-02-06')]).toEqual(['DIA FESTIVO', 'FIN DE SEMANA', ''])
  expect([tieneVisita(c, '2027-02-03'), tieneVisita(c, '2027-02-04'), tieneVisita(c, '2027-02-02')]).toEqual([true, false, false])
})
test('días libres para el personal: activos, sin visita y después de hoy', () => {
  const libres = diasLibres(c, '2027-01-29')
  expect(libres.slice(0, 4)).toEqual(['2027-02-02', '2027-02-04', '2027-02-05', '2027-02-06'])
  expect(diasLibres(c, '2027-12-31')).toEqual([])
})
test('horario: cada 30 minutos y en orden', () => {
  expect(horarioValido(horario)).toBe(true)
  for (const mal of [{ matutinoInicio: '09:15' }, { matutinoInicio: '11:30' }, { vespertinoUltimo: '' }, { vespertinoUltimo: '14:30' }]) expect(horarioValido({ ...horario, ...mal })).toBe(false)
})
test('Excel: entiende los formatos de fecha y encabezados comunes', () => {
  expect([leerFecha(46645), leerFecha('4/10/2027'), leerFecha('04-10-2027'), leerFecha('2027-10-04'), leerFecha('pronto')]).toEqual(['2027-09-15', '2027-10-04', '2027-10-04', '2027-10-04', 'pronto'])
  const filas = [{ numero: 2, celdas: { ' Fecha ': '16/09/2027', Motivo: 'Independencia' } }]
  expect(filasSep(filas)).toEqual([{ fecha: '2027-09-16', desde: '', hasta: '', motivo: 'Independencia' }])
  expect(filasSep([{ numero: 2, celdas: { OTRA: 'x' } }])).toBeNull()
  expect(filasSep([])).toBeNull()
})
test('Excel completo: una fila por día del calendario', () => {
  const filas = filasDeFechas(c)
  expect(filas).toHaveLength(365)
  expect(filas[31]).toMatchObject({ FECHA: '01/02/2027', DIA: 'LUNES', ESTADO: 'INACTIVA', 'MOTIVO INACTIVA': 'DIA FESTIVO' })
  expect(filas[33]).toMatchObject({ DIA: 'MIERCOLES', ESTADO: 'POR ATENDER', FOLIO: 'PE-27-0001' })
})
