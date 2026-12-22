import { useState } from 'react'
import { estadoDelDia, mesInicial, motivoDelDia, tieneVisita, useCalendario, type CalendarioEscolar } from '../../compartido/calendario'
import { Calendario } from '../../compartido/componentes/Calendario'
import { Consulta } from '../../compartido/componentes/Consulta'
import { Titulo } from '../../compartido/componentes/Titulo'
import { ESTADOS } from '../../compartido/estados'
import { hoy } from '../../compartido/fechas'
import { CargaSep } from './CargaSep'
import { FormularioHorario } from './FormularioHorario'
import { PanelDia } from './PanelDia'

export default function Fechas() {
  const consulta = useCalendario()
  return (
    <div className="wrap adm">
      <Titulo>Fechas y horarios</Titulo>
      <Consulta que="las fechas y los horarios" consultas={[consulta]} />
      {consulta.data && (
        <>
          <FormularioHorario guardado={consulta.data.horario} />
          <CargaSep calendario={consulta.data} />
          <DiasElegibles calendario={consulta.data} />
        </>
      )}
    </div>
  )
}

function DiasElegibles({ calendario }: { calendario: CalendarioEscolar }) {
  const { desde, hasta } = calendario
  const [mes, setMes] = useState(() => mesInicial(calendario, hoy()))
  const [elegido, setElegido] = useState('')
  return (
    <>
      <h2 className="h3" style={{ marginTop: 24 }}>Días elegibles</h2>
      <p className="hint">Toca un día para activarlo, desactivarlo o escribir el motivo por el que está inactivo (por ejemplo, personal en capacitación). Los fines de semana y los días festivos oficiales vienen inactivos.</p>
      <div className="legend"><span><i className="s-activa" />Activa</span><span><i className="s-inactiva" />Inactiva</span><span><i className="s-por_atender" />Con visita</span></div>
      <div className="big">
        <Calendario mes={mes} desde={desde} hasta={hasta} alCambiarMes={setMes} alElegir={setElegido} dia={(fecha) => {
          const estado = estadoDelDia(calendario, fecha), motivo = motivoDelDia(calendario, fecha)
          const detalle = motivo === 'FIN DE SEMANA' ? '' : motivo
          return { clase: `s-${estado}${tieneVisita(calendario, fecha) ? ' lock' : ''}`, nombre: ESTADOS[estado] + (detalle && `, ${detalle}`), detalle }
        }} />
      </div>
      {elegido && <PanelDia key={elegido} fecha={elegido} calendario={calendario} alCerrar={() => setElegido('')} />}
    </>
  )
}
