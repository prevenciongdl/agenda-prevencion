import { useState } from 'react'
import { avisar } from '../../compartido/avisar'
import { diasLibres, type CalendarioEscolar } from '../../compartido/calendario'
import type { TallerDelPersonal } from '../../compartido/catalogo'
import { Consulta } from '../../compartido/componentes/Consulta'
import { EleccionDeFechas } from '../../compartido/componentes/EleccionDeFechas'
import { Errores } from '../../compartido/componentes/Errores'
import { Panel } from '../../compartido/componentes/Panel'
import { fechaLarga, hoy } from '../../compartido/fechas'
import { horasDeInicio, useRegla } from '../../compartido/publico'
import { cuantasSesiones, revisarSesiones, type Sesion } from '../../compartido/sesiones'
import { useAgendarEspera, useRetirarEspera, type Espera, type Resultado } from './datos'
import { datosDeEscuela, nombreTaller } from './reglas'

type Props = { solicitud: Espera; calendario: CalendarioEscolar; talleres: TallerDelPersonal[]; alCerrar: () => void }

// Agendar una solicitud en espera, que conserva su folio LE, o retirarla de la lista
export function PanelEspera({ solicitud: s, calendario, talleres, alCerrar }: Props) {
  const agendar = useAgendarEspera(), retirar = useRetirarEspera(), regla = useRegla(s.cct, s.taller_id)
  const [sesiones, setSesiones] = useState<Sesion[]>([])
  const [omitir, setOmitir] = useState(false)
  const [preguntar, setPreguntar] = useState(false)
  const [errores, setErrores] = useState<string[]>([])
  const total = s.ninas + s.ninos, n = cuantasSesiones(total), ocupado = agendar.isPending || retirar.isPending
  const h = calendario.horario
  const horas = horasDeInicio(s.turno === 'VESPERTINO' ? { primero: h.vespertinoInicio, ultimo: h.vespertinoUltimo } : { primero: h.matutinoInicio, ultimo: h.matutinoUltimo })
  const aplica = regla.data?.aplica === true
  const libres = diasLibres(calendario, hoy()).filter((f) => !aplica || omitir || f >= (regla.data?.desde ?? ''))

  function terminar(r: Resultado, aviso: string) {
    if (!r.ok) return setErrores(r.errores)
    alCerrar()
    avisar(aviso)
  }
  async function guardar() {
    const e = revisarSesiones(sesiones, n, libres)
    setErrores(e)
    if (!e.length) terminar(await agendar.mutateAsync({ id: s.id, sesiones, omitir: omitir && aplica }), `${s.folio} quedó en la agenda`)
  }

  return (
    <Panel titulo={`Lista de espera: ${s.folio}`} alCerrar={alCerrar}>
      <div className="box">
        <dl className="rev">{([['Taller', nombreTaller(s.taller_id, talleres)], ['Turno', s.turno], ...datosDeEscuela(s, s.ninas, s.ninos)]).map(([titulo, valor]) => <div key={titulo}><dt>{titulo}</dt><dd>{valor}</dd></div>)}</dl>
        <p><a href={`https://wa.me/52${s.telefono}`} target="_blank" rel="noopener noreferrer">Escribir por WhatsApp</a> · {s.telefono}</p>
      </div>
      <Consulta que="la regla de dos años" consultas={[regla]} />
      {regla.data && (
        <>
          {aplica && (
            <div className="box warn">
              <p>La regla de dos años vence el {fechaLarga(regla.data.desde)}. {omitir ? 'Se muestran todas las fechas libres.' : 'Solo se muestran las fechas a partir de ese día.'}</p>
              <label className="chk"><input type="checkbox" checked={omitir} onChange={(e) => { setOmitir(e.target.checked); setErrores([]) }} /> Omitir la regla de dos años y agendar de todos modos</label>
            </div>
          )}
          <EleccionDeFechas sesiones={sesiones} necesarias={n} asistentes={total} libres={libres} horas={horas} duracion={talleres.find((t) => t.id === s.taller_id)?.duracion ?? null}
            nota="Puedes elegir cualquier día activo sin visita agendada. Solo se muestran los días disponibles." alCambiar={(x) => { setSesiones(x); setErrores([]) }} />
        </>
      )}
      <Errores lista={errores} />
      <div className="acts">
        <button className="btn sun" type="button" disabled={ocupado || !regla.data} onClick={guardar}>{agendar.isPending ? 'Guardando…' : 'Agendar'}</button>
        <button className="btn red" type="button" aria-expanded={preguntar} onClick={() => setPreguntar(!preguntar)}>Retirar de la lista</button>
      </div>
      {preguntar && (
        <div className="box warn">
          <p>¿Retirar a <b>{s.escuela}</b> de la lista de espera? Deja de aparecer aquí, pero se conserva en el Excel.</p>
          <button className="btn red sm" type="button" disabled={ocupado} onClick={async () => terminar(await retirar.mutateAsync(s.id), `${s.folio} se retiró de la lista de espera`)}>Sí, retirar</button>
        </div>
      )}
    </Panel>
  )
}
