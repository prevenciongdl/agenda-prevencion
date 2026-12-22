import { useState, type FormEvent } from 'react'
import { avisar } from '../../compartido/avisar'
import { Errores } from '../../compartido/componentes/Errores'
import { Titulo } from '../../compartido/componentes/Titulo'
import { navegar } from '../../compartido/navegacion'
import { useSesion } from '../../compartido/sesion'
import { cambiarContrasena } from './datos'
import { revisarContrasenaNueva } from './reglas'

export default function CambiarContrasena() {
  const perfil = useSesion()
  const [nueva, setNueva] = useState('')
  const [repetida, setRepetida] = useState('')
  const [errores, setErrores] = useState<string[]>([])
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (enviando) return
    const revision = revisarContrasenaNueva(nueva, repetida)
    setErrores(revision)
    if (revision.length) return
    setEnviando(true)
    const r = await cambiarContrasena(nueva)
    setEnviando(false)
    if (!r.ok) return setErrores(r.errores)
    avisar('Contraseña actualizada')
    navegar('agenda')
  }

  return (
    <div className="wrap login">
      <Titulo>Cambiar contraseña</Titulo>
      <form onSubmit={enviar} noValidate>
        {perfil?.debeCambiar && <p style={{ margin: 0 }}><b>Entraste con una contraseña temporal.</b> Elige una nueva para continuar.</p>}
        {/* Oculto: ayuda al administrador de contraseñas a saber de qué cuenta es */}
        <input type="email" autoComplete="username" value={perfil?.correo ?? ''} readOnly hidden />
        <label>Contraseña nueva<input type="password" autoComplete="new-password" value={nueva} onChange={(e) => setNueva(e.target.value)} /></label>
        <label>Repite la contraseña nueva<input type="password" autoComplete="new-password" value={repetida} onChange={(e) => setRepetida(e.target.value)} /></label>
        <p className="hint">Solo letras minúsculas y números, mínimo 8 caracteres. Recomendamos 12 o más.</p>
        <Errores lista={errores} />
        <button className="btn pri" type="submit" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar contraseña'}</button>
      </form>
    </div>
  )
}
