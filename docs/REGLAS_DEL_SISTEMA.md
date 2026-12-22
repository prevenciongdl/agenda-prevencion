# Reglas del sistema

[Volver al plan](PLAN_DE_DESARROLLO.md) · Cómo se aplican en la base de datos: [BASE_DE_DATOS.md](BASE_DE_DATOS.md)

## Roles

| Rol | Acceso | Puede |
|---|---|---|
| Usuario (docente) | Sin cuenta: formulario público y folio | Consultar el catálogo, solicitar un taller y ver solo las fechas disponibles |
| Administrador | Correo y contraseña (minúsculas y números) | Agenda completa, notas, cancelar y reagendar, registrar actividades, fechas y motivos, calendario SEP, habilitar y deshabilitar talleres, estadísticas, historial y Excel |
| Super administrador | Correo y contraseña | Todo lo anterior, más alta y baja de administradores y edición de textos e imágenes del catálogo |


## Registro de docentes

- Datos del plantel: CCT (10 caracteres, también para CDC), nivel (preescolar, primaria o CDC), tipo de escuela, número de escuela urbana o de CDC, nombre, turno, dirección (calle y número, cruces, colonia y municipio), director o directora y teléfono con WhatsApp.
  - Primaria: urbana, federal o colegio.
  - Preescolar: oficial o colegio.
  - CDC: no pide tipo de escuela, pide número de CDC.
  - Los colegios registran cada nivel por separado.
- Asistentes:
  - Grupos de 1.º a 3.º (de 4.º a 6.º solo los ve el personal).
  - Niñas, niños y adolescentes por sexo.
  - Docentes por sexo y rango de edad (18 a 59 y 60 a 100).
  - Madres y padres de familia, opcional, con los mismos rubros que docentes.
- Todo se guarda en mayúsculas y sin acentos; el sistema lo convierte mientras se escribe. La Ñ se conserva.
- Solo planteles del municipio de Guadalajara.
- Una escuela por día y un taller por visita.
- Turno matutino: martes a jueves, con inicio cada 30 minutos de 9:00 a 11:00 (la última visita termina a las 12:00).
- Turno vespertino: lunes y viernes, con inicio cada 30 minutos de 15:00 a 16:00 (la última visita termina a las 17:00).
- Cada visita dura 60 minutos. Cada taller tiene su propia duración y el super administrador puede cambiarla sin alterar las visitas ya agendadas.
- Máximo 100 niñas, niños y adolescentes por sesión. Si son más, el sistema pide una fecha por cada sesión.
- **Regla de dos años por taller:** si el plantel (mismo CCT) recibió el mismo taller hace menos de dos años, esa solicitud pasa a lista de espera con la fecha de la última visita y la fecha aproximada para agendarla. Los demás talleres sí se pueden agendar.
  - Los dos años se cuentan hasta el día de la visita, no hasta el día en que se pide.
- Los docentes piden la visita con al menos 5 días hábiles de anticipación.
- Cada plantel (CCT) puede tener hasta 2 solicitudes pendientes. El formulario lleva verificación anti-robots.
- Los docentes aceptan el aviso de privacidad y reciben un folio.
- Los docentes solo ven las fechas activas, sin colores ni información de otros días.

## Registros del personal ("Registrar actividad")

- Pueden elegir los talleres normales y, además, actividades solo para el personal: marcha exploratoria (20 min), exhibición de agrupamientos (60 min) y visita al plantel (sin hora de término).
- No requieren aviso de privacidad ni aplican la restricción de días por turno.
- Pueden omitir la regla de dos años y no tienen anticipación mínima.
- Desde la lista de espera pueden agendar una solicitud, que conserva su folio, o quitarla.
- Las actividades solo para el personal se registran como **exhibición** (casilla azul) y no tienen límite de 100.
- Los talleres normales capturados por el personal quedan como **por atender** (casilla amarilla) y conservan el límite de 100.
- Cada registro y cada cambio guarda quién lo hizo y cuándo (bitácora).

## Calendario 2027 (semana de lunes a domingo)

| Estado | Color | Cómo se asigna |
|---|---|---|
| Activa | Blanco | Automático al habilitar el día |
| Inactiva | Gris | Automático para fines de semana, festivos y calendario SEP, o manual; lleva un motivo visible solo para el personal |
| Por atender | Amarillo | Automático al registrarse la visita |
| Atendida | Verde | Automático al pasar la fecha y hora de término |
| Reagendada | Naranja | Manual; se pinta en la **nueva** fecha y la anterior queda libre |
| Cancelada | Rojo | Manual; el día vuelve a quedar disponible para otras escuelas |
| Exhibición | Azul | Registro del personal con actividad de exhibición |

- Reagendar permite cambiar la fecha, la hora o ambas.
- Si una visita no se dio, el personal puede cancelarla aunque ya haya pasado la fecha; deja de contar en las estadísticas y en la regla de dos años.
- Cada visita tiene notas internas (por ejemplo, el motivo de una cancelación), visibles solo para el personal.

## Estadísticas (solo personal)

- Cuentan las visitas atendidas (verdes) en el periodo elegido; las exhibiciones son opcionales. Cada visita cuenta por separado, aunque sea la misma escuela.
- Indicadores:
  - Niñas, niños y adolescentes, docentes y madres y padres, por sexo.
  - Colonias alcanzadas y colonias con más solicitudes.
  - Talleres más populares.
  - Asistentes por mes, por nivel, por tipo de escuela y por turno.
  - Estado de las solicitudes.
- Descarga en imagen (PNG, todas las gráficas o una por una) y en Excel.

## Información y archivos

- Toda la información se descarga en Excel: solicitudes, bitácora, lista de espera, historial, fechas, estadísticas, talleres, horarios y administradores.
- Carga de archivos en Excel:
  - Historial de escuelas atendidas en 2025 y 2026, para la regla de dos años.
  - Calendario SEP, para desactivar días con su motivo. También se lee del PDF oficial: suspensiones, vacaciones, receso, consejo técnico y registro de calificaciones. El personal revisa las fechas antes de aplicarlas.

