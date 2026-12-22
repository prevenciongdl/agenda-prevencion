import { cuantasSesiones, repartir } from '../../compartido/sesiones'
import { cambiar } from './borrador'
import { asistentes, conGradosAltos, sesionesNecesarias, sumar, type Borrador, type Cantidad } from './reglas'

const EDADES: [string, string][] = [['m', 'Mujeres de 18 a 59 años'], ['h', 'Hombres de 18 a 59 años'], ['mayores_m', 'Mujeres adultas mayores, 60 a 100 años'], ['mayores_h', 'Hombres adultos mayores, 60 a 100 años']]
const conPrefijo = (p: 'docentes' | 'familia') => EDADES.map(([k, t]) => [`${p}_${k}` as Cantidad, t] as const)

const ALTOS: [Cantidad, string][] = [['grupos_4', '4.º'], ['grupos_5', '5.º'], ['grupos_6', '6.º']]

function Cantidades({ b, clase, campos }: { b: Borrador; clase: string; campos: readonly (readonly [Cantidad, string])[] }) {
  return (
    <div className={clase}>
      {campos.map(([id, etiqueta]) => (
        <label key={id}>{etiqueta}<input type="number" min={0} max={9999} inputMode="numeric" value={b[id]} onFocus={(e) => e.target.select()} onChange={(e) => cambiar({ [id]: e.target.value })} /></label>
      ))}
    </div>
  )
}

export function PasoAsistentes({ b }: { b: Borrador }) {
  const total = asistentes(b), n = sesionesNecesarias(b), altos = conGradosAltos(b)
  const docentes = sumar(b, 'docentes_m', 'docentes_h', 'docentes_mayores_m', 'docentes_mayores_h')
  const familia = b.hayFamilia ? sumar(b, 'familia_m', 'familia_h', 'familia_mayores_m', 'familia_mayores_h') : 0
  return (
    <>
      <h2 className="h3 sub">Grupos por grado que recibirán el taller</h2>
      {altos && <p className="hint">Solo personal: en exhibiciones de primaria participa todo el plantel, de 1.º a 6.º.</p>}
      <Cantidades b={b} clase="g3" campos={[['grupos_1', '1.º'], ['grupos_2', '2.º'], ['grupos_3', '3.º'], ...(altos ? ALTOS : [])]} />
      <h2 className="h3 sub">Niñas, niños y adolescentes</h2>
      <Cantidades b={b} clase="g2" campos={[['ninas', 'Niñas'], ['ninos', 'Niños']]} />
      <h2 className="h3 sub">Docentes presentes</h2>
      <Cantidades b={b} clase="g2" campos={conPrefijo('docentes')} />
      <h2 className="h3 sub">Madres y padres de familia</h2>
      <p><label className="chk"><input type="checkbox" checked={b.hayFamilia} onChange={(e) => cambiar({ hayFamilia: e.target.checked })} /> Asistirán madres y padres de familia a la actividad</label></p>
      {b.hayFamilia && <Cantidades b={b} clase="g2" campos={conPrefijo('familia')} />}
      <div className="box info">
        <span className="big">{total}</span> niñas, niños y adolescentes · {docentes} docentes{familia > 0 && ` · ${familia} madres y padres`}
        {b.personal && total > 100
          ? <p>Si registras una exhibición (marcha exploratoria, exhibición de agrupamientos o visita al plantel) no aplica el límite de 100. Si registras un taller, se dividirá en {cuantasSesiones(total)} sesiones.</p>
          : n > 1
          ? <p><b>Son más de 100.</b> Se necesitan {n} sesiones en fechas distintas: {repartir(total, n).join(', ')} por sesión. Las elegirás en el paso 3.</p>
          : <p>Cabe en una sola sesión (máximo 100 por sesión).</p>}
      </div>
    </>
  )
}
