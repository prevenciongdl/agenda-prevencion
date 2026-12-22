// Crea cuentas de administradores y restablece contraseñas. Solo para el super administrador.
// La clave secreta vive en Supabase y nunca llega a la página.
import { withSupabase } from 'npm:@supabase/server@1'
import { administrar } from './logica.ts'

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    const datos = await req.json().catch(() => null)
    return Response.json(await administrar(datos, ctx.supabase, ctx.supabaseAdmin))
  }),
}
