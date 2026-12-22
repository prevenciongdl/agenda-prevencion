-- Permisos. Nadie escribe directo en las tablas: los cambios pasan por las funciones.

revoke all on all tables in schema public, privado from public, anon, authenticated, service_role;
revoke all on all sequences in schema public, privado from public, anon, authenticated, service_role;
revoke all on all functions in schema public, privado from public, anon, authenticated, service_role;
revoke all on schema privado from public, anon, authenticated, service_role;

-- Docentes: solo el catálogo habilitado para escuelas, sin datos internos
grant select (id, nombre, nombre_corto, descripcion, duracion_min, imagen, orden) on public.talleres to anon;
create policy catalogo_publico on public.talleres for select to anon using (activo and not solo_personal);
grant execute on function public.horario_publico(), public.fechas_disponibles(text), public.revisar_regla(text, text) to anon, authenticated;

-- La solicitud de un docente entra solo por la función de servidor
grant execute on function public.crear_solicitud(jsonb, jsonb) to service_role;

-- Personal con cuenta activa: ver todo
grant usage on schema privado to authenticated;
grant execute on function privado.es_personal(), privado.es_super(), privado.ahora() to authenticated;
grant select on public.perfiles, public.talleres, public.configuracion, public.dias, public.solicitudes, public.sesiones,
  public.historial_visitas, public.bitacora, public.agenda to authenticated;
create policy personal_lee on public.perfiles for select to authenticated using ((select privado.es_personal()));
create policy personal_lee on public.talleres for select to authenticated using ((select privado.es_personal()));
create policy personal_lee on public.configuracion for select to authenticated using ((select privado.es_personal()));
create policy personal_lee on public.dias for select to authenticated using ((select privado.es_personal()));
create policy personal_lee on public.solicitudes for select to authenticated using ((select privado.es_personal()));
create policy personal_lee on public.sesiones for select to authenticated using ((select privado.es_personal()));
create policy personal_lee on public.historial_visitas for select to authenticated using ((select privado.es_personal()));
create policy personal_lee on public.bitacora for select to authenticated using ((select privado.es_personal()));

-- Cada función revisa por dentro que la cuenta esté activa y tenga el rol necesario
grant execute on function
  public.registrar_actividad(jsonb, jsonb, boolean), public.reagendar_sesion(uuid, date, time, boolean),
  public.cancelar_sesion(uuid), public.guardar_nota(uuid, text), public.marcar_dia(date, boolean, text),
  public.cargar_calendario_sep(jsonb), public.cargar_historial(jsonb), public.agendar_de_espera(uuid, jsonb, boolean),
  public.retirar_de_espera(uuid), public.cambiar_estado_taller(text, boolean), public.guardar_horario(time, time, time, time),
  public.guardar_taller(text, jsonb), public.registrar_administrador(uuid, text), public.cambiar_acceso(uuid, boolean)
to authenticated;
