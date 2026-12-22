import { useSyncExternalStore } from 'react'

// Un dato que comparten React y el prototipo mientras conviven.
export function crearAlmacen<T>(inicial: T) {
  let valor = inicial
  const oyentes = new Set<() => void>()
  return {
    leer: () => valor,
    poner(nuevo: T) {
      if (Object.is(nuevo, valor)) return
      valor = nuevo
      oyentes.forEach((f) => f())
    },
    suscribir(f: () => void) {
      oyentes.add(f)
      return () => { oyentes.delete(f) }
    },
  }
}

export type Almacen<T> = ReturnType<typeof crearAlmacen<T>>
export const useAlmacen = <T>(a: Almacen<T>) => useSyncExternalStore(a.suscribir, a.leer)
