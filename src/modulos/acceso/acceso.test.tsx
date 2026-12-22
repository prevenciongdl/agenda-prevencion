import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { sesion } from '../../compartido/sesion'
import Acceso from './Acceso'
import CambiarContrasena from './CambiarContrasena'
import * as datos from './datos'

vi.mock('./datos')
beforeEach(() => { vi.mocked(datos.entrar).mockReset(); vi.mocked(datos.cambiarContrasena).mockReset(); sesion.poner(null) })

async function llenar(correo: string, contrasena: string) {
  await userEvent.type(screen.getByLabelText('Correo electrónico'), correo)
  if (contrasena) await userEvent.type(screen.getByLabelText('Contraseña'), contrasena)
  await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
}

test('avisa si falta algo y no llama a Supabase', async () => {
  render(<Acceso />)
  await llenar('no es correo', '')
  expect(screen.getByRole('alert').textContent).toMatch(/solo admite.*Escribe tu contraseña/)
  expect(datos.entrar).not.toHaveBeenCalled()
})
test('entra con el correo en minúsculas y abre la agenda', async () => {
  vi.mocked(datos.entrar).mockResolvedValue({ ok: true })
  render(<Acceso />)
  await llenar(' Ana1@Prueba.mx', 'x')
  expect(datos.entrar).toHaveBeenCalledWith('ana1@prueba.mx', 'x')
  expect(location.hash).toBe('#/agenda')
})
test('muestra el rechazo y permite intentar de nuevo', async () => {
  vi.mocked(datos.entrar).mockResolvedValue({ ok: false, errores: ['El correo o la contraseña no son correctos.'] })
  render(<Acceso />)
  await llenar('ana1@prueba.mx', 'x')
  expect(screen.getByRole('alert').textContent).toMatch(/no son correctos/)
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Entrar' }).disabled).toBe(false)
})
test('no envía dos veces mientras responde', async () => {
  vi.mocked(datos.entrar).mockReturnValue(new Promise(() => {}))
  render(<Acceso />)
  await llenar('ana1@prueba.mx', 'x')
  await userEvent.click(screen.getByRole('button', { name: 'Entrando…' }))
  expect(datos.entrar).toHaveBeenCalledTimes(1)
})
test('cambiar contraseña: revisa las reglas, avisa de la temporal y guarda', async () => {
  sesion.poner({ id: '1', correo: 'ana1@prueba.mx', nombre: 'ANA', rol: 'admin', debeCambiar: true })
  vi.mocked(datos.cambiarContrasena).mockResolvedValue({ ok: true })
  render(<CambiarContrasena />)
  expect(screen.getByText(/contraseña temporal/)).toBeTruthy()
  const [a, b, guardar] = [screen.getByLabelText('Contraseña nueva'), screen.getByLabelText('Repite la contraseña nueva'), screen.getByRole('button', { name: 'Guardar contraseña' })]
  for (const [x, y, error] of [['Corta1', 'Corta1', /al menos 8/], ['abcd1234', 'abcd1235', /no coinciden/]] as const) {
    await userEvent.clear(a); await userEvent.type(a, x); await userEvent.clear(b); await userEvent.type(b, y); await userEvent.click(guardar)
    expect(screen.getByRole('alert').textContent).toMatch(error)
  }
  expect(datos.cambiarContrasena).not.toHaveBeenCalled()
  await userEvent.clear(b); await userEvent.type(b, 'abcd1234'); await userEvent.click(guardar)
  expect(datos.cambiarContrasena).toHaveBeenCalledWith('abcd1234')
  expect(location.hash).toBe('#/agenda')
})
