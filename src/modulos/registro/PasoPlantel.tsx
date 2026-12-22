import { CampoTexto, soloDigitos } from '../../compartido/componentes/CampoTexto'
import type { Turno } from '../../compartido/publico'
import { cambiar } from './borrador'
import { pideNumero, TIPOS, type Borrador } from './reglas'

const poner = (datos: Partial<Borrador>) => cambiar({ tipo: 'cambiar', datos })
const opciones = (lista: string[]) => lista.map((x) => <option key={x} value={x}>{x === 'OFICIAL' ? 'OFICIAL (NO COLEGIO)' : x}</option>)
const MUNICIPIOS = ['GUADALAJARA', 'ZAPOPAN', 'SAN PEDRO TLAQUEPAQUE', 'TONALA', 'TLAJOMULCO DE ZUÑIGA', 'EL SALTO', 'OTRO']

export function PasoPlantel({ b }: { b: Borrador }) {
  const cdc = b.nivel === 'CDC'
  return (
    <>
      <div className="g2">
        <CampoTexto etiqueta="CCT" maxLength={10} placeholder="14EPR0000X" autoComplete="off" valor={b.cct} alCambiar={(cct) => poner({ cct: cct.replace(/\s/g, '') })} />
        <label>Nivel educativo<select value={b.nivel} onChange={(e) => poner({ nivel: e.target.value })}><option value="">Selecciona</option>{opciones(['PREESCOLAR', 'PRIMARIA', 'CDC'])}</select></label>
        {!cdc && <label>Tipo de escuela<select value={b.tipo_escuela} onChange={(e) => poner({ tipo_escuela: e.target.value })}><option value="">{b.nivel ? 'Selecciona' : 'Primero elige el nivel'}</option>{opciones(TIPOS[b.nivel] ?? [])}</select></label>}
        {pideNumero(b) && <CampoTexto etiqueta={cdc ? 'Número de CDC' : 'Número de escuela urbana'} inputMode="numeric" maxLength={4} convertir={soloDigitos} valor={b.numero_escuela} alCambiar={(numero_escuela) => poner({ numero_escuela })} />}
        <CampoTexto etiqueta="Nombre de la escuela" ancho maxLength={200} valor={b.escuela} alCambiar={(escuela) => poner({ escuela })} />
        <label>Turno<select value={b.turno} onChange={(e) => poner({ turno: e.target.value as Turno | '' })}><option value="">Selecciona</option>{opciones(['MATUTINO', 'VESPERTINO'])}</select></label>
      </div>
      {b.tipo_escuela === 'COLEGIO' && <p className="hint">Los colegios registran cada nivel por separado: haz una solicitud para preescolar y otra para primaria.</p>}
      <h2 className="h3 sub">Dirección exacta del plantel</h2>
      <div className="g2">
        <CampoTexto etiqueta="Calle y número" maxLength={200} valor={b.calle_numero} alCambiar={(calle_numero) => poner({ calle_numero })} />
        <CampoTexto etiqueta="Cruces" maxLength={200} placeholder="ENTRE ... Y ..." valor={b.cruces} alCambiar={(cruces) => poner({ cruces })} />
        <CampoTexto etiqueta="Colonia" maxLength={200} valor={b.colonia} alCambiar={(colonia) => poner({ colonia })} />
        <label>Municipio<select value={b.municipio} onChange={(e) => poner({ municipio: e.target.value })}><option value="">Selecciona</option>{opciones(MUNICIPIOS)}</select></label>
      </div>
      <h2 className="h3 sub">Dirección escolar</h2>
      <div className="g2">
        <CampoTexto etiqueta="Nombre del director o directora" maxLength={200} valor={b.director} alCambiar={(director) => poner({ director })} />
        <CampoTexto etiqueta="Teléfono a 10 dígitos" type="tel" inputMode="numeric" maxLength={10} placeholder="3300000000" convertir={soloDigitos} valor={b.telefono} alCambiar={(telefono) => poner({ telefono })} />
      </div>
      <p><label className="chk"><input type="checkbox" checked={b.whatsapp} onChange={(e) => poner({ whatsapp: e.target.checked })} /> Confirmo que este número tiene WhatsApp</label></p>
    </>
  )
}
