import { crearAlmacen, useAlmacen } from '../../compartido/almacen'
import { reducir, VACIO, type Accion, type Borrador } from './reglas'
import type { Taller } from '../../compartido/publico'
import type { Resultado as Enviada } from './datos'

export type Folio = { envio: Enviada; borrador: Borrador; taller: Taller }
type Estado = { paso: 1 | 2 | 3 | 4; borrador: Borrador; folio: Folio | null }
const NUEVO: Estado = { paso: 1, borrador: VACIO, folio: null }

// Vive fuera de la pantalla para no perder lo escrito al abrir el aviso de privacidad. Solo en memoria: se borra al enviar o al cerrar la página.
const almacen = crearAlmacen<Estado>(NUEVO)
export const useSolicitud = () => useAlmacen(almacen)
export const leerBorrador = () => almacen.leer().borrador
export const cambiar = (accion: Accion) => { const e = almacen.leer(); almacen.poner({ ...e, borrador: reducir(e.borrador, accion) }) }
export const irAlPaso = (paso: Estado['paso']) => almacen.poner({ ...almacen.leer(), paso })
export const terminar = (folio: Folio) => almacen.poner({ ...NUEVO, folio })
export const empezarDeNuevo = () => almacen.poner(NUEVO)
