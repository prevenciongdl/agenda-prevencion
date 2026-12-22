import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { registroPedido } from '../../compartido/calendario'
import { sesion } from '../../compartido/sesion'
import { supabase } from '../../compartido/supabase'
import Actividad from './Actividad'
import { iniciar } from './borrador'
import Registro from './Registro'

vi.mock('../../compartido/supabase', async (original) => ({ ...(await original<object>()), supabase: vi.fn() }))
vi.mock('./Verificacion', () => ({ Verificacion: () => null }))

const taller = (id: string, solo_personal: boolean, activo = true) => ({ id, nombre: id.toUpperCase(), nombre_corto: 'Corto', descripcion: '', duracion_min: 60, imagen: null, activo, solo_personal })
const u = userEvent.setup({ delay: null })
const registrar = vi.fn()
let regla: object
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-21T18:00:00Z') })
  act(() => { iniciar(); registroPedido.poner(null); sesion.poner({ id: 'u1', correo: 'x@prueba.mx', nombre: 'LUZ', rol: 'admin', debeCambiar: false }) })
  regla = { aplica: false }
  registrar.mockReset().mockResolvedValue({ data: { ok: true, folio: 'EX-27-0001' }, error: null })
  const tablas: Record<string, object[]> = {
    talleres: [taller('teatrino', false), taller('marcha', true), taller('viejo', false, false)], dias: [], agenda: [{ fecha: '2027-01-12', estado: 'por_atender', hora_inicio: '09:00:00', hora_fin: null, hora_anterior: null }],
    configuracion: [{ matutino_inicio: '09:00:00', matutino_ultimo: '11:00:00', vespertino_inicio: '15:00:00', vespertino_ultimo: '16:00:00', calendario_desde: '2027-01-01', calendario_hasta: '2027-12-31' }],
  }
  vi.mocked(supabase).mockResolvedValue({
    auth: { getSession: async () => ({ data: { session: null } }) },
    rpc: async (f: string, p: object) => f === 'registrar_actividad' ? registrar(p) : { error: null, data: f === 'revisar_regla' ? regla : f === 'fechas_disponibles' ? [] : {
      matutino: { primero: '09:00', ultimo: '11:00' }, vespertino: { primero: '15:00', ultimo: '16:00' }, calendario_desde: '2027-01-01', calendario_hasta: '2027-12-31', anticipacion_habiles: 5, recibe_solicitudes: false } },
    from: (t: string) => {
      const r = async () => ({ data: tablas[t], error: null })
      const q: Record<string, unknown> = { range: r, single: async () => ({ data: tablas[t]?.[0], error: null }), then: (a: never, b: never) => r().then(a, b) }
      for (const m of ['select', 'gte', 'lte', 'order', 'eq']) q[m] = () => q
      return q
    },
  } as never)
  window.scrollTo = vi.fn()
})
const ver = (p: 'actividad' | 'registro') => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{p === 'actividad' ? <Actividad /> : <Registro />}</QueryClientProvider>)
const campo = (n: string) => screen.getByLabelText(n)
const boton = (name: string) => screen.getByRole('button', { name })
async function hastaTaller(ninas: string) {
  await u.type(campo('CCT'), '14epr0001a'); await u.selectOptions(campo('Nivel educativo'), 'PRIMARIA'); await u.selectOptions(campo('Tipo de escuela'), 'FEDERAL')
  await u.type(campo('Nombre de la escuela'), 'x'); await u.selectOptions(campo('Turno'), 'MATUTINO'); await u.selectOptions(campo('Municipio'), 'GUADALAJARA')
  for (const c of ['Calle y número', 'Cruces', 'Colonia', 'Nombre del director o directora']) await u.type(campo(c), 'x')
  await u.type(campo('Teléfono a 10 dígitos'), '3312345678')
  expect(screen.queryByLabelText(/WhatsApp/)).toBeNull()
  await u.click(boton('Continuar'))
  await u.type(campo('6.º'), '2'); await u.type(campo('Niñas'), ninas); await u.type(campo('Mujeres de 18 a 59 años'), '1')
  await u.click(boton('Continuar'))
}

test('exhibición en el día elegido desde la agenda: sin límite de 100 ni aviso', async () => {
  registroPedido.poner({ fecha: '2027-01-15' })
  ver('actividad')
  await hastaTaller('250')
  expect(screen.queryByRole('radio', { name: /VIEJO/ })).toBeNull()
  await u.click(await screen.findByRole('radio', { name: /MARCHA.*solo personal/ }))
  expect((await screen.findByRole('button', { name: 'viernes 15 de enero de 2027' })).getAttribute('aria-pressed')).toBe('true') // viernes, con turno matutino
  expect(screen.queryByRole('button', { name: 'martes 12 de enero de 2027' })).toBeNull() // ocupado
  await u.selectOptions(campo('Hora de inicio'), '09:00'); await u.click(boton('Continuar'))
  expect(screen.getByText('EXHIBICION (CASILLA AZUL)')).toBeTruthy()
  expect(screen.queryByText(/He leído y acepto/)).toBeNull()
  await u.click(boton('Guardar registro'))
  expect(await screen.findByText('EX-27-0001')).toBeTruthy()
  expect(screen.getByText('Registró: LUZ')).toBeTruthy()
  expect(registrar.mock.calls[0]?.[0]).toMatchObject({ p_omitir_regla: false, p_sesiones: [{ fecha: '2027-01-15', hora: '09:00' }], p_datos: { taller_id: 'marcha', grupos_6: 2, ninas: 250, lista_espera: false } })
}, 20_000)
test('regla de dos años: el personal puede omitirla', async () => {
  regla = { aplica: true, ultima_visita: '2026-05-01', disponible_desde: '2028-05-01' }
  registroPedido.poner({ fecha: '2027-01-15' })
  ver('actividad'); await hastaTaller('30')
  await u.click(await screen.findByRole('radio', { name: /TEATRINO/ }))
  await screen.findByText(/pasará a lista de espera/)
  await u.click(screen.getByRole('checkbox', { name: /Omitir la regla/ }))
  await u.selectOptions(await screen.findByLabelText('Hora de inicio'), '10:00'); await u.click(boton('Continuar'))
  expect(screen.getByText('OMITIDA POR EL PERSONAL')).toBeTruthy()
  registrar.mockResolvedValueOnce({ data: null, error: { message: 'TypeError: fetch failed' }, status: 0 }) // así responde supabase-js sin conexión
  await u.click(boton('Guardar registro'))
  await screen.findByText(/Revisa en la agenda si el registro quedó guardado/)
  await u.click(boton('Guardar registro')); await screen.findByText('EX-27-0001')
  expect(registrar.mock.calls[0]?.[0]).toMatchObject({ p_omitir_regla: true })
}, 20_000)
test('lo que captura el personal no aparece en el formulario público ni después de salir', async () => {
  const { unmount } = ver('actividad')
  await u.type(campo('Nombre de la escuela'), 'secreta'); unmount()
  const publico = ver('registro')
  expect((campo('Nombre de la escuela') as HTMLInputElement).value).toBe('')
  publico.unmount()
  const otra = ver('actividad'); await u.type(campo('Nombre de la escuela'), 'secreta'); otra.unmount()
  act(() => sesion.poner(null))
  ver('actividad')
  expect((campo('Nombre de la escuela') as HTMLInputElement).value).toBe('')
})
