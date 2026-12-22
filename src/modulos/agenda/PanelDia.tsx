import { useState } from 'react'
import { estadoDelDia, type CalendarioEscolar, type Visita } from '../../compartido/calendario'
import type { TallerDelPersonal } from '../../compartido/catalogo'
import { DiaSinVisita } from '../../compartido/componentes/DiaSinVisita'
import { Panel } from '../../compartido/componentes/Panel'
import { ESTADOS } from '../../compartido/estados'
import { fechaLarga } from '../../compartido/fechas'
import { CambiarVisita } from './CambiarVisita'
import type { Nombres } from './datos'
import { FichaVisita } from './FichaVisita'

type Props = { fecha: string; calendario: CalendarioEscolar; talleres: TallerDelPersonal[]; nombres: Nombres; alMover: (fecha: string) => void; alCerrar: () => void }

export function PanelDia({ fecha, calendario, talleres, nombres, alMover, alCerrar }: Props) {
  const [aviso, setAviso] = useState('')
  // Notas sin guardar, por visita. Viven aquí para no perderse al reagendar o cancelar, cuando la ficha cambia de lugar.
  const [notas, setNotas] = useState<Record<string, string | undefined>>({})
  const ficha = (v: Visita) => (
    <FichaVisita key={v.id} visita={v} talleres={talleres} nombres={nombres} nota={notas[v.id] ?? v.nota ?? ''} alEscribir={(x) => setNotas((n) => ({ ...n, [v.id]: x }))} />
  )
  const estado = estadoDelDia(calendario, fecha)
  const visitas = calendario.agenda.filter((v) => v.fecha === fecha)
  const activa = visitas.find((v) => v.estado !== 'cancelada')
  return (
    <Panel titulo={fechaLarga(fecha)} alCerrar={alCerrar}>
      <p><span className={`pill s-${estado}`}>{ESTADOS[estado]}</span></p>
      <p role="status"><b>{aviso}</b></p>
      {activa && ficha(activa)}
      {activa
        ? <CambiarVisita key={`${activa.id} ${activa.fecha} ${activa.hora_inicio}`} visita={activa} calendario={calendario} alTerminar={(texto, nueva) => { setAviso(texto); if (nueva) alMover(nueva) }} />
        : <DiaSinVisita key={fecha} fecha={fecha} calendario={calendario} />}
      {visitas.filter((v) => v !== activa).map(ficha)}
    </Panel>
  )
}
