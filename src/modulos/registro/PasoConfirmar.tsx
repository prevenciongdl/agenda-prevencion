import type { Taller } from '../../compartido/publico'
import { cambiar } from './borrador'
import { resumen, type Borrador, type Situacion } from './reglas'
import { Verificacion } from './Verificacion'

type Props = { b: Borrador; taller?: Taller; situacion: Situacion; recibe: boolean; intento: number; alVerificar: (ficha: string) => void }

export function PasoConfirmar({ b, taller, situacion, recibe, intento, alVerificar }: Props) {
  if (!taller) return null
  return (
    <>
      <div className="box"><dl className="rev">{resumen(b, taller, situacion).map(([titulo, valor]) => <div key={titulo}><dt>{titulo}</dt><dd>{valor}</dd></div>)}</dl></div>
      <p><label className="chk"><input type="checkbox" checked={b.aviso} onChange={(e) => cambiar({ tipo: 'cambiar', datos: { aviso: e.target.checked } })} /> <span>He leído y acepto el <a href="#aviso">aviso de privacidad</a></span></label></p>
      {recibe && <Verificacion key={intento} alObtener={alVerificar} />}
    </>
  )
}
