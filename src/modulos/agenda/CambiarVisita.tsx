import { useState } from 'react'
import type { CalendarioEscolar, Visita } from '../../compartido/calendario'
import { Errores } from '../../compartido/componentes/Errores'
import { fechaCorta, hoy, sumarDias } from '../../compartido/fechas'
import { horasDeInicio, rangoDeHoras } from '../../compartido/publico'
import { useCancelar, useReagendar } from './datos'
import { duracionDe } from './reglas'

type Props = { visita: Visita; calendario: CalendarioEscolar; alTerminar: (aviso: string, nuevaFecha?: string) => void }

// Reagendar o cancelar. Una visita que ya pasó solo se puede cancelar, para cuando no se realizó.
export function CambiarVisita({ visita: v, calendario, alTerminar }: Props) {
  const [preguntar, setPreguntar] = useState(false)
  const [errores, setErrores] = useState<string[]>([])
  const cancelar = useCancelar()

  async function confirmar() {
    const r = await cancelar.mutateAsync(v.id)
    if (r.ok) alTerminar('Visita cancelada')
    else setErrores(r.errores)
  }

  return (
    <>
      {!v.ya_paso && <Reagendar visita={v} calendario={calendario} alTerminar={alTerminar} />}
      {v.ya_paso && <p className="hint">La fecha ya pasó. Si la visita no se realizó, cancélala para que no cuente como atendida.</p>}
      <div className="acts"><button className="btn red" type="button" aria-expanded={preguntar} onClick={() => setPreguntar(!preguntar)}>Cancelar visita</button></div>
      {preguntar && (
        <div className="box warn">
          <p>¿Cancelar la visita de <b>{v.escuela}</b>? El día quedará en rojo{!v.ya_paso && ' y libre para otra escuela'}. Puedes escribir el motivo en las notas.</p>
          <button className="btn red sm" type="button" disabled={cancelar.isPending} onClick={confirmar}>{cancelar.isPending ? 'Cancelando…' : 'Sí, cancelar'}</button>
        </div>
      )}
      <Errores lista={errores} />
    </>
  )
}

function Reagendar({ visita: v, calendario, alTerminar }: Props) {
  const { horario: h, desde, hasta } = calendario
  const reagendar = useReagendar()
  const [fecha, setFecha] = useState(v.fecha)
  const [hora, setHora] = useState(v.hora_inicio)
  const [errores, setErrores] = useState<string[]>([])
  const [limite, setLimite] = useState('') // día en que se cumplen los dos años, si la fecha elegida es anterior
  const [omitir, setOmitir] = useState(false)
  const horas = horasDeInicio(v.turno === 'VESPERTINO' ? { primero: h.vespertinoInicio, ultimo: h.vespertinoUltimo } : { primero: h.matutinoInicio, ultimo: h.matutinoUltimo })
  const manana = sumarDias(hoy(), 1)

  async function enviar() {
    if (reagendar.isPending) return
    if (!fecha) return setErrores(['Elige la fecha.'])
    if (fecha === v.fecha && hora === v.hora_inicio) return setErrores(['Cambia la fecha, la hora o ambas.'])
    setErrores([])
    const { r, disponibleDesde } = await reagendar.mutateAsync({ id: v.id, fecha, hora, omitir })
    if (r.ok) return alTerminar(`Visita reagendada: del ${fechaCorta(v.fecha)} ${v.hora_inicio} al ${fechaCorta(fecha)} ${hora}`, fecha)
    setErrores(r.errores)
    setLimite(disponibleDesde)
  }

  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); void enviar() }}>
      <h2 className="h3 sub">Reagendar fecha u hora</h2>
      <div className="g2">
        <label>Fecha<input type="date" min={manana > desde ? manana : desde} max={hasta} value={fecha} onChange={(e) => { setFecha(e.target.value); setLimite(''); setOmitir(false) }} /></label>
        <label>Hora de inicio<select value={hora} onChange={(e) => setHora(e.target.value)}>
          {!horas.includes(hora) && <option value={hora}>{hora} h, fuera del horario actual</option>}
          {horas.map((x) => <option key={x} value={x}>{rangoDeHoras(x, duracionDe(v))}</option>)}
        </select></label>
      </div>
      <Errores lista={errores} />
      {limite && <label className="chk"><input type="checkbox" checked={omitir} onChange={(e) => setOmitir(e.target.checked)} /> Omitir la regla de dos años y reagendar de todos modos</label>}
      <div className="acts"><button className="btn sun" type="submit" disabled={reagendar.isPending}>{reagendar.isPending ? 'Guardando…' : 'Reagendar'}</button></div>
    </form>
  )
}
