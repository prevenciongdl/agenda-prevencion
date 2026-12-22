# Diseño de la base de datos

[Volver al plan](PLAN_DE_DESARROLLO.md) · Etapa: [2. Base de datos en Supabase](etapas/ETAPA_2_BASE_DE_DATOS.md) · Reglas que aplica: [REGLAS_DEL_SISTEMA.md](REGLAS_DEL_SISTEMA.md)

**Estado: creada en Supabase el 21/12/2026.** Las migraciones están en `supabase/migrations/`. Lo marcado con **(D1)** a **(D6)** viene de una [decisión aprobada](#decisiones-aprobadas).

## Ideas principales

1. **La base de datos hace cumplir las reglas.** Nadie escribe directamente en las solicitudes ni en la agenda: todo pasa por funciones que validan antes de guardar.
2. **Los docentes no pueden leer ninguna tabla con datos de escuelas.** Solo reciben el catálogo, los días disponibles y su folio.
3. **Los colores se calculan, no se guardan.** Así, una visita pasa a verde sola, sin que nadie ejecute nada.
4. **Todo cambio deja huella** en la bitácora, de forma automática.

## Tablas

```mermaid
erDiagram
    talleres ||--o{ solicitudes : "se pide en"
    solicitudes ||--o{ sesiones : "se atiende en"
    talleres ||--o{ historial_visitas : "se impartió en"
    perfiles |o--o{ solicitudes : "registra"
    perfiles |o--o{ bitacora : "realiza"
    solicitudes {
        uuid id PK
        text folio UK
        text cct
        text situacion
    }
    sesiones {
        uuid id PK
        uuid solicitud_id FK
        date fecha
        time hora_inicio
        text estado
    }
    historial_visitas {
        bigint id PK
        text cct
        date fecha
    }
    talleres {
        text id PK
        boolean solo_personal
        boolean activo
    }
    perfiles {
        uuid id PK
        text rol
        boolean activo
    }
    dias {
        date fecha PK
        boolean activo
        text motivo
    }
    configuracion {
        int id PK
    }
    bitacora {
        bigint id PK
        text accion
    }
```

### `solicitudes`: lo que se captura en el formulario

Una fila por folio. Incluye la **lista de espera**, porque pide los mismos datos: así, pasar de la espera a la agenda no obliga a capturar de nuevo.

| Columna | Tipo | Reglas |
|---|---|---|
| `id` | uuid | Identificador interno |
| `folio` | text | Único. `PE-27-0001` taller, `EX-27-0001` exhibición, `LE-27-0001` lista de espera |
| `tipo_registro` | text | `docente`, `personal` o `exhibicion` |
| `situacion` | text | `agendada`, `en_espera` o `retirada` (se quitó de la lista de espera) |
| `taller_id` | text | Taller o actividad de `talleres` |
| `cct` | text | 2 números, 3 letras, 4 números y 1 letra |
| `nivel` | text | `PREESCOLAR`, `PRIMARIA` o `CDC` |
| `tipo_escuela` | text | Primaria: `URBANA`, `FEDERAL`, `COLEGIO`. Preescolar: `OFICIAL`, `COLEGIO`. CDC: `CDC` |
| `numero_escuela` | text | Obligatorio para urbana y CDC; vacío en los demás |
| `escuela`, `turno` | text | Turno: `MATUTINO` o `VESPERTINO` |
| `calle_numero`, `cruces`, `colonia` | text | Obligatorios |
| `municipio` | text | Solo admite `GUADALAJARA` |
| `director`, `telefono` | text | Teléfono de 10 dígitos |
| `grupos_1` a `grupos_6` | smallint | 0 o más; de 4.º a 6.º solo en registros del personal para primaria |
| `ninas`, `ninos` | integer | La suma debe ser mayor que 0 |
| `docentes_m`, `docentes_h` | integer | De 18 a 59 años |
| `docentes_mayores_m`, `docentes_mayores_h` | integer | De 60 a 100 años |
| `familia_m`, `familia_h` | integer | Madres y padres de 18 a 59 años; 0 si no asisten |
| `familia_mayores_m`, `familia_mayores_h` | integer | Madres y padres de 60 a 100 años |
| `ultima_visita`, `fecha_estimada` | date | Solo para lista de espera |
| `regla_omitida` | boolean | El personal omitió la regla de dos años |
| `aviso_aceptado_en`, `aviso_version` | timestamptz, text | Obligatorios si `tipo_registro` es `docente` |
| `registrado_por` | uuid | Perfil del personal; vacío si lo envió un docente |
| `registrado_en` | timestamptz | Automático |

### `sesiones`: las visitas en el calendario

Una fila por visita. Una solicitud de 180 asistentes tiene dos.

| Columna | Tipo | Reglas |
|---|---|---|
| `id` | uuid | Identificador interno |
| `solicitud_id` | uuid | Solicitud a la que pertenece |
| `numero`, `total` | smallint | Sesión 1 de 2, 2 de 2 |
| `fecha` | date | **Una sola visita no cancelada por fecha** |
| `hora_inicio` | time | Cada 30 minutos |
| `hora_fin` | time | Se guarda al agendar; vacía si la actividad no tiene hora de término |
| `ninas`, `ninos` | integer | Los que asisten a esta sesión |
| `es_exhibicion` | boolean | Sin límite de asistentes |
| `estado` | text | `agendada`, `reagendada` o `cancelada` |
| `fecha_anterior`, `hora_anterior` | date, time | Solo si se reagendó |
| `nota`, `nota_por`, `nota_en` | text, uuid, timestamptz | Nota interna, y quién y cuándo la editó |

- Límite: `ninas + ninos` no puede pasar de 100, salvo en exhibiciones.
- Se guardan niñas y niños por sesión para que las estadísticas sumen exacto. El prototipo los reparte con redondeo y puede variar por una o dos personas.

### `historial_visitas`: escuelas atendidas en 2025 y 2026

`id`, `cct`, `escuela`, `nivel`, `turno`, `taller_id`, `fecha`, `cargado_por`, `cargado_en`.

- No admite dos veces el mismo CCT, taller y fecha, así que cargar el mismo Excel de nuevo no duplica.
- Las visitas de 2027 **no se copian** aquí: la regla de dos años consulta el historial y también las `sesiones`.

### `talleres`: catálogo

`id`, `nombre`, `nombre_corto`, `descripcion`, `duracion_min` (vacía = indefinida) **(D6)**, `imagen`, `solo_personal`, `activo`, `orden`, `actualizado_por`, `actualizado_en`.

Los textos del catálogo conservan minúsculas y acentos, como en el prototipo. Las imágenes van en Supabase Storage: lectura pública, y solo el super administrador las cambia.

### `dias`: excepciones del calendario

`fecha`, `activo`, `motivo`, `actualizado_por`, `actualizado_en`.

Solo se guardan los días distintos a lo normal. Si una fecha no está en la tabla, el fin de semana es inactivo y los demás días son activos. Aquí se cargan los festivos y el calendario SEP.

### `perfiles`: personal con acceso

`id` (el mismo de Supabase Auth), `correo`, `nombre`, `rol` (`super` o `admin`), `activo`, `creado_por`, `creado_en`.

Una baja tiene efecto inmediato, aunque la persona tenga la sesión abierta, porque los permisos revisan `activo` en cada consulta.

### `configuracion`: una sola fila

Primer y último inicio de cada turno, primera y última fecha del calendario (01/01/2027 y 31/12/2027) y anticipación mínima **(D5)**. Abrir 2028 será cambiar una fecha.

`recibir_solicitudes` es el interruptor de la parte pública. Está apagado de inicio; mientras lo esté, `crear_solicitud` no guarda nada. No afecta a lo que registra el personal.

### `bitacora`: registro de cambios

`id`, `tabla`, `registro_id`, `folio`, `accion`, `detalle`, `realizado_por`, `realizado_en`.

La llena la base de datos sola. Nadie, ni el super administrador, puede editarla o borrarla desde la página.

### Tabla interna `contador_folios`

`prefijo`, `anio`, `ultimo`. Evita que dos solicitudes simultáneas reciban el mismo folio. El año es el del calendario (27), aunque se registre en diciembre de 2026.

### Tabla interna `envios`

`clave`, `respuesta`, `creado_en`. Si se corta la conexión después de guardar, repetir el envío devuelve el mismo folio en lugar de duplicar la solicitud. Cada registro se borra a los dos días.

## Colores del calendario

La vista `agenda`, solo para el personal, calcula el estado con la hora de Guadalajara. Aplica la primera condición que se cumpla:

| Orden | Condición | Estado |
|---|---|---|
| 1 | `estado` es `cancelada` | Cancelada (rojo) |
| 2 | `es_exhibicion` | Exhibición (azul) |
| 3 | Ya pasó la hora de término | Atendida (verde) |
| 4 | `estado` es `reagendada` | Reagendada (naranja) |
| 5 | Ninguna anterior | Por atender (amarillo) |

- En actividades sin hora de término se cuentan 60 minutos, igual que en el prototipo.
- Un día sin visita vigente se muestra activo o inactivo según `dias`; si tuvo una cancelada, se ve en rojo y sigue disponible.

## Funciones

### Públicas (docentes)

| Función | Recibe | Devuelve |
|---|---|---|
| `horario_publico` | — | Horarios por turno, anticipación y si ya se reciben solicitudes |
| `fechas_disponibles` | Turno | Solo las fechas libres; las horas salen de `horario_publico` |
| `revisar_regla` | CCT y taller | Fecha de la última visita y desde cuándo puede repetirse |
| `crear_solicitud` | Datos y sesiones | Folio, o la lista de errores |

`revisar_regla` permite que quien conozca un CCT vea cuándo recibió un taller. El requerimiento pide mostrar esa fecha, así que devuelve solo eso: ni nombre de la escuela ni otros datos.

`crear_solicitud` guarda todo o nada, en este orden:

1. Convierte los textos a mayúsculas sin acentos y conserva la Ñ.
2. Valida los datos del plantel, el municipio y el aviso de privacidad.
3. Comprueba que el taller esté habilitado y no sea solo para el personal.
4. Calcula cuántas sesiones hacen falta (máximo 100 por sesión) y exige una fecha distinta para cada una.
5. Revisa la regla de dos años **(D3)**. Si no se cumple, avisa desde qué fecha se puede. El docente elige una fecha posterior o entra a la lista de espera.
6. Valida cada fecha: activa, libre, del turno correcto, con la anticipación mínima **(D5)** y hora válida.
7. Genera el folio y guarda.

Si dos escuelas eligen el mismo día al mismo tiempo, la primera lo obtiene y la segunda recibe "Esa fecha se acaba de ocupar, elige otra".

### Solo personal

| Función | Qué hace |
|---|---|
| `registrar_actividad` | Como `crear_solicitud`, pero permite cualquier día activo, exhibiciones y omitir la regla de dos años |
| `reagendar_sesion` | Cambia fecha, hora o ambas; guarda la fecha anterior |
| `cancelar_sesion` | Cancela y libera el día; también después de la fecha **(D2)** |
| `guardar_nota` | Guarda la nota interna |
| `marcar_dia` | Activa o desactiva un día y guarda el motivo |
| `cargar_calendario_sep` | Desactiva los días del Excel y avisa si alguno ya tiene visita |
| `cargar_historial` | Guarda el Excel y devuelve las filas rechazadas |
| `agendar_de_espera`, `retirar_de_espera` | Atiende la lista de espera **(D4)** |
| `cambiar_estado_taller` | Habilita o deshabilita un taller |
| `guardar_horario` | Cambia los horarios de atención |
| `guardar_taller` | Edita textos, imagen y duración. Solo el super administrador |
| `registrar_administrador`, `cambiar_acceso` | Alta y baja de administradores. Solo el super administrador |

### Funciones de servidor (Edge Functions)

- **`administrar_personal`**: crea la cuenta de acceso y después llama a `registrar_administrador`. Solo la puede usar el super administrador. Hace falta porque crear cuentas requiere la clave secreta, que nunca debe estar en la página. También restablece contraseñas y lo anota en la bitácora. La contraseña temporal se muestra una sola vez y la página pide cambiarla al entrar.
- **`enviar_solicitud`** **(D1)**: comprueba la verificación anti-robots (Cloudflare Turnstile) y después llama a `crear_solicitud`. Sin la clave secreta configurada, rechaza todo. El público no puede llamar a `crear_solicitud` directamente.

## Permisos

| Información | Docente | Administrador | Super administrador |
|---|---|---|---|
| `talleres` habilitados para escuelas | Ver | Ver | Ver y editar |
| `talleres` solo del personal o deshabilitados | — | Ver, habilitar y deshabilitar | Ver y editar |
| `solicitudes`, `sesiones`, vista `agenda` | — | Ver; cambiar mediante funciones | Igual |
| `dias`, `configuracion`, `historial_visitas` | — | Ver; cambiar mediante funciones | Igual |
| `bitacora` | — | Ver | Ver |
| `perfiles` | — | Ver | Ver; altas y bajas |

- Todas las tablas tendrán RLS activado. Supabase ya no abre las tablas nuevas automáticamente: cada permiso se escribe en la migración.
- Las funciones auxiliares, `contador_folios` y `envios` van en un esquema privado, fuera del alcance de la página.
- El Excel se genera en el navegador del personal con lo que ya tiene permiso de ver.

## Dónde se cumple cada regla

| Regla | Mecanismo |
|---|---|
| Una visita por día | Índice único por fecha, sin contar canceladas |
| Solo Guadalajara | Restricción en `solicitudes` |
| Límite de 100 | Restricción en `sesiones` |
| Horas cada 30 minutos | Restricción en `sesiones` y horario de `configuracion` |
| Días según el turno | `crear_solicitud` |
| Dos años por taller | `crear_solicitud` y `registrar_actividad` |
| Mayúsculas y sin acentos | Conversión automática antes de guardar |
| Quién y cuándo | Bitácora automática |

## Decisiones aprobadas

Aprobadas el 21/12/2026.

| | Pregunta | Decisión |
|---|---|---|
| **D1** | ¿Cómo evitar que llenen el calendario con solicitudes falsas? | Verificación anti-robots y máximo 2 solicitudes pendientes por CCT |
| **D2** | ¿Qué hacer si una visita no se dio y el sistema ya la marcó como atendida? | Permitir cancelarla después de la fecha; deja de contar en estadísticas y en la regla de dos años |
| **D3** | ¿Los dos años se cuentan hasta hoy o hasta el día de la visita? | Hasta el día de la visita. Si el plazo vence el 10 de marzo, hoy ya se puede pedir una fecha de abril |
| **D4** | ¿Cómo sale una escuela de la lista de espera? | Botones "Agendar" y "Quitar de la lista"; conserva su folio `LE` |
| **D5** | ¿Con cuánta anticipación mínima se pide una visita? | 5 días hábiles para docentes; sin mínimo para el personal |
| **D6** | ¿La duración es igual para todos los talleres o de cada uno? | De cada taller. Cambiarla no altera las visitas ya agendadas |

## Cambios respecto al borrador anterior

- `lista_espera` ya no es una tabla aparte: es una situación de `solicitudes`.
- El estado "atendida" se calcula; no se guarda ni se copia al historial.
- Se agregan la tabla interna `contador_folios` y las funciones de servidor.

## Orden de construcción

1. Tablas y restricciones
2. Permisos
3. Funciones públicas y sus pruebas
4. Funciones del personal y sus pruebas
5. Catálogo, días festivos y calendario SEP
6. Cuentas del personal e historial 2025 y 2026

Los pasos 1 a 5 ya están en `supabase/migrations/`, salvo el calendario SEP, que se carga desde la página. El historial y los correos **no** van en el repositorio, porque es público.

## Pruebas

`npm run probar:bd` crea un PostgreSQL temporal en la computadora, aplica las migraciones y prueba cada regla. No se conecta a Supabase ni usa datos reales. En el proyecto real ya se comprobó lo que puede ver y hacer el público; falta comprobar al personal con una cuenta real.
