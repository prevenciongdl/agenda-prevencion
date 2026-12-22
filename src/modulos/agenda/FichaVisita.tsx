import { useState } from 'react'
import type { Visita } from '../../compartido/calendario'
import type { TallerDelPersonal } from '../../compartido/catalogo'
import { AreaTexto } from '../../compartido/componentes/CampoTexto'
import { Consulta } from '../../compartido/componentes/Consulta'
import { Errores } from '../../compartido/componentes/Errores'
import { ESTADOS } from '../../compartido/estados'
import { diaLocal, fechaCorta, fechaLarga, momentoCorto } from '../../compartido/fechas'
import { rangoDeHoras } from '../../compartido/publico'
import { useCambiosDe, useGuardarNota, type Nombres } from './datos'
import { asistentesDe, cambiosVisibles, datosDeEscuela, duracionDe, nombreTaller, quienRegistro, textoDelCambio } from './reglas'

type Props = { visita: Visita; talleres: TallerDelPersonal[]; nombres: Nombres; nota: string; alEscribir: (nota?: string) => void }

export function FichaVisita({ visita: v, talleres, nombres, nota, alEscribir }: Props) {
  const filas: [string, string | number][] = [
    ['Taller o actividad', nombreTaller(v.taller_id, talleres)], ['Horario', `${v.turno} · ${rangoDeHoras(v.hora_inicio, duracionDe(v))}`],
    ...datosDeEscuela(v, v.ninas_total, v.ninos_total), ['Asistentes en esta sesión', asistentesDe(v)],
    ['Registró', `${quienRegistro(v.registrado_por, nombres)} · ${fechaCorta(diaLocal(v.registrado_en))}`],
  ]
  if (v.regla_omitida) filas.push(['Regla de dos años', 'OMITIDA POR EL PERSONAL'])
  return (
    <div className="box">
      <p><span className={`pill s-${v.estado}`}>{ESTADOS[v.estado]}</span> <b>Folio {v.folio}</b> · sesión {v.numero}/{v.total}</p>
      {v.fecha_anterior && <p className="hint">Fecha anterior: {fechaLarga(v.fecha_anterior)}, {v.hora_anterior} h</p>}
      <dl className="rev">{filas.map(([titulo, valor]) => <div key={titulo}><dt>{titulo}</dt><dd>{valor}</dd></div>)}</dl>
      <p><a href={`https://wa.me/52${v.telefono}`} target="_blank" rel="noopener noreferrer">Escribir por WhatsApp</a> · {v.telefono}</p>
      <Nota visita={v} nombres={nombres} nota={nota} alEscribir={alEscribir} />
      <Cambios visita={v} nombres={nombres} />
    </div>
  )
}

function Nota({ visita: v, nombres, nota, alEscribir }: Omit<Props, 'talleres'>) {
  const guardar = useGuardarNota()
  const [errores, setErrores] = useState<string[]>([])
  const [aviso, setAviso] = useState('')
  async function enviar() {
    setAviso('')
    setErrores([])
    const r = await guardar.mutateAsync({ id: v.id, nota: nota.trim() })
    if (!r.ok) return setErrores(r.errores)
    setAviso('Nota guardada')
    alEscribir() // ya no hay nada pendiente: se muestra lo guardado
  }
  return (
    <form className="adm-only" onSubmit={(e) => { e.preventDefault(); if (!guardar.isPending) void enviar() }}>
      <AreaTexto etiqueta="Notas internas (solo personal)" maxLength={2000} valor={nota} alCambiar={(x) => { alEscribir(x); setAviso('') }} />
      {v.nota_por && v.nota_en && <p className="hint">Última edición: {nombres[v.nota_por]} · {momentoCorto(v.nota_en)}</p>}
      <div className="acts"><button className="btn sm" type="submit" disabled={guardar.isPending}>Guardar nota</button></div>
      <p role="status"><b>{guardar.isPending ? 'Guardando…' : aviso}</b></p>
      <Errores lista={errores} />
    </form>
  )
}

function Cambios({ visita, nombres }: Pick<Props, 'visita' | 'nombres'>) {
  const consulta = useCambiosDe(visita)
  const lista = cambiosVisibles(consulta.data ?? [])
  return (
    <details style={{ marginTop: 12 }}>
      <summary><b>Registro de cambios{consulta.data && ` (${lista.length})`}</b></summary>
      <Consulta que="el registro de cambios" consultas={[consulta]} />
      <ul className="log">{lista.map((c) => <li key={c.id}>{momentoCorto(c.realizado_en)} · <b>{quienRegistro(c.realizado_por, nombres)}</b> · {textoDelCambio(c)}</li>)}</ul>
    </details>
  )
}
