// '2027-03-01' → '01/03/2027'
export const fechaCorta = (fecha: string) => (fecha ? fecha.split('-').reverse().join('/') : '')

// Día en Guadalajara de un momento guardado por la base de datos, como 'AAAA-MM-DD'
export const diaLocal = (momento: string) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date(momento))
