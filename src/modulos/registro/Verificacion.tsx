import { useEffect, useRef, useState } from 'react'

// Cloudflare Turnstile: comprueba que no sea un robot. La clave del sitio es pública; la secreta está en Supabase.
const CLAVE = (import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '').trim()
type Turnstile = { render: (lugar: HTMLElement, opciones: Record<string, unknown>) => string; remove: (id: string) => void }
declare global { interface Window { turnstile?: Turnstile } }

let carga: Promise<Turnstile> | undefined
function cargar() {
  carga ??= new Promise<Turnstile>((listo, error) => {
    const s = document.createElement('script')
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    s.onload = () => (window.turnstile ? listo(window.turnstile) : error(new Error('Sin Turnstile')))
    s.onerror = () => { s.remove(); error(new Error('Sin Turnstile')) }
    document.head.append(s)
  }).catch((e) => { carga = undefined; throw e })
  return carga
}

// alObtener recibe la ficha que comprueba el servidor, o vacío si venció
export function Verificacion({ alObtener }: { alObtener: (ficha: string) => void }) {
  const lugar = useRef<HTMLDivElement>(null)
  const [fallo, setFallo] = useState(!CLAVE)
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    if (!CLAVE) return
    let vigente = true, widget: { api: Turnstile; id: string } | undefined
    cargar().then((api) => {
      if (!vigente || !lugar.current) return
      const id = api.render(lugar.current, {
        sitekey: CLAVE, action: 'solicitud', language: 'es', size: 'flexible',
        callback: (ficha: string) => { setFallo(false); alObtener(ficha) },
        'expired-callback': () => alObtener(''),
        'error-callback': () => { alObtener(''); setFallo(true); return true },
      })
      widget = { api, id }
    }).catch(() => { if (vigente) setFallo(true) })
    return () => { vigente = false; alObtener(''); widget?.api.remove(widget.id) }
  }, [alObtener, intento])

  return (
    <div style={{ marginTop: 16 }}>
      <div ref={lugar} />
      {fallo && (
        <div role="alert">
          <p className="err">No se pudo cargar la verificación de seguridad. Revisa tu conexión o prueba con otro navegador.</p>
          {CLAVE && <button className="btn sm" type="button" onClick={() => { setFallo(false); setIntento(intento + 1) }}>Reintentar</button>}
        </div>
      )}
    </div>
  )
}
