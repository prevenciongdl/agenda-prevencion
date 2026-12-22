// Lee el calendario escolar que la SEP publica en PDF.
// El PDF puede ser solo una imagen, así que no se lee texto: se ubican los 12 meses
// por la franja dorada de los días de la semana y se reconoce el color de cada día.

const pad = n => String(n).padStart(2, '0')
const clave = (a, m, d) => `${a}-${pad(m + 1)}-${pad(d)}`
const diaSemana = (a, m, d) => new Date(a, m, d).getDay()
const diasDelMes = (a, m) => new Date(a, m + 1, 0).getDate()

// Días sin alumnos. Lo demás (preinscripciones, evaluación, etc.) son días con clases.
export const TIPOS = {
  suspension: 'SUSPENSION DE LABORES DOCENTES',
  receso: 'RECESO DE CLASES',
  vacaciones: 'VACACIONES',
  cte_intensivo: 'CONSEJO TECNICO ESCOLAR, FASE INTENSIVA',
  cte: 'CONSEJO TECNICO ESCOLAR',
  calificaciones: 'REGISTRO DE CALIFICACIONES',
}

function color(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), c = max - min
  if (max < 70 && c < 30) return 'negro'
  if (min > 225) return 'blanco'
  if (c < 22) return max > 115 && max < 195 ? 'gris' : 'otro'
  let h = max === r ? ((g - b) / c) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4
  h = (h * 60 + 360) % 360
  const s = c / max
  if (h >= 28 && h <= 52 && s > 0.4 && max > 140) return 'dorado'
  if (h >= 135 && h <= 180 && s > 0.4 && max < 170) return 'verde'
  if (h >= 185 && h <= 225 && s > 0.6) return 'azul'
  if (h >= 320 || h <= 5) return max < 150 ? (s > 0.5 ? 'guinda' : 'otro') : s > 0.25 ? 'rosa' : 'otro'
  return 'otro'
}

// Franjas doradas: una por mes, en orden de lectura
function franjas({ data, width, height }) {
  const abiertas = [], todas = []
  const dorado = (x, y) => { const i = (y * width + x) * 4; return color(data[i], data[i + 1], data[i + 2]) === 'dorado' }
  for (let y = 0; y < height; y++) {
    let x = 0
    while (x < width) {
      if (!dorado(x, y)) { x++; continue }
      const x0 = x; let fin = x, hueco = 0
      // Las letras de los días cortan la franja: se toleran huecos pequeños
      for (; x < width && hueco < width * 0.012; x++) if (dorado(x, y)) { fin = x; hueco = 0 } else hueco++
      if (fin - x0 < width * 0.12) continue
      const f = abiertas.find(b => b.y1 >= y - 3 && Math.abs(b.x0 - x0) < width * 0.01 && Math.abs(b.x1 - fin) < width * 0.01)
      if (f) f.y1 = y; else { const n = { x0, x1: fin, y0: y, y1: y }; abiertas.push(n); todas.push(n) }
    }
  }
  const l = todas.filter(b => b.y1 - b.y0 > (b.x1 - b.x0) * 0.05).sort((a, b) => a.y0 - b.y0)
  const filas = []
  for (const b of l) { const f = filas.at(-1); if (f && b.y0 - f[0].y0 < (b.x1 - b.x0) * 0.2) f.push(b); else filas.push([b]) }
  return filas.flatMap(f => f.sort((a, b) => a.x0 - b.x0))
}

// Proporción de cada color dentro de una casilla
function casilla({ data, width, height }, f, fila, col) {
  const paso = (f.x1 - f.x0) / 7, alto = (f.x1 - f.x0) * 0.1105
  const cx = f.x0 + paso * (col + 0.5), cy = f.y1 + alto * (fila + 0.5)
  const n = {}; let t = 0, centro = 0, tinta = 0
  const mira = (x, y) => { const i = (Math.round(y) * width + Math.round(x)) * 4; return x < 0 || y < 0 || x >= width || y >= height ? 'blanco' : color(data[i], data[i + 1], data[i + 2]) }
  for (let y = -0.4; y <= 0.4; y += 0.04) for (let x = -0.4; x <= 0.4; x += 0.04) { const c = mira(cx + x * paso, cy + y * alto); n[c] = (n[c] || 0) + 1; t++; if (Math.abs(y) < 0.3) { centro++; if (c !== 'blanco') tinta++ } }
  for (const c in n) n[c] /= t
  n.vacia = tinta / centro < 0.02 // sin los bordes, donde puede asomarse el mes de abajo
  // Lados de la casilla: la flecha de inicio o fin de clases es plana de un lado; el círculo no toca ninguno
  const lado = s => { let k = 0; for (const y of [-0.3, 0.3]) if (mira(cx + s * 0.36 * paso, cy + y * alto) === 'negro') k++; return k }
  n.plano = lado(-1) === 2 || lado(1) === 2
  return n
}

const FONDO = { verde: 'receso', guinda: 'cte_intensivo', rosa: 'cte', gris: 'vacaciones', azul: 'calificaciones' }

function clasificar(n) {
  if ((n.negro || 0) > 0.35) return n.plano ? 'clases' : 'suspension'
  const [c, v] = Object.entries(n).filter(([k]) => FONDO[k] || k === 'otro').sort((a, b) => b[1] - a[1])[0] || ['', 0]
  if (v < 0.4) return 'clases'
  return FONDO[c] || 'dudoso'
}

const falla = error => ({ ok: false, error })

// imagen: {data, width, height} en RGBA. anioInicial: año de agosto según el nombre del archivo, si lo trae.
export function leerImagen(imagen, anioInicial, hoy = new Date()) {
  const fs = franjas(imagen)
  if (fs.length !== 12) return falla('No se reconoció el diseño del calendario de la SEP en este archivo.')
  const celdas = fs.map(f => Array.from({ length: 6 }, (_, r) => Array.from({ length: 7 }, (_, c) => casilla(imagen, f, r, c))))

  // El acomodo de los días comprueba el ciclo escolar: cada año empiezan en otro día de la semana
  const coincide = anio => {
    let mal = 0
    celdas.forEach((filas, i) => {
      const m = (7 + i) % 12, a = anio + (i > 4 ? 1 : 0), ini = diaSemana(a, m, 1), fin = ini + diasDelMes(a, m)
      filas.forEach((f, r) => r * 7 < fin && f.forEach((n, c) => { const p = r * 7 + c; if (n.vacia === (p >= ini && p < fin)) mal++ }))
    })
    return mal
  }
  const cerca = [0, -1, 1, 2].map(d => hoy.getFullYear() + d)
  const [anio, mal] = [...new Set([anioInicial, ...cerca])].filter(Boolean).map(a => [a, coincide(a)]).sort((a, b) => a[1] - b[1])[0]
  if (mal > 4) return falla('No se pudo reconocer a qué ciclo escolar corresponde el archivo.')

  const dias = [], dudosos = []
  let clases = 0
  celdas.forEach((filas, i) => {
    const m = (7 + i) % 12, a = anio + (i > 4 ? 1 : 0), ini = diaSemana(a, m, 1)
    for (let d = 1; d <= diasDelMes(a, m); d++) {
      const p = ini + d - 1, sem = p % 7
      if (sem === 0 || sem === 6) continue // el fin de semana ya es inactivo
      const tipo = clasificar(filas[Math.floor(p / 7)][sem])
      if (tipo === 'clases') clases++
      else if (tipo === 'dudoso') dudosos.push(clave(a, m, d))
      else dias.push({ fecha: clave(a, m, d), tipo })
    }
  })
  return { ok: true, ciclo: `${anio}-${anio + 1}`, desde: clave(anio, 7, 1), hasta: clave(anio + 1, 6, 31), clases, dias, dudosos }
}

// Nombre de los días de suspensión que caen siempre en la misma fecha
function festivo(k) {
  const [a, m, d] = k.split('-').map(Number), lunes = new Date(a, m - 1, d).getDay() === 1
  return { '1-1': 'AÑO NUEVO', '5-1': 'DIA DEL TRABAJO', '5-5': 'BATALLA DE PUEBLA', '9-16': 'INDEPENDENCIA', '11-2': 'DIA DE MUERTOS', '12-25': 'NAVIDAD' }[`${m}-${d}`]
    || (lunes && m === 2 && d <= 7 && 'DIA DE LA CONSTITUCION') || (lunes && m === 3 && d > 14 && d <= 21 && 'NATALICIO DE BENITO JUAREZ')
    || (lunes && m === 11 && d > 14 && d <= 21 && 'REVOLUCION MEXICANA') || ''
}

// Junta días seguidos del mismo tipo (saltando el fin de semana) en periodos {desde, hasta, dias, motivo}
export function periodos(dias) {
  const r = []
  for (const { fecha, tipo } of dias) {
    const n = tipo === 'suspension' ? festivo(fecha) : ''
    const motivo = n ? `SUSPENSION DE LABORES: ${n}` : TIPOS[tipo], u = r.at(-1)
    const [a, m, d] = fecha.split('-').map(Number), ant = new Date(a, m - 1, d)
    do ant.setDate(ant.getDate() - 1); while (ant.getDay() % 6 === 0)
    if (u && u.motivo === motivo && u.hasta === clave(ant.getFullYear(), ant.getMonth(), ant.getDate())) { u.hasta = fecha; u.dias.push(fecha) }
    else r.push({ desde: fecha, hasta: fecha, dias: [fecha], motivo })
  }
  return r
}

export const cicloDelNombre = nombre => {
  const m = String(nombre).match(/(20\d\d)\D{0,3}(20\d\d|\d\d)(?!\d)/)
  return m && +m[2] % 100 === (+m[1] + 1) % 100 ? +m[1] : undefined
}

// Solo en el navegador. La herramienta para PDF se carga cuando hace falta.
export async function leerPdf(archivo) {
  let tarea
  try {
    const [pdfjs, { default: worker }] = await Promise.all([import('pdfjs-dist/legacy/build/pdf.mjs'), import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')])
    pdfjs.GlobalWorkerOptions.workerSrc = worker
    tarea = pdfjs.getDocument({ data: new Uint8Array(await archivo.arrayBuffer()), verbosity: 0 })
    const doc = await tarea.promise
    let r
    for (let i = 1; i <= Math.min(doc.numPages, 5); i++) {
      const pagina = await doc.getPage(i), v = pagina.getViewport({ scale: 1500 / pagina.getViewport({ scale: 1 }).width })
      const lienzo = document.createElement('canvas')
      lienzo.width = Math.round(v.width); lienzo.height = Math.round(v.height)
      await pagina.render({ canvas: lienzo, viewport: v, background: '#fff' }).promise
      r = leerImagen(lienzo.getContext('2d').getImageData(0, 0, lienzo.width, lienzo.height), cicloDelNombre(archivo.name))
      if (r.ok) return r
    }
    return r
  } catch { return falla('No se pudo abrir el PDF. Revisa que no esté dañado ni protegido con contraseña.') } finally { tarea?.destroy().catch(() => {}) }
}
