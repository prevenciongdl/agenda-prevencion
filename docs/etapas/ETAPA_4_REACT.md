# Etapa 4. Migración a React por bloques

Anterior: [Etapa 3](ETAPA_3_CONEXION.md) · [Volver al plan](../PLAN_DE_DESARROLLO.md) · Siguiente: [Etapa 5](ETAPA_5_PRUEBAS.md)

Cada sección vive en su propio contenedor (`#v-agenda`, `#v-estadisticas`, etc.). Se escribe su componente, se monta en ese contenedor y se borra el código anterior de esa sección. El sitio sigue publicado en todo momento.

1. [ ] Calendario (se reutiliza en registro, agenda y fechas)
2. [ ] Formulario de registro
3. [ ] Agenda con panel del día
4. [ ] Estadísticas
5. [ ] Catálogo, historial, solicitudes, administradores y aviso de privacidad
6. [ ] Limpieza final: navegación con `HashRouter` y estructura 100% React

## Terminada cuando

Todas las secciones son componentes de React, y conservan los textos, colores, reglas y flujos aprobados en `mocks/`.
