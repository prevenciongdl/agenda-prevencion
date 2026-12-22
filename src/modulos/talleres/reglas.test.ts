import { expect, test } from 'vitest'
import { cambiosDe, revisarImagen, revisarTextos, textosDe } from './reglas'

const taller = { id: 'pasi', nombre: 'Buscando', corto: 'PASI', descripcion: 'Carta', duracion: 60, imagen: '', soloPersonal: false, activo: true, archivo: null }
const x = (o: object = {}) => ({ ...textosDe(taller), ...o })

test('textos: pide lo que falta y revisa la duración', () => {
  expect(revisarTextos(x(), false)).toEqual([])
  expect(revisarTextos(x({ nombre: ' ', corto: '', descripcion: '' }), false)).toHaveLength(3)
  for (const duracion of ['', '0', '4', '481']) expect(revisarTextos(x({ duracion }), false)).toEqual(['La duración va de 5 a 480 minutos.'])
  for (const duracion of ['5', '480']) expect(revisarTextos(x({ duracion }), false)).toEqual([])
  // Solo las actividades del personal pueden no tener hora de término
  expect(revisarTextos(x({ duracion: '' }), true)).toEqual([])
  expect(revisarTextos(x({ duracion: '0' }), true)).toHaveLength(1)
})
test('solo se envía lo que cambió', () => {
  expect(cambiosDe(taller, x({ nombre: ' Buscando ' }))).toEqual({})
  expect(cambiosDe(taller, x({ corto: 'Pasi', duracion: '45' }))).toEqual({ nombre_corto: 'Pasi', duracion_min: 45 })
  expect(cambiosDe(taller, x({ duracion: '' }))).toEqual({ duracion_min: null })
})
test('imagen: tipo y tamaño', () => {
  expect(revisarImagen({ type: 'image/png', size: 1.5e6 })).toEqual([])
  expect(revisarImagen({ type: 'image/png', size: 1.5e6 + 1 })).toHaveLength(1)
  expect(revisarImagen({ type: 'image/svg+xml', size: 10 })).toHaveLength(1)
})
