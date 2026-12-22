import { estadoDelDia, tieneVisita, type CalendarioEscolar } from '../../compartido/calendario'
import { DiaSinVisita } from '../../compartido/componentes/DiaSinVisita'
import { Panel } from '../../compartido/componentes/Panel'
import { ESTADOS } from '../../compartido/estados'
import { fechaLarga } from '../../compartido/fechas'

type Props = { fecha: string; calendario: CalendarioEscolar; alCerrar: () => void }

export function PanelDia({ fecha, calendario, alCerrar }: Props) {
  const estado = estadoDelDia(calendario, fecha)
  return (
    <Panel titulo={fechaLarga(fecha)} alCerrar={alCerrar}>
      <p><span className={`pill s-${estado}`}>{ESTADOS[estado]}</span></p>
      {tieneVisita(calendario, fecha)
        ? <p>Este día tiene una visita. Para cambiarlo, primero reagéndala o cancélala en la <a href="#/agenda">agenda</a>.</p>
        : <DiaSinVisita fecha={fecha} calendario={calendario} />}
    </Panel>
  )
}
