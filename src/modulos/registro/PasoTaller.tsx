import { EleccionDeFechas } from '../../compartido/componentes/EleccionDeFechas'
import { Ilustracion } from '../../compartido/componentes/Ilustracion'
import { fechaLarga } from '../../compartido/fechas'
import { horasDeInicio, nombreCompleto, ventana, type HorarioPublico, type Taller } from '../../compartido/publico'
import { asistentes, sesionesNecesarias, type Borrador, type Situacion } from './reglas'

type Props = { b: Borrador; talleres: Taller[]; horario?: HorarioPublico; situacion: Situacion; alCambiar: (datos: Partial<Borrador>) => void }

export function PasoTaller({ b, talleres, horario, situacion: s, alCambiar }: Props) {
  const taller = talleres.find((t) => t.id === b.taller_id)
  const turno = b.turno === 'VESPERTINO' ? 'VESPERTINO' : 'MATUTINO'
  const dias = b.personal ? 'Puedes elegir cualquier día activo sin visita agendada.' : turno === 'MATUTINO' ? 'Turno matutino: martes a jueves.' : 'Turno vespertino: lunes y viernes.'
  return (
    <>
      <div className="topts" role="radiogroup" aria-label="Taller">
        {talleres.map((t) => (
          <label className={t.soloPersonal ? 'topt adm' : 'topt'} key={t.id}>
            <input type="radio" name="taller" value={t.id} checked={b.taller_id === t.id} onChange={() => alCambiar({ taller_id: t.id, exhibicion: t.soloPersonal, omitir: false })} />
            <Ilustracion className="th" id={t.id} imagen={t.imagen} texto={t.corto} />
            <span>{nombreCompleto(t)}<br /><small className="hint">{t.duracion ? `${t.duracion} minutos` : 'Tiempo indefinido'}{t.soloPersonal && ' · solo personal'}</small></span>
          </label>
        ))}
      </div>
      {taller && s.lista && horario && (
        <>
          {s.regla && (b.personal ? <ReglaDelPersonal b={b} taller={taller} situacion={s} alCambiar={alCambiar} /> : <AvisoRegla taller={taller} situacion={s} />)}
          {!s.espera && (
            <EleccionDeFechas sesiones={b.sesiones} necesarias={sesionesNecesarias(b)} asistentes={asistentes(b)} libres={s.libres} horas={horasDeInicio(horario.turnos[turno])} duracion={taller.duracion}
              nota={`${dias} Hora de inicio cada 30 minutos ${ventana(horario.turnos[turno])}. Solo se muestran los días disponibles.`} alCambiar={(sesiones) => alCambiar({ sesiones })} />
          )}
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

function ReglaDelPersonal({ b, taller, situacion: s, alCambiar }: { b: Borrador; taller: Taller; situacion: Situacion; alCambiar: Props['alCambiar'] }) {
  if (!s.regla) return null
  return (
    <div className="box warn">
      <p>Este plantel recibió <b>{nombreCompleto(taller)}</b> el {fechaLarga(s.regla.ultima)}; la regla de dos años vence el {fechaLarga(s.regla.desde)}.</p>
      <p role="status">{b.omitir ? 'Se muestran todas las fechas libres.' : s.espera ? 'No hay fechas suficientes después de ese día: si continúas, el registro pasará a lista de espera.' : 'Solo se muestran las fechas a partir de ese día.'}</p>
      <label className="chk"><input type="checkbox" checked={b.omitir} onChange={(e) => alCambiar({ omitir: e.target.checked })} /> Omitir la regla de dos años y agendar de todos modos</label>
    </div>
  )
}
