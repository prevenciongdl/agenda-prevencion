import { lazy, Suspense, useEffect, useState, type ComponentType } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { HashRouter, Navigate, useLocation } from 'react-router'
import { BarreraDeError } from './compartido/componentes/BarreraDeError'
import { useHorarioPublico } from './compartido/publico'
import { restaurarSesion, sesion, useSesion } from './compartido/sesion'
import { Menu } from './Menu'
import Inicio from './modulos/inicio/Inicio'
import { seccionPara, type Seccion } from './secciones'

// Salvo la de inicio, cada sección se descarga al abrirla
const SECCIONES: Record<Seccion, ComponentType> = {
  inicio: Inicio,
  registro: lazy(() => import('./modulos/registro/Registro')),
  aviso: lazy(() => import('./modulos/aviso/Aviso')),
  acceso: lazy(() => import('./modulos/acceso/Acceso')),
  agenda: lazy(() => import('./modulos/agenda/Agenda')),
  actividad: lazy(() => import('./modulos/registro/Actividad')),
  solicitudes: lazy(() => import('./modulos/agenda/Solicitudes')),
  fechas: lazy(() => import('./modulos/fechas/Fechas')),
  estadisticas: lazy(() => import('./modulos/informacion/Estadisticas')),
  historial: lazy(() => import('./modulos/informacion/Historial')),
  catalogo: lazy(() => import('./modulos/talleres/Talleres')),
  contrasena: lazy(() => import('./modulos/acceso/CambiarContrasena')),
  administradores: lazy(() => import('./modulos/administradores/Administradores')),
}

// networkMode 'always': sin internet muestra el error en lugar de esperar sin avisar
const cache = new QueryClient({ defaultOptions: { queries: { retry: 1, networkMode: 'always' }, mutations: { networkMode: 'always' } } })
// Al salir no queda en memoria nada de lo consultado
sesion.suscribir(() => { if (!sesion.leer()) cache.clear() })

export function App() {
  return <QueryClientProvider client={cache}><HashRouter><Sitio /></HashRouter></QueryClientProvider>
}

function Sitio() {
  const { pathname } = useLocation()
  const perfil = useSesion()
  // Hasta saber si hay una sesión guardada no se decide qué sección abrir
  const [lista, setLista] = useState(false)
  useEffect(() => { void restaurarSesion().then(() => setLista(true)) }, [])
  const actual = seccionPara(pathname, perfil)
  return (
    <>
      <Franja />
      <header><div className="wrap">
        <a className="logo" href="#/inicio">
          <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true"><path d="M22 3 39 9v12c0 10-7 17-17 20C12 38 5 31 5 21V9z" fill="#ffd23f" /><path d="M15 22l5 5 9-11" stroke="#2346d8" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <span>Prevención Estudiantil<small>Talleres para preescolar, primaria menor y CDC</small></span>
        </a>
        {lista && <Menu actual={actual} perfil={perfil} />}
      </div></header>
      <main>{lista ? <Contenido key={actual} seccion={actual} /> : <Cargando />}</main>
      <footer><div className="wrap">Prevención Estudiantil · Dirección de Vinculación Ciudadana, Prevención Social y Atención a Víctimas · <a href="#/aviso" style={{ color: '#fff' }}>Aviso de privacidad</a></div></footer>
    </>
  )
}

const Cargando = () => <p className="wrap adm" role="status">Cargando…</p>

function Contenido({ seccion }: { seccion: Seccion }) {
  const { pathname } = useLocation()
  // La página de inicio se coloca sola cuando se pide #/talleres
  useEffect(() => { if (location.hash !== '#/talleres') window.scrollTo(0, 0) }, [])
  const Pantalla = SECCIONES[seccion]
  return (
    <BarreraDeError>
      {/* La dirección siempre dice qué sección se ve */}
      {pathname !== `/${seccion}` && pathname !== '/talleres' && <Navigate to={`/${seccion}`} replace />}
      <Suspense fallback={<Cargando />}><Pantalla /></Suspense>
    </BarreraDeError>
  )
}

// Desaparece sola cuando se abren las solicitudes en línea
function Franja() {
  const horario = useHorarioPublico()
  if (horario.data?.recibe !== false) return null
  return <div className="franja"><div className="wrap"><b>Sitio en desarrollo</b> · las solicitudes en línea todavía no están abiertas</div></div>
}
