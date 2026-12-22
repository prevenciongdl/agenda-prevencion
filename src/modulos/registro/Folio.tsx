import { registrarActividad } from '../../compartido/calendario'
import { Titulo } from '../../compartido/componentes/Titulo'
import { fechaLarga } from '../../compartido/fechas'
import { nombreCompleto } from '../../compartido/publico'
import { useSesion } from '../../compartido/sesion'
import { iniciar, type Folio as Datos } from './borrador'
import { textoDeSesiones } from './reglas'

export function Folio({ envio, borrador: b, taller }: Datos) {
  const espera = envio.estimada !== ''
  const quien = useSesion()?.nombre
  return (
    <div className="wrap folio">
      <Titulo>{espera ? 'Lista de espera' : 'Folio'}</Titulo>
      <div className={espera ? 'ticket wait' : 'ticket'}>
        <p>{espera ? 'Folio de lista de espera' : b.personal ? 'Registro guardado' : 'Tu solicitud quedó registrada'}</p>
        <div className="num">{envio.folio}</div>
        {espera ? (
          <>
            <p>{b.escuela} recibió el taller <b>{nombreCompleto(taller)}</b> el {fechaLarga(envio.ultima)}. La solicitud de ese taller queda en lista de espera y la fecha aproximada para agendarlo es el <b>{fechaLarga(envio.estimada)}</b>.</p>
            {!b.personal && <p>Te contactaremos por WhatsApp al {b.telefono}.</p>}
          </>
        ) : (
          <>
            <p><b>{b.escuela}</b> · {nombreCompleto(taller)}</p>
            {textoDeSesiones(b, taller).map((s) => <p key={s.titulo}>{s.titulo}: <b>{s.fecha}</b>, {s.detalle}</p>)}
            {!b.personal && <p>Guarda este folio. Te contactaremos por WhatsApp al {b.telefono} para confirmar la visita.</p>}
          </>
        )}
        {b.personal && <p>Registró: {quien}</p>}
      </div>
      <p style={{ marginTop: 20, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {b.personal ? (
          <>
            <a className="btn pri" href="#/agenda" onClick={() => iniciar(true)}>Volver a la agenda</a>
            <button className="btn" type="button" onClick={() => { iniciar(true); registrarActividad() }}>Registrar otra actividad</button>
          </>
        ) : (
          <>
            <a className="btn pri" href="#/inicio" onClick={() => iniciar()}>Volver al inicio</a>
            <button className="btn" type="button" onClick={() => iniciar()}>Hacer otra solicitud</button>
          </>
        )}
      </p>
    </div>
  )
}
