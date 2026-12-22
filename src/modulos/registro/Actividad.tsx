import { useLayoutEffect } from 'react'
import { diasLibres, registroPedido, useCalendario } from '../../compartido/calendario'
import { useCatalogo } from '../../compartido/catalogo'
import { hoy } from '../../compartido/fechas'
import { esDelPersonal, iniciar, useSolicitud } from './borrador'
import { useRegistrar } from './datos'
import { Folio } from './Folio'
import { Formulario } from './Formulario'
import { paraEnviar } from './reglas'

// Registro que captura el personal: cualquier día activo, exhibiciones y opción de omitir la regla de dos años
export default function Actividad() {
  const { folio } = useSolicitud()
  const catalogo = useCatalogo(), calendario = useCalendario(), registro = useRegistrar()
  useLayoutEffect(() => {
    const pedido = registroPedido.leer()
    if (pedido || !esDelPersonal()) iniciar(true, pedido?.fecha)
    registroPedido.poner(null)
  }, [])

  if (folio) return <Folio {...folio} />
  return (
    <Formulario titulo="Registrar actividad" abierto enviando={registro.isPending}
      talleres={{ data: catalogo.data?.filter((t) => t.activo), isError: catalogo.isError, isLoading: catalogo.isLoading, refetch: catalogo.refetch }}
      fechas={{ data: calendario.data && diasLibres(calendario.data, hoy()), isError: calendario.isError, isLoading: calendario.isLoading, refetch: calendario.refetch }}
      enviar={(b, espera) => registro.mutateAsync({ ...paraEnviar(b, espera), omitir: b.omitir })} />
  )
}
