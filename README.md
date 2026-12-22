# agenda-prevencion

Agenda de actividades para prevención del delito en escuelas primarias, preescolares y CDC del municipio de Guadalajara.

Sitio web donde los docentes solicitan un taller de prevención y eligen la fecha y hora de la visita. El personal de Prevención Estudiantil administra la agenda, registra actividades, consulta estadísticas y descarga la información en Excel.

Unidad de Prevención Estudiantil · Dirección de Vinculación Ciudadana, Prevención Social y Atención a Víctimas · Policía de Guadalajara

## Estado

En desarrollo. La parte pública, el acceso del personal, los administradores, las fechas y horarios, la agenda, las solicitudes, las estadísticas y el historial ya usan Supabase. Solo la edición de talleres muestra datos de ejemplo y se conecta en el último bloque de la etapa 3. Las solicitudes en línea todavía no están abiertas.

- [Plan de desarrollo por etapas](docs/PLAN_DE_DESARROLLO.md)
- [Reglas del sistema](docs/REGLAS_DEL_SISTEMA.md)
- [Diseño de la base de datos](docs/BASE_DE_DATOS.md)
- [Arquitectura del código](docs/ARQUITECTURA.md)

## Talleres

- Aprendiendo a cuidarme; Teatrino
- Convivencia sin violencia; Bullying
- Buscando a tu persona de confianza: Los 5 dedos de mi escudo protector; PASI

Actividades que solo registra el personal: marcha exploratoria, exhibición de agrupamientos y visita al plantel.

## Roles

| Rol | Acceso |
|---|---|
| Docente | Formulario público, sin cuenta; recibe un folio |
| Administrador | Correo y contraseña |
| Super administrador | Correo y contraseña; además administra a los administradores y el catálogo |

## Tecnología

- **Página:** React y TypeScript con Vite. Lo que falta del prototipo se migra por bloques.
- **Base de datos e inicio de sesión:** Supabase (PostgreSQL y Supabase Auth).
- **Publicación:** GitHub Pages, de forma automática con GitHub Actions. Dirección prevista: `https://prevenciongdl.github.io/agenda-prevencion/`
- **Excel:** SheetJS.

## Estructura

```
agenda-prevencion/
├── docs/
│   ├── PLAN_DE_DESARROLLO.md   Índice del plan
│   ├── REGLAS_DEL_SISTEMA.md
│   ├── BASE_DE_DATOS.md
│   ├── ARQUITECTURA.md
│   └── etapas/                 Un archivo por etapa
├── mocks/               Prototipo aprobado, como referencia
├── src/
│   ├── modulos/         Una carpeta por función del sitio
│   ├── compartido/      Lo que usan varios módulos
│   └── prototipo/       Lo que falta por migrar
├── supabase/
│   ├── functions/       Funciones de servidor
│   ├── migrations/      Tablas, permisos y funciones en SQL
│   └── pruebas/
├── .github/workflows/   Comprobación de cada PR y publicación
├── index.html
├── vite.config.js
└── README.md
```

## Uso local

Requiere Node.js LTS.

```bash
npm install
npm run dev
npm run dev:pruebas  # usa el proyecto de Supabase de pruebas
npm run comprobar   # tipos, estilo, pruebas y construcción
```

Las claves de Supabase van en un archivo `.env` (copia de `.env.example`), que no se sube al repositorio:

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxx
VITE_TURNSTILE_SITE_KEY=0x4AAAxxxx
```

`npm run dev:pruebas` toma las claves de `.env.pruebas`, que tampoco se sube. Así se puede registrar y cancelar sin tocar la información real.

Para el sitio publicado, las mismas tres variables van en GitHub: **Settings › Secrets and variables › Actions › Variables**.

## Seguridad

- Nunca subir al repositorio la clave `service_role` de Supabase, la clave secreta de Turnstile ni contraseñas.
- La clave pública (publicable) puede estar en la página, porque los permisos (RLS) de Supabase controlan qué puede ver o modificar cada rol.
- Las reglas importantes (un día por escuela, turnos, límite de 100 y regla de dos años) se validan en la base de datos, no solo en la página.
- El repositorio es público por GitHub Pages; ningún dato de escuelas o personas se guarda en el código.

## Privacidad

El sitio recaba el nombre y el teléfono del director o directora del plantel, y solo cifras totales de asistentes. No recaba datos que identifiquen a niñas, niños, adolescentes, docentes ni familias. El aviso de privacidad está en revisión por el área jurídica y la Unidad de Transparencia.
