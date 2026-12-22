# Etapa 3. React y conexión a Supabase, por bloques

Anterior: [Etapa 2](ETAPA_2_BASE_DE_DATOS.md) · [Volver al plan](../PLAN_DE_DESARROLLO.md) · Siguiente: [Etapa 5](ETAPA_5_PRUEBAS.md)

**Objetivo:** que cada sección pase a React y guarde la información real al mismo tiempo. Incluye lo que antes era la etapa 4. La forma de hacerlo está en [Arquitectura](../ARQUITECTURA.md).

## Bloques

- [x] **0. Base:** React, TypeScript, carpetas, comprobaciones automáticas, acceso, contraseña y administradores
- [x] **1. Fechas y horarios:** calendario compartido, días y motivos, horarios y calendario SEP
- [x] **2. Parte pública:** talleres, horarios y fechas reales en la página, formulario, folio y `enviar_solicitud` con protección anti-robots. Las solicitudes siguen cerradas; lo que falta está en "Abrir las solicitudes en línea"
- [x] **3. Agenda:** panel del día con el botón "Registrar actividad este día" (también en Fechas), notas, reagendar, cancelar, registro del personal, solicitudes y lista de espera
- [x] **4. Información:** estadísticas con descarga a Excel e imagen, carga y consulta del historial, y "Descargar todo" con las estadísticas
- [x] **5. Cierre:** edición de talleres con textos, imagen y duración; aviso, menú y permisos en React con `HashRouter`. Se borraron `src/prototipo`, el selector de rol y los datos de ejemplo

Las descripciones de los talleres guardadas en la base de datos todavía son de ejemplo. La responsable las sustituye en **Talleres** con las cartas descriptivas oficiales.

## Necesita de la responsable

- [x] Un segundo proyecto de Supabase para pruebas, `agenda-prevencion-pruebas` (22/12/2026). Cada migración se aplica primero ahí y después en el real
- [x] Proyecto de pruebas listo: registro público cerrado, dos funciones publicadas y cuenta de prueba
- [ ] Una cuenta de Cloudflare para la protección anti-robots, antes de abrir las solicitudes
- [ ] Cartas descriptivas, imágenes y duración oficial de los talleres

## Abrir las solicitudes en línea

La página ya tiene el formulario, pero la base de datos rechaza los envíos mientras `recibir_solicitudes` esté apagado. Para abrirlas:

- [x] Publicar en Supabase la migración `20261223000001` y la función `enviar_solicitud` (21/12/2026)
- [ ] En Cloudflare Turnstile, crear un widget para `prevenciongdl.github.io`
- [ ] Guardar la clave del sitio (pública) en GitHub, en **Settings › Secrets and variables › Actions › Variables**, como `VITE_TURNSTILE_SITE_KEY`, y volver a publicar la página
- [ ] Guardar la clave secreta en Supabase, en **Edge Functions › Secrets**, como `TURNSTILE_SECRET_KEY`. No se comparte por chat ni se escribe en el código
- [x] Terminar el bloque 3, para que el personal vea y atienda las solicitudes
- [x] Completar los datos del aviso de privacidad (22/12/2026). Falta su aprobación, en la [etapa 6](ETAPA_6_LANZAMIENTO.md)
- [ ] Encender el interruptor en Supabase: `update public.configuracion set recibir_solicitudes = true;`. Con esto desaparecen solas la franja "Sitio en desarrollo" y la nota "Descripciones de ejemplo"

## Terminada cuando

Una solicitud enviada desde un celular aparece en la agenda del personal, no queda ningún dato de ejemplo en el código y todas las secciones conservan los textos, colores, reglas y flujos aprobados en `mocks/`.
