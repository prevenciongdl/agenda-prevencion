import { descargar } from '../../compartido/descargar'
import { conComas, type Grafica, type Indicador } from './reglas'

const ANCHO = 1400, MARGEN = 56
const TITULOS = '"Baloo 2",system-ui,sans-serif', TEXTO = '"Nunito Sans",system-ui,sans-serif'
const TINTA = '#141830', GRIS = '#555c75', AZUL = '#2346d8', LINEA = '#dde1ec'

type Lienzo = CanvasRenderingContext2D
function renglones(x: Lienzo, texto: string, ancho: number) {
  const lista: string[] = []
  let linea = ''
  for (const palabra of texto.split(' ')) {
    const junto = linea ? `${linea} ${palabra}` : palabra
    if (linea && x.measureText(junto).width > ancho) { lista.push(linea); linea = palabra } else linea = junto
  }
  return linea ? [...lista, linea] : lista
}
function escribir(x: Lienzo, texto: string, a: number, b: number, color: string, letra: string) {
  x.fillStyle = color
  x.font = letra
  x.fillText(texto, a, b)
}
function caja(x: Lienzo, a: number, b: number, ancho: number, alto: number, radios: number | number[]) {
  x.beginPath()
  x.roundRect(a, b, ancho, alto, radios)
}

function dibujarIndicador(x: Lienzo, k: Indicador, principal: boolean, a: number, b: number, ancho: number) {
  x.fillStyle = principal ? AZUL : '#f5f6fb'
  caja(x, a, b, ancho, 160, 16)
  x.fill()
  escribir(x, conComas(k.valor), a + 16, b + 16, principal ? '#fff' : TINTA, `800 44px ${TITULOS}`)
  x.font = `800 18px ${TEXTO}`
  renglones(x, k.titulo, ancho - 32).slice(0, 2).forEach((r, i) => x.fillText(r, a + 16, b + 70 + i * 22))
  x.font = `600 14px ${TEXTO}`
  x.fillStyle = principal ? '#dfe5ff' : GRIS
  renglones(x, k.nota, ancho - 32).slice(0, 2).forEach((r, i) => x.fillText(r, a + 16, b + 116 + i * 18))
}

const altoDe = (g: Grafica) => 124 + Math.max(1, Math.min(10, g.datos.length)) * 40
function dibujarGrafica(x: Lienzo, g: Grafica, a: number, b: number, ancho: number) {
  x.strokeStyle = LINEA
  x.lineWidth = 2
  caja(x, a, b, ancho, altoDe(g), 16)
  x.stroke()
  escribir(x, g.titulo, a + 20, b + 18, TINTA, `800 26px ${TITULOS}`)
  escribir(x, g.nota, a + 20, b + 54, GRIS, `600 16px ${TEXTO}`)
  const datos = g.datos.slice(0, 10), mayor = Math.max(1, ...datos.map((d) => d[1]))
  const anchoNombre = Math.min(260, ancho * 0.38), inicio = a + 32 + anchoNombre, largo = ancho - 122 - anchoNombre
  if (!datos.length) x.fillText('Sin datos en este periodo.', a + 20, b + 96)
  datos.forEach(([nombre, n], i) => {
    const y = b + 96 + i * 40, barra = Math.max(2, (n / mayor) * largo)
    x.font = `700 15px ${TEXTO}`
    const partes = renglones(x, nombre, anchoNombre)
    escribir(x, `${partes[0] ?? ''}${partes.length > 1 ? '…' : ''}`, a + 20, y + 3, TINTA, x.font)
    x.fillStyle = LINEA
    x.fillRect(inicio, y - 2, 1, 26)
    x.fillStyle = AZUL
    caja(x, inicio, y, barra, 22, [0, 4, 4, 0])
    x.fill()
    escribir(x, conComas(n), inicio + barra + 10, y + 3, TINTA, `800 16px ${TEXTO}`)
  })
}

export type Imagen = { titulo: string; nota: string; indicadores?: Indicador[]; graficas: Grafica[] }
export async function descargarImagen(archivo: string, { titulo, nota, indicadores = [], graficas }: Imagen) {
  // Sin esperar las letras del sitio, la imagen saldría con otras; pero no se espera para siempre
  await Promise.race([document.fonts.ready, new Promise((listo) => setTimeout(listo, 1200))])
  const lienzo = document.createElement('canvas'), x = lienzo.getContext('2d')
  if (!x) return false
  const dos = graficas.length > 1, ancho = dos ? (ANCHO - MARGEN * 2 - 32) / 2 : ANCHO - MARGEN * 2
  // Cada gráfica va en la columna más corta
  const arriba = MARGEN + 150 + (indicadores.length ? 190 : 0), altos: [number, number] = [arriba, arriba]
  const lugares = graficas.map((g) => {
    const c = dos && altos[1] < altos[0] ? 1 : 0, y = altos[c]
    altos[c] += altoDe(g) + 28
    return { g, a: MARGEN + c * (ancho + 32), y }
  })
  lienzo.width = ANCHO
  lienzo.height = Math.max(...altos) + 60
  x.textBaseline = 'top'
  x.fillStyle = '#fff'
  x.fillRect(0, 0, ANCHO, lienzo.height)
  x.fillStyle = AZUL
  x.fillRect(0, 0, ANCHO, 12)
  escribir(x, titulo, MARGEN, MARGEN, TINTA, `800 46px ${TITULOS}`)
  escribir(x, nota, MARGEN, MARGEN + 62, GRIS, `600 22px ${TEXTO}`)
  const anchoIndicador = (ANCHO - MARGEN * 2 - 5 * 16) / 6
  indicadores.forEach((k, i) => dibujarIndicador(x, k, i === 0, MARGEN + i * (anchoIndicador + 16), MARGEN + 120, anchoIndicador))
  for (const { g, a, y } of lugares) dibujarGrafica(x, g, a, y, ancho)
  const contenido = await new Promise<Blob | null>((listo) => lienzo.toBlob(listo, 'image/png'))
  if (contenido) descargar(archivo, contenido)
  return contenido !== null
}
