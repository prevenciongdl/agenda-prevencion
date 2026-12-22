import type { TallerDelPersonal } from '../../compartido/catalogo'
import { todas } from '../../compartido/consultas'
import type { Celdas } from '../../compartido/excel'
import { fechaCorta, partes } from '../../compartido/fechas'
import { nombreCompleto } from '../../compartido/publico'
import { supabase } from '../../compartido/supabase'

// Hojas de Excel del historial y los talleres. Sus pantallas se conectan en los bloques 4 y 5.
export async function filasDeHistorial(talleres: TallerDelPersonal[]): Promise<Celdas[]> {
  const bd = await supabase()
  const filas = await todas((a, b) => bd.from('historial_visitas').select('cct,escuela,nivel,turno,taller_id,fecha').order('fecha').order('id').range(a, b))
  return filas.map((h) => {
    const t = talleres.find((x) => x.id === h.taller_id)
    return {
      CCT: h.cct, ESCUELA: h.escuela ?? '', NIVEL: h.nivel ?? '', TURNO: h.turno ?? '', TALLER: t ? nombreCompleto(t) : h.taller_id, FECHA: fechaCorta(h.fecha),
      'PUEDE REPETIR DESDE': fechaCorta(`${partes(h.fecha).anio + 2}${h.fecha.slice(4)}`),
    }
  })
}
export const filasDeTalleres = (talleres: TallerDelPersonal[]): Celdas[] => talleres.map((t) => ({
  NOMBRE: t.nombre, CORTO: t.corto, DURACION: t.duracion ? `${t.duracion} MINUTOS` : 'INDEFINIDA', DESCRIPCION: t.descripcion,
  ESTADO: t.activo ? 'HABILITADO' : 'DESHABILITADO', 'VISIBLE PARA': t.soloPersonal ? 'SOLO PERSONAL' : 'ESCUELAS Y PERSONAL',
}))
