import { expect, test } from 'vitest'
import type { Visita } from '../../compartido/calendario'
import { avisosDeCarga, calcular, filasDeHistorial, filasParaCargar, graficas, hojasDeEstadisticas, indicadores, mesesEntre, nombrePeriodo, repiteDesde, resumenDeCarga, tituloDe } from './reglas'

const taller = (id: string, corto: string) => ({ id, nombre: 'Nombre', corto, descripcion: '', duracion: 60, imagen: '', soloPersonal: false, activo: true, archivo: null })
const talleres = [taller('teatrino', 'Teatrino'), taller('pasi', 'PASI'), taller('marcha', 'Marcha')]
const visita = (o: Partial<Visita>) => ({
  fecha: '2027-01-12', estado: 'atendida', ya_paso: true, taller_id: 'teatrino', cct: 'A', colonia: 'ANALCO', nivel: 'PRIMARIA', tipo_escuela: 'FEDERAL', turno: 'MATUTINO', ninas: 10, ninos: 5,
  docentes_m: 2, docentes_h: 1, docentes_mayores_m: 1, docentes_mayores_h: 0, familia_m: 3, familia_h: 1, familia_mayores_m: 0, familia_mayores_h: 1, ...o,
}) as Visita
const agenda = [
  visita({}), visita({ fecha: '2027-01-13', ninas: 40 }), visita({ fecha: '2027-02-09', cct: 'B', colonia: 'OBLATOS', taller_id: 'pasi', nivel: 'PREESCOLAR', ninas: 100, ninos: 0 }),
  visita({ fecha: '2027-02-10', estado: 'cancelada', colonia: 'OBLATOS' }), visita({ fecha: '2027-02-28', estado: 'por_atender', ya_paso: false, colonia: 'OBLATOS' }),
  visita({ fecha: '2027-02-12', estado: 'exhibicion', taller_id: 'marcha', ninas: 200, ninos: 100 }), visita({ fecha: '2027-02-26', estado: 'exhibicion', ya_paso: false, ninas: 900 }),
  visita({ fecha: '2027-03-01', ninas: 500 }),
]
const febrero = { desde: '2027-01', hasta: '2027-02', exhibiciones: false }

test('estadísticas: solo las atendidas del periodo, cada visita por separado', () => {
  const e = calcular(agenda, talleres, febrero)
  expect(e).toMatchObject({ visitas: 3, escuelas: 2, menores: 160, docentes: 12, familia: 15 })
  expect(e.colonias).toEqual([['ANALCO', 2], ['OBLATOS', 1]])
  expect(e.solicitudesPorColonia).toEqual([['ANALCO', 4], ['OBLATOS', 3]])
  expect(e.menoresPorTaller).toEqual([['PASI', 100], ['Teatrino', 60]])
  expect(e.menoresPorMes).toEqual([['Enero 2027', 60], ['Febrero 2027', 100]])
  expect(e.estados).toEqual([['Por atender', 1], ['Atendida', 3], ['Cancelada', 1], ['Exhibición', 2]])
  expect(tituloDe(e)).toBe('160 niñas, niños y adolescentes atendidos')
  expect(indicadores(e).map((k) => k.valor)).toEqual([160, 3, 12, 15, 2, 2])
})
test('las exhibiciones se incluyen a petición y solo si ya se realizaron', () => {
  expect(calcular(agenda, talleres, { ...febrero, exhibiciones: true })).toMatchObject({ visitas: 4, menores: 460 })
})
test('periodo sin visitas', () => {
  const e = calcular(agenda, talleres, { desde: '2027-06', hasta: '2027-06', exhibiciones: true })
  expect(tituloDe(e)).toBe('Estadísticas')
  expect(graficas(e).filter((g) => g.datos.some((d) => d[1] > 0))).toEqual([])
})
test('nombres de meses y periodos', () => {
  expect(mesesEntre('2027-11-01', '2028-01-31').map((m) => m.nombre)).toEqual(['Noviembre 2027', 'Diciembre 2027', 'Enero 2028'])
  expect(nombrePeriodo(febrero)).toBe('Enero a febrero 2027')
  expect(nombrePeriodo({ ...febrero, hasta: '2027-01' })).toBe('Enero 2027')
  expect(nombrePeriodo({ ...febrero, hasta: '2028-02' })).toBe('Enero 2027 a febrero 2028')
})
test('Excel de estadísticas', () => {
  const h = hojasDeEstadisticas(calcular(agenda, talleres, febrero))
  expect(h.Resumen?.[0]).toMatchObject({ PERIODO: 'Enero a febrero 2027', 'VISITAS ATENDIDAS': 3, 'NIÑAS': 150, 'NIÑOS': 10, 'MADRES (18-59)': 9 })
  expect(h.Talleres).toEqual([{ TALLER: 'Teatrino', 'VISITAS ATENDIDAS': 2, 'NIÑAS, NIÑOS Y ADOLESCENTES': 60 }, { TALLER: 'PASI', 'VISITAS ATENDIDAS': 1, 'NIÑAS, NIÑOS Y ADOLESCENTES': 100 }])
  expect(Object.keys(h).every((x) => `Est. ${x}`.length <= 31)).toBe(true) // límite de Excel para el nombre de una hoja
})
test('historial: columnas del archivo, fecha para repetir y avisos', () => {
  const filas = [{ numero: 2, celdas: { ' cct': ' 14epr0001a ', Taller: 'Teatrino', 'Fecha ': 46096 } }, { numero: 5, celdas: { CCT: 'X', TALLER: '', FECHA: '' } }]
  expect(filasParaCargar(filas)?.[0]).toEqual({ cct: '14epr0001a', escuela: '', nivel: '', turno: '', taller: 'Teatrino', fecha: '2026-03-15' })
  expect(filasParaCargar([{ numero: 2, celdas: { NOMBRE: 'X' } }])).toBeNull()
  expect([repiteDesde('2026-03-15'), repiteDesde('2024-02-29')]).toEqual(['2028-03-15', '2026-02-28'])
  const carga = { agregadas: 1, repetidas: 2, rechazadas: [{ fila: 2, motivo: 'CCT NO VALIDO' }] }
  expect(resumenDeCarga(carga)).toBe('Registros agregados: 1. Ya estaban: 2. Omitidos por corregir: 1.')
  expect(avisosDeCarga(carga, filas)).toEqual(['El CCT debe tener 10 caracteres, por ejemplo 14EPR0000X. Fila 5.'])
  expect(filasDeHistorial([{ id: 1, cct: 'A', escuela: null, nivel: null, turno: null, taller_id: 'pasi', fecha: '2025-10-14' }], talleres)[0]).toMatchObject({ TALLER: 'Nombre; PASI', FECHA: '14/10/2025', 'PUEDE REPETIR DESDE': '14/10/2027' })
})
