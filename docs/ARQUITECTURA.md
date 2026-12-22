# Arquitectura del proyecto

[Volver al plan](PLAN_DE_DESARROLLO.md) · [Reglas del sistema](REGLAS_DEL_SISTEMA.md) · [Base de datos](BASE_DE_DATOS.md)

**Estado: aprobada el 21/12/2026.** Las decisiones **A1** a **A5** están [al final](#decisiones-aprobadas). La base ya está construida; el avance de cada bloque está en la [etapa 3](etapas/ETAPA_3_CONEXION.md).

## Punto de partida

| Parte | Cómo está | Qué se hace |
|---|---|---|
| Base de datos (`supabase/`) | Ordenada, con permisos y pruebas | Se conserva |
| Código nuevo (`src/modulos`, `src/compartido`) | Sigue las reglas de este documento | Crece con cada bloque |
| Prototipo (`src/prototipo/prototipo.js`) | Pantallas, reglas y datos de ejemplo mezclados | Se vacía por bloques hasta borrarlo |

## Principios

1. **La base de datos decide.** La página ayuda a llenar bien los datos, pero cada regla se cumple en Supabase. Si la página falla o alguien la altera, la regla se mantiene.
2. **Cada archivo tiene una tarea.** Mostrar, calcular y guardar van en archivos distintos.
3. **Cada dato tiene un solo origen.** Los horarios, las fechas y los talleres se leen de Supabase; no se copian en el código. La excepción es el límite de 100 por sesión: la base de datos lo exige y la página lo repite en un solo lugar para avisar a tiempo.
4. **Lo más simple que funcione.** Son tres personas usando la agenda y un formulario público. Una herramienta nueva se agrega solo si resuelve un problema que ya existe.
5. **El sitio siempre funciona.** Se cambia un bloque a la vez y cada uno se publica completo.

## Las piezas

```mermaid
flowchart LR
  D[Docente] --> P[Página en GitHub Pages]
  E[Personal] --> P
  P -- consultas y cambios permitidos --> B[(Base de datos en Supabase)]
  P -- enviar solicitud, administrar cuentas --> F[Funciones de servidor]
  F -- con la clave secreta --> B
```

- **Página:** muestra y captura. No guarda secretos, porque cualquiera puede ver su código.
- **Base de datos:** guarda la información, aplica las reglas y decide quién ve qué.
- **Funciones de servidor:** solo para lo que necesita la clave secreta. Son `administrar_personal` y `enviar_solicitud`.

## Capas de la página

Cada capa solo usa las que están debajo de ella.

| Capa | Qué hace | Qué no hace |
|---|---|---|
| **Pantallas** (`.tsx`) | Muestra datos y recibe clics | No llama a Supabase ni contiene reglas |
| **Datos** (`datos.ts`) | Único lugar que habla con Supabase. Ofrece *hooks* con nombre claro, como `useAgenda()` | No sabe cómo se ve la página |
| **Reglas** (`reglas.ts`) | Cálculos puros: sesiones, horas, periodos | No usa la pantalla ni internet; por eso se prueba fácil |

Ejemplo, al reagendar una visita: la pantalla pide la fecha, `reglas.ts` avisa si es claramente inválida, `datos.ts` llama a `reagendar_sesion` y la base de datos acepta o rechaza el cambio.

## Estructura de carpetas

Se organiza **por función**, no por tipo de archivo: todo lo de la agenda está junto.

```
src/
├── main.tsx               Arranque
├── App.tsx                Secciones de React. Al final, también el menú y los permisos por rol
├── descargas.ts           "Descargar todo en Excel": junta los datos de varios módulos
├── prototipo/             Lo que falta por mudar; no se le agrega nada
├── modulos/
│   ├── acceso/            Entrar, salir y cambiar contraseña
│   ├── administradores/
│   ├── agenda/            Calendario, panel del día, solicitudes y lista de espera
│   ├── aviso/
│   ├── fechas/            Días, horarios y lector del calendario SEP
│   ├── informacion/       Estadísticas, con sus gráficas en imagen, e historial
│   ├── inicio/            Página pública
│   ├── registro/          Formulario de docentes y del personal, y folio
│   └── talleres/
├── compartido/
│   ├── componentes/       Calendario, panel lateral, errores
│   ├── supabase.ts        Conexión única
│   ├── consultas.ts       Llamar funciones de la base y leer listas completas
│   ├── calendario.ts      Días, horarios y visitas; lo usan la agenda y las fechas
│   ├── catalogo.ts        Todos los talleres, para el personal
│   ├── publico.ts         Lo que puede leer el público
│   ├── descargar.ts       Entregar un archivo creado en la página
│   ├── sesiones.ts        Repartir asistentes y elegir fechas
│   ├── sesion.ts          Quién entró y con qué rol
│   ├── tipos-bd.ts        Generado desde la base de datos; no se edita a mano
│   ├── fechas.ts
│   ├── estados.ts         Estados de un día en el calendario
│   ├── cambios.ts         Guardar y volver a consultar
│   ├── texto.ts           Mayúsculas sin acentos, conservando la Ñ
│   └── excel.ts
└── estilos/
supabase/
├── migrations/            Un archivo por cambio
├── functions/             Funciones de servidor
└── pruebas/
```

Dentro de cada módulo solo se crean los archivos que hagan falta:

```
modulos/fechas/
├── Fechas.tsx             Pantalla
├── datos.ts
├── reglas.ts
├── fechas.test.tsx        Las pruebas van junto a lo que prueban
└── lector-sep.ts
```

Las dependencias van en un solo sentido: `compartido/` → `modulos/` → `App.tsx`. Un módulo no usa archivos de otro; si dos necesitan lo mismo, pasa a `compartido/`. ESLint lo comprueba.

No se crean archivos `index.ts` que solo reexportan: se importa directo del archivo, porque los intermediarios hacen más lenta la herramienta de construcción.

## Herramientas

| Para | Herramienta | Estado |
|---|---|---|
| Construir la página | Vite | En uso |
| Pantallas | React, con `HashRouter` | Acordado |
| Revisar errores al escribir | TypeScript | **A2** |
| Datos y acceso | `supabase-js` | En uso |
| Cargar y actualizar datos en pantalla | TanStack Query | **A5** |
| Excel y PDF | SheetJS y PDF.js; se descargan solo al usarlos | En uso |
| Pruebas de la base de datos | El probador incluido en Node y PGlite | En uso |
| Pruebas de la página | Vitest y Testing Library | **A3** |
| Revisión del código | ESLint, con las reglas de React y de accesibilidad | **A3** |

**No se agregan por ahora:** servidor propio, Next.js, biblioteca de componentes, Redux, bibliotecas de formularios ni React Compiler. Se reconsideran si aparece un problema concreto.

**Versiones.** Comprobado el 21/12/2026: las más nuevas de TypeScript (7) y ESLint (10) todavía no son compatibles con las demás herramientas. Se usan **TypeScript 6 y ESLint 9**, con React 19 y React Router 8.

## Cómo se escribe React

**Componentes**
- Una pantalla se divide en componentes con una sola tarea. Si uno mezcla dos, se separa.
- Son *puros*: con los mismos datos muestran lo mismo. Guardar o consultar ocurre al hacer clic o en la capa de datos, nunca mientras se dibuja la pantalla.
- No se modifican los datos recibidos; se crea una copia con el cambio.
- En las listas, cada elemento se identifica con su `id` de la base de datos, no con su posición.

**Dónde vive cada dato**

| Tipo de dato | Dónde |
|---|---|
| Lo que viene de Supabase | TanStack Query. No se copia a otro lugar |
| Sesión y rol | `compartido/sesion.ts`. Mientras exista el prototipo, los dos leen de ahí |
| Sección abierta | La dirección (`#/agenda`) |
| Filtros y ventanas abiertas | El componente que los usa, o el más cercano que los comparte |
| Formulario de registro por pasos | Un solo `useReducer`, para que avanzar y regresar no pierda datos |
| Lo que se puede calcular | No se guarda: se calcula. Por ejemplo, el total de asistentes |

**Efectos**
- `useEffect` se usa solo para conectar con algo externo a React. No sirve para calcular, para reaccionar a un clic ni para consultar datos.

**Carga y velocidad**
- Cada sección se descarga al abrirla. Los docentes no descargan el código del personal, el Excel ni el lector de PDF.
- No se usan `memo`, `useMemo` ni `useCallback` por costumbre, sino cuando se mida una lentitud real.

**Fallas**
- Cada sección tiene su propia barrera de error: si una falla, se avisa ahí y el resto sigue funcionando.
- Si alguien tiene abierta una versión anterior del sitio y falta un archivo, se le pide recargar. No se recarga solo, para no borrar un formulario a medias.

**Accesibilidad**
- Botones, etiquetas y ventanas (`<dialog>`) nativos de HTML antes que imitaciones.
- Al cambiar de sección o de paso, el foco pasa al título nuevo.

## Reglas para escribir código

**Nombres**
- En español y sin acentos, iguales a los de la base de datos: `solicitud`, `sesion`, `taller`.
- Componentes con mayúscula inicial (`PanelDelDia`); funciones con verbo (`reagendarSesion`).
- Los comentarios explican **por qué**, no repiten qué hace la línea.

**Datos**
- Las fechas viajan como texto `AAAA-MM-DD`, y las horas como `HH:MM`, para que no cambien por la zona horaria. "Hoy" siempre es el de Guadalajara.
- La página da formato para ayudar, pero la base de datos normaliza el texto al guardar.
- Después de guardar se vuelven a consultar los datos afectados. La pantalla no supone que el cambio se hizo.
- Al salir, se borra de la memoria lo consultado.
- `tipos-bd.ts` se vuelve a generar con cada migración. No cubre lo que devuelven las funciones, que llega como JSON: `datos.ts` revisa y define esa respuesta.

**Errores**
- Un cambio responde `{ ok: true, ... }` o `{ ok: false, errores: [...] }`, igual que las funciones de la base de datos.
- Una consulta que falla muestra su aviso y un botón para reintentar.
- Los mensajes van en español y dicen qué hacer. El detalle técnico no se muestra.
- Toda pantalla con datos contempla cuatro casos: cargando, sin resultados, error y con datos.
- Un botón se bloquea mientras guarda, para no enviar dos veces.

**Pantallas**
- Se conservan textos, colores y flujos de `mocks/`.
- Funcionan a 375 px de ancho y con teclado; cada campo tiene su etiqueta.
- React ya protege el texto capturado; no se usa `dangerouslySetInnerHTML`.

**Seguridad y privacidad**
- Ningún secreto en `src/` ni en GitHub Actions.
- Los datos de escuelas y personas no se guardan en el navegador ni se escriben en la consola.
- Cada tabla nueva lleva permisos y una prueba que confirme que el público no la puede leer.
- Las pruebas usan datos inventados.

**Base de datos**
- Una migración aplicada no se modifica: se corrige con otra nueva.
- Los cambios se hacen con funciones, que validan y guardan todo o nada.
- Una migración nueva debe funcionar también con la versión publicada de la página.

## Pruebas

| Qué | Cómo | Cuándo |
|---|---|---|
| Reglas en la base de datos | Automática, con PGlite | En cada PR |
| Cálculos de la página | Automática | En cada PR |
| Formularios y permisos por rol | Automática. Se prueba lo que la persona ve y hace, no el código interno | En cada PR |
| Tipos, estilo y construcción | Automática | En cada PR |
| Flujo completo del bloque | En el navegador, en tamaño de PC y celular | Antes de abrir el PR |
| Uso real | La responsable, en el sitio publicado | Después de integrar |

Cada falla corregida deja una prueba que evita que regrese.

## Forma de trabajo

1. Una rama y un PR por bloque.
2. `npm run comprobar` pasa (GitHub lo repite en el PR) y se revisa el flujo en el navegador.
3. Los cambios de base de datos se aplican antes de integrar la página que los usa.
4. **Solo la responsable integra los PR**, y con eso se publica.

**Un bloque está terminado cuando** guarda y lee de Supabase, se ve como en `mocks/`, sus reglas tienen prueba, sus tablas se pueden descargar en Excel, y se borró su código anterior y sus datos de ejemplo.

## Cómo pasar de lo actual a esto

Mientras dure el cambio conviven las dos partes: cada componente se monta en su contenedor (`#v-fechas`, `#v-agenda`) y el resto sigue en `prototipo.js`. React admite esta forma gradual. Con la decisión A1, cada bloque se pasa a React y se conecta al mismo tiempo:

| Bloque | Incluye |
|---|---|
| 0. Base | React con `StrictMode`, TypeScript, carpetas, comprobaciones, barreras de error, y mudar acceso y administradores, que ya están conectados |
| 1. Fechas y horarios | Calendario compartido, días, horarios y calendario SEP |
| 2. Parte pública | Talleres, formulario, folio y `enviar_solicitud` con protección anti-robots |
| 3. Agenda | Panel del día, registro del personal, solicitudes y lista de espera |
| 4. Información | Estadísticas, historial y descargas |
| 5. Cierre | Edición de talleres, aviso, `HashRouter` y borrar `src/prototipo`, la franja de prueba y los datos de ejemplo |

**Riesgo principal:** entre los bloques 1 y 3, unas secciones mostrarán datos reales y otras de ejemplo. Cada sección de ejemplo llevará un aviso visible, y el enlace no se difunde hasta la etapa 6.

## Decisiones aprobadas

| | Decisión | Se aprobó | Alternativa descartada |
|---|---|---|---|
| **A1** | ¿Cuándo pasar a React? | Al conectar cada bloque. Une las etapas 3 y 4, y cada pantalla se conecta una sola vez | Seguir el plan: conectar todo y después reescribirlo en React |
| **A2** | ¿Usar TypeScript? | Sí, en el código nuevo. Avisa antes de publicar si la página pide un dato que no existe en la base | Seguir en JavaScript: menos sintaxis, pero esos errores aparecen al usar el sitio |
| **A3** | ¿Comprobar cada PR automáticamente? | Sí. GitHub muestra una palomita verde o una cruz roja antes de integrar | Seguir probando solo en la computadora |
| **A4** | ¿Tener un Supabase de pruebas? | Sí, un segundo proyecto, antes de guardar la primera escuela real | Usar solo el actual, con el riesgo de mezclar pruebas con datos reales |
| **A5** | ¿Usar TanStack Query para los datos? | Sí. Resuelve carga, errores, reintentos y actualización tras guardar. React recomienda una herramienta así en lugar de hacerlo a mano | Programarlo nosotros: una dependencia menos, pero más código propio que mantener |

## Fuentes

- React: [reglas](https://react.dev/reference/rules), [aplicación con Vite](https://react.dev/learn/build-a-react-app-from-scratch), [estructura del estado](https://react.dev/learn/choosing-the-state-structure), [cuándo no usar efectos](https://react.dev/learn/you-might-not-need-an-effect), [consultar datos](https://react.dev/reference/react/useEffect), [barreras de error](https://react.dev/reference/react/Component) y [agregar React a un sitio existente](https://react.dev/learn/add-react-to-an-existing-project)
- Vite: [archivos que faltan tras publicar](https://vite.dev/guide/build)
- Supabase: [tipos de TypeScript](https://supabase.com/docs/guides/api/rest/generating-types)
- Testing Library: [principios](https://testing-library.com/docs/guiding-principles/)
- Bulletproof React: [estructura por módulos](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md). No es oficial; React no define una estructura de carpetas.
