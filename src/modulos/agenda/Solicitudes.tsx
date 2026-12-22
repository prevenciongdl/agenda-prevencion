import { useState } from 'react'
import { avisar } from '../../compartido/avisar'
import { useCalendario, type Visita } from '../../compartido/calendario'
import { useCatalogo } from '../../compartido/catalogo'
import { Consulta } from '../../compartido/componentes/Consulta'
import { Titulo } from '../../compartido/componentes/Titulo'
import { ESTADOS, type Estado } from '../../compartido/estados'
import { descargarExcel, type Celdas } from '../../compartido/excel'
import { fechaCorta } from '../../compartido/fechas'
import { leerBitacora, useEspera, useNombres } from './datos'
import { ListaDeEspera } from './ListaDeEspera'
import { asistentesDe, filasDeBitacora, filasDeEspera, filasDeSolicitudes, filtrar, quienRegistro, tallerCorto, type Contexto } from './reglas'

const FILTROS: Estado[] = ['por_atender', 'atendida', 'reagendada', 'cancelada', 'exhibicion']

async function descargar(nombre: string, hojas: () => Promise<Record<string, Celdas[]>>) {
  try {
    const r = await descargarExcel(nombre, await hojas())
    avisar(r.ok ? 'Archivo de Excel listo' : r.errores.join(' '))
  } catch { avisar('No se pudo leer la información. Revisa tu conexión e intenta de nuevo.') }
}

export default function Solicitudes() {
  const calendario = useCalendario(), catalogo = useCatalogo(), nombres = useNombres(), espera = useEspera()
  const contexto = catalogo.data && nombres.data && { talleres: catalogo.data, nombres: nombres.data }
  return (
    <div className="wrap adm">
      <div className="bar">
        <Titulo>Solicitudes</Titulo>
        {calendario.data && contexto && <button className="btn sun sm" type="button" onClick={() => descargar('solicitudes_talleres.xlsx', async () => {
          const cambios = await leerBitacora()
          return { Solicitudes: filasDeSolicitudes(calendario.data.agenda, cambios, contexto), 'Bitacora de cambios': filasDeBitacora(cambios.filter((c) => c.folio), contexto.nombres) }
        })}>Descargar solicitudes en Excel</button>}
      </div>
      <Consulta que="las solicitudes" consultas={[calendario, catalogo, nombres, espera]} />
      {calendario.data && contexto && <Tabla agenda={calendario.data.agenda} contexto={contexto} />}
      {calendario.data && espera.data && contexto && (
        <>
          <div className="bar" style={{ marginTop: 32 }}>
            <h2 style={{ margin: 0 }}>Lista de espera</h2>
            <button className="btn sun sm" type="button" onClick={() => descargar('lista_de_espera.xlsx', async () => ({ 'Lista de espera': filasDeEspera(espera.data, contexto) }))}>Descargar lista de espera en Excel</button>
          </div>
          <ListaDeEspera lista={espera.data.filter((s) => s.situacion === 'en_espera')} calendario={calendario.data} talleres={contexto.talleres} />
        </>
      )}
    </div>
  )
}

function Tabla({ agenda, contexto: { talleres, nombres } }: { agenda: Visita[]; contexto: Contexto }) {
  const [texto, setTexto] = useState('')
  const [estado, setEstado] = useState('')
  const filas = filtrar(agenda, texto, estado)
  return (
    <>
      <div className="g2" style={{ marginBottom: 14 }}>
        <label>Buscar<input placeholder="Folio, escuela, CCT o director" value={texto} onChange={(e) => setTexto(e.target.value)} /></label>
        <label>Estado<select value={estado} onChange={(e) => setEstado(e.target.value)}><option value="">Todos</option>{FILTROS.map((e) => <option key={e} value={e}>{ESTADOS[e]}</option>)}</select></label>
      </div>
      <div className="scroll">
        <table className="stack">
          <thead><tr><th>Folio</th><th>Fecha y hora</th><th>Taller o actividad</th><th>Escuela</th><th>Colonia</th><th>Asistentes</th><th>Estado</th><th>Registró</th></tr></thead>
          <tbody>
            {filas.map((v) => (
              <tr key={v.id}>
                <td data-l="Folio">{v.folio} <span className="hint">{v.numero}/{v.total}</span></td>
                <td data-l="Fecha y hora">{fechaCorta(v.fecha)} · {v.hora_inicio}</td>
                <td data-l="Taller o actividad">{tallerCorto(v.taller_id, talleres)}</td>
                <td data-l="Escuela">{v.escuela}<br /><span className="hint">{v.cct}</span></td>
                <td data-l="Colonia">{v.colonia}</td>
                <td data-l="Asistentes">{asistentesDe(v)}</td>
                <td data-l="Estado"><span className={`pill s-${v.estado}`}>{ESTADOS[v.estado]}</span></td>
                <td data-l="Registró">{quienRegistro(v.registrado_por, nombres)}</td>
              </tr>
            ))}
            {!filas.length && <tr><td data-l="" colSpan={8}>Sin resultados.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  )
}
