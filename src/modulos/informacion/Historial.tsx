import { useState } from 'react'
import { avisar } from '../../compartido/avisar'
import { useCatalogo, type TallerDelPersonal } from '../../compartido/catalogo'
import { Consulta } from '../../compartido/componentes/Consulta'
import { Errores } from '../../compartido/componentes/Errores'
import { Titulo } from '../../compartido/componentes/Titulo'
import { descargarExcel, leerExcel, type Celdas } from '../../compartido/excel'
import { fechaCorta } from '../../compartido/fechas'
import { useCargarHistorial, useHistorial, type VisitaAnterior } from './datos'
import { avisosDeCarga, cortoDe, filasDeHistorial, filasParaCargar, repiteDesde, resumenDeCarga } from './reglas'

const PLANTILLA = [{ CCT: '14EPR0000X', ESCUELA: 'NOMBRE DE LA ESCUELA', NIVEL: 'PRIMARIA', TURNO: 'MATUTINO', TALLER: 'TEATRINO', FECHA: '15/03/2026' }]
async function descargar(nombre: string, filas: Celdas[]) {
  const r = await descargarExcel(nombre, { Historial: filas })
  avisar(r.ok ? 'Archivo de Excel listo' : r.errores.join(' '))
}

export default function Historial() {
  const historial = useHistorial(), catalogo = useCatalogo()
  return (
    <div className="wrap adm">
      <div className="bar">
        <Titulo>Historial 2025–2026</Titulo>
        {historial.data && catalogo.data && <button className="btn sun sm" type="button" onClick={() => descargar('historial_2025_2026.xlsx', filasDeHistorial(historial.data, catalogo.data))}>Descargar en Excel</button>}
      </div>
      <p className="hint">Escuelas atendidas en años anteriores. Se usa para revisar el criterio de dos años, taller por taller.</p>
      <CargaHistorial />
      <Consulta que="el historial" consultas={[historial, catalogo]} />
      {historial.data && catalogo.data && <Tabla historial={historial.data} talleres={catalogo.data} />}
    </div>
  )
}

function CargaHistorial() {
  const cargar = useCargarHistorial()
  const [mensaje, setMensaje] = useState('')
  const [errores, setErrores] = useState<string[]>([])
  const [leyendo, setLeyendo] = useState(false)

  async function recibir(archivo: File) {
    setMensaje('')
    setErrores([])
    setLeyendo(true)
    try {
      const r = await leerExcel(archivo)
      if (!r.ok) return setErrores(r.errores)
      const filas = filasParaCargar(r.filas)
      if (!filas) return setErrores(['No se encontraron registros. Revisa que la primera hoja tenga las columnas CCT, TALLER y FECHA.'])
      const g = await cargar.mutateAsync(filas)
      if (!g.ok) return setErrores(g.errores)
      setMensaje(resumenDeCarga(g))
      setErrores(avisosDeCarga(g, r.filas))
    } finally { setLeyendo(false) }
  }

  return (
    <div className="box">
      <label>Cargar archivo Excel (columnas CCT, ESCUELA, NIVEL, TURNO, TALLER, FECHA)<input type="file" accept=".xlsx,.xls,.csv" disabled={leyendo} onChange={(e) => {
        const archivo = e.target.files?.[0]
        e.target.value = '' // permite volver a elegir el mismo archivo
        if (archivo) void recibir(archivo)
      }} /></label>
      <p className="hint">Puedes volver a cargar el mismo archivo corregido: los registros que ya estaban no se duplican.</p>
      <p><button className="btn sm" type="button" onClick={() => descargar('plantilla_historial.xlsx', PLANTILLA)}>Descargar plantilla</button></p>
      <p className="hint" role="status">{leyendo ? 'Cargando el historial…' : mensaje}</p>
      <Errores lista={errores} />
    </div>
  )
}

function Tabla({ historial, talleres }: { historial: VisitaAnterior[]; talleres: TallerDelPersonal[] }) {
  return (
    <div className="scroll" style={{ marginTop: 16 }}>
      <table className="stack">
        <thead><tr><th>CCT</th><th>Escuela</th><th>Nivel</th><th>Turno</th><th>Taller</th><th>Fecha</th><th>Puede repetir ese taller desde</th></tr></thead>
        <tbody>
          {historial.map((h) => (
            <tr key={h.id}>
              <td data-l="CCT">{h.cct}</td><td data-l="Escuela">{h.escuela}</td><td data-l="Nivel">{h.nivel}</td><td data-l="Turno">{h.turno}</td>
              <td data-l="Taller">{cortoDe(h.taller_id, talleres)}</td><td data-l="Fecha">{fechaCorta(h.fecha)}</td><td data-l="Puede repetir ese taller desde">{fechaCorta(repiteDesde(h.fecha))}</td>
            </tr>
          ))}
          {!historial.length && <tr><td data-l="" colSpan={7}>Todavía no hay registros. Carga el Excel de las escuelas atendidas.</td></tr>}
        </tbody>
      </table>
    </div>
  )
}
