import { leerCalendario } from './compartido/calendario'
import { leerCatalogo } from './compartido/catalogo'
import { descargarExcel } from './compartido/excel'
import { fechaCorta } from './compartido/fechas'
import { falla, type Resultado } from './compartido/supabase'
import { listarAdministradores } from './modulos/administradores/datos'
import { leerBitacora, leerEspera, leerNombres } from './modulos/agenda/datos'
import { filasDeBitacora, filasDeEspera, filasDeSolicitudes } from './modulos/agenda/reglas'
import { filasDeFechas, filasDeHorario } from './modulos/fechas/reglas'
import { filasDeHistorial, filasDeTalleres } from './modulos/informacion/datos'

// Todo lo guardado en Supabase, en un solo archivo
export async function descargarTodo(): Promise<Resultado> {
  try {
    const [calendario, talleres, cambios, espera, nombres, administradores] =
      await Promise.all([leerCalendario(), leerCatalogo(), leerBitacora(), leerEspera(), leerNombres(), listarAdministradores()])
    const contexto = { talleres, nombres }
    return await descargarExcel('agenda_talleres_completa.xlsx', {
      Solicitudes: filasDeSolicitudes(calendario.agenda, cambios, contexto),
      'Lista de espera': filasDeEspera(espera, contexto),
      'Bitacora de cambios': filasDeBitacora(cambios, nombres),
      Historial: await filasDeHistorial(talleres),
      Fechas: filasDeFechas(calendario),
      Talleres: filasDeTalleres(talleres),
      Horarios: filasDeHorario(calendario),
      Administradores: administradores.map((a) => ({ NOMBRE: a.nombre, CORREO: a.correo, ROL: a.esSuper ? 'SUPER ADMINISTRADOR' : 'ADMINISTRADOR', ESTADO: a.activo ? 'ACTIVO' : 'BAJA', ALTA: fechaCorta(a.alta) })),
    })
  } catch { return falla('No se pudo leer la información. Revisa tu conexión e intenta de nuevo.') }
}
