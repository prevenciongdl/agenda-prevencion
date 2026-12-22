import { useCatalogo } from '../../compartido/catalogo'
import { Consulta } from '../../compartido/componentes/Consulta'
import { Titulo } from '../../compartido/componentes/Titulo'
import { useSesion } from '../../compartido/sesion'
import { FichaTaller } from './FichaTaller'

export default function Talleres() {
  const catalogo = useCatalogo()
  const esSuper = useSesion()?.rol === 'super'
  return (
    <div className="wrap adm">
      <Titulo>Talleres y actividades</Titulo>
      <p className="hint">{esSuper
        ? 'Puedes editar textos e imágenes y habilitar o deshabilitar cada taller. Las actividades marcadas como "solo personal" nunca se muestran a las escuelas. Cambiar la duración no altera las visitas ya agendadas.'
        : 'Puedes habilitar o deshabilitar talleres. Un taller deshabilitado deja de aparecer en el catálogo y en el formulario de las escuelas. Solo el super administrador edita textos e imágenes.'}</p>
      <Consulta que="los talleres" consultas={[catalogo]} />
      {catalogo.data?.map((t) => <FichaTaller key={t.id} taller={t} editable={esSuper} />)}
    </div>
  )
}
