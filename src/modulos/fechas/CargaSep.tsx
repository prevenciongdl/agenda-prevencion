import { useState } from 'react'
import { tieneVisita, type CalendarioEscolar } from '../../compartido/calendario'
import { avisar } from '../../compartido/avisar'
import { Errores } from '../../compartido/componentes/Errores'
import { descargarExcel, leerExcel } from '../../compartido/excel'
import { fechaCorta } from '../../compartido/fechas'
import { useCargarSep } from './datos'
import { leerPdf, periodos, type Lectura, type Periodo } from './lector-sep'
import { cuantosDias, filasSep } from './reglas'
import { RevisionSep } from './RevisionSep'

const PLANTILLA = [
  { FECHA: '16/09/2027', DESDE: '', HASTA: '', MOTIVO: 'DIA FESTIVO: INDEPENDENCIA' },
  { FECHA: '', DESDE: '12/07/2027', HASTA: '27/08/2027', MOTIVO: 'VACACIONES DE VERANO' },
]

export function CargaSep({ calendario }: { calendario: CalendarioEscolar }) {
  const cargar = useCargarSep()
  const [mensaje, setMensaje] = useState('')
  const [errores, setErrores] = useState<string[]>([])
  const [leyendo, setLeyendo] = useState(false)
  const [revision, setRevision] = useState<{ lectura: Lectura; lista: Periodo[] } | null>(null)
  const limites = `del ${fechaCorta(calendario.desde)} al ${fechaCorta(calendario.hasta)}`

  async function recibir(archivo: File) {
    setMensaje('')
    setErrores([])
    setRevision(null)
    setLeyendo(true)
    try { await (/\.pdf$/i.test(archivo.name) || archivo.type === 'application/pdf' ? recibirPdf(archivo) : recibirExcel(archivo)) } finally { setLeyendo(false) }
  }

  // El PDF se revisa antes de guardar
  async function recibirPdf(archivo: File) {
    const lectura = await leerPdf(archivo)
    if (!lectura.ok) return setErrores([`${lectura.error} Puedes cargar las fechas con la plantilla de Excel.`])
    const lista = periodos(lectura.dias.filter((d) => d.fecha >= calendario.desde && d.fecha <= calendario.hasta))
    if (lista.length) setRevision({ lectura, lista })
    else setErrores([`El archivo es del ciclo ${lectura.ciclo} y no tiene fechas ${limites}, que es el calendario de esta agenda.`])
  }

  async function recibirExcel(archivo: File) {
    const r = await leerExcel(archivo)
    if (!r.ok) return setErrores(r.errores)
    const filas = filasSep(r.filas)
    if (!filas) return setErrores(['No se encontraron fechas. Revisa que el archivo tenga las columnas FECHA y MOTIVO.'])
    const g = await cargar.mutateAsync(filas)
    if (!g.ok) return setErrores(g.errores)
    const avisos: string[] = []
    if (g.rechazadas.length) avisos.push(`Se omitieron filas con fechas no válidas: ${g.rechazadas.map((n) => r.filas[n - 1]?.numero).join(', ')}.`)
    if (g.conVisita.length) avisos.push(`Ya había visitas agendadas en: ${g.conVisita.map(fechaCorta).join(', ')}. No se cancelaron; revísalas en la agenda.`)
    setErrores(avisos)
    setMensaje(g.dias ? `Se desactivaron ${cuantosDias(g.dias)}.` : `No se desactivó ningún día: el archivo no tiene fechas válidas ${limites}.`)
  }

  async function aplicar(elegidos: Periodo[]) {
    setErrores([])
    const g = await cargar.mutateAsync(elegidos.flatMap((p) => p.dias.map((fecha) => ({ fecha, motivo: p.motivo }))))
    if (!g.ok) return setErrores(g.errores)
    setRevision(null)
    setMensaje(`Se marcaron ${g.dias} ${g.dias === 1 ? 'día como inactivo' : 'días como inactivos'}.`)
  }

  async function plantilla() {
    const r = await descargarExcel('plantilla_calendario_sep.xlsx', { Calendario: PLANTILLA })
    avisar(r.ok ? 'Archivo de Excel listo' : r.errores.join(' '))
  }

  const ocupado = leyendo || cargar.isPending
  return (
    <div className="box">
      <h2 className="h3">Calendario escolar SEP</h2>
      <p className="hint">Sube el PDF que publica la SEP: el sistema reconoce los días sin alumnos y te los muestra para que los revises antes de aplicarlos. Cada fecha se marca como inactiva y su motivo queda visible solo para el personal.</p>
      <p className="hint">Si el PDF no se reconoce, usa un Excel con las columnas FECHA y MOTIVO, o DESDE, HASTA y MOTIVO para un rango.</p>
      <div className="g2">
        <label>Archivo del calendario SEP<input type="file" accept=".pdf,.xlsx,.xls,.csv" disabled={ocupado} onChange={(e) => {
          const archivo = e.target.files?.[0]
          e.target.value = '' // permite volver a elegir el mismo archivo
          if (archivo) recibir(archivo)
        }} /></label>
      </div>
      <p><button className="btn sm" type="button" onClick={plantilla}>Descargar plantilla de Excel</button></p>
      <p className="hint" role="status">{leyendo ? 'Leyendo el calendario…' : mensaje}</p>
      <Errores lista={errores} />
      {revision && (
        <RevisionSep {...revision} conVisita={revision.lista.flatMap((p) => p.dias).filter((f) => tieneVisita(calendario, f))} guardando={cargar.isPending}
          alAplicar={aplicar} alCancelar={() => { setRevision(null); setErrores([]); setMensaje('No se aplicó ningún cambio.') }} />
      )}
    </div>
  )
}
