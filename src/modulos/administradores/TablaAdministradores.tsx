import { fechaCorta } from '../../compartido/fechas'
import type { Administrador } from './datos'

type Props = {
  lista: Administrador[]
  ocupado: boolean
  alCambiarAcceso: (a: Administrador) => void
  alRestablecer: (a: Administrador) => void
}

// data-l: título de cada dato cuando la tabla se ve como tarjetas en el celular
export function TablaAdministradores({ lista, ocupado, alCambiarAcceso, alRestablecer }: Props) {
  return (
    <div className="scroll" style={{ marginTop: 16 }}>
      <table className="stack">
        <thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Alta</th><th>Estado</th><th><span className="solo-lector">Acciones</span></th></tr></thead>
        <tbody>
          {lista.map((a) => (
            <tr key={a.id}>
              <td data-l="Nombre">{a.nombre}</td>
              <td data-l="Correo">{a.correo}</td>
              <td data-l="Rol">{a.esSuper ? 'SUPER ADMINISTRADOR' : 'ADMINISTRADOR'}</td>
              <td data-l="Alta">{fechaCorta(a.alta)}</td>
              <td data-l="Estado">{a.activo ? 'ACTIVO' : 'BAJA'}</td>
              <td data-l="">
                {!a.esSuper && <button className="btn sm" type="button" disabled={ocupado} aria-label={`${a.activo ? 'Dar de baja' : 'Reactivar'} a ${a.nombre}`} onClick={() => alCambiarAcceso(a)}>{a.activo ? 'Dar de baja' : 'Reactivar'}</button>}{' '}
                {!a.esSuper && a.activo && <button className="btn sm" type="button" disabled={ocupado} aria-label={`Restablecer contraseña de ${a.nombre}`} onClick={() => alRestablecer(a)}>Restablecer contraseña</button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
