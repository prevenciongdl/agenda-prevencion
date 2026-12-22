// Recibe las solicitudes del formulario público. Primero comprueba que no sea un robot y después las guarda.
// TURNSTILE_SECRET_KEY se configura en Supabase (Edge Functions › Secrets) y nunca llega a la página.
import { withSupabase } from 'npm:@supabase/server@1'
import { enviar } from './logica.ts'

export default {
  fetch: withSupabase({ auth: 'publishable' }, async (req, ctx) => {
    const texto = await req.text()
    return Response.json(await enviar(texto, {
      secreto: Deno.env.get('TURNSTILE_SECRET_KEY') ?? '',
      ip: req.headers.get('x-forwarded-for')?.split(',')[0].trim(),
      crear: (p_datos, p_sesiones) => ctx.supabaseAdmin.rpc('crear_solicitud', { p_datos, p_sesiones }),
    }))
  }),
}
