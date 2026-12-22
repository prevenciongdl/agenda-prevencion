import type { ComponentProps } from 'react'
import { normalizar } from '../texto'

type Props = Omit<ComponentProps<'input'>, 'value' | 'onChange'> & {
  etiqueta: string
  ancho?: boolean
  valor: string
  convertir?: (texto: string) => string
  alCambiar: (valor: string) => void
}

// Convierte lo escrito sin mover el cursor de lugar
function convertirCampo(campo: HTMLInputElement | HTMLTextAreaElement, convertir: (texto: string) => string) {
  const cursor = campo.selectionStart, nuevo = convertir(campo.value)
  if (nuevo !== campo.value) {
    campo.value = nuevo
    campo.setSelectionRange(cursor, cursor)
  }
  return nuevo
}

// Convierte mientras se escribe; por defecto, a mayúsculas sin acentos.
export function CampoTexto({ etiqueta, ancho, valor, convertir = normalizar, alCambiar, ...resto }: Props) {
  return (
    <label className={ancho ? 'w' : undefined}>{etiqueta}
      <input {...resto} value={valor} onChange={(e) => alCambiar(convertirCampo(e.target, convertir))} />
    </label>
  )
}
type PropsArea = Omit<ComponentProps<'textarea'>, 'value' | 'onChange'> & Pick<Props, 'etiqueta' | 'valor' | 'alCambiar'>
export function AreaTexto({ etiqueta, valor, alCambiar, ...resto }: PropsArea) {
  return <label>{etiqueta}<textarea {...resto} value={valor} onChange={(e) => alCambiar(convertirCampo(e.target, normalizar))} /></label>
}

export const soloDigitos = (texto: string) => texto.replace(/\D/g, '')
