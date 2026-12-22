import { expect, test } from 'vitest'
import { leerExcel } from './excel'

const TEXTO = 'CCT,ESCUELA,FECHA\n14EPR0001A,Niños Héroes,04/10/2026\n'
const latin = Uint8Array.from(TEXTO, (c) => c.charCodeAt(0)) // como lo guarda Excel
test.each([['UTF-8, de Google Sheets', TEXTO], ['UTF-8 con marca', '\uFEFF' + TEXTO], ['Windows-1252, de Excel', latin]])('CSV en %s conserva acentos, Ñ y fechas', async (_, contenido) => {
  expect(await leerExcel(new File([contenido], 'historial.CSV'))).toEqual({ ok: true, filas: [{ numero: 2, celdas: { CCT: '14EPR0001A', ESCUELA: 'Niños Héroes', FECHA: '04/10/2026' } }] })
})
