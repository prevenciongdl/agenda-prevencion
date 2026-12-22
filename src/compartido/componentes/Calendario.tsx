import { ESTADOS, type Estado } from '../estados'
import { diaDeLaSemana, diasDelMes, fechaLarga, MESES, partes, sumarMeses } from '../fechas'

type Props = {
  mes: string // 'AAAA-MM'
  desde: string // primer y último día del calendario
  hasta: string
  dia: (fecha: string) => { estado: Estado; detalle?: string; atenuado?: boolean }
  alCambiarMes: (mes: string) => void
  alElegir: (fecha: string) => void
}

// Un mes, de lunes a domingo. Quien lo usa decide el estado de cada día y qué pasa al tocarlo.
export function Calendario({ mes, desde, hasta, dia, alCambiarMes, alElegir }: Props) {
  const fechas = diasDelMes(mes)
  const huecos = (diaDeLaSemana(`${mes}-01`) + 6) % 7
  const { anio, mes: numero } = partes(mes)
  return (
    <>
      <div className="calnav">
        <button type="button" aria-label="Mes anterior" disabled={mes <= desde.slice(0, 7)} onClick={() => alCambiarMes(sumarMeses(mes, -1))}>‹</button>
        <b aria-live="polite">{MESES[numero - 1]} {anio}</b>
        <button type="button" aria-label="Mes siguiente" disabled={mes >= hasta.slice(0, 7)} onClick={() => alCambiarMes(sumarMeses(mes, 1))}>›</button>
      </div>
      <div className="cal">
        <div className="wk" aria-hidden="true">{['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => <span key={d}>{d}</span>)}</div>
        <div className="grid">
          {fechas.map((fecha, i) => {
            const lugar = i === 0 ? { gridColumnStart: huecos + 1 } : undefined
            if (fecha < desde || fecha > hasta) return <span key={fecha} className="day off" style={lugar} aria-hidden="true">{i + 1}</span>
            const { estado, detalle, atenuado } = dia(fecha)
            return (
              <button key={fecha} type="button" className={`day s-${estado}${atenuado ? ' lock' : ''}`} style={lugar} aria-label={`${fechaLarga(fecha)}: ${ESTADOS[estado]}${detalle ? `, ${detalle}` : ''}`} onClick={() => alElegir(fecha)}>
                <span>{i + 1}</span>{detalle && <i>{detalle}</i>}
              </button>
            )
          })}
        </div>
      </div>
    </>
  )
}
