import { Titulo } from '../../compartido/componentes/Titulo'

export default function Aviso() {
  return (
    <article className="wrap aviso">
      <p className="draft">Borrador para revisión del área jurídica y de la Unidad de Transparencia antes de publicarse. Los espacios sombreados deben completarse.</p>
      <Titulo>Aviso de privacidad integral</Titulo>
      <p>Registro de solicitudes de talleres de prevención en planteles de educación preescolar, primaria y CDC.</p>
      <h2>Responsable del tratamiento</h2>
      <p>La Comisaría de la Policía de Guadalajara, a través de la Dirección de Vinculación Ciudadana, Prevención Social y Atención a Víctimas, unidad de Prevención Estudiantil, con domicilio en <span className="blank">domicilio oficial</span>, es responsable del tratamiento de los datos personales que se recaban en este sitio.</p>
      <h2>Datos personales que se recaban</h2>
      <p>Del director o directora del plantel: nombre completo y número telefónico con WhatsApp.</p>
      <p>Del plantel (datos institucionales, no personales): CCT, nivel educativo, tipo de escuela, número de escuela urbana o de CDC, nombre, turno, dirección, número de grupos por grado y cantidades totales de asistentes (niñas, niños y adolescentes, docentes y, en su caso, madres y padres de familia) por sexo y rango de edad.</p>
      <p>No se recaban nombres, fotografías ni ningún otro dato que identifique en lo individual a niñas, niños, adolescentes, docentes, madres o padres de familia. Tampoco se recaban datos personales sensibles.</p>
      <h2>Finalidades</h2>
      <p>Los datos se usan para: registrar y agendar la visita; verificar que el plantel cumpla los criterios de atención (ubicación en Guadalajara y plazo de dos años entre talleres iguales); contactar al director o directora para confirmar, reagendar o cancelar la visita; administrar la lista de espera; y elaborar estadísticas e informes de actividades de la Dirección, siempre con cifras agregadas que no identifican a ninguna persona.</p>
      <h2>Fundamento legal</h2>
      <p>El tratamiento se realiza conforme a la Ley de Protección de Datos Personales en Posesión de Sujetos Obligados del Estado de Jalisco y sus Municipios, la Ley de Transparencia y Acceso a la Información Pública del Estado de Jalisco y sus Municipios y <span className="blank">reglamento municipal aplicable</span>.</p>
      <h2>Transferencias</h2>
      <p>Los datos personales no se transfieren a terceros, salvo las excepciones previstas en la ley o cuando lo requiera una autoridad competente mediante solicitud fundada y motivada.</p>
      <h2>Conservación</h2>
      <p>Los datos se conservan durante <span className="blank">plazo de conservación</span>, tiempo necesario para verificar el criterio de dos años entre talleres y para la integración de informes. Después se suprimen o se conservan únicamente como cifras estadísticas.</p>
      <h2>Derechos ARCO</h2>
      <p>Puedes solicitar el acceso, rectificación, cancelación u oposición al tratamiento de tus datos personales, así como revocar tu consentimiento, ante la Unidad de Transparencia del Ayuntamiento de Guadalajara, ubicada en <span className="blank">domicilio de la Unidad de Transparencia</span>, al correo <span className="blank">correo de la Unidad de Transparencia</span>, o mediante la Plataforma Nacional de Transparencia.</p>
      <h2>Cambios a este aviso</h2>
      <p>Cualquier cambio a este aviso se publicará en esta misma página.</p>
      <h2>Consentimiento</h2>
      <p>Al marcar la casilla de aceptación en el formulario de solicitud, otorgas tu consentimiento para el tratamiento de tus datos conforme a este aviso.</p>
      <p className="hint">Fecha de última actualización: <span className="blank">fecha de publicación</span></p>
      <p><a className="btn pri" href="#/registro">Volver a la solicitud</a></p>
    </article>
  )
}
