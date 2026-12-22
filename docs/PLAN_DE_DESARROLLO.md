# Plan de desarrollo: Agenda de talleres de prevención

Unidad de Prevención Estudiantil · Dirección de Vinculación Ciudadana, Prevención Social y Atención a Víctimas · Policía de Guadalajara

Última actualización: 21/12/2026

## Objetivo

Sitio web donde los docentes de preescolares, primarias y CDC del municipio de Guadalajara soliciten un taller de prevención y elijan la fecha y hora de la visita. El personal de la unidad administra la agenda, registra actividades, consulta estadísticas y descarga toda la información en Excel.

## Etapas

| Etapa | Estado |
|---|---|
| Prototipo navegable, revisado y corregido en tres rondas | Terminada |
| [1. Repositorio y publicación](etapas/ETAPA_1_PUBLICACION.md) | En curso: publicado, falta verificar en Android y iOS |
| [2. Base de datos en Supabase](etapas/ETAPA_2_BASE_DE_DATOS.md) | En curso: creada en Supabase; acceso del personal listo; falta la carga de información |
| [3. React y conexión a Supabase, por bloques](etapas/ETAPA_3_CONEXION.md) | En curso: listos el acceso, los administradores, las fechas, la parte pública, la agenda, las estadísticas y el historial (solicitudes en línea todavía cerradas) |
| 4. Migración a React | Unida a la etapa 3 |
| [5. Pruebas](etapas/ETAPA_5_PRUEBAS.md) | Pendiente |
| [6. Lanzamiento y operación](etapas/ETAPA_6_LANZAMIENTO.md) | Pendiente |

Cada etapa tiene sus tareas, la información que necesita y cuándo se considera terminada.

## Documentos de consulta

- [Reglas del sistema](REGLAS_DEL_SISTEMA.md): roles, registro, calendario, estadísticas y archivos
- [Base de datos](BASE_DE_DATOS.md): tablas, permisos, funciones, decisiones y pruebas
- [Arquitectura](ARQUITECTURA.md): capas, carpetas y buenas prácticas

## Tecnología

| Pieza | Herramienta | Lenguaje |
|---|---|---|
| Código fuente | GitHub: `prevenciongdl/agenda-prevencion` | — |
| Página web | Vite y React, con TanStack Query. El prototipo se reemplaza por bloques | TypeScript, HTML y CSS |
| Publicación | GitHub Pages, con publicación automática mediante GitHub Actions | YAML (configuración) |
| Base de datos | Supabase (PostgreSQL) | SQL |
| Inicio de sesión del personal | Supabase Auth (correo y contraseña) | — |
| Reglas que no se pueden saltar | Funciones de base de datos en Supabase | SQL (o TypeScript si se requieren Edge Functions) |
| Excel | SheetJS, en el navegador | JavaScript |

Notas:

- **Repositorio público.** GitHub Pages gratuito solo publica repositorios públicos. El código queda visible, pero los datos viven en Supabase, protegidos por permisos (RLS).
- **Navegación con `#`.** GitHub Pages no redirige rutas, así que se usan direcciones con `#` (`#agenda`, `#registro`). En React se usa `HashRouter`.
- **Ruta base.** El sitio vivirá en `https://prevenciongdl.github.io/agenda-prevencion/`; Vite debe configurarse con `base: '/agenda-prevencion/'`.
- **Claves de Supabase.** La clave pública puede ir en la página. Supabase retira la clave `anon` a inicios de 2027, así que se usará su reemplazo, la clave publicable (`sb_publishable_...`). La clave secreta (`sb_secret_...`, antes `service_role`) **nunca** se sube al repositorio ni se comparte.

## Decisiones registradas

| Fecha | Decisión |
|---|---|
| 21/12/2026 | Gris = fines de semana, festivos y días no disponibles; amarillo = día apartado |
| 21/12/2026 | Una escuela por día; un solo servicio por día |
| 21/12/2026 | Docentes sin cuenta: llenan el formulario y reciben folio |
| 21/12/2026 | Horarios cada 30 minutos; visita de 60 minutos |
| 21/12/2026 | Regla de dos años por taller, no por visita en general; el personal puede omitirla |
| 21/12/2026 | Exhibiciones: todo el plantel (primaria de 1.º a 6.º) y sin límite de 100 |
| 21/12/2026 | Reagendada se pinta en la nueva fecha; cancelada libera el día |
| 21/12/2026 | Estadísticas: cada visita cuenta por separado |
| 21/12/2026 | Nivel CDC, con CCT y número de CDC |
| 21/12/2026 | Solicitudes falsas: verificación anti-robots y máximo 2 solicitudes pendientes por CCT |
| 21/12/2026 | Una visita que no se dio se puede cancelar después de la fecha |
| 21/12/2026 | Los dos años se cuentan hasta el día de la visita |
| 21/12/2026 | Lista de espera: el personal agenda, con el mismo folio, o quita la solicitud |
| 21/12/2026 | Anticipación mínima: 5 días hábiles para docentes; sin mínimo para el personal |
| 21/12/2026 | Cada taller tiene su propia duración |
| 21/12/2026 | Tecnología: Supabase, GitHub Pages y migración gradual de JavaScript a React |
| 21/12/2026 | Cada bloque pasa a React y se conecta a Supabase al mismo tiempo |
| 21/12/2026 | TypeScript en el código nuevo y TanStack Query para los datos |
| 21/12/2026 | Cada PR se comprueba automáticamente antes de integrarlo |
| 21/12/2026 | Un segundo proyecto de Supabase para pruebas |
