import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Consulta } from '../../compartido/componentes/Consulta'
import { Errores } from '../../compartido/componentes/Errores'
import { Titulo } from '../../compartido/componentes/Titulo'
import { useHorarioPublico, useRegla, type Taller } from '../../compartido/publico'
import { cambiar, irAlPaso, terminar, useSolicitud } from './borrador'
import type { Respuesta } from './datos'
import { PasoAsistentes } from './PasoAsistentes'
import { PasoConfirmar } from './PasoConfirmar'
import { PasoPlantel } from './PasoPlantel'
import { PasoTaller } from './PasoTaller'
import { CCT, revisarAsistentes, revisarPlantel, revisarTaller, SIN_REGLA, situacion, type Borrador } from './reglas'

const PASOS = ['Plantel', 'Asistentes', 'Taller, fecha y hora', 'Confirmar'] as const
type Fuente<T> = { data?: T; isError: boolean; isLoading: boolean; refetch: () => unknown }
type Props = {
  titulo: string
  aviso?: ReactNode
  talleres: Fuente<Taller[]>
  fechas: Fuente<string[]>
  abierto: boolean // si se puede enviar
  enviando: boolean
  enviar: (b: Borrador, espera: boolean, verificacion: string) => Promise<Respuesta>
}

// Los cuatro pasos, iguales para los docentes y el personal. Cada uno trae sus talleres, sus fechas y su forma de enviar.
export function Formulario({ titulo, aviso, talleres, fechas, abierto, enviando, enviar }: Props) {
  const { paso, borrador: b } = useSolicitud()
  const cache = useQueryClient()
  const horario = useHorarioPublico()
  const consultaRegla = useRegla(CCT.test(b.cct) && !b.exhibicion ? b.cct : '', b.taller_id)
  const [errores, setErrores] = useState<string[]>([])
  const [verificacion, setVerificacion] = useState('')
  const [intento, setIntento] = useState(0)
  const caja = useRef<HTMLFieldSetElement>(null)
  const primero = useRef(true)

  // Al cambiar de paso, el teclado y los lectores de pantalla empiezan en el nuevo
  useEffect(() => {
    if (primero.current) { primero.current = false; return }
    caja.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [paso])

  const s = situacion(b, fechas.data, b.exhibicion ? SIN_REGLA : consultaRegla.data)
  const taller = talleres.data?.find((t) => t.id === b.taller_id)
  const revisar = () => paso === 1 ? revisarPlantel(b) : paso === 2 ? revisarAsistentes(b) : revisarTaller(b, talleres.data ?? [], s)

  function ir(a: typeof paso) {
    const e = a > paso ? revisar() : []
    setErrores(e)
    if (!e.length) irAlPaso(a)
  }

  async function confirmar() {
    if (enviando) return
    const e = [...revisarPlantel(b), ...revisarAsistentes(b), ...revisarTaller(b, talleres.data ?? [], s)]
    if (!b.personal && !b.aviso) e.push('Para enviar tu solicitud acepta el aviso de privacidad.')
    if (!b.personal && !verificacion) e.push('Completa la verificación de seguridad.')
    setErrores(e)
    if (e.length || !taller) return
    const r = await enviar(b, s.espera, verificacion)
    if (r.ok) {
      terminar({ envio: r, borrador: b, taller })
      window.scrollTo(0, 0)
    } else {
      setErrores(r.errores)
      // La verificación sirve una sola vez
      setVerificacion('')
      setIntento((n) => n + 1)
    }
    void cache.invalidateQueries()
  }

  return (
    <div className="wrap regw">
      <Titulo>{titulo}</Titulo>
      {aviso}
      <p className="hint">Escribe en mayúsculas y sin acentos: el sistema lo convierte por ti mientras escribes.</p>
      <ol className="pasos">{PASOS.map((p, i) => <li key={p} className={i + 1 < paso ? 'done' : i + 1 === paso ? 'on' : ''} aria-current={i + 1 === paso ? 'step' : undefined}>{p}</li>)}</ol>
      <form noValidate onSubmit={(e) => { e.preventDefault(); if (paso === 4) void confirmar(); else ir((paso + 1) as typeof paso) }}>
        <fieldset ref={caja} tabIndex={-1} key={paso}>
          <legend>{paso}. {paso === 1 ? 'Datos del plantel' : paso === 4 ? 'Revisa y confirma' : PASOS[paso - 1]}</legend>
          {paso === 1 && <PasoPlantel b={b} />}
          {paso === 2 && <PasoAsistentes b={b} />}
          {paso === 3 && <PasoTaller b={b} talleres={talleres.data ?? []} horario={horario.data} situacion={s} alCambiar={(datos) => { setErrores([]); cambiar(datos) }} />}
          {paso === 4 && <PasoConfirmar b={b} taller={taller} situacion={s} verificar={!b.personal && abierto} intento={intento} alVerificar={setVerificacion} />}
          {paso > 2 && <Consulta que="los talleres y las fechas" consultas={[talleres, horario, fechas, consultaRegla]} />}
          <Errores lista={errores} />
          <div className="fnav">
            {paso > 1 ? <button className="btn" type="button" disabled={enviando} onClick={() => ir((paso - 1) as typeof paso)}>Regresar</button> : <span />}
            {paso < 4
              ? <button className="btn pri" type="submit">Continuar</button>
              : <button className="btn pri" type="submit" disabled={enviando || !abierto}>{b.personal ? (enviando ? 'Guardando…' : 'Guardar registro') : enviando ? 'Enviando…' : 'Enviar solicitud'}</button>}
          </div>
        </fieldset>
      </form>
    </div>
  )
}
