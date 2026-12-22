type Fuente = { data?: unknown; isError: boolean; isLoading: boolean; refetch: () => unknown }

// Aviso de carga o de falta de conexión de una o varias consultas
export function Consulta({ que, consultas }: { que: string; consultas: Fuente[] }) {
  const fallas = consultas.filter((c) => c.isError)
  if (fallas.length) {
    return (
      <div role="alert">
        <p className="err">{fallas.every((c) => c.data) ? 'No se pudo actualizar la información; lo que ves puede no ser lo más reciente.' : `No se pudo leer ${que}.`} Revisa tu conexión.</p>
        <button className="btn sm" type="button" onClick={() => fallas.forEach((c) => c.refetch())}>Reintentar</button>
      </div>
    )
  }
  return consultas.some((c) => c.isLoading) ? <p role="status">Cargando {que}…</p> : null
}
