import { useState, type FormEvent } from 'react'
import { avisar } from '../../compartido/avisar'
import type { Horario } from '../../compartido/calendario'
import { Errores } from '../../compartido/componentes/Errores'
import { useGuardarHorario } from './datos'
import { HORARIO_NO_VALIDO, horarioValido } from './reglas'

const CAMPOS: [keyof Horario, string][] = [
  ['matutinoInicio', 'Matutino, primer inicio'], ['matutinoUltimo', 'Matutino, último inicio'],
  ['vespertinoInicio', 'Vespertino, primer inicio'], ['vespertinoUltimo', 'Vespertino, último inicio'],
]

export function FormularioHorario({ guardado }: { guardado: Horario }) {
  const guardar = useGuardarHorario()
  const [horario, setHorario] = useState(guardado)
  const [errores, setErrores] = useState<string[]>([])

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (guardar.isPending) return
    if (!horarioValido(horario)) return setErrores([HORARIO_NO_VALIDO])
    setErrores([])
    const r = await guardar.mutateAsync(horario)
    if (r.ok) avisar('Horario guardado')
    else setErrores(r.errores)
  }

  return (
    <form className="box" onSubmit={enviar} noValidate>
      <h2 className="h3">Horario de atención</h2>
      <p className="hint">Las escuelas eligen la hora de inicio cada 30 minutos entre el primer y el último horario. La duración se define en cada taller.</p>
      <div className="g2">
        {CAMPOS.map(([campo, nombre]) => (
          <label key={campo}>{nombre}<input type="time" step={1800} value={horario[campo]} onChange={(e) => setHorario({ ...horario, [campo]: e.target.value })} /></label>
        ))}
      </div>
      <Errores lista={errores} />
      <p><button className="btn pri sm" type="submit" disabled={guardar.isPending}>{guardar.isPending ? 'Guardando…' : 'Guardar horario'}</button></p>
    </form>
  )
}
