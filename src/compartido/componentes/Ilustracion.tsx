import { ILUSTRACIONES } from '../ilustraciones'

type Props = { className: string; id: string; imagen?: string; texto?: string }

export function Ilustracion({ className, id, imagen, texto }: Props) {
  if (imagen) return <span className={className}><img src={imagen} alt="" /></span>
  const svg = ILUSTRACIONES[id]
  // El SVG es un archivo de este proyecto, no texto escrito por personas
  return svg ? <span className={className} dangerouslySetInnerHTML={{ __html: svg }} /> : <span className={className}>{texto}</span>
}
