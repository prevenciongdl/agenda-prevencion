import { crearAlmacen, useAlmacen } from '../../compartido/almacen'
import type { Taller } from '../../compartido/publico'
import { sesion } from '../../compartido/sesion'
import type { Resultado as Enviada } from './datos'
import { ajustar, VACIO, type Borrador } from './reglas'

export type Folio = { envio: Enviada; borrador: Borrador; taller: Taller }
type Estado = { paso: 1 | 2 | 3 | 4; borrador: Borrador; folio: Folio | null }
const NUEVO: Estado = { paso: 1, borrador: VACIO, folio: null }

// Vive fuera de la pantalla para no perder lo escrito al abrir el aviso de privacidad. Solo en memoria: se borra al enviar o al cerrar la página.
const almacen = crearAlmacen<Estado>(NUEVO)
export const useSolicitud = () => useAlmacen(almacen)
export const cambiar = (datos: Partial<Borrador>) => { const e = almacen.leer(); almacen.poner({ ...e, borrador: ajustar(e.borrador, datos) }) }
export const irAlPaso = (paso: Estado['paso']) => almacen.poner({ ...almacen.leer(), paso })
export const terminar = (folio: Folio) => almacen.poner({ ...NUEVO, folio })
export const iniciar = (personal = false, fecha = '') =>
  almacen.poner({ ...NUEVO, borrador: { ...VACIO, personal, sesiones: fecha ? [{ fecha, hora: '' }] : [] } })
export const esDelPersonal = () => { const { folio, borrador } = almacen.leer(); return (folio?.borrador ?? borrador).personal }

// Al salir no queda nada de lo que capturó el personal
sesion.suscribir(() => { if (!sesion.leer() && esDelPersonal()) iniciar() })
