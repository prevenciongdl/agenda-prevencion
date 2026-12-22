import { useState } from 'react'
import { Calendario } from '../../compartido/componentes/Calendario'
import { Ilustracion } from '../../compartido/componentes/Ilustracion'
import { fechaLarga } from '../../compartido/fechas'
import { horasDeInicio, nombreCompleto, rangoDeHoras, ventana, type HorarioPublico, type Taller } from '../../compartido/publico'
import { cambiar } from './borrador'
import { asistentes, repartir, sesionesNecesarias, type Borrador, type Situacion } from './reglas'

type Props = { b: Borrador; talleres: Taller[]; horario?: HorarioPublico; situacion: Situacion; cargando: boolean }

export function PasoTaller({ b, talleres, horario, situacion: s, cargando }: Props) {
  const taller = talleres.find((t) => t.id === b.taller_id)
  return (
    <>
      <div className="topts" role="radiogroup" aria-label="Taller">
        {talleres.map((t) => (
          <label className="topt" key={t.id}>
            <input type="radio" name="taller" value={t.id} checked={b.taller_id === t.id} onChange={() => cambiar({ tipo: 'cambiar', datos: { taller_id: t.id } })} />
            <Ilustracion className="th" id={t.id} imagen={t.imagen} texto={t.corto} />
            <span>{nombreCompleto(t)}<br /><small className="hint">{t.duracion} minutos</small></span>
          </label>
        ))}
      </div>
      {cargando && <p role="status">Consultando fechas disponibles…</p>}
      {taller && s.lista && horario && (
        <>
          {s.regla && <AvisoRegla taller={taller} situacion={s} />}
          {!s.espera && <Fechas b={b} taller={taller} horario={horario} libres={s.libres} />}
        </>
      )}
    </>
  )
}

function AvisoRegla({ taller, situacion: s }: { taller: Taller; situacion: Situacion }) {
  if (!s.regla) return null
  return (
    <div className="box warn" role="status">
      <h2 className="h3">{s.espera ? 'Esta solicitud pasará a lista de espera' : `Puedes elegir fechas a partir del ${fechaLarga(s.regla.desde)}`}</h2>
      <p>Este plantel recibió el taller <b>{nombreCompleto(taller)}</b> el <b>{fechaLarga(s.regla.ultima)}</b>. Para volver a recibir ese mismo taller deben pasar dos años.</p>
      {s.espera && <p>Fecha aproximada para agendarlo: <b>{fechaLarga(s.regla.desde)}</b>. Te contactaremos por WhatsApp cuando se cumpla el plazo.</p>}
      <p>Si lo prefieres, puedes elegir otro taller{s.espera ? ' y agendarlo desde ahora' : ''}.</p>
    </div>
  )
}

function Fechas({ b, taller, horario, libres }: { b: Borrador; taller: Taller; horario: HorarioPublico; libres: string[] }) {
  const [elegido, setMes] = useState('')
  const [aviso, setAviso] = useState('')
  const n = sesionesNecesarias(b), partes = repartir(asistentes(b), n)
  const turno = horario.turnos[b.turno === 'VESPERTINO' ? 'VESPERTINO' : 'MATUTINO']
  const primera = libres[0], ultima = libres.at(-1)
  if (!primera || !ultima) return <div className="box warn" role="status"><p>Por ahora no hay fechas disponibles para tu turno. Vuelve a consultar más adelante.</p></div>

  function tocar(fecha: string) {
    const quitar = b.sesiones.some((x) => x.fecha === fecha)
    if (!quitar && b.sesiones.length >= n) return setAviso(`Ya elegiste ${n} ${n > 1 ? 'fechas' : 'fecha'}. Toca una seleccionada para quitarla y elegir otra.`)
    setAviso('')
    cambiar({ tipo: 'fecha', fecha })
  }

  // Si las fechas cambian, el mes mostrado se mantiene dentro de las disponibles
  const mes = [elegido || (b.sesiones[0]?.fecha ?? primera).slice(0, 7), primera.slice(0, 7)].sort().at(-1) ?? ''
  return (
    <div>
      <h2 className="h3 sub">{n > 1 ? `Elige ${n} fechas y la hora de cada sesión` : 'Elige la fecha y la hora'}</h2>
      <p className="hint">{b.turno === 'MATUTINO' ? 'Turno matutino: martes a jueves. ' : 'Turno vespertino: lunes y viernes. '}Hora de inicio cada 30 minutos {ventana(turno)}. Solo se muestran los días disponibles.</p>
      <Calendario mes={mes} desde={primera} hasta={ultima} alCambiarMes={setMes} alElegir={tocar} dia={(fecha) => {
        const marcada = b.sesiones.some((x) => x.fecha === fecha)
        return libres.includes(fecha) || marcada ? { clase: `ok${marcada ? ' sel' : ''}`, marcada } : null
      }} />
      <p className="err" role="status">{aviso}</p>
      {b.sesiones.map((x, i) => (
        <div className="ses" key={x.fecha}>
          <span>Sesión {i + 1}{n > 1 && ` · ${partes[i]} asistentes`}<br />{fechaLarga(x.fecha)}{!libres.includes(x.fecha) && <><br /><span className="err">Ya no está disponible; tócala en el calendario para quitarla.</span></>}</span>
          <label>Hora de inicio<select value={x.hora} onChange={(e) => cambiar({ tipo: 'hora', fecha: x.fecha, hora: e.target.value })}><option value="">Elige</option>{horasDeInicio(turno).map((h) => <option key={h} value={h}>{rangoDeHoras(h, taller.duracion)}</option>)}</select></label>
        </div>
      ))}
    </div>
  )
}
