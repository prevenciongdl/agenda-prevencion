import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { App } from './App'
import { sesion, type Perfil } from './compartido/sesion'
import { supabase } from './compartido/supabase'
import { ACCESO, seccionPara } from './secciones'

vi.mock('./compartido/supabase', async (original) => ({ ...(await original<object>()), supabase: vi.fn() }))

const admin: Perfil = { id: '1', correo: 'a@prueba.mx', nombre: 'ANA', rol: 'admin', debeCambiar: false }
const jefa: Perfil = { ...admin, rol: 'super' }
let recibe: boolean
beforeEach(() => {
  recibe = false
  act(() => sesion.poner(null))
  window.scrollTo = vi.fn(); Element.prototype.scrollIntoView = vi.fn()
  vi.mocked(supabase).mockImplementation(async () => ({
    auth: { getSession: async () => ({ data: { session: null } }), signOut: async () => ({}) },
    from: () => ({ select: () => ({ order: async () => ({ data: [], error: null }) }) }),
    rpc: async () => ({ error: null, data: { matutino: { primero: '09:00', ultimo: '11:00' }, vespertino: { primero: '15:00', ultimo: '16:00' }, calendario_desde: '2027-01-01', calendario_hasta: '2027-12-31', anticipacion_habiles: 5, recibe_solicitudes: recibe } }),
  }) as never)
})
const enlaces = () => [...document.querySelectorAll('nav a')].map((a) => a.textContent)

test('permisos: cada sección según quién entró', () => {
  for (const [s, acceso] of Object.entries(ACCESO)) {
    expect(seccionPara('/' + s, null)).toBe(acceso === 'publico' ? s : 'acceso')
    expect(seccionPara('/' + s, admin)).toBe(s === 'acceso' || acceso === 'super' ? 'agenda' : s)
    expect(seccionPara('/' + s, jefa)).toBe(s === 'acceso' ? 'agenda' : s)
    // Con contraseña temporal solo se puede elegir una nueva o ver las páginas públicas de lectura
    expect(seccionPara('/' + s, { ...jefa, debeCambiar: true })).toBe(['inicio', 'aviso'].includes(s) ? s : 'contrasena')
  }
  for (const ruta of ['/', '/talleres', '/noexiste', '/constructor', '/inicio/']) expect(seccionPara(ruta, null)).toBe('inicio')
})
test('un docente ve el menú público; una sección del personal lo manda a acceso', async () => {
  location.hash = '#/agenda'
  render(<App />)
  expect(await screen.findByRole('heading', { name: 'Acceso del personal' })).toBeTruthy()
  expect(location.hash).toBe('#/acceso')
  expect(enlaces()).toEqual(['Talleres', 'Solicitar visita', 'Aviso de privacidad', 'Acceso del personal'])
  expect(screen.getByRole('link', { current: 'page' }).textContent).toBe('Acceso del personal')
  expect(screen.queryByRole('button', { name: /Descargar todo/ })).toBeNull()
})
test('funciona con las direcciones anteriores y con el menú', async () => {
  location.hash = '#aviso'
  render(<App />)
  const titulo = await screen.findByRole('heading', { name: 'Aviso de privacidad integral' })
  expect(document.activeElement).toBe(titulo)
  await userEvent.click(screen.getByRole('link', { name: 'Talleres' }))
  await userEvent.click(await screen.findByRole('link', { name: 'Ver talleres' }))
  expect(location.hash).toBe('#/talleres')
  await waitFor(() => expect(Element.prototype.scrollIntoView).toHaveBeenCalled())
})
test('el menú del personal cambia con el rol y al salir vuelve al inicio', async () => {
  act(() => sesion.poner(admin))
  location.hash = '#/aviso'
  render(<App />)
  await screen.findByRole('button', { name: 'Salir' })
  expect(enlaces()).not.toContain('Administradores')
  act(() => sesion.poner(jefa))
  expect(enlaces()).toEqual(['Agenda', 'Estadísticas', 'Fechas y horarios', 'Solicitudes', 'Historial', 'Talleres', 'Administradores', 'Sitio público', 'Contraseña'])
  // Desde una sección del personal, que sin sesión manda a "Acceso"
  await userEvent.click(screen.getByRole('link', { name: 'Contraseña' }))
  await screen.findByRole('heading', { name: 'Cambiar contraseña' })
  await userEvent.click(screen.getByRole('button', { name: 'Salir' }))
  expect(await screen.findByRole('heading', { name: /Pide un taller/ })).toBeTruthy()
  expect(location.hash).toBe('#/inicio')
  expect(sesion.leer()).toBeNull()
})
test('la franja de desarrollo desaparece al abrir las solicitudes', async () => {
  const { unmount } = render(<App />)
  expect(await screen.findByText('Sitio en desarrollo')).toBeTruthy()
  unmount(); recibe = true
  render(<App />)
  await waitFor(() => expect(screen.queryByText('Sitio en desarrollo')).toBeNull())
  expect(screen.queryByText(/Descripciones de ejemplo/)).toBeNull()
})
