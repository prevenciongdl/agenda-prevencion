import { useState, type FormEvent } from 'react'
import { Errores } from '../../compartido/componentes/Errores'
import { CampoTexto } from '../../compartido/componentes/CampoTexto'
import { normalizar } from '../../compartido/texto'
import { useAlta, type Administrador } from './datos'
import { revisarAlta } from './reglas'

type Props = { registrados: Administrador[]; alEmpezar: () => void; alTerminar: (correo: string, contrasena: string) => void }

export function FormularioAlta({ registrados, alEmpezar, alTerminar }: Props) {
  const alta = useAlta()
  const [nombre, setNombre] = useState('')
  const [correo, setCorreo] = useState('')
  const [errores, setErrores] = useState<string[]>([])

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (alta.isPending) return
    const datos = { nombre: normalizar(nombre).trim(), correo: correo.trim() }
    const revision = revisarAlta(datos, registrados)
    setErrores(revision)
    if (revision.length) return
    alEmpezar()
    const r = await alta.mutateAsync(datos)
    if (!r.ok) return setErrores(r.errores)
    setNombre('')
    setCorreo('')
    alTerminar(datos.correo, r.contrasena)
  }

  return (
    <form className="box" onSubmit={enviar} noValidate>
      <h2 className="h3">Dar de alta</h2>
      <div className="g2">
        <CampoTexto etiqueta="Nombre" valor={nombre} alCambiar={setNombre} />
        <label>Correo electrónico<input type="email" autoCapitalize="none" placeholder="nombre1@ejemplo.mx" value={correo} onChange={(e) => setCorreo(e.target.value)} /></label>
      </div>
      <p className="hint">El correo solo puede llevar letras minúsculas, números, punto y arroba.</p>
      <Errores lista={errores} />
      <button className="btn pri sm" type="submit" disabled={alta.isPending}>{alta.isPending ? 'Creando la cuenta…' : 'Autorizar alta'}</button>
    </form>
  )
}
