import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Errores } from '../../compartido/componentes/Errores'
import { Titulo } from '../../compartido/componentes/Titulo'
import { tallerElegido, useHorarioPublico, useTalleres } from '../../compartido/publico'
import { cambiar, irAlPaso, terminar, useSolicitud } from './borrador'
import { useEnviar, useFechasLibres, useRegla } from './datos'
import { Folio } from './Folio'
import { PasoAsistentes } from './PasoAsistentes'
import { PasoConfirmar } from './PasoConfirmar'
import { PasoPlantel } from './PasoPlantel'
import { PasoTaller } from './PasoTaller'
import { paraEnviar, revisarAsistentes, revisarPlantel, revisarTaller, situacion } from './reglas'

const PASOS = ['Plantel', 'Asistentes', 'Taller, fecha y hora', 'Confirmar'] as const

export default function Registro() {
  const { folio } = useSolicitud()
  return folio ? <Folio {...folio} /> : <Formulario />
}

function Formulario() {
  const { paso, borrador: b } = useSolicitud()
  const cache = useQueryClient()
  const talleres = useTalleres(), horario = useHorarioPublico(), fechas = useFechasLibres(b.turno), regla = useRegla(b.cct, b.taller_id), envio = useEnviar()
  const [errores, setErrores] = useState<string[]>([])
  const [verificacion, setVerificacion] = useState('')
  const [intento, setIntento] = useState(0)
  const caja = useRef<HTMLFieldSetElement>(null)
  const primero = useRef(true)

  // Taller tocado en la página de inicio
  useEffect(() => { const id = tallerElegido.leer(); if (id) { cambiar({ tipo: 'cambiar', datos: { taller_id: id } }); tallerElegido.poner('') } }, [])
  // Al cambiar de paso, el teclado y los lectores de pantalla empiezan en el nuevo
  useEffect(() => {
    if (primero.current) { primero.current = false; return }
    caja.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [paso])

  const s = situacion(b, fechas.data, regla.data)
  const consultas = [talleres, horario, fechas, regla]
  const sinDatos = consultas.some((c) => c.isError && !c.data)
  const revisar = () => paso === 1 ? revisarPlantel(b) : paso === 2 ? revisarAsistentes(b) : revisarTaller(b, talleres.data ?? [], s)

  function ir(a: typeof paso) {
    const e = a > paso ? revisar() : []
    setErrores(e)
    if (!e.length) irAlPaso(a)
  }

  async function enviar() {
    if (envio.isPending) return
    const taller = talleres.data?.find((t) => t.id === b.taller_id)
    const e = [...revisarPlantel(b), ...revisarAsistentes(b), ...revisarTaller(b, talleres.data ?? [], s)]
    if (!b.aviso) e.push('Para enviar tu solicitud acepta el aviso de privacidad.')
    if (!verificacion) e.push('Completa la verificación de seguridad.')
    setErrores(e)
    if (e.length || !taller) return
    const r = await envio.mutateAsync({ ...paraEnviar(b, s.espera), verificacion })
    if (r.ok) {
      terminar({ envio: r, borrador: b, taller })
      window.scrollTo(0, 0)
      void cache.invalidateQueries({ queryKey: ['publico'] })
      return
    }
    setErrores(r.errores)
    // La verificación sirve una sola vez
    setVerificacion('')
    setIntento((n) => n + 1)
    void cache.invalidateQueries({ queryKey: ['publico'] })
  }

  return (
    <div className="wrap regw">
      <Titulo>Solicitar visita</Titulo>
      {horario.data && !horario.data.recibe && <div className="box warn" style={{ margin: '0 0 16px' }}><b>Las solicitudes en línea todavía no están abiertas.</b> Puedes conocer el formulario, pero no se enviará ni se guardará nada.</div>}
      <p className="hint">Escribe en mayúsculas y sin acentos: el sistema lo convierte por ti mientras escribes.</p>
      <ol className="pasos">{PASOS.map((p, i) => <li key={p} className={i + 1 < paso ? 'done' : i + 1 === paso ? 'on' : ''} aria-current={i + 1 === paso ? 'step' : undefined}>{p}</li>)}</ol>
      <form noValidate onSubmit={(e) => { e.preventDefault(); if (paso === 4) void enviar(); else ir((paso + 1) as typeof paso) }}>
        <fieldset ref={caja} tabIndex={-1} key={paso}>
          <legend>{paso}. {paso === 1 ? 'Datos del plantel' : paso === 4 ? 'Revisa y confirma' : PASOS[paso - 1]}</legend>
          {paso === 1 && <PasoPlantel b={b} />}
          {paso === 2 && <PasoAsistentes b={b} />}
          {paso === 3 && <PasoTaller b={b} talleres={talleres.data ?? []} horario={horario.data} situacion={s} cargando={consultas.some((c) => c.isLoading)} />}
          {paso === 4 && <PasoConfirmar b={b} taller={talleres.data?.find((t) => t.id === b.taller_id)} situacion={s} recibe={horario.data?.recibe === true} intento={intento} alVerificar={setVerificacion} />}
          {sinDatos && paso > 2 && (
            <div role="alert">
              <p className="err">No se pudieron cargar los talleres o las fechas. Revisa tu conexión.</p>
              <button className="btn sm" type="button" onClick={() => consultas.forEach((c) => { if (c.isError) void c.refetch() })}>Reintentar</button>
            </div>
          )}
          <Errores lista={errores} />
          <div className="fnav">
            {paso > 1 ? <button className="btn" type="button" disabled={envio.isPending} onClick={() => ir((paso - 1) as typeof paso)}>Regresar</button> : <span />}
            {paso < 4
              ? <button className="btn pri" type="submit">Continuar</button>
              : <button className="btn pri" type="submit" disabled={envio.isPending || !horario.data?.recibe}>{envio.isPending ? 'Enviando…' : 'Enviar solicitud'}</button>}
          </div>
        </fieldset>
      </form>
    </div>
  )
}
