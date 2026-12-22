import { estadoDelDia, motivoDelDia, type CalendarioEscolar, type Horario } from '../../compartido/calendario'
import { ESTADOS } from '../../compartido/estados'
import { fechaCorta, nombreDelDia, sumarDias } from '../../compartido/fechas'
import type { Celdas, Fila } from '../../compartido/excel'
import { normalizar } from '../../compartido/texto'

export const HORARIO_NO_VALIDO = 'Revisa los horarios: en múltiplos de 30 minutos y cada primer inicio antes del último.'
export function horarioValido(h: Horario) {
  const cada30 = Object.values(h).every((x) => /^([01]\d|2[0-3]):(00|30)$/.test(x))
  return cada30 && h.matutinoInicio <= h.matutinoUltimo && h.vespertinoInicio <= h.vespertinoUltimo
}

// ===== Calendario SEP en Excel =====
export type FilaSep = { fecha: string; desde: string; hasta: string; motivo: string }

// Acepta fechas de Excel (número de días), DD/MM/AAAA y AAAA-MM-DD. Lo que no se entiende se deja igual y la base de datos lo rechaza.
export function leerFecha(valor: unknown) {
  if (typeof valor === 'number') return new Date(Date.UTC(1899, 11, 30 + Math.floor(valor))).toISOString().slice(0, 10)
  const texto = String(valor ?? '').trim()
  const m = texto.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/)
  return m ? `${m[3]}-${m[2]?.padStart(2, '0')}-${m[1]?.padStart(2, '0')}` : texto
}

export function filasSep(filas: Fila[]): FilaSep[] | null {
  const campo = (celdas: Celdas, nombre: string) => celdas[Object.keys(celdas).find((k) => normalizar(k).replace(/\s+/g, '') === nombre) ?? '']
  const lista = filas.map(({ celdas }) => ({
    fecha: leerFecha(campo(celdas, 'FECHA')), desde: leerFecha(campo(celdas, 'DESDE')), hasta: leerFecha(campo(celdas, 'HASTA')),
    motivo: String(campo(celdas, 'MOTIVO') ?? ''),
  }))
  return lista.some((f) => f.fecha || f.desde) ? lista : null
}

export const cuantosDias = (n: number) => `${n} ${n === 1 ? 'día' : 'días'}`

// ===== Hojas para "Descargar todo en Excel" =====
export function filasDeFechas(c: CalendarioEscolar): Celdas[] {
  const filas: Celdas[] = []
  for (let f = c.desde; f <= c.hasta; f = sumarDias(f, 1)) {
    const v = c.visitas[f], d = c.dias[f]
    filas.push({
      FECHA: fechaCorta(f), DIA: normalizar(nombreDelDia(f)), ESTADO: ESTADOS[estadoDelDia(c, f)].toUpperCase(),
      'MOTIVO INACTIVA': motivoDelDia(c, f), 'EDITADO POR': d?.editadoPor ?? '', 'ULTIMA EDICION': d?.editadoPor ? d.editadoEn : '',
      FOLIO: v?.folio ?? '', HORA: v?.hora_inicio ?? '', ESCUELA: v?.escuela ?? '',
    })
  }
  return filas
}
export const filasDeHorario = ({ horario: h }: CalendarioEscolar): Celdas[] => [
  { TURNO: 'MATUTINO', DIAS: 'MARTES A JUEVES', 'PRIMER INICIO': h.matutinoInicio, 'ULTIMO INICIO': h.matutinoUltimo },
  { TURNO: 'VESPERTINO', DIAS: 'LUNES Y VIERNES', 'PRIMER INICIO': h.vespertinoInicio, 'ULTIMO INICIO': h.vespertinoUltimo },
]
