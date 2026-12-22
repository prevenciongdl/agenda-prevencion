import type { ComponentProps } from 'react'
import { normalizar } from '../texto'

type Props = Omit<ComponentProps<'input'>, 'value' | 'onChange'> & {
  etiqueta: string
  ancho?: boolean
  valor: string
  convertir?: (texto: string) => string
  alCambiar: (valor: string) => void
}

// Convierte mientras se escribe (por defecto, a mayúsculas sin acentos) sin mover el cursor de lugar.
export function CampoTexto({ etiqueta, ancho, valor, convertir = normalizar, alCambiar, ...resto }: Props) {
  return (
    <label className={ancho ? 'w' : undefined}>{etiqueta}
      <input {...resto} value={valor} onChange={(e) => {
        const campo = e.target, cursor = campo.selectionStart, nuevo = convertir(campo.value)
        if (nuevo !== campo.value) {
          campo.value = nuevo
          campo.setSelectionRange(cursor, cursor)
        }
        alCambiar(nuevo)
      }} />
    </label>
  )
}
export const soloDigitos = (texto: string) => texto.replace(/\D/g, '')
