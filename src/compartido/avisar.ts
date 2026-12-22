let reloj: ReturnType<typeof setTimeout> | undefined

// Mensaje breve en la parte baja de la pantalla. #toast está en index.html y los lectores de pantalla lo anuncian.
export function avisar(texto: string) {
  const caja = document.getElementById('toast')
  if (!caja) return
  caja.textContent = texto
  clearTimeout(reloj)
  reloj = setTimeout(() => { caja.textContent = '' }, 3800)
}
