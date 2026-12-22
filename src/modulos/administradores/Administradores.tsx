import { useState } from 'react'
import { avisar } from '../../compartido/avisar'
import { Errores } from '../../compartido/componentes/Errores'
import { Titulo } from '../../compartido/componentes/Titulo'
import { useAdministradores, useCambiarAcceso, useRestablecer, type Administrador } from './datos'
import { FormularioAlta } from './FormularioAlta'
import { TablaAdministradores } from './TablaAdministradores'

export default function Administradores() {
  const lista = useAdministradores()
  const acceso = useCambiarAcceso()
  const restablecer = useRestablecer()
  const [temporal, setTemporal] = useState<{ correo: string; contrasena: string } | null>(null)
  const [errores, setErrores] = useState<string[]>([])

  async function alCambiarAcceso(a: Administrador) {
    setTemporal(null)
    const r = await acceso.mutateAsync({ id: a.id, activo: !a.activo })
    setErrores(r.ok ? [] : r.errores)
    if (r.ok) avisar(a.activo ? 'Administrador dado de baja' : 'Administrador reactivado')
  }

  async function alRestablecer(a: Administrador) {
    if (!confirm(`¿Restablecer la contraseña de ${a.nombre}? La actual dejará de funcionar.`)) return
    setTemporal(null)
    const r = await restablecer.mutateAsync(a.id)
    setErrores(r.ok ? [] : r.errores)
    if (r.ok) setTemporal({ correo: a.correo, contrasena: r.contrasena })
  }

  return (
    <div className="wrap adm">
      <Titulo>Administradores</Titulo>
      <FormularioAlta registrados={lista.data ?? []} alEmpezar={() => setTemporal(null)} alTerminar={(correo, contrasena) => { setTemporal({ correo, contrasena }); avisar('Alta autorizada') }} />
      <div role="status">
        {temporal && (
          <div className="box warn" style={{ marginTop: 16 }}>
            <b>Contraseña temporal de {temporal.correo}:</b> <code style={{ fontSize: 20, overflowWrap: 'anywhere' }}>{temporal.contrasena}</code>
            <p style={{ marginBottom: 0 }}>Entrégasela en persona. Solo se muestra esta vez; al entrar, tendrá que elegir una nueva.</p>
          </div>
        )}
      </div>
      <div style={{ marginTop: 16 }}><Errores lista={errores} /></div>
      {lista.isPending && <p role="status">Cargando administradores…</p>}
      {lista.isError && (
        <div role="alert">
          <p className="err">No se pudo leer la lista de administradores. Revisa tu conexión.</p>
          <button className="btn sm" type="button" onClick={() => lista.refetch()}>Reintentar</button>
        </div>
      )}
      {lista.data && <TablaAdministradores lista={lista.data} ocupado={acceso.isPending || restablecer.isPending} alCambiarAcceso={alCambiarAcceso} alRestablecer={alRestablecer} />}
    </div>
  )
}
