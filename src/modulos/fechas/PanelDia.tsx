import { useState } from 'react'
import { CampoTexto } from '../../compartido/componentes/CampoTexto'
import { Errores } from '../../compartido/componentes/Errores'
import { Panel } from '../../compartido/componentes/Panel'
import { ESTADOS } from '../../compartido/estados'
import { fechaLarga } from '../../compartido/fechas'
import { useMarcarDia, type CambioDeDia } from './datos'
import { estadoDelDia, estaActivo, motivoDelDia, tieneVisita, type CalendarioEscolar } from './reglas'

type Props = { fecha: string; calendario: CalendarioEscolar; alCerrar: () => void }

export function PanelDia({ fecha, calendario, alCerrar }: Props) {
  const marcar = useMarcarDia()
  const [errores, setErrores] = useState<string[]>([])
  const [aviso, setAviso] = useState('')
  const [motivo, setMotivo] = useState(() => motivoDelDia(calendario, fecha))
  const estado = estadoDelDia(calendario, fecha), activo = estaActivo(calendario, fecha), dia = calendario.dias[fecha]

  async function guardar(cambio: Omit<CambioDeDia, 'fecha'>, listo: string) {
    setAviso('')
    setErrores([])
    const r = await marcar.mutateAsync({ fecha, ...cambio })
    if (r.ok) setAviso(listo)
    else setErrores(r.errores)
  }

  return (
    <Panel titulo={fechaLarga(fecha)} alCerrar={alCerrar}>
      <p><span className={`pill s-${estado}`}>{ESTADOS[estado]}</span></p>
      {tieneVisita(calendario, fecha) ? <p>Este día tiene una visita. Para cambiarlo, primero reagéndala o cancélala en la agenda.</p> : (
        <>
          <div className="acts">
            {activo
              ? <button className="btn" type="button" disabled={marcar.isPending} onClick={() => { setMotivo(''); guardar({ activo: false }, 'Fecha marcada como inactiva. Puedes escribir el motivo.') }}>Marcar como inactiva</button>
              : <button className="btn" type="button" disabled={marcar.isPending} onClick={() => guardar({ activo: true }, 'Fecha activada')}>Activar fecha</button>}
          </div>
          {!activo && (
            <form className="box adm-only" onSubmit={(e) => { e.preventDefault(); if (!marcar.isPending) guardar({ activo: false, motivo: motivo.trim() }, 'Motivo guardado') }}>
              <CampoTexto etiqueta="Motivo de inactividad (solo personal)" maxLength={500} placeholder="PERSONAL EN CAPACITACION, DIA FESTIVO..." valor={motivo} alCambiar={setMotivo} />
              <p className="hint">{dia?.editadoPor ? `Última edición: ${dia.editadoPor} · ${dia.editadoEn}` : 'Motivo predeterminado del calendario.'}</p>
              <div className="acts"><button className="btn sm" type="submit" disabled={marcar.isPending}>Guardar motivo</button></div>
            </form>
          )}
          {estado === 'cancelada' && <p className="hint">La visita se canceló; el día vuelve a estar disponible para las escuelas si está activo.</p>}
        </>
      )}
      <p role="status"><b>{marcar.isPending ? 'Guardando…' : aviso}</b></p>
      <Errores lista={errores} />
    </Panel>
  )
}
