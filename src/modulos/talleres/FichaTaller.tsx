import { useState, type ChangeEvent, type FormEvent } from 'react'
import { avisar } from '../../compartido/avisar'
import type { TallerDelPersonal } from '../../compartido/catalogo'
import { soloDigitos } from '../../compartido/componentes/CampoTexto'
import { Errores } from '../../compartido/componentes/Errores'
import { Ilustracion } from '../../compartido/componentes/Ilustracion'
import { nombreCompleto } from '../../compartido/publico'
import { useCambiarEstado, useCambiarImagen, useGuardarTextos } from './datos'
import { cambiosDe, EXTENSIONES, revisarImagen, revisarTextos, textosDe, type Textos } from './reglas'

export function FichaTaller({ taller: t, editable }: { taller: TallerDelPersonal; editable: boolean }) {
  const textos = useGuardarTextos(), imagen = useCambiarImagen(), estado = useCambiarEstado()
  // Solo lo que se está editando; lo demás se ve como está guardado
  const [editado, setEditado] = useState<Partial<Textos>>({})
  const [errores, setErrores] = useState<string[]>([])
  const x = { ...textosDe(t), ...editado }
  const ocupado = textos.isPending || imagen.isPending || estado.isPending
  // Los textos de los talleres conservan minúsculas y acentos: así se muestran a las escuelas
  const campo = (c: keyof Textos) => ({ value: x[c], onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setEditado({ ...editado, [c]: c === 'duracion' ? soloDigitos(e.target.value) : e.target.value }) })

  async function guardar(e: FormEvent) {
    e.preventDefault()
    if (ocupado) return
    const revision = revisarTextos(x, t.soloPersonal), cambios = cambiosDe(t, x)
    setErrores(revision)
    if (revision.length) return
    if (!Object.keys(cambios).length) { setEditado({}); return avisar('No hay cambios por guardar') }
    const r = await textos.mutateAsync({ id: t.id, cambios })
    if (!r.ok) return setErrores(r.errores)
    setEditado({})
    avisar('Taller actualizado')
  }

  async function cambiarImagen(archivo: File | null) {
    const revision = archivo ? revisarImagen(archivo) : []
    setErrores(revision)
    if (revision.length) return
    const r = await imagen.mutateAsync({ id: t.id, anterior: t.archivo, archivo })
    if (!r.ok) return setErrores(r.errores)
    avisar(archivo ? 'Imagen actualizada' : 'Imagen quitada')
  }

  async function cambiarEstado() {
    const r = await estado.mutateAsync({ id: t.id, activo: !t.activo })
    if (!r.ok) return setErrores(r.errores)
    setErrores([])
    avisar(`${t.corto}: ${t.activo ? 'deshabilitado' : 'habilitado'}`)
  }

  const botonEstado = <button className="btn sm" type="button" disabled={ocupado} aria-label={`${t.activo ? 'Deshabilitar' : 'Habilitar'} ${t.corto}`} onClick={cambiarEstado}>{t.activo ? 'Deshabilitar' : 'Habilitar'}</button>
  return (
    <section className={t.activo ? 'box ced' : 'box ced offd'} aria-label={nombreCompleto(t)}>
      <div>
        <Ilustracion className="pic" id={t.id} imagen={t.imagen} texto={t.corto} />
        {editable && (
          <label style={{ marginTop: 10 }}>{imagen.isPending ? 'Guardando imagen…' : 'Cambiar imagen'}
            <input type="file" accept={Object.keys(EXTENSIONES).join()} disabled={ocupado}
              onChange={(e) => { const archivo = e.target.files?.[0]; e.target.value = ''; if (archivo) void cambiarImagen(archivo) }} />
          </label>
        )}
        {editable && t.archivo && <button className="btn sm" type="button" style={{ marginTop: 10 }} disabled={ocupado} aria-label={`Quitar imagen de ${t.corto}`} onClick={() => { if (confirm(`¿Quitar la imagen de ${t.corto}? Para volver a usarla tendrás que subirla de nuevo.`)) void cambiarImagen(null) }}>Quitar imagen</button>}
      </div>
      <div>
        <p style={{ marginTop: 0 }}>
          <span className={`pill ${t.activo ? 's-atendida' : 's-inactiva'}`}>{t.activo ? 'Habilitado' : 'Deshabilitado'}</span>
          {t.soloPersonal && <>{' '}<span className="pill s-exhibicion">Solo personal</span></>}
        </p>
        {editable ? (
          <form onSubmit={guardar} noValidate>
            <div className="g2">
              <label className="w">Nombre<input maxLength={200} {...campo('nombre')} /></label>
              <label>Nombre corto<input maxLength={60} {...campo('corto')} /></label>
              <label>{t.soloPersonal ? 'Duración en minutos (vacía: sin hora de término)' : 'Duración en minutos'}<input inputMode="numeric" maxLength={3} {...campo('duracion')} /></label>
              <label className="w">Carta descriptiva (finalidad)<textarea rows={5} maxLength={5000} {...campo('descripcion')} /></label>
            </div>
            <Errores lista={errores} />
            <div className="acciones">
              <button className="btn pri sm" type="submit" disabled={ocupado}>{textos.isPending ? 'Guardando…' : 'Guardar cambios'}</button>
              {botonEstado}
            </div>
          </form>
        ) : (
          <>
            <h2 className="h3">{nombreCompleto(t)}</h2>
            <p>{t.descripcion}</p>
            <p><b>Duración:</b> {t.duracion ? `${t.duracion} minutos` : 'Tiempo indefinido'}</p>
            <Errores lista={errores} />
            <div className="acciones">{botonEstado}</div>
          </>
        )}
      </div>
    </section>
  )
}
