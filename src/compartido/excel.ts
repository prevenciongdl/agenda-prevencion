import { falla, type Resultado } from './supabase'

export type Celdas = Record<string, unknown>
export type Fila = { numero: number; celdas: Celdas }

const SIN_HERRAMIENTA = 'No se pudo cargar la herramienta de Excel. Revisa tu conexión e intenta de nuevo.'
// SheetJS se descarga solo al usarlo
const cargar = () => import('xlsx').catch(() => null)

// Lee la primera hoja. numero es el de la fila en Excel, para poder señalarla.
export async function leerExcel(archivo: File): Promise<Resultado<{ filas: Fila[] }>> {
  const XLSX = await cargar()
  if (!XLSX) return falla(SIN_HERRAMIENTA)
  try {
    // raw: en un CSV deja las fechas como texto; si no, 04/10 se leería como 10 de abril
    const libro = XLSX.read(await archivo.arrayBuffer(), { raw: true })
    const hoja = libro.Sheets[libro.SheetNames[0] ?? '']
    if (!hoja) return falla('El archivo no tiene hojas.')
    const filas = XLSX.utils.sheet_to_json<Celdas & { __rowNum__: number }>(hoja, { defval: '' })
    return { ok: true, filas: filas.map((celdas) => ({ numero: celdas.__rowNum__ + 1, celdas })) }
  } catch { return falla('No se pudo leer el archivo. Revisa que sea un Excel o CSV.') }
}

export async function descargarExcel(nombre: string, hojas: Record<string, Celdas[]>): Promise<Resultado> {
  const XLSX = await cargar()
  if (!XLSX) return falla(SIN_HERRAMIENTA)
  const libro = XLSX.utils.book_new()
  for (const [titulo, filas] of Object.entries(hojas)) {
    XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet(filas.length ? filas : [{ SIN_DATOS: '' }]), titulo.slice(0, 31))
  }
  const datos: ArrayBuffer = XLSX.write(libro, { type: 'array', bookType: 'xlsx' })
  const url = URL.createObjectURL(new Blob([datos], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  document.body.append(enlace)
  enlace.click()
  enlace.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
  return { ok: true }
}
