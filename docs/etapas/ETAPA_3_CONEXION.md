# Etapa 3. React y conexión a Supabase, por bloques

Anterior: [Etapa 2](ETAPA_2_BASE_DE_DATOS.md) · [Volver al plan](../PLAN_DE_DESARROLLO.md) · Siguiente: [Etapa 5](ETAPA_5_PRUEBAS.md)

**Objetivo:** que cada sección pase a React y guarde la información real al mismo tiempo. Incluye lo que antes era la etapa 4. La forma de hacerlo está en [Arquitectura](../ARQUITECTURA.md).

## Bloques

- [x] **0. Base:** React, TypeScript, carpetas, comprobaciones automáticas, acceso, contraseña y administradores
- [x] **1. Fechas y horarios:** calendario compartido, días y motivos, horarios y calendario SEP
- [ ] **2. Parte pública:** talleres, horarios y fechas reales en la página, formulario, folio y `enviar_solicitud` con protección anti-robots
- [ ] **3. Agenda:** panel del día con el botón "Registrar actividad este día" (también en Fechas), notas, reagendar, cancelar, registro del personal, solicitudes y lista de espera
- [ ] **4. Información:** estadísticas, historial y descargas a Excel e imagen
- [ ] **5. Cierre:** edición de talleres (incluye la duración de cada uno), aviso, `HashRouter`, y borrar `src/prototipo`, el selector de rol, la fecha simulada y los datos de ejemplo

## Necesita de la responsable

- [ ] Un segundo proyecto de Supabase para pruebas, antes de guardar la primera escuela real
- [ ] Una cuenta de Cloudflare para la protección anti-robots, antes del bloque 2

## Terminada cuando

Una solicitud enviada desde un celular aparece en la agenda del personal, no queda ningún dato de ejemplo en el código y todas las secciones conservan los textos, colores, reglas y flujos aprobados en `mocks/`.
