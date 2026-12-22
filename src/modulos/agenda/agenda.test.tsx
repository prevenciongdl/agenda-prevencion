import type { ReactElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { registroPedido } from '../../compartido/calendario'
import { supabase } from '../../compartido/supabase'
import Agenda from './Agenda'
import Solicitudes from './Solicitudes'

vi.mock('../../compartido/supabase', async (original) => ({ ...(await original<object>()), supabase: vi.fn() }))

const escuela = {
  taller_id: 'teatrino', cct: '14EPR0001A', nivel: 'PRIMARIA', tipo_escuela: 'URBANA', numero_escuela: '45', escuela: 'JUSTO SIERRA', turno: 'MATUTINO', calle_numero: 'MEDRANO 1', cruces: 'A Y B', colonia: 'ANALCO',
  municipio: 'GUADALAJARA', director: 'JOSE', telefono: '3312345678', grupos_1: 1, grupos_2: 0, grupos_3: 0, grupos_4: 0, grupos_5: 0, grupos_6: 0, docentes_m: 1, docentes_h: 0, docentes_mayores_m: 0, docentes_mayores_h: 0,
  familia_m: 0, familia_h: 0, familia_mayores_m: 0, familia_mayores_h: 0, registrado_por: null, registrado_en: '2026-12-22T03:05:00Z',
}
const visita = (o: object) => ({ ...escuela, id: 'v1', solicitud_id: 's1', folio: 'PE-27-0001', numero: 1, total: 1, fecha: '2027-01-12', hora_inicio: '09:00:00', hora_fin: '10:00:00', estado: 'por_atender', ya_paso: false,
  ninas: 10, ninos: 5, ninas_total: 10, ninos_total: 5, nota: null, nota_por: null, nota_en: null, fecha_anterior: null, hora_anterior: null, regla_omitida: false, ...o })
const u = userEvent.setup({ delay: null })
const rpc = vi.fn()
let tablas: Record<string, object[]>, regla: object
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-21T18:00:00Z') })
  registroPedido.poner(null)
  regla = { aplica: false }
  tablas = {
    agenda: [visita({})], dias: [], perfiles: [{ id: 'u1', nombre: 'LUZ' }], solicitudes: [], bitacora: [{ id: 1, tabla: 'solicitudes', registro_id: 's1', folio: 'PE-27-0001', accion: 'REGISTRO', detalle: null, realizado_por: null, realizado_en: '2026-12-22T03:05:00Z' }],
    talleres: [{ id: 'teatrino', nombre: 'Aprendiendo', nombre_corto: 'Teatrino', descripcion: '', duracion_min: 60, imagen: null, activo: true, solo_personal: false }],
    configuracion: [{ matutino_inicio: '09:00:00', matutino_ultimo: '11:00:00', vespertino_inicio: '15:00:00', vespertino_ultimo: '16:00:00', calendario_desde: '2027-01-01', calendario_hasta: '2027-12-31' }],
  }
  rpc.mockReset().mockImplementation(async (f: string) => ({ data: f === 'revisar_regla' ? regla : { ok: true }, error: null }))
  vi.mocked(supabase).mockResolvedValue({
    rpc,
    from: (t: string) => {
      const r = async () => ({ data: tablas[t], error: null })
      const q: Record<string, unknown> = { range: r, single: async () => ({ data: tablas[t]?.[0], error: null }), then: (a: never, b: never) => r().then(a, b) }
      for (const m of ['select', 'gte', 'lte', 'order', 'like', 'in']) q[m] = () => q
      return q
    },
  } as never)
})
const abrir = (pantalla: ReactElement) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{pantalla}</QueryClientProvider>)
const boton = (name: string | RegExp) => screen.getByRole('button', { name })
const DIA = /^martes 12 de enero de 2027: Por atender, 09:00 · Teatrino · JUSTO SIERRA/
async function abrirDia(name: RegExp = DIA) {
  abrir(<Agenda />)
  await u.click(await screen.findByRole('button', { name }))
  return within(screen.getByRole('dialog'))
}
const llamadas = (f: string) => rpc.mock.calls.filter((c) => c[0] === f).map((c) => c[1])

test('ficha de la visita: datos, cambios y nota interna', async () => {
  const p = await abrirDia()
  expect(p.getByText('MEDRANO 1, A Y B, COL. ANALCO, GUADALAJARA')).toBeTruthy()
  expect(p.getByText('DOCENTE (FORMULARIO PUBLICO) · 21/12/2026')).toBeTruthy()
  expect(p.getByRole('link', { name: 'Escribir por WhatsApp' }).getAttribute('href')).toBe('https://wa.me/523312345678')
  expect(await p.findByText('Registro de cambios (1)')).toBeTruthy()
  expect(p.queryByRole('button', { name: 'Marcar como inactiva' })).toBeNull()
  await u.type(p.getByLabelText(/Notas internas/), 'Llamó la señora Nuño')
  await u.click(p.getByRole('button', { name: 'Guardar nota' }))
  await p.findByText('Nota guardada')
  expect(llamadas('guardar_nota')).toEqual([{ p_id: 'v1', p_nota: 'LLAMO LA SEÑORA NUÑO' }])
})
test('reagendar: pide un cambio, permite omitir la regla y sigue a la nueva fecha', async () => {
  const p = await abrirDia()
  await u.click(p.getByRole('button', { name: 'Reagendar' }))
  expect(p.getByText('Cambia la fecha, la hora o ambas.')).toBeTruthy()
  rpc.mockImplementation(async (_: string, d: { p_omitir_regla?: boolean }) => {
    if (!d.p_omitir_regla) return { data: { ok: false, errores: ['Puede repetirlo a partir del 10/08/2027.'], disponible_desde: '2027-08-10' }, error: null }
    tablas.agenda = [visita({ fecha: '2027-02-02', hora_inicio: '10:00:00', hora_fin: '11:00:00', estado: 'reagendada', fecha_anterior: '2027-01-12', hora_anterior: '09:00:00' })]
    return { data: { ok: true }, error: null }
  })
  await u.clear(p.getByLabelText('Fecha')); await u.type(p.getByLabelText('Fecha'), '2027-02-02'); await u.selectOptions(p.getByLabelText('Hora de inicio'), '10:00')
  await u.click(p.getByRole('button', { name: 'Reagendar' }))
  await u.click(await p.findByRole('checkbox', { name: /Omitir la regla/ })); await u.click(p.getByRole('button', { name: 'Reagendar' }))
  await p.findByText('Visita reagendada: del 12/01/2027 09:00 al 02/02/2027 10:00')
  await p.findByText('Fecha anterior: martes 12 de enero de 2027, 09:00 h')
  expect(p.getByRole('heading', { name: 'martes 2 de febrero de 2027' })).toBeTruthy()
  expect(llamadas('reagendar_sesion').at(-1)).toEqual({ p_id: 'v1', p_fecha: '2027-02-02', p_hora: '10:00', p_omitir_regla: true })
})
test('cancelar pide confirmación, deja el día disponible y conserva la nota sin guardar', async () => {
  const p = await abrirDia()
  await u.type(p.getByLabelText(/Notas internas/), 'plantel cerrado')
  await u.click(p.getByRole('button', { name: 'Cancelar visita' }))
  expect(llamadas('cancelar_sesion')).toEqual([])
  rpc.mockImplementation(async () => { tablas.agenda = [visita({ estado: 'cancelada' })]; return { data: { ok: true }, error: null } })
  await u.click(p.getByRole('button', { name: 'Sí, cancelar' }))
  await p.findByText('Visita cancelada')
  expect((p.getByLabelText(/Notas internas/) as HTMLTextAreaElement).value).toBe('PLANTEL CERRADO')
  await u.click(await p.findByRole('button', { name: 'Registrar actividad este día' }))
  expect(registroPedido.leer()).toEqual({ fecha: '2027-01-12' })
})
test('una visita que ya pasó solo se puede cancelar', async () => {
  tablas.agenda = [visita({ estado: 'atendida', ya_paso: true })]
  const p = await abrirDia(/^martes 12 de enero de 2027: Atendida/)
  expect(p.queryByRole('button', { name: 'Reagendar' })).toBeNull()
  expect(p.getByRole('button', { name: 'Cancelar visita' })).toBeTruthy()
})
test('solicitudes: buscar y filtrar', async () => {
  tablas.agenda = [visita({}), visita({ id: 'v2', folio: 'EX-27-0001', escuela: 'BENITO JUAREZ', estado: 'exhibicion', registrado_por: 'u1' })]
  abrir(<Solicitudes />)
  await u.type(await screen.findByLabelText('Buscar'), 'juárez')
  expect(screen.queryByText('JUSTO SIERRA')).toBeNull()
  expect(screen.getByRole('cell', { name: 'LUZ' })).toBeTruthy()
  await u.selectOptions(screen.getByLabelText('Estado'), 'cancelada')
  expect(screen.getByText('Sin resultados.')).toBeTruthy()
  expect(screen.getByText('Sin escuelas en espera.')).toBeTruthy()
})
test('lista de espera: agendar después del plazo, u omitirlo, y retirar', async () => {
  regla = { aplica: true, ultima_visita: '2025-03-10', disponible_desde: '2027-03-10' }
  tablas.solicitudes = [{ ...escuela, id: 's9', folio: 'LE-27-0001', situacion: 'en_espera', ninas: 20, ninos: 10, ultima_visita: '2025-03-10', fecha_estimada: '2027-03-10' }, { ...escuela, id: 's8', folio: 'LE-27-0002', situacion: 'retirada' }]
  abrir(<Solicitudes />)
  await u.click(await screen.findByRole('button', { name: 'Atender LE-27-0001' }))
  expect(screen.queryByText('LE-27-0002')).toBeNull()
  expect(await screen.findByRole('button', { name: 'miércoles 10 de marzo de 2027' })).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'martes 9 de marzo de 2027' })).toBeNull()
  await u.click(screen.getByRole('checkbox', { name: /Omitir la regla/ }))
  // El mes de enero ya se puede elegir; el 12 está ocupado
  expect(await screen.findByRole('button', { name: 'lunes 4 de enero de 2027' })).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'martes 12 de enero de 2027' })).toBeNull()
  await u.click(boton('miércoles 13 de enero de 2027'))
  await u.click(boton('Agendar'))
  expect(screen.getByText('Elige la hora de inicio de cada sesión.')).toBeTruthy()
  await u.selectOptions(screen.getByLabelText('Hora de inicio'), '09:30'); await u.click(boton('Agendar'))
  expect(llamadas('agendar_de_espera')).toEqual([{ p_id: 's9', p_sesiones: [{ fecha: '2027-01-13', hora: '09:30' }], p_omitir_regla: true }])
  expect(screen.queryByRole('dialog')).toBeNull()
  await u.click(boton('Atender LE-27-0001')); await u.click(boton('Retirar de la lista')); await u.click(boton('Sí, retirar'))
  expect(llamadas('retirar_de_espera')).toEqual([{ p_id: 's9' }])
})
