// Lo que cualquier persona puede consultar: talleres para escuelas y horario de atención.
import { useQuery } from '@tanstack/react-query'
import { crearAlmacen } from './almacen'
import { supabase } from './supabase'

export type Turno = 'MATUTINO' | 'VESPERTINO'
export type Taller = { id: string; nombre: string; corto: string; descripcion: string; duracion: number | null; imagen: string }
export type HorarioPublico = {
  turnos: Record<Turno, { primero: string; ultimo: string }>
  desde: string
  hasta: string
  anticipacion: number // días hábiles
  recibe: boolean // si ya se aceptan solicitudes en línea
}

export const nombreCompleto = (t: Taller) => `${t.nombre}; ${t.corto}`

const aMinutos = (hora: string) => { const [h = 0, m = 0] = hora.split(':').map(Number); return h * 60 + m }
const aHora = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
// Horas de inicio cada 30 minutos
export function horasDeInicio({ primero, ultimo }: { primero: string; ultimo: string }) {
  const horas: string[] = []
  for (let m = aMinutos(primero); m <= aMinutos(ultimo); m += 30) horas.push(aHora(m))
  return horas
}
export const rangoDeHoras = (inicio: string, duracion: number | null) => (duracion ? `${inicio} a ${aHora(aMinutos(inicio) + duracion)} h` : `${inicio} h, sin hora de término`)
export const ventana = ({ primero, ultimo }: { primero: string; ultimo: string }) => `entre las ${primero} y las ${ultimo} h`

async function leerTalleres(): Promise<Taller[]> {
  const bd = await supabase()
  const consulta = bd.from('talleres').select('id,nombre,nombre_corto,descripcion,duracion_min,imagen').order('orden')
  // A los docentes la base de datos ya solo les da los talleres habilitados para escuelas. El personal ve todos: aquí se filtran.
  const { data: { session } } = await bd.auth.getSession()
  const { data, error } = await (session ? consulta.eq('activo', true).eq('solo_personal', false) : consulta)
  if (error) throw error
  // imagen: nombre del archivo en el espacio "talleres"; vacía usa la ilustración incluida en la página
  return data.map((t) => ({
    id: t.id, nombre: t.nombre, corto: t.nombre_corto, descripcion: t.descripcion, duracion: t.duracion_min,
    imagen: t.imagen ? bd.storage.from('talleres').getPublicUrl(t.imagen).data.publicUrl : '',
  }))
}

type RespuestaHorario = {
  matutino: { primero: string; ultimo: string }; vespertino: { primero: string; ultimo: string }
  calendario_desde: string; calendario_hasta: string; anticipacion_habiles: number; recibe_solicitudes?: boolean
}
async function leerHorario(): Promise<HorarioPublico> {
  const { data, error } = await (await supabase()).rpc('horario_publico')
  if (error) throw error
  const h = data as RespuestaHorario | null
  if (!h) throw new Error('Sin horario')
  return { turnos: { MATUTINO: h.matutino, VESPERTINO: h.vespertino }, desde: h.calendario_desde, hasta: h.calendario_hasta, anticipacion: h.anticipacion_habiles, recibe: h.recibe_solicitudes === true }
}

export const useTalleres = () => useQuery({ queryKey: ['publico', 'talleres'], queryFn: leerTalleres })
export const useHorarioPublico = () => useQuery({ queryKey: ['publico', 'horario'], queryFn: leerHorario })

// Taller que se tocó en la página de inicio, para que el formulario lo traiga elegido
export const tallerElegido = crearAlmacen('')
