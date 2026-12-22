import type { Perfil } from './compartido/sesion'

// Quién puede abrir cada sección. Es para guiar: lo que cada quien puede ver o cambiar lo decide la base de datos.
export const ACCESO = {
  inicio: 'publico', registro: 'publico', aviso: 'publico', acceso: 'publico',
  agenda: 'personal', actividad: 'personal', solicitudes: 'personal', fechas: 'personal', estadisticas: 'personal', historial: 'personal', catalogo: 'personal', contrasena: 'personal',
  administradores: 'super',
} as const
export type Seccion = keyof typeof ACCESO
const existe = (s: string): s is Seccion => Object.hasOwn(ACCESO, s)

// Sección que se abre al pedir una dirección. #/talleres es un lugar dentro de la página de inicio.
export function seccionPara(ruta: string, perfil: Perfil | null): Seccion {
  const pedida = ruta.replace(/^\/|\/$/g, '')
  let s: Seccion = existe(pedida) ? pedida : 'inicio'
  if (!perfil) return ACCESO[s] === 'publico' ? s : 'acceso'
  if (s === 'acceso' || (ACCESO[s] === 'super' && perfil.rol !== 'super')) s = 'agenda'
  // Con una contraseña temporal, primero se elige una nueva
  return perfil.debeCambiar && (s === 'registro' || ACCESO[s] !== 'publico') ? 'contrasena' : s
}

type Enlace = [Seccion, string]
const DOCENTES: Enlace[] = [['inicio', 'Talleres'], ['registro', 'Solicitar visita'], ['aviso', 'Aviso de privacidad'], ['acceso', 'Acceso del personal']]
export function enlacesDe(perfil: Perfil | null): Enlace[] {
  if (!perfil) return DOCENTES
  return [
    ['agenda', 'Agenda'], ['estadisticas', 'Estadísticas'], ['fechas', 'Fechas y horarios'], ['solicitudes', 'Solicitudes'], ['historial', 'Historial'], ['catalogo', 'Talleres'],
    ...(perfil.rol === 'super' ? [['administradores', 'Administradores'] satisfies Enlace] : []),
    ['inicio', 'Sitio público'], ['contrasena', 'Contraseña'],
  ]
}
