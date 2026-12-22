# Etapa 2. Base de datos en Supabase

Anterior: [Etapa 1](ETAPA_1_PUBLICACION.md) · [Volver al plan](../PLAN_DE_DESARROLLO.md) · Siguiente: [Etapa 3](ETAPA_3_CONEXION.md)

**Objetivo:** crear en Supabase las tablas, los permisos y las funciones que hacen cumplir las reglas. Diseño completo: [BASE_DE_DATOS.md](../BASE_DE_DATOS.md).

## Tareas

- [x] Confirmar las decisiones pendientes del diseño
- [x] Crear tablas, restricciones y permisos (RLS) en archivos de migración SQL dentro del repositorio
- [x] Funciones `fechas_disponibles` y `crear_solicitud` con todas las validaciones
- [x] Funciones del personal y una prueba por cada regla
- [x] Aplicar las migraciones en el proyecto de Supabase y comprobar los permisos del público
- [ ] Comprobar los permisos del personal con una cuenta real
- [x] Cerrar el registro público de cuentas en Supabase Auth
- [x] Función de servidor `administrar_personal`, acceso del personal y pantalla de administradores
- [x] Función de servidor `enviar_solicitud` (anti-robots); falta su clave secreta de Turnstile
- [x] Cuenta del super administrador
- [ ] Cuentas de los administradores (se dan de alta desde la página)
- [ ] Cargar el catálogo de talleres con sus cartas descriptivas oficiales
- [ ] Importar el historial 2025 y 2026
- [x] Lector del PDF del calendario SEP, con revisión antes de aplicar
- [ ] Guardar en Supabase el calendario SEP 2027 (al conectar Fechas y horarios)

## Necesita de la responsable

- [x] Acceso al proyecto de Supabase: solo la URL y la clave pública (publicable)
- [ ] Cartas descriptivas, imágenes y duración oficial de cada taller
- [ ] Archivo del historial de escuelas atendidas en 2025 y 2026
- [x] Calendario SEP 2026-2027 (enero a julio de 2027)
- [ ] Calendario SEP 2027-2028 (agosto a diciembre de 2027), cuando la SEP lo publique
- [ ] Variables públicas de Supabase en GitHub (ver el README)

## Terminada cuando

Cada regla tiene una prueba que intenta romperla y la base de datos la rechaza, y una consulta sin sesión no obtiene datos de ninguna escuela.
