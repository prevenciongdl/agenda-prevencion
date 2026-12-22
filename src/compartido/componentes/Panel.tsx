import { useLayoutEffect, useRef, type ReactNode } from 'react'

// Panel lateral. <dialog> mantiene el foco dentro, cierra con Escape y al cerrar regresa el foco a donde estaba.
export function Panel({ titulo, alCerrar, children }: { titulo: string; alCerrar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialogo = ref.current
    dialogo?.showModal()
    return () => dialogo?.close()
  }, [])
  return (
    // Tocar afuera también cierra; con teclado se usa Escape o el botón
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/click-events-have-key-events
    <dialog ref={ref} className="panel" aria-label={titulo} onCancel={(e) => { e.preventDefault(); alCerrar() }} onClick={(e) => { if (e.target === e.currentTarget) alCerrar() }}>
      <div className="panel-dentro">
        <button className="btn sm x" type="button" onClick={alCerrar}>Cerrar</button>
        <h2>{titulo}</h2>
        {children}
      </div>
    </dialog>
  )
}
