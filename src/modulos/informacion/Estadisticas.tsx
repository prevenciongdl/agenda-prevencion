import { useState } from 'react'
import { avisar } from '../../compartido/avisar'
import { mesInicial, useCalendario, type CalendarioEscolar } from '../../compartido/calendario'
import { useCatalogo, type TallerDelPersonal } from '../../compartido/catalogo'
import { Consulta } from '../../compartido/componentes/Consulta'
import { Titulo } from '../../compartido/componentes/Titulo'
import { descargarExcel } from '../../compartido/excel'
import { fechaCorta, hoy } from '../../compartido/fechas'
import { normalizar } from '../../compartido/texto'
import { descargarImagen, type Imagen } from './imagen'
import { calcular, conComas, graficas, hojasDeEstadisticas, indicadores, mesesEntre, tituloDe, type Grafica, type Periodo } from './reglas'

export default function Estadisticas() {
  const calendario = useCalendario(), catalogo = useCatalogo()
  if (calendario.data && catalogo.data) return <Contenido calendario={calendario.data} talleres={catalogo.data} aviso={<Consulta que="las estadísticas" consultas={[calendario, catalogo]} />} />
  return <div className="wrap adm"><Titulo>Estadísticas</Titulo><Consulta que="las estadísticas" consultas={[calendario, catalogo]} /></div>
}

function Contenido({ calendario: c, talleres, aviso }: { calendario: CalendarioEscolar; talleres: TallerDelPersonal[]; aviso: React.ReactNode }) {
  // Del inicio del calendario al mes actual
  const [periodo, setPeriodo] = useState<Periodo>(() => ({ desde: c.desde.slice(0, 7), hasta: mesInicial(c, hoy()), exhibiciones: false }))
  const e = calcular(c.agenda, talleres, periodo), lista = graficas(e), claves = indicadores(e), titulo = tituloDe(e)
  const meses = mesesEntre(c.desde, c.hasta)

  async function imagen(archivo: string, contenido: Pick<Imagen, 'graficas' | 'indicadores'>) {
    const lista = await descargarImagen(archivo, { titulo, nota: `Prevención Estudiantil · ${e.periodo} · generado el ${fechaCorta(hoy())}`, ...contenido })
    avisar(lista ? 'Imagen lista' : 'No se pudo crear la imagen. Intenta con otro navegador.')
  }
  async function excel() {
    const r = await descargarExcel('estadisticas_talleres.xlsx', hojasDeEstadisticas(e))
    avisar(r.ok ? 'Archivo de Excel listo' : r.errores.join(' '))
  }
  // El periodo nunca queda al revés: el otro mes se ajusta
  const selector = (etiqueta: string, extremo: 'desde' | 'hasta') => (
    <label>{etiqueta}<select value={periodo[extremo]} onChange={(ev) => {
      const mes = ev.target.value, n = { ...periodo, [extremo]: mes }
      setPeriodo(n.desde > n.hasta ? { ...n, desde: mes, hasta: mes } : n)
    }}>{meses.map((m) => <option key={m.mes} value={m.mes}>{m.nombre}</option>)}</select></label>
  )

  return (
    <div className="wrap adm">
      <div className="bar">
        <Titulo>{titulo}</Titulo>
        <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn pri sm" type="button" onClick={() => imagen('estadisticas_talleres.png', { indicadores: claves, graficas: lista })}>Descargar gráficas (imagen)</button>
          <button className="btn sun sm" type="button" onClick={excel}>Descargar en Excel</button>
        </span>
      </div>
      {aviso}
      <div className="filters">
        {selector('Desde', 'desde')}
        {selector('Hasta', 'hasta')}
        <label className="chk" style={{ minHeight: 46 }}><input type="checkbox" checked={periodo.exhibiciones} onChange={(ev) => setPeriodo({ ...periodo, exhibiciones: ev.target.checked })} /> Incluir exhibiciones realizadas</label>
      </div>
      <p className="hint">Cuenta solo visitas atendidas (casillas verdes) dentro del periodo. Cada visita cuenta por separado, aunque sea la misma escuela.</p>
      <div className="kpis">
        {claves.map((k, i) => <div className={i ? 'kpi' : 'kpi hero'} key={k.titulo}><b>{conComas(k.valor)}</b><span>{k.titulo}</span><small>{k.nota}</small></div>)}
      </div>
      <div className="charts">
        {lista.map((g) => <Barras key={g.titulo} grafica={g} alDescargar={() => imagen(`grafica_${normalizar(g.titulo).toLowerCase().replace(/[^a-z0-9ñ]+/g, '_')}.png`, { graficas: [g] })} />)}
      </div>
    </div>
  )
}

function Barras({ grafica: g, alDescargar }: { grafica: Grafica; alDescargar: () => void }) {
  const mayor = Math.max(1, ...g.datos.map((d) => d[1]))
  return (
    <section className="chart" aria-label={g.titulo}>
      <div className="bar" style={{ margin: 0 }}>
        <h2 className="h3">{g.titulo}</h2>
        <button className="btn sm" type="button" aria-label={`Descargar imagen: ${g.titulo}`} onClick={alDescargar}>Descargar imagen</button>
      </div>
      <p className="hint">{g.nota}</p>
      {g.datos.slice(0, 10).map(([nombre, n]) => (
        <div className="br" key={nombre} title={`${nombre}: ${conComas(n)}`}><span className="lab">{nombre}</span><span className="trk"><i style={{ width: `${(n / mayor) * 100}%` }} /></span><b>{conComas(n)}</b></div>
      ))}
      {!g.datos.length && <p className="hint">Sin datos en este periodo.</p>}
    </section>
  )
}
