import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { tallerElegido } from '../../compartido/publico'
import { supabase } from '../../compartido/supabase'
import { empezarDeNuevo } from './borrador'
import Registro from './Registro'

vi.mock('../../compartido/supabase', async (original) => ({ ...(await original<object>()), supabase: vi.fn() }))
vi.mock('./Verificacion', () => ({ Verificacion: ({ alObtener }: { alObtener: (f: string) => void }) => <button type="button" onClick={() => alObtener('ficha')}>No soy un robot</button> }))

const TALLERES = [{ id: 'teatrino', nombre: 'Aprendiendo a cuidarme', nombre_corto: 'Teatrino', descripcion: 'x', duracion_min: 60, imagen: null }, { id: 'pasi', nombre: 'Buscando', nombre_corto: 'PASI', descripcion: 'x', duracion_min: 60, imagen: null }]
let recibe: boolean, fechas: string[], regla: object
const invoke = vi.fn()
beforeEach(() => {
  recibe = true; fechas = ['2027-03-09', '2027-03-10', '2027-04-06']; regla = { aplica: false, ultima_visita: null, disponible_desde: null }
  act(empezarDeNuevo)
  invoke.mockReset().mockResolvedValue({ data: { ok: true, folio: 'PE-27-0001', situacion: 'agendada' }, error: null })
  vi.mocked(supabase).mockResolvedValue({
    from: () => ({ select: () => ({ order: async () => ({ data: TALLERES, error: null }) }) }), auth: { getSession: async () => ({ data: { session: null } }) }, functions: { invoke },
    rpc: async (f: string) => ({ error: null, data: f === 'fechas_disponibles' ? fechas : f === 'revisar_regla' ? regla : {
      matutino: { primero: '09:00', ultimo: '11:00' }, vespertino: { primero: '15:00', ultimo: '16:00' }, calendario_desde: '2027-01-01', calendario_hasta: '2027-12-31', anticipacion_habiles: 5, recibe_solicitudes: recibe } }),
  } as never)
  window.scrollTo = vi.fn()
})
const abrir = () => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><Registro /></QueryClientProvider>)
const u = userEvent.setup({ delay: null })
const boton = (name: string) => screen.getByRole('button', { name })
const campo = (n: string) => screen.getByLabelText(n)
async function plantel() {
  await u.type(campo('CCT'), '14epr0001a')
  await u.selectOptions(campo('Nivel educativo'), 'PRIMARIA'); await u.selectOptions(campo('Tipo de escuela'), 'URBANA')
  await u.type(campo('Número de escuela urbana'), '4b5')
  await u.type(campo('Nombre de la escuela'), 'Niños Héroes'); await u.selectOptions(campo('Turno'), 'MATUTINO')
  for (const c of ['Calle y número', 'Cruces', 'Colonia', 'Nombre del director o directora']) await u.type(campo(c), 'x')
  await u.selectOptions(campo('Municipio'), 'GUADALAJARA'); await u.type(campo('Teléfono a 10 dígitos'), '3312345678')
  await u.click(screen.getByRole('checkbox')); await u.click(boton('Continuar'))
}
async function asistentes(ninas = '30') {
  await u.type(campo('1.º'), '1'); await u.type(campo('Niñas'), ninas); await u.type(campo('Mujeres de 18 a 59 años'), '2')
  await u.click(boton('Continuar'))
}
const confirmar = async () => { await u.click(boton('Continuar')); await u.click(screen.getByRole('checkbox')); await u.click(boton('No soy un robot')) }

test('solicitud completa: de los datos al folio', async () => {
  abrir()
  await u.click(boton('Continuar'))
  expect(screen.getByRole('alert').textContent).toMatch(/CCT debe tener 10/)
  await plantel()
  expect(screen.getByText('2. Asistentes')).toBeTruthy()
  await asistentes()
  await u.click(await screen.findByRole('radio', { name: /Teatrino/ }))
  await u.click(await screen.findByRole('button', { name: 'martes 9 de marzo de 2027' }))
  await u.click(boton('Continuar'))
  expect(screen.getByRole('alert').textContent).toMatch(/hora de inicio/)
  await u.selectOptions(campo('Hora de inicio'), '09:30')
  await confirmar()
  expect(screen.getByText('NIÑOS HEROES')).toBeTruthy()
  await u.click(boton('Enviar solicitud'))
  expect(await screen.findByText('PE-27-0001')).toBeTruthy()
  expect(invoke).toHaveBeenCalledWith('enviar_solicitud', { body: { verificacion: 'ficha', sesiones: [{ fecha: '2027-03-09', hora: '09:30' }],
    datos: expect.objectContaining({ cct: '14EPR0001A', numero_escuela: '45', ninas: 30, taller_id: 'teatrino', lista_espera: false, acepta_aviso: true }) } })
  await u.click(boton('Hacer otra solicitud'))
  expect((campo('CCT') as HTMLInputElement).value).toBe('') // no quedan datos de la escuela anterior
}, 20_000)

test('más de 100: pide dos fechas; sin respuesta reintenta con la misma clave y pide verificar otra vez', async () => {
  abrir(); await plantel(); await asistentes('150')
  await u.click(await screen.findByRole('radio', { name: /Teatrino/ }))
  await screen.findByText('Elige 2 fechas y la hora de cada sesión')
  await u.click(boton('martes 9 de marzo de 2027')); await u.click(boton('miércoles 10 de marzo de 2027'))
  for (const h of screen.getAllByLabelText('Hora de inicio')) await u.selectOptions(h, '10:00')
  await confirmar()
  invoke.mockResolvedValueOnce({ data: null, error: new Error('x') })
  await u.click(boton('Enviar solicitud'))
  await screen.findByText(/No recibimos respuesta/)
  await u.click(boton('Enviar solicitud'))
  expect(screen.getByText(/Completa la verificación/)).toBeTruthy()
  await u.click(boton('No soy un robot')); await u.click(boton('Enviar solicitud'))
  await screen.findByText('PE-27-0001')
  const [a, c] = invoke.mock.calls.map((x) => x[1].body.datos.clave)
  expect(a).toMatch(/^[0-9a-f-]{36}$/); expect(c).toBe(a)
}, 20_000)

test('regla de dos años: lista de espera cuando no hay fechas después del plazo', async () => {
  regla = { aplica: true, ultima_visita: '2026-02-01', disponible_desde: '2028-02-01' }
  invoke.mockResolvedValue({ data: { ok: true, folio: 'LE-27-0001', situacion: 'en_espera', ultima_visita: '2026-02-01', fecha_estimada: '2028-02-01' }, error: null })
  act(() => tallerElegido.poner('pasi'))
  abrir(); await plantel(); await asistentes()
  expect((await screen.findByRole<HTMLInputElement>('radio', { name: /PASI/ })).checked).toBe(true) // elegido desde la página de inicio
  await screen.findByText('Esta solicitud pasará a lista de espera')
  await confirmar(); await u.click(boton('Enviar solicitud'))
  await screen.findByText('LE-27-0001')
  expect(invoke.mock.calls[0]?.[1].body).toMatchObject({ sesiones: [], datos: { lista_espera: true } })
}, 20_000)

test('cerrado: se puede conocer el formulario, pero no enviar; y lo escrito no se pierde al salir y volver', async () => {
  recibe = false
  const { unmount } = abrir()
  await screen.findByText(/todavía no están abiertas/)
  await plantel(); unmount(); abrir()
  expect(screen.getByText('2. Asistentes')).toBeTruthy()
  await asistentes(); await u.click(await screen.findByRole('radio', { name: /Teatrino/ }))
  await u.click(await screen.findByRole('button', { name: 'martes 9 de marzo de 2027' })); await u.selectOptions(campo('Hora de inicio'), '09:00')
  await u.click(boton('Continuar'))
  expect((boton('Enviar solicitud') as HTMLButtonElement).disabled).toBe(true)
  expect(screen.queryByRole('button', { name: 'No soy un robot' })).toBeNull()
}, 20_000)
