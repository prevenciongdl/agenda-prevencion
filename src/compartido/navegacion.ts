import { crearAlmacen } from './almacen'

// Sección que se está viendo. La decide el prototipo, que todavía controla el menú y los permisos por rol.
export const seccion = crearAlmacen('')

export function navegar(destino: string) {
  if (location.hash === '#' + destino) dispatchEvent(new Event('hashchange'))
  else location.hash = destino
}
