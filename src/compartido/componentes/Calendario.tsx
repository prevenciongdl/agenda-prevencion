import { diaDeLaSemana, diasDelMes, fechaLarga, MESES, partes, sumarMeses } from '../fechas'

// clase: color del día. nombre: lo que dicen los lectores de pantalla después de la fecha. marcada: solo si se puede seleccionar.
type DiaCalendario = { clase: string; nombre?: string; detalle?: string; marcada?: boolean }
type Props = {
  mes: string // 'AAAA-MM'
  desde: string // primer y último día del calendario
  hasta: string
  dia: (fecha: string) => DiaCalendario | null // null: no se puede elegir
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
            const d = fecha < desde || fecha > hasta ? null : dia(fecha)
            if (!d) return <span key={fecha} className="day off" style={lugar} aria-hidden="true">{i + 1}</span>
            return (
              <button key={fecha} type="button" className={`day ${d.clase}`} style={lugar} aria-pressed={d.marcada} aria-label={fechaLarga(fecha) + (d.nombre ? `: ${d.nombre}` : '')} onClick={() => alElegir(fecha)}>
                <span>{i + 1}</span>{d.detalle && <i>{d.detalle}</i>}
              </button>
            )
          })}
        </div>
      </div>
    </>
  )
}
