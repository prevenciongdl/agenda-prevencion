// Estados de un día en el calendario. Cada uno tiene su color en estilos.css (.s-activa, .s-inactiva…).
export const ESTADOS = {
  activa: 'Activa', inactiva: 'Inactiva', por_atender: 'Por atender', atendida: 'Atendida',
  reagendada: 'Reagendada', cancelada: 'Cancelada', exhibicion: 'Exhibición',
}
export type Estado = keyof typeof ESTADOS
export const esEstado = (texto: string | null): texto is Estado => texto !== null && Object.hasOwn(ESTADOS, texto)
