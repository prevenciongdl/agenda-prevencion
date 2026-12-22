import { useState } from 'react'
import type { CalendarioEscolar } from '../../compartido/calendario'
import type { TallerDelPersonal } from '../../compartido/catalogo'
import { fechaCorta } from '../../compartido/fechas'
import type { Espera } from './datos'
import { PanelEspera } from './PanelEspera'
import { tallerCorto } from './reglas'

type Props = { lista: Espera[]; calendario: CalendarioEscolar; talleres: TallerDelPersonal[] }

export function ListaDeEspera({ lista, calendario, talleres }: Props) {
  const [elegida, setElegida] = useState<Espera | null>(null)
  return (
    <div className="scroll">
      <table className="stack">
        <thead><tr><th>Folio</th><th>Escuela</th><th>CCT</th><th>Taller</th><th>Última visita</th><th>Fecha aproximada</th><th>Teléfono</th><th><span className="solo-lector">Acciones</span></th></tr></thead>
        <tbody>
          {lista.map((s) => (
            <tr key={s.id}>
              <td data-l="Folio">{s.folio}</td><td data-l="Escuela">{s.escuela}</td><td data-l="CCT">{s.cct}</td><td data-l="Taller">{tallerCorto(s.taller_id, talleres)}</td>
              <td data-l="Última visita">{fechaCorta(s.ultima_visita ?? '')}</td><td data-l="Fecha aproximada">{fechaCorta(s.fecha_estimada ?? '')}</td><td data-l="Teléfono">{s.telefono}</td>
              <td data-l=""><button className="btn sm" type="button" aria-label={`Atender ${s.folio}`} onClick={() => setElegida(s)}>Atender</button></td>
            </tr>
          ))}
          {!lista.length && <tr><td data-l="" colSpan={8}>Sin escuelas en espera.</td></tr>}
        </tbody>
      </table>
      {elegida && <PanelEspera solicitud={elegida} calendario={calendario} talleres={talleres} alCerrar={() => setElegida(null)} />}
    </div>
  )
}
