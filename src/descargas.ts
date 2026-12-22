import { leerCalendario } from './compartido/calendario'
import { leerCatalogo } from './compartido/catalogo'
import { descargarExcel } from './compartido/excel'
import { fechaCorta } from './compartido/fechas'
import { falla, type Resultado } from './compartido/supabase'
import { listarAdministradores } from './modulos/administradores/datos'
import { leerBitacora, leerEspera, leerNombres } from './modulos/agenda/datos'
import { filasDeBitacora, filasDeEspera, filasDeSolicitudes } from './modulos/agenda/reglas'
import { filasDeFechas, filasDeHorario } from './modulos/fechas/reglas'
import { leerHistorial } from './modulos/informacion/datos'
import { calcular, filasDeHistorial, filasDeTalleres, hojasDeEstadisticas } from './modulos/informacion/reglas'

// Todo lo guardado en Supabase, en un solo archivo
export async function descargarTodo(): Promise<Resultado> {
  try {
    const [calendario, talleres, cambios, espera, nombres, administradores, historial] =
      await Promise.all([leerCalendario(), leerCatalogo(), leerBitacora(), leerEspera(), leerNombres(), listarAdministradores(), leerHistorial()])
    const contexto = { talleres, nombres }
    // De todo el calendario; para otro periodo está la descarga de Estadísticas
    const estadisticas = hojasDeEstadisticas(calcular(calendario.agenda, talleres, { desde: calendario.desde.slice(0, 7), hasta: calendario.hasta.slice(0, 7), exhibiciones: false }))
    return await descargarExcel('agenda_talleres_completa.xlsx', {
      Solicitudes: filasDeSolicitudes(calendario.agenda, cambios, contexto),
      'Lista de espera': filasDeEspera(espera, contexto),
      'Bitacora de cambios': filasDeBitacora(cambios, nombres),
      Historial: filasDeHistorial(historial, talleres),
      Fechas: filasDeFechas(calendario),
      ...Object.fromEntries(Object.entries(estadisticas).map(([hoja, filas]) => [`Est. ${hoja}`, filas])),
      Talleres: filasDeTalleres(talleres),
      Horarios: filasDeHorario(calendario),
      Administradores: administradores.map((a) => ({ NOMBRE: a.nombre, CORREO: a.correo, ROL: a.esSuper ? 'SUPER ADMINISTRADOR' : 'ADMINISTRADOR', ESTADO: a.activo ? 'ACTIVO' : 'BAJA', ALTA: fechaCorta(a.alta) })),
    })
  } catch { return falla('No se pudo leer la información. Revisa tu conexión e intenta de nuevo.') }
}
