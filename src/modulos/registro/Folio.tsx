import { Titulo } from '../../compartido/componentes/Titulo'
import { fechaLarga } from '../../compartido/fechas'
import { nombreCompleto } from '../../compartido/publico'
import { empezarDeNuevo, type Folio as Datos } from './borrador'
import { textoDeSesiones } from './reglas'

export function Folio({ envio, borrador: b, taller }: Datos) {
  const espera = envio.estimada !== ''
  return (
    <div className="wrap folio">
      <Titulo>{espera ? 'Lista de espera' : 'Folio'}</Titulo>
      <div className={espera ? 'ticket wait' : 'ticket'}>
        <p>{espera ? 'Folio de lista de espera' : 'Tu solicitud quedó registrada'}</p>
        <div className="num">{envio.folio}</div>
        {espera ? (
          <>
            <p>{b.escuela} recibió el taller <b>{nombreCompleto(taller)}</b> el {fechaLarga(envio.ultima)}. La solicitud de ese taller queda en lista de espera y la fecha aproximada para agendarlo es el <b>{fechaLarga(envio.estimada)}</b>.</p>
            <p>Te contactaremos por WhatsApp al {b.telefono}.</p>
          </>
        ) : (
          <>
            <p><b>{b.escuela}</b> · {nombreCompleto(taller)}</p>
            {textoDeSesiones(b, taller).map((s) => <p key={s.titulo}>{s.titulo}: <b>{s.fecha}</b>, {s.detalle}</p>)}
            <p>Guarda este folio. Te contactaremos por WhatsApp al {b.telefono} para confirmar la visita.</p>
          </>
        )}
      </div>
      <p style={{ marginTop: 20, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <a className="btn pri" href="#inicio" onClick={empezarDeNuevo}>Volver al inicio</a>
        <button className="btn" type="button" onClick={empezarDeNuevo}>Hacer otra solicitud</button>
      </p>
    </div>
  )
}
