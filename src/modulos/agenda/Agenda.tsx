import { useState } from 'react'
import { estadoDelDia, mesInicial, motivoDelDia, registrarActividad, useCalendario, type CalendarioEscolar } from '../../compartido/calendario'
import { useCatalogo, type TallerDelPersonal } from '../../compartido/catalogo'
import { Calendario } from '../../compartido/componentes/Calendario'
import { Consulta } from '../../compartido/componentes/Consulta'
import { Titulo } from '../../compartido/componentes/Titulo'
import { ESTADOS, type Estado } from '../../compartido/estados'
import { hoy, MESES, partes } from '../../compartido/fechas'
import { useEspera, useNombres, type Nombres } from './datos'
import { PanelDia } from './PanelDia'
import { contar, tallerCorto } from './reglas'

export default function Agenda() {
  const calendario = useCalendario(), catalogo = useCatalogo(), nombres = useNombres(), espera = useEspera()
  return (
    <div className="wrap adm">
      <div className="bar">
        <Titulo>Agenda {calendario.data && partes(calendario.data.desde).anio}</Titulo>
        <button className="btn sm" type="button" onClick={() => registrarActividad()}>Registrar actividad</button>
      </div>
      <Consulta que="la agenda" consultas={[calendario, catalogo, nombres, espera]} />
      {calendario.data && catalogo.data && nombres.data && (
        <Contenido calendario={calendario.data} talleres={catalogo.data} nombres={nombres.data} enEspera={espera.data?.filter((s) => s.situacion === 'en_espera').length} />
      )}
    </div>
  )
}

const CUENTAS: [string, Estado][] = [['Por atender', 'por_atender'], ['Atendidas', 'atendida'], ['Reagendadas', 'reagendada'], ['Canceladas', 'cancelada'], ['Exhibiciones', 'exhibicion']]
type Props = { calendario: CalendarioEscolar; talleres: TallerDelPersonal[]; nombres: Nombres; enEspera?: number }

function Contenido({ calendario, talleres, nombres, enEspera }: Props) {
  const { desde, hasta, agenda } = calendario
  const [mes, setMes] = useState(() => mesInicial(calendario, hoy()))
  const [elegido, setElegido] = useState('')
  const n = contar(agenda), delMes = agenda.filter((v) => v.fecha.startsWith(mes))
  return (
    <>
      <div className="counts">
        {CUENTAS.map(([titulo, e]) => <div key={e}><b>{n[e]}</b>{titulo}</div>)}
        <div><b>{enEspera ?? '–'}</b>En lista de espera</div>
      </div>
      <div className="legend">{(Object.keys(ESTADOS) as Estado[]).map((e) => <span key={e}><i className={`s-${e}`} />{ESTADOS[e]}</span>)}</div>
      <div className="cols">
        <div className="big">
          <Calendario mes={mes} desde={desde} hasta={hasta} alCambiarMes={setMes} alElegir={setElegido} dia={(fecha) => {
            const estado = estadoDelDia(calendario, fecha), v = calendario.visitas[fecha], motivo = motivoDelDia(calendario, fecha)
            const detalle = v ? `${v.hora_inicio} · ${tallerCorto(v.taller_id, talleres)} · ${v.escuela}` : motivo === 'FIN DE SEMANA' ? '' : motivo
            return { clase: `s-${estado}`, nombre: ESTADOS[estado] + (detalle && `, ${detalle}`), detalle }
          }} />
        </div>
        <aside className="side">
          <h2 className="h3" style={{ marginTop: 0 }}>Visitas del mes</h2>
          <ul>
            {delMes.map((v) => (
              <li key={v.id}><button type="button" style={{ borderLeftColor: `var(--s-${v.estado})` }} onClick={() => setElegido(v.fecha)}>
                <b>{partes(v.fecha).dia} {MESES[partes(v.fecha).mes - 1]?.slice(0, 3).toLowerCase()} · {v.hora_inicio}</b> · {tallerCorto(v.taller_id, talleres)} · {ESTADOS[v.estado]}<br />{v.escuela}
              </button></li>
            ))}
            {!delMes.length && <li className="hint">Sin visitas este mes.</li>}
          </ul>
        </aside>
      </div>
      {elegido && <PanelDia fecha={elegido} calendario={calendario} talleres={talleres} nombres={nombres} alMover={setElegido} alCerrar={() => setElegido('')} />}
    </>
  )
}
