import type { ReactElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { descargarExcel } from '../../compartido/excel'
import { supabase } from '../../compartido/supabase'
import { descargarTodo } from '../../descargas'
import Estadisticas from './Estadisticas'
import Historial from './Historial'

vi.mock('../../compartido/supabase', async (original) => ({ ...(await original<object>()), supabase: vi.fn() }))
vi.mock('../../compartido/excel', async (original) => ({ ...(await original<object>()), descargarExcel: vi.fn(async () => ({ ok: true })) }))

const visita = (o: object) => ({ id: 'v1', solicitud_id: 's1', folio: 'PE-27-0001', numero: 1, total: 1, fecha: '2027-01-12', hora_inicio: '09:00:00', hora_fin: '10:00:00', estado: 'atendida', ya_paso: true, taller_id: 'teatrino', cct: 'A',
  colonia: 'ANALCO', nivel: 'PRIMARIA', tipo_escuela: 'FEDERAL', turno: 'MATUTINO', ninas: 10, ninos: 5, docentes_m: 1, docentes_h: 0, docentes_mayores_m: 0, docentes_mayores_h: 0, familia_m: 0, familia_h: 0, familia_mayores_m: 0, familia_mayores_h: 0,
  registrado_en: '2026-12-22T03:05:00Z', ...o })
const u = userEvent.setup({ delay: null })
const rpc = vi.fn()
let tablas: Record<string, object[]>
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2027-02-20T18:00:00Z') })
  vi.mocked(descargarExcel).mockClear()
  tablas = {
    agenda: [visita({}), visita({ id: 'v2', fecha: '2027-02-09', ninas: 40 }), visita({ id: 'v3', fecha: '2027-02-10', estado: 'exhibicion', ninas: 100 })], dias: [], perfiles: [], solicitudes: [], bitacora: [], historial_visitas: [],
    talleres: [{ id: 'teatrino', nombre: 'Aprendiendo', nombre_corto: 'Teatrino', descripcion: '', duracion_min: 60, imagen: null, activo: true, solo_personal: false }],
    configuracion: [{ matutino_inicio: '09:00:00', matutino_ultimo: '11:00:00', vespertino_inicio: '15:00:00', vespertino_ultimo: '16:00:00', calendario_desde: '2027-01-01', calendario_hasta: '2027-12-31' }],
  }
  rpc.mockReset()
  vi.mocked(supabase).mockResolvedValue({
    rpc,
    from: (t: string) => {
      const r = async () => ({ data: tablas[t], error: null })
      const q: Record<string, unknown> = { range: r, single: async () => ({ data: tablas[t]?.[0], error: null }), then: (a: never, b: never) => r().then(a, b) }
      for (const m of ['select', 'gte', 'lte', 'order', 'like']) q[m] = () => q
      return q
    },
  } as never)
})
const abrir = (pantalla: ReactElement) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{pantalla}</QueryClientProvider>)
const titulo = () => screen.getByRole('heading', { level: 1 }).textContent

test('estadísticas: del inicio del calendario al mes actual, y cambia con el periodo', async () => {
  abrir(<Estadisticas />)
  await screen.findByText('Visitas atendidas', { selector: 'span' })
  expect(titulo()).toBe('60 niñas, niños y adolescentes atendidos')
  await u.click(screen.getByRole('checkbox', { name: /Incluir exhibiciones/ }))
  expect(titulo()).toBe('165 niñas, niños y adolescentes atendidos')
  // Un "desde" posterior al "hasta" mueve los dos
  await u.selectOptions(screen.getByLabelText('Desde'), '2027-05')
  expect((screen.getByLabelText('Hasta') as HTMLSelectElement).value).toBe('2027-05')
  expect(titulo()).toBe('Estadísticas')
  expect(screen.getAllByText('Sin datos en este periodo.').length).toBeGreaterThan(5)
})
test('historial: carga un archivo, explica lo omitido y actualiza la lista', async () => {
  abrir(<Historial />)
  await screen.findByText(/Todavía no hay registros/)
  rpc.mockImplementation(async () => {
    tablas.historial_visitas = [{ id: 1, cct: '14EPR0001A', escuela: 'X', nivel: 'PRIMARIA', turno: 'MATUTINO', taller_id: 'teatrino', fecha: '2026-03-15' }]
    return { data: { ok: true, agregadas: 1, repetidas: 0, rechazadas: [{ fila: 2, motivo: 'TALLER NO RECONOCIDO' }] }, error: null, status: 200 }
  })
  const campo = screen.getByLabelText(/Cargar archivo Excel/)
  await u.upload(campo, new File(['CCT,ESCUELA,TALLER,FECHA\n14EPR0001A,X,TEATRINO,15/03/2026\n14EPR0002A,Y,OTRO,04/10/2026\n'], 'h.csv', { type: 'text/csv' }))
  await screen.findByText('Registros agregados: 1. Omitidos por corregir: 1.')
  expect(screen.getByText(/El taller debe llevar su nombre corto.*Fila 3\./)).toBeTruthy()
  expect(rpc.mock.calls[0]).toEqual(['cargar_historial', { p_filas: [expect.objectContaining({ cct: '14EPR0001A', fecha: '2026-03-15' }), expect.objectContaining({ taller: 'OTRO', fecha: '2026-10-04' })] }])
  expect(await screen.findByRole('cell', { name: '15/03/2028' })).toBeTruthy()
  await u.upload(campo, new File(['NOMBRE\nX\n'], 'otro.csv', { type: 'text/csv' }))
  await screen.findByText(/No se encontraron registros/)
  expect(rpc).toHaveBeenCalledTimes(1)
})
test('descargar todo reúne lo guardado y las estadísticas', async () => {
  expect((await descargarTodo()).ok).toBe(true)
  const hojas = vi.mocked(descargarExcel).mock.calls[0]?.[1] ?? {}
  for (const h of ['Solicitudes', 'Lista de espera', 'Bitacora de cambios', 'Historial', 'Fechas', 'Est. Resumen', 'Est. Colonias', 'Talleres', 'Horarios', 'Administradores']) expect(Object.keys(hojas)).toContain(h)
  expect(hojas['Est. Resumen']?.[0]).toMatchObject({ 'VISITAS ATENDIDAS': 2 })
})
