import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { supabase } from '../../compartido/supabase'
import Administradores from './Administradores'

vi.mock('../../compartido/supabase', async (original) => ({ ...(await original<object>()), supabase: vi.fn() }))

const fila = (id: string, rol: string, activo = true) => ({ id, correo: `${id}@prueba.mx`, nombre: id.toUpperCase(), rol, activo, creado_en: '2026-12-22T03:00:00Z' })
const bd = { order: vi.fn(), invoke: vi.fn(), rpc: vi.fn() }
beforeEach(() => {
  Object.values(bd).forEach((f) => f.mockReset())
  bd.order.mockResolvedValue({ data: [fila('jefa', 'super'), fila('ana', 'admin'), fila('beto', 'admin', false)], error: null })
  vi.mocked(supabase).mockResolvedValue({ from: () => ({ select: () => ({ order: bd.order }) }), functions: { invoke: bd.invoke }, rpc: bd.rpc } as never)
})
const abrir = () => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><Administradores /></QueryClientProvider>)
const renglon = async (nombre: string) => within((await screen.findByRole('cell', { name: nombre })).closest('tr')!)

test('muestra la lista; el super administrador no se puede dar de baja', async () => {
  abrir()
  expect(screen.getByText('Cargando administradores…')).toBeTruthy()
  expect((await renglon('JEFA')).queryAllByRole('button')).toHaveLength(0)
  expect((await renglon('ANA')).getAllByRole('button')).toHaveLength(2)
  expect((await renglon('BETO')).getByRole('button').textContent).toBe('Reactivar')
  expect((await renglon('ANA')).getByText('21/12/2026')).toBeTruthy() // día en Guadalajara, no en UTC
})
test('si la lista falla, permite reintentar', async () => {
  bd.order.mockResolvedValueOnce({ data: null, error: new Error('x') })
  abrir()
  await userEvent.click(await screen.findByRole('button', { name: 'Reintentar' }))
  expect(await screen.findByRole('cell', { name: 'ANA' })).toBeTruthy()
})
test('alta: guarda en mayúsculas, muestra la contraseña temporal y actualiza la lista', async () => {
  bd.invoke.mockResolvedValue({ data: { ok: true, contrasena: 'temporal123' }, error: null })
  abrir(); await renglon('ANA')
  await userEvent.type(screen.getByLabelText('Nombre'), 'José Muñoz')
  await userEvent.type(screen.getByLabelText('Correo electrónico'), 'jose@prueba.mx')
  await userEvent.click(screen.getByRole('button', { name: 'Autorizar alta' }))
  expect(await screen.findByText('temporal123')).toBeTruthy()
  expect(bd.invoke).toHaveBeenCalledWith('administrar_personal', { body: { accion: 'alta', nombre: 'JOSE MUÑOZ', correo: 'jose@prueba.mx' } })
  expect(bd.order).toHaveBeenCalledTimes(2)
})
test('alta: rechaza correos repetidos y muestra los errores del servidor', async () => {
  abrir(); await renglon('ANA')
  await userEvent.type(screen.getByLabelText('Nombre'), 'X')
  const correo = screen.getByLabelText('Correo electrónico'), boton = screen.getByRole('button', { name: 'Autorizar alta' })
  await userEvent.type(correo, 'ana@prueba.mx'); await userEvent.click(boton)
  expect(screen.getByText('Ese correo ya está registrado.')).toBeTruthy()
  expect(bd.invoke).not.toHaveBeenCalled()
  bd.invoke.mockResolvedValue({ data: { ok: false, errores: ['Solo el super administrador puede hacer esto.'] }, error: null })
  await userEvent.clear(correo); await userEvent.type(correo, 'otra@prueba.mx'); await userEvent.click(boton)
  expect(await screen.findByText(/Solo el super administrador/)).toBeTruthy()
})
test('dar de baja, y restablecer solo si se confirma', async () => {
  bd.rpc.mockResolvedValue({ data: { ok: true }, error: null })
  bd.invoke.mockResolvedValue({ data: { ok: true, contrasena: 'nueva456' }, error: null })
  const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(false)
  abrir(); const ana = await renglon('ANA')
  await userEvent.click(ana.getByRole('button', { name: 'Restablecer contraseña de ANA' }))
  expect(bd.invoke).not.toHaveBeenCalled()
  confirmar.mockReturnValue(true)
  await userEvent.click(ana.getByRole('button', { name: 'Restablecer contraseña de ANA' }))
  expect(await screen.findByText('nueva456')).toBeTruthy()
  await userEvent.click(ana.getByRole('button', { name: 'Dar de baja a ANA' }))
  expect(bd.rpc).toHaveBeenCalledWith('cambiar_acceso', { p_id: 'ana', p_activo: false })
  expect(screen.queryByText('nueva456')).toBeNull()
})
