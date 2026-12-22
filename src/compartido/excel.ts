import { descargar } from './descargar'
import { falla, type Resultado } from './supabase'
import { normalizar } from './texto'

export type Celdas = Record<string, unknown>
export type Fila = { numero: number; celdas: Celdas }

const SIN_HERRAMIENTA = 'No se pudo cargar la herramienta de Excel. Revisa tu conexión e intenta de nuevo.'
// SheetJS se descarga solo al usarlo
const cargar = () => import('xlsx').catch(() => null)

// Un CSV no dice cómo guardó los acentos: Google Sheets usa UTF-8 y Excel suele usar Windows-1252.
function textoCsv(datos: ArrayBuffer) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(datos) } catch { return new TextDecoder('windows-1252').decode(datos) }
}

// Lee la primera hoja. numero es el de la fila en Excel, para poder señalarla.
export async function leerExcel(archivo: File): Promise<Resultado<{ filas: Fila[] }>> {
  const XLSX = await cargar()
  if (!XLSX) return falla(SIN_HERRAMIENTA)
  try {
    // raw: en un CSV deja las fechas como texto; si no, 04/10 se leería como 10 de abril
    const datos = await archivo.arrayBuffer()
    const libro = /\.csv$/i.test(archivo.name) ? XLSX.read(textoCsv(datos), { type: 'string', raw: true }) : XLSX.read(datos, { raw: true })
    const hoja = libro.Sheets[libro.SheetNames[0] ?? '']
    if (!hoja) return falla('El archivo no tiene hojas.')
    const filas = XLSX.utils.sheet_to_json<Celdas & { __rowNum__: number }>(hoja, { defval: '' })
    return { ok: true, filas: filas.map((celdas) => ({ numero: celdas.__rowNum__ + 1, celdas })) }
  } catch { return falla('No se pudo leer el archivo. Revisa que sea un Excel o CSV.') }
}

// Busca la columna sin importar mayúsculas, acentos ni espacios
export const campo = (celdas: Celdas, nombre: string) => celdas[Object.keys(celdas).find((k) => normalizar(k).replace(/\s+/g, '') === nombre) ?? '']
// Acepta fechas de Excel (número de días), DD/MM/AAAA y AAAA-MM-DD. Lo que no se entiende se deja igual y la base de datos lo rechaza.
export function leerFecha(valor: unknown) {
  if (typeof valor === 'number') return new Date(Date.UTC(1899, 11, 30 + Math.floor(valor))).toISOString().slice(0, 10)
  const texto = String(valor ?? '').trim()
  const m = texto.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/)
  return m ? `${m[3]}-${m[2]?.padStart(2, '0')}-${m[1]?.padStart(2, '0')}` : texto
}

export async function descargarExcel(nombre: string, hojas: Record<string, Celdas[]>): Promise<Resultado> {
  const XLSX = await cargar()
  if (!XLSX) return falla(SIN_HERRAMIENTA)
  const libro = XLSX.utils.book_new()
  for (const [titulo, filas] of Object.entries(hojas)) {
    XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet(filas.length ? filas : [{ SIN_DATOS: '' }]), titulo.slice(0, 31))
  }
  const datos: ArrayBuffer = XLSX.write(libro, { type: 'array', bookType: 'xlsx' })
  descargar(nombre, new Blob([datos], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
  return { ok: true }
}
