import { useEffect, useRef, type ReactNode } from 'react'

// Título de una sección. Recibe el foco al abrirse para que el teclado y los lectores de pantalla empiecen ahí.
export function Titulo({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => { ref.current?.focus({ preventScroll: true }) }, [])
  return <h1 ref={ref} tabIndex={-1}>{children}</h1>
}
