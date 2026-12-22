import type { Taller } from '../../compartido/publico'
import { useSesion } from '../../compartido/sesion'
import { cambiar } from './borrador'
import { resumen, type Borrador, type Situacion } from './reglas'
import { Verificacion } from './Verificacion'

type Props = { b: Borrador; taller?: Taller; situacion: Situacion; verificar: boolean; intento: number; alVerificar: (ficha: string) => void }

export function PasoConfirmar({ b, taller, situacion, verificar, intento, alVerificar }: Props) {
  const quien = useSesion()?.nombre ?? ''
  if (!taller) return null
  return (
    <>
      <div className="box"><dl className="rev">{resumen(b, taller, situacion, quien).map(([titulo, valor]) => <div key={titulo}><dt>{titulo}</dt><dd>{valor}</dd></div>)}</dl></div>
      {!b.personal && <p><label className="chk"><input type="checkbox" checked={b.aviso} onChange={(e) => cambiar({ aviso: e.target.checked })} /> <span>He leído y acepto el <a href="#/aviso">aviso de privacidad</a></span></label></p>}
      {verificar && <Verificacion key={intento} alObtener={alVerificar} />}
    </>
  )
}
