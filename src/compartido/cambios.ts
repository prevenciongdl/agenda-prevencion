import { useMutation, useQueryClient } from '@tanstack/react-query'

// Guarda un cambio y después vuelve a consultar los datos de esa clave.
export function useCambio<D, R>(clave: string[], hacer: (datos: D) => Promise<R>) {
  const cache = useQueryClient()
  // gcTime 0: lo enviado y la respuesta no se quedan en memoria (puede haber contraseñas temporales)
  return useMutation({ mutationFn: hacer, gcTime: 0, onSettled: () => cache.invalidateQueries({ queryKey: clave }) })
}
