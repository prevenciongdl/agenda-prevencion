import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { sesion } from '../../compartido/sesion'
import { supabase } from '../../compartido/supabase'
import Talleres from './Talleres'

vi.mock('../../compartido/supabase', async (original) => ({ ...(await original<object>()), supabase: vi.fn() }))

type Fila = { id: string; nombre: string; nombre_corto: string; descripcion: string; duracion_min: number | null; imagen: string | null; activo: boolean; solo_personal: boolean }
let filas: Fila[]
const rpc = vi.fn(), upload = vi.fn(), remove = vi.fn()
beforeEach(() => {
  filas = [
    { id: 'pasi', nombre: 'Buscando', nombre_corto: 'PASI', descripcion: 'Carta', duracion_min: 60, imagen: 'pasi-1.png', activo: true, solo_personal: false },
    { id: 'visita', nombre: 'Visita al plantel', nombre_corto: 'Visita', descripcion: 'Sin fin', duracion_min: null, imagen: null, activo: false, solo_personal: true },
  ]
  // Como la base de datos: aplica el cambio y la siguiente consulta lo trae
  rpc.mockReset().mockImplementation(async (f: string, p: { p_id: string; p_datos?: object; p_activo?: boolean }) => {
    filas = filas.map((t) => (t.id !== p.p_id ? t : f === 'guardar_taller' ? { ...t, ...p.p_datos } : { ...t, activo: p.p_activo! }))
    return { data: { ok: true }, error: null, status: 200 }
  })
  upload.mockReset().mockResolvedValue({ error: null }); remove.mockReset().mockResolvedValue({ error: null })
  vi.mocked(supabase).mockResolvedValue({
    rpc, from: () => ({ select: () => ({ order: async () => ({ data: filas, error: null }) }) }),
    storage: { from: () => ({ upload, remove, getPublicUrl: (n: string) => ({ data: { publicUrl: 'https://x/' + n } }) }) },
  } as never)
})
const abrir = async (rol: 'super' | 'admin') => {
  act(() => sesion.poner({ id: '1', correo: 'a@prueba.mx', nombre: 'ANA', rol, debeCambiar: false }))
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><Talleres /></QueryClientProvider>)
  return within(await screen.findByRole('region', { name: 'Buscando; PASI' }))
}

test('un administrador habilita y deshabilita, pero no edita', async () => {
  const pasi = await abrir('admin')
  expect(screen.queryByRole('textbox')).toBeNull()
  expect(screen.queryByLabelText(/imagen/)).toBeNull()
  expect(screen.getByText('Tiempo indefinido')).toBeTruthy()
  await userEvent.click(pasi.getByRole('button', { name: 'Deshabilitar PASI' }))
  expect(rpc).toHaveBeenCalledWith('cambiar_estado_taller', { p_id: 'pasi', p_activo: false })
  expect(await pasi.findByRole('button', { name: 'Habilitar PASI' })).toBeTruthy()
})
test('el super administrador guarda solo lo que cambió, con minúsculas y acentos', async () => {
  const pasi = await abrir('super')
  const nombre = pasi.getByLabelText('Nombre'), duracion = pasi.getByLabelText('Duración en minutos')
  await userEvent.clear(nombre); await userEvent.type(nombre, 'Tu persona de confianza, niñez')
  await userEvent.clear(duracion); await userEvent.type(duracion, '4a5')
  await userEvent.click(pasi.getByRole('button', { name: 'Guardar cambios' }))
  expect(rpc).toHaveBeenCalledWith('guardar_taller', { p_id: 'pasi', p_datos: { nombre: 'Tu persona de confianza, niñez', duracion_min: 45 } })
  expect(await screen.findByRole('region', { name: 'Tu persona de confianza, niñez; PASI' })).toBeTruthy()
})
test('si no se guarda, avisa y conserva lo escrito', async () => {
  const pasi = await abrir('super'), corto = pasi.getByLabelText('Nombre corto'), boton = pasi.getByRole('button', { name: 'Guardar cambios' })
  await userEvent.clear(corto); await userEvent.click(boton)
  expect(pasi.getByText('Escribe el nombre corto.')).toBeTruthy()
  expect(rpc).not.toHaveBeenCalled()
  rpc.mockResolvedValue({ data: null, error: new Error('x'), status: 0 })
  await userEvent.type(corto, 'Escudo'); await userEvent.click(boton)
  expect(await pasi.findByText(/No se pudo conectar/)).toBeTruthy()
  expect((corto as HTMLInputElement).value).toBe('Escudo')
})
test('imagen: sube la nueva, la asigna y borra la anterior', async () => {
  const pasi = await abrir('super')
  await userEvent.upload(pasi.getByLabelText('Cambiar imagen'), new File(['x'], 'Foto de clase.JPG', { type: 'image/jpeg' }))
  await waitFor(() => expect(remove).toHaveBeenCalledWith(['pasi-1.png']))
  const nueva = upload.mock.calls[0]![0]
  expect(nueva).toMatch(/^pasi-\d+\.jpg$/) // el nombre original no se publica
  expect(rpc).toHaveBeenCalledWith('guardar_taller', { p_id: 'pasi', p_datos: { imagen: nueva } })
})
test('imagen: si no se asigna, borra la nueva y conserva la anterior; sin conexión no borra ninguna', async () => {
  const pasi = await abrir('super'), subir = () => userEvent.upload(pasi.getByLabelText('Cambiar imagen'), new File(['x'], 'a.png', { type: 'image/png' }))
  rpc.mockResolvedValue({ data: { ok: false, errores: ['No se encontró el taller.'] }, error: null, status: 200 })
  await subir()
  expect(await pasi.findByText('No se encontró el taller.')).toBeTruthy()
  expect(remove.mock.calls).toEqual([[[upload.mock.calls[0]![0]]]])
  rpc.mockResolvedValue({ data: null, error: new Error('x'), status: 0 })
  await subir()
  expect(await pasi.findByText(/No se pudo conectar/)).toBeTruthy()
  expect(remove).toHaveBeenCalledTimes(1)
})
test('imagen: rechaza las pesadas y se puede quitar si se confirma', async () => {
  const pasi = await abrir('super'), confirmar = vi.spyOn(window, 'confirm').mockReturnValue(false)
  await userEvent.upload(pasi.getByLabelText('Cambiar imagen'), new File([new Uint8Array(1.6e6)], 'a.png', { type: 'image/png' }))
  expect(pasi.getByText('La imagen debe pesar menos de 1.5 MB.')).toBeTruthy()
  await userEvent.click(pasi.getByRole('button', { name: 'Quitar imagen de PASI' }))
  expect(upload).not.toHaveBeenCalled(); expect(rpc).not.toHaveBeenCalled()
  confirmar.mockReturnValue(true)
  await userEvent.click(pasi.getByRole('button', { name: 'Quitar imagen de PASI' }))
  expect(rpc).toHaveBeenCalledWith('guardar_taller', { p_id: 'pasi', p_datos: { imagen: null } })
  await waitFor(() => expect(remove).toHaveBeenCalledWith(['pasi-1.png']))
})
