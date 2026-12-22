import { useEffect, useLayoutEffect } from 'react'
import { tallerElegido, useHorarioPublico, useTalleres } from '../../compartido/publico'
import { cambiar, esDelPersonal, iniciar, useSolicitud } from './borrador'
import { useEnviar, useFechasLibres } from './datos'
import { Folio } from './Folio'
import { Formulario } from './Formulario'
import { paraEnviar } from './reglas'

// Solicitud de un docente
export default function Registro() {
  const { folio, borrador } = useSolicitud()
  const talleres = useTalleres(), horario = useHorarioPublico(), fechas = useFechasLibres(borrador.turno), envio = useEnviar()
  // Lo que capturó el personal no se muestra aquí; y elegir otro taller empieza una solicitud nueva
  useLayoutEffect(() => { if (esDelPersonal() || (folio && tallerElegido.leer())) iniciar() }, [folio])
  useEffect(() => { const id = tallerElegido.leer(); if (id) { cambiar({ taller_id: id }); tallerElegido.poner('') } }, [])

  if (folio) return <Folio {...folio} />
  const abierto = horario.data?.recibe === true
  return (
    <Formulario titulo="Solicitar visita" talleres={talleres} fechas={fechas} abierto={abierto} enviando={envio.isPending}
      enviar={(b, espera, verificacion) => envio.mutateAsync({ ...paraEnviar(b, espera), verificacion })}
      aviso={horario.data && !abierto && <div className="box warn" style={{ margin: '0 0 16px' }}><b>Las solicitudes en línea todavía no están abiertas.</b> Puedes conocer el formulario, pero no se enviará ni se guardará nada.</div>} />
  )
}
