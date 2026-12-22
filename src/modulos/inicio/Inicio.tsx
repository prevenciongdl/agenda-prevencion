import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router'
import { Ilustracion } from '../../compartido/componentes/Ilustracion'
import { tallerElegido, useHorarioPublico, useTalleres, ventana } from '../../compartido/publico'

export default function Inicio() {
  const talleres = useTalleres()
  const horario = useHorarioPublico()
  const catalogo = useRef<HTMLDivElement>(null)

  // #/talleres es un lugar dentro de esta página. key cambia con cada clic, aunque la dirección sea la misma
  const { pathname, key } = useLocation()
  useEffect(() => { if (pathname === '/talleres') catalogo.current?.scrollIntoView() }, [pathname, key])

  const turnos = horario.data?.turnos
  return (
    <>
      <div className="hero"><div className="wrap">
        <div>
          <h1>Pide un taller de prevención para tu escuela</h1>
          <p>Elige uno de nuestros talleres, aparta el día y la hora que mejor le acomoden a tu plantel y recibe tu folio al momento. Visitamos escuelas del municipio de Guadalajara.</p>
          <div className="ctas"><a className="btn sun" href="#/registro">Solicitar visita</a><Link className="btn" to="/talleres">Ver talleres</Link></div>
        </div>
        <Ilustracion className="art" id="teatrino" />
      </div></div>
      <div className="wrap" id="talleres" ref={catalogo}>
        <div className="cards">
          {talleres.isPending && <p role="status">Cargando talleres…</p>}
          {talleres.isError && !talleres.data && (
            <div role="alert">
              <p className="err">No se pudieron cargar los talleres. Revisa tu conexión.</p>
              <button className="btn sm" type="button" onClick={() => talleres.refetch()}>Reintentar</button>
            </div>
          )}
          {talleres.data?.map((t) => (
            <article className="card" key={t.id}>
              <Ilustracion className="pic" id={t.id} imagen={t.imagen} texto={t.corto} />
              <div className="body">
                <span className="tag">{t.corto}</span>
                <h2 className="h3">{t.nombre}</h2>
                <p>{t.descripcion}</p>
                {t.duracion && <p className="dur">Duración: {t.duracion} minutos</p>}
                <a className="btn pri" href="#/registro" onClick={() => tallerElegido.poner(t.id)}>Solicitar este taller</a>
              </div>
            </article>
          ))}
          {horario.data?.recibe === false && <p className="hint" style={{ gridColumn: '1/-1' }}>Descripciones de ejemplo: se sustituyen por las cartas descriptivas oficiales desde la sección de talleres.</p>}
        </div>
      </div>
      <div className="how"><div className="wrap">
        <h2>Cómo funciona</h2>
        <ol>
          <li><b>1. Datos del plantel</b>CCT, nivel, turno, dirección y contacto del director o directora.</li>
          <li><b>2. Asistentes</b>Grupos, niñas, niños y adolescentes, docentes y, si asistirán, madres y padres de familia.</li>
          <li><b>3. Taller, fecha y hora</b>Eliges el taller, un día disponible y la hora de inicio.</li>
          <li><b>4. Folio</b>Revisas tus datos, aceptas el aviso de privacidad y recibes tu folio.</li>
        </ol>
      </div></div>
      <div className="wrap rules">
        <h2>Antes de solicitar</h2>
        <ul>
          <li>Atendemos solo planteles ubicados en el municipio de Guadalajara.</li>
          <li>Turno matutino: martes, miércoles o jueves, con inicio cada 30 minutos{turnos && ` ${ventana(turnos.MATUTINO)}`}. Turno vespertino: lunes o viernes, con inicio cada 30 minutos{turnos && ` ${ventana(turnos.VESPERTINO)}`}.</li>
          {horario.data && <li>Pide tu visita con al menos {horario.data.anticipacion} días hábiles de anticipación.</li>}
          <li>Atendemos una escuela por día y un taller por visita.</li>
          <li>Cada sesión es para un máximo de 100 niñas, niños y adolescentes. Si son más, el sistema te pedirá elegir más de una fecha.</li>
          <li>Si tu plantel recibió el mismo taller en los últimos dos años, podrás pedirlo para cuando se cumpla el plazo o quedar en lista de espera. Puedes pedir cualquier otro taller.</li>
          <li>Los colegios registran cada nivel (preescolar y primaria) por separado.</li>
        </ul>
      </div>
    </>
  )
}
