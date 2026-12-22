import { useEffect, useRef, useState } from 'react'
import { fechaCorta } from '../../compartido/fechas'
import type { Lectura, Periodo } from './lector-sep'
import { cuantosDias } from './reglas'

type Props = { lectura: Lectura; lista: Periodo[]; conVisita: string[]; guardando: boolean; alAplicar: (elegidos: Periodo[]) => void; alCancelar: () => void }

export function RevisionSep({ lectura, lista, conVisita, guardando, alAplicar, alCancelar }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [quitados, setQuitados] = useState<string[]>([])
  useEffect(() => { ref.current?.focus() }, [])

  const elegidos = lista.filter((p) => !quitados.includes(p.desde))
  const total = elegidos.reduce((n, p) => n + p.dias.length, 0)
  return (
    <div ref={ref} className="revision" tabIndex={-1} role="group" aria-labelledby="titulo-revision">
      <h3 id="titulo-revision" style={{ margin: '0 0 6px' }}>Revisa las fechas del ciclo {lectura.ciclo}</h3>
      <p>Se contaron <b>{lectura.clases} días de clases</b> en todo el ciclo. Compáralos con el número que aparece en el título del PDF: si no coincide, revisa las fechas una por una.</p>
      {lectura.dudosos.length > 0 && <p className="err">No se reconoció el color de estos días; revísalos en el PDF y márcalos a mano si hace falta: {lectura.dudosos.map(fechaCorta).join(', ')}.</p>}
      {conVisita.length > 0 && <p className="err">Ya hay visitas agendadas en: {conVisita.map(fechaCorta).join(', ')}. Si los marcas como inactivos, la visita no se cancela; tendrás que reagendarla.</p>}
      <p className="hint">Solo se muestran las fechas del calendario de esta agenda, sin sábados ni domingos. Quita la marca de las que no quieras aplicar.</p>
      <div className="sepL">
        {lista.map((p) => (
          <label key={p.desde}>
            <input type="checkbox" checked={!quitados.includes(p.desde)} onChange={(e) => setQuitados(e.target.checked ? quitados.filter((q) => q !== p.desde) : [...quitados, p.desde])} />
            <span><b>{p.desde === p.hasta ? fechaCorta(p.desde) : `${fechaCorta(p.desde)} al ${fechaCorta(p.hasta)}`}</b><br />{p.motivo}{p.dias.length > 1 && ` · ${cuantosDias(p.dias.length)}`}</span>
          </label>
        ))}
      </div>
      <p style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button className="btn pri sm" type="button" disabled={!total || guardando} onClick={() => alAplicar(elegidos)}>{guardando ? 'Guardando…' : `Marcar ${total} ${total === 1 ? 'día como inactivo' : 'días como inactivos'}`}</button>
        <button className="btn sm" type="button" disabled={guardando} onClick={alCancelar}>Cancelar</button>
      </p>
    </div>
  )
}
