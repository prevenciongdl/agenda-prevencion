import { useState, type FormEvent } from 'react'
import { Errores } from '../../compartido/componentes/Errores'
import { Titulo } from '../../compartido/componentes/Titulo'
import { navegar } from '../../compartido/navegacion'
import { entrar } from './datos'
import { revisarAcceso } from './reglas'

export default function Acceso() {
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [errores, setErrores] = useState<string[]>([])
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (enviando) return
    const limpio = correo.trim().toLowerCase()
    const revision = revisarAcceso(limpio, contrasena)
    setErrores(revision)
    if (revision.length) return
    setEnviando(true)
    const r = await entrar(limpio, contrasena)
    setEnviando(false)
    if (r.ok) navegar('agenda')
    else setErrores(r.errores)
  }

  return (
    <div className="wrap login">
      <Titulo>Acceso del personal</Titulo>
      <form onSubmit={enviar} noValidate>
        <label>Correo electrónico<input type="email" autoComplete="username" autoCapitalize="none" placeholder="nombre1@ejemplo.mx" value={correo} onChange={(e) => setCorreo(e.target.value)} /></label>
        <label>Contraseña<input type="password" autoComplete="current-password" value={contrasena} onChange={(e) => setContrasena(e.target.value)} /></label>
        <p className="hint">Si olvidaste tu contraseña, pide al super administrador que la restablezca.</p>
        <Errores lista={errores} />
        <button className="btn pri" type="submit" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </div>
  )
}
