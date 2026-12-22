import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { supabase } from '../../compartido/supabase'
import Fechas from './Fechas'
import { leerPdf } from './lector-sep'

vi.mock('../../compartido/supabase', async (original) => ({ ...(await original<object>()), supabase: vi.fn() }))
vi.mock('./lector-sep', async (original) => ({ ...(await original<object>()), leerPdf: vi.fn() }))

const config = { matutino_inicio: '09:00:00', matutino_ultimo: '11:00:00', vespertino_inicio: '15:00:00', vespertino_ultimo: '16:00:00', calendario_desde: '2027-01-01', calendario_hasta: '2027-12-31' }
type FilaDia = { fecha: string; activo: boolean; motivo: string | null; actualizado_en: string; perfiles: { nombre: string } | null }
let dias: FilaDia[], visitas: object[], sinRed: boolean
const rpc = vi.fn()
const ponerDia = (fecha: string, activo: boolean, motivo: string | null, nombre: string | null = 'ANA') => {
  dias = [...dias.filter((d) => d.fecha !== fecha), { fecha, activo, motivo, actualizado_en: '2026-12-22T03:05:00Z', perfiles: nombre ? { nombre } : null }]
}
beforeEach(() => {
  dias = []; visitas = []; sinRed = false
  ponerDia('2027-01-01', false, 'DIA FESTIVO: AÑO NUEVO', null)
  rpc.mockReset().mockResolvedValue({ data: { ok: true }, error: null })
  vi.mocked(leerPdf).mockReset()
  const lista = (datos: () => object[]) => { const q = { gte: () => q, lte: () => q, order: () => q, range: async () => ({ data: datos(), error: null }) }; return q }
  vi.mocked(supabase).mockResolvedValue({
    rpc,
    from: (t: string) => ({ select: () => t === 'configuracion' ? { single: async () => sinRed ? { data: null, error: new Error('x') } : { data: config, error: null } } : lista(() => t === 'dias' ? dias : visitas) }),
  } as never)
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-21T18:00:00Z') })
})
const abrir = async () => {
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><Fechas /></QueryClientProvider>)
  await screen.findByText('Horario de atención')
}
const subir = (nombre: string, texto = '') => userEvent.upload(screen.getByLabelText('Archivo del calendario SEP'), new File([texto], nombre))
const boton = (name: string | RegExp) => screen.getByRole('button', { name })

test('abre en el primer mes del calendario y no deja salir de él', async () => {
  await abrir()
  expect(screen.getByText('Enero 2027')).toBeTruthy()
  expect((boton('Mes anterior') as HTMLButtonElement).disabled).toBe(true)
  expect(boton(/^viernes 1 de enero.*Inactiva, DIA FESTIVO: AÑO NUEVO/)).toBeTruthy()
  await userEvent.click(boton('Mes siguiente'))
  expect(boton('lunes 1 de febrero de 2027: Activa')).toBeTruthy()
})
test('desactivar un día y escribir el motivo', async () => {
  rpc.mockImplementation(async (_, p) => { ponerDia(p.p_fecha, p.p_activo, p.p_motivo?.toUpperCase() ?? null); return { data: { ok: true }, error: null } })
  await abrir()
  await userEvent.click(boton('martes 5 de enero de 2027: Activa'))
  const panel = within(screen.getByRole('dialog', { name: 'martes 5 de enero de 2027' }))
  await userEvent.click(panel.getByRole('button', { name: 'Marcar como inactiva' }))
  await userEvent.type(await panel.findByLabelText(/Motivo de inactividad/), 'Capacitacion')
  await userEvent.click(panel.getByRole('button', { name: 'Guardar motivo' }))
  await panel.findByText('Motivo guardado')
  expect(panel.getByText('Última edición: ANA · 21/12/2026 21:05')).toBeTruthy()
  expect(rpc.mock.calls).toEqual([
    ['marcar_dia', { p_fecha: '2027-01-05', p_activo: false, p_motivo: undefined }],
    ['marcar_dia', { p_fecha: '2027-01-05', p_activo: false, p_motivo: 'CAPACITACION' }],
  ])
  await userEvent.click(panel.getByRole('button', { name: 'Cerrar' }))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(boton(/5 de enero de 2027: Inactiva, CAPACITACION/)).toBeTruthy()
})
test('un día con visita no se puede desactivar, y se muestran los rechazos de la base de datos', async () => {
  visitas = [{ fecha: '2027-01-06', estado: 'cancelada' }, { fecha: '2027-01-06', estado: 'por_atender' }, { fecha: '2027-01-06', estado: 'cancelada' }]
  await abrir()
  await userEvent.click(boton(/6 de enero de 2027: Por atender/))
  expect(screen.getByText(/Este día tiene una visita/)).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Marcar como inactiva' })).toBeNull()
  await userEvent.click(boton('Cerrar'))
  rpc.mockResolvedValue({ data: { ok: false, errores: ['Ese día tiene una visita.'] }, error: null })
  await userEvent.click(boton(/jueves 7 de enero de 2027: Activa/))
  await userEvent.click(boton('Marcar como inactiva'))
  expect(await screen.findByText('Ese día tiene una visita.')).toBeTruthy()
})
test('horario: revisa antes de guardar', async () => {
  await abrir()
  const inicio = screen.getByLabelText('Matutino, primer inicio')
  await userEvent.clear(inicio); await userEvent.click(boton('Guardar horario'))
  expect(screen.getByText(/múltiplos de 30 minutos/)).toBeTruthy()
  expect(rpc).not.toHaveBeenCalled()
  await userEvent.type(inicio, '08:30'); await userEvent.click(boton('Guardar horario'))
  expect(rpc).toHaveBeenCalledWith('guardar_horario', { p_matutino_inicio: '08:30', p_matutino_ultimo: '11:00', p_vespertino_inicio: '15:00', p_vespertino_ultimo: '16:00' })
})
test('PDF: solo guarda los periodos que se dejan marcados', async () => {
  const dia = (fecha: string, tipo: 'cte' | 'vacaciones') => ({ fecha, tipo })
  vi.mocked(leerPdf).mockResolvedValue({ ok: true, ciclo: '2026-2027', desde: '2026-08-01', hasta: '2027-07-31', clases: 185, dudosos: ['2027-02-10'], dias: [dia('2026-12-21', 'vacaciones'), dia('2027-01-29', 'cte'), dia('2027-03-25', 'vacaciones'), dia('2027-03-26', 'vacaciones')] })
  rpc.mockResolvedValue({ data: { ok: true, dias: 2, filas_rechazadas: [], con_visita: [] }, error: null })
  await abrir(); await subir('calendario.pdf')
  await screen.findByText('Revisa las fechas del ciclo 2026-2027')
  expect(screen.queryByText(/21\/12\/2026/)).toBeNull() // fuera del calendario de la agenda
  expect(screen.getByText(/No se reconoció el color.*10\/02\/2027/)).toBeTruthy()
  await userEvent.click(screen.getByRole('checkbox', { name: /29\/01\/2027/ }))
  await userEvent.click(boton('Marcar 2 días como inactivos'))
  await screen.findByText('Se marcaron 2 días como inactivos.')
  expect(rpc).toHaveBeenCalledWith('cargar_calendario_sep', { p_filas: [{ fecha: '2027-03-25', motivo: 'VACACIONES' }, { fecha: '2027-03-26', motivo: 'VACACIONES' }] })
})
test('PDF: si falla al guardar, la revisión no se pierde', async () => {
  vi.mocked(leerPdf).mockResolvedValue({ ok: true, ciclo: '2026-2027', desde: '', hasta: '', clases: 185, dudosos: [], dias: [{ fecha: '2027-01-29', tipo: 'cte' }] })
  rpc.mockRejectedValue(new Error('sin red'))
  await abrir(); await subir('calendario.pdf')
  await userEvent.click(await screen.findByRole('button', { name: 'Marcar 1 día como inactivo' }))
  expect(await screen.findByText(/Revisa tu conexión e intenta/)).toBeTruthy()
  expect((boton('Marcar 1 día como inactivo') as HTMLButtonElement).disabled).toBe(false)
})
test('Excel o CSV: avisa qué filas se omitieron y qué días ya tenían visita', async () => {
  rpc.mockResolvedValue({ data: { ok: true, dias: 1, filas_rechazadas: [2], con_visita: ['2027-10-04'] }, error: null })
  await abrir(); await subir('fechas.csv', 'FECHA,MOTIVO\n04/10/2027,Prueba\n\nmañana,X\n')
  expect(await screen.findByText('Se desactivaron 1 día.')).toBeTruthy()
  expect(screen.getByText('Se omitieron filas con fechas no válidas: 4.')).toBeTruthy()
  expect(screen.getByText(/visitas agendadas en: 04\/10\/2027/)).toBeTruthy()
  expect(rpc.mock.calls[0]?.[1].p_filas[0]).toEqual({ fecha: '2027-10-04', desde: '', hasta: '', motivo: 'Prueba' })
  await subir('otra.csv', 'NOMBRE\nx\n')
  expect(await screen.findByText(/No se encontraron fechas/)).toBeTruthy()
  expect(rpc).toHaveBeenCalledTimes(1)
})
test('si no se puede leer, permite reintentar', async () => {
  sinRed = true
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><Fechas /></QueryClientProvider>)
  const reintentar = await screen.findByRole('button', { name: 'Reintentar' })
  sinRed = false
  await userEvent.click(reintentar)
  await waitFor(() => expect(screen.getByText('Enero 2027')).toBeTruthy())
})
