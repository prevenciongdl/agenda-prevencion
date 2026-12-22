import { useState } from 'react'
import { fechaLarga } from '../fechas'
import { rangoDeHoras } from '../publico'
import { alternarFecha, ponerHora, repartir, type Sesion } from '../sesiones'
import { Calendario } from './Calendario'

type Props = {
  sesiones: Sesion[]
  necesarias: number
  asistentes: number
  libres: string[] // en orden
  horas: string[]
  duracion: number | null
  nota: string
  alCambiar: (sesiones: Sesion[]) => void
}

export function EleccionDeFechas({ sesiones, necesarias: n, asistentes, libres, horas, duracion, nota, alCambiar }: Props) {
  const [elegido, setMes] = useState('')
  const [aviso, setAviso] = useState('')
  const partes = repartir(asistentes, n)
  const primera = libres[0], ultima = libres.at(-1)
  const marcada = (fecha: string) => sesiones.some((x) => x.fecha === fecha)

  function tocar(fecha: string) {
    if (!marcada(fecha) && sesiones.length >= n) return setAviso(`Ya elegiste ${n} ${n > 1 ? 'fechas' : 'fecha'}. Toca una seleccionada para quitarla y elegir otra.`)
    setAviso('')
    alCambiar(alternarFecha(sesiones, fecha))
  }

  // Si las fechas cambian, el mes mostrado se mantiene dentro de las disponibles
  const mes = primera ? [elegido || (sesiones[0]?.fecha ?? primera).slice(0, 7), primera.slice(0, 7)].sort().at(-1) ?? '' : ''
  return (
    <div>
      <h2 className="h3 sub">{n > 1 ? `Elige ${n} fechas y la hora de cada sesión` : 'Elige la fecha y la hora'}</h2>
      {primera && ultima ? (
        <>
          <p className="hint">{nota}</p>
          <Calendario mes={mes} desde={primera} hasta={ultima} alCambiarMes={setMes} alElegir={tocar}
            dia={(fecha) => (libres.includes(fecha) || marcada(fecha) ? { clase: `ok${marcada(fecha) ? ' sel' : ''}`, marcada: marcada(fecha) } : null)} />
        </>
      ) : <div className="box warn" role="status"><p>Por ahora no hay fechas disponibles. Vuelve a consultar más adelante.</p></div>}
      <p className="err" role="status">{aviso}</p>
      {sesiones.map((x, i) => (
        <div className="ses" key={x.fecha}>
          <span>Sesión {i + 1}{n > 1 && ` · ${partes[i]} asistentes`}<br />{fechaLarga(x.fecha)}{!libres.includes(x.fecha) && <><br /><span className="err">Esta fecha no está disponible.</span></>}</span>
          {libres.includes(x.fecha)
            ? <label>Hora de inicio<select value={x.hora} onChange={(e) => alCambiar(ponerHora(sesiones, x.fecha, e.target.value))}><option value="">Elige</option>{horas.map((h) => <option key={h} value={h}>{rangoDeHoras(h, duracion)}</option>)}</select></label>
            // Puede quedar fuera de los meses que muestra el calendario
            : <button className="btn sm" type="button" aria-label={`Quitar el ${fechaLarga(x.fecha)}`} onClick={() => tocar(x.fecha)}>Quitar</button>}
        </div>
      ))}
    </div>
  )
}
