import { useState } from 'react'
import { avisar } from './compartido/avisar'
import { navegar } from './compartido/navegacion'
import { salir, type Perfil } from './compartido/sesion'
import { enlacesDe, type Seccion } from './secciones'

export function Menu({ actual, perfil }: { actual: Seccion; perfil: Perfil | null }) {
  const [descargando, setDescargando] = useState(false)

  async function descargar() {
    setDescargando(true)
    try {
      // El código de Excel se descarga solo al usarlo
      const r = await (await import('./descargas')).descargarTodo()
      avisar(r.ok ? 'Archivo de Excel listo' : r.errores.join(' '))
    } catch { avisar('No se pudo preparar el archivo. Revisa tu conexión y recarga la página.') }
    setDescargando(false)
  }

  // Primero se cierra la sesión: al revés, la sección del personal alcanza a mandar a "Acceso"
  async function alSalir() { await salir(); navegar('inicio') }

  return (
    <nav aria-label="Secciones">
      {enlacesDe(perfil).map(([s, texto]) => <a key={s} href={`#/${s}`} aria-current={s === actual ? 'page' : undefined}>{texto}</a>)}
      {perfil && (
        <>
          <button type="button" className="xl" disabled={descargando} onClick={descargar}>{descargando ? 'Preparando…' : 'Descargar todo en Excel'}</button>
          <button type="button" onClick={alSalir}>Salir</button>
        </>
      )}
    </nav>
  )
}
