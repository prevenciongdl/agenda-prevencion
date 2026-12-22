import { lazy, Suspense, type ComponentType } from 'react'
import { createPortal } from 'react-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useAlmacen } from './compartido/almacen'
import { BarreraDeError } from './compartido/componentes/BarreraDeError'
import { seccion } from './compartido/navegacion'
import { sesion } from './compartido/sesion'
import Inicio from './modulos/inicio/Inicio'

// Secciones que ya son de React. Salvo la de inicio, cada una se descarga al abrirla; las demás siguen en src/prototipo.
const SECCIONES: Record<string, ComponentType> = {
  inicio: Inicio,
  registro: lazy(() => import('./modulos/registro/Registro')),
  agenda: lazy(() => import('./modulos/agenda/Agenda')),
  actividad: lazy(() => import('./modulos/registro/Actividad')),
  solicitudes: lazy(() => import('./modulos/agenda/Solicitudes')),
  estadisticas: lazy(() => import('./modulos/informacion/Estadisticas')),
  historial: lazy(() => import('./modulos/informacion/Historial')),
  acceso: lazy(() => import('./modulos/acceso/Acceso')),
  contrasena: lazy(() => import('./modulos/acceso/CambiarContrasena')),
  fechas: lazy(() => import('./modulos/fechas/Fechas')),
  administradores: lazy(() => import('./modulos/administradores/Administradores')),
}

// networkMode 'always': sin internet muestra el error en lugar de esperar sin avisar
const cache = new QueryClient({ defaultOptions: { queries: { retry: 1, networkMode: 'always' }, mutations: { networkMode: 'always' } } })
// Al salir no queda en memoria nada de lo consultado
sesion.suscribir(() => { if (!sesion.leer()) cache.clear() })

export function App() {
  const actual = useAlmacen(seccion)
  const Seccion = SECCIONES[actual]
  const lugar = document.getElementById('v-' + actual)
  if (!Seccion || !lugar) return null
  return (
    <QueryClientProvider client={cache}>
      {createPortal(
        <BarreraDeError>
          <Suspense fallback={<p className="wrap adm" role="status">Cargando…</p>}><Seccion /></Suspense>
        </BarreraDeError>, lugar, actual)}
    </QueryClientProvider>
  )
}
