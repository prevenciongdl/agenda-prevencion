import { render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { BarreraDeError } from './componentes/BarreraDeError'
import { diaLocal, fechaCorta } from './fechas'
import { comoResultado } from './supabase'
import { correoValido, normalizar } from './texto'

test('mayúsculas sin acentos, conservando la Ñ', () => {
  expect(normalizar('Niñez, José Güemes ñandú')).toBe('NIÑEZ, JOSE GUEMES ÑANDU')
})
test('correos', () => {
  for (const c of ['a@b.mx', 'ana.lopez1@seg.gob.mx']) expect(correoValido(c)).toBe(true)
  for (const c of ['', 'ana', 'Ana@b.mx', 'a..b@c.mx', 'a b@c.mx']) expect(correoValido(c)).toBe(false)
})
test('fechas en hora de Guadalajara', () => {
  expect(fechaCorta('2027-03-01')).toBe('01/03/2027')
  expect(diaLocal('2027-01-01T05:59:00Z')).toBe('2026-12-31')
  expect(diaLocal('2027-01-01T06:00:00Z')).toBe('2027-01-01')
})
test('una respuesta inesperada de la base de datos cuenta como falla', () => {
  expect(comoResultado({ ok: true }, 'x')).toEqual({ ok: true })
  expect(comoResultado({ ok: false, errores: ['a'] }, 'x')).toEqual({ ok: false, errores: ['a'] })
  for (const r of [null, undefined, 'ok', [], {}, { ok: 'true' }]) expect(comoResultado(r, 'x')).toEqual({ ok: false, errores: ['x'] })
})
test('si una sección falla, ofrece recargar', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const Rota = () => { throw new Error('x') }
  render(<BarreraDeError><Rota /></BarreraDeError>)
  expect(screen.getByRole('button', { name: 'Recargar la página' })).toBeTruthy()
})
