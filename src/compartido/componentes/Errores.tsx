// Siempre está en la página, aunque vacío, para que los lectores de pantalla anuncien los errores nuevos.
export function Errores({ lista }: { lista: string[] }) {
  return <div className="err" role="alert">{lista.map((e) => <div key={e}>{e}</div>)}</div>
}
