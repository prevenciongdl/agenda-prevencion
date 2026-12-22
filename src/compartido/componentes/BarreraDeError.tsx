import { Component, type ReactNode } from 'react'

// Si una sección falla, o no se puede descargar porque el sitio se actualizó, el resto sigue funcionando.
// No recarga sola: podría borrar un formulario a medias.
export class BarreraDeError extends Component<{ children: ReactNode }, { fallo: boolean }> {
  state = { fallo: false }
  static getDerivedStateFromError() { return { fallo: true } }
  render() {
    if (!this.state.fallo) return this.props.children
    return (
      <div className="wrap adm" role="alert">
        <h1>No se pudo abrir esta sección</h1>
        <p>Es posible que el sitio se haya actualizado. Recarga la página para usar la versión más reciente.</p>
        <button className="btn pri" type="button" onClick={() => location.reload()}>Recargar la página</button>
      </div>
    )
  }
}
