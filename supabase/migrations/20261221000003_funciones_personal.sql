-- Funciones solo para el personal con cuenta activa

create function privado.es_personal() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfiles p where p.id = auth.uid() and p.activo)
$$;

create function privado.es_super() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfiles p where p.id = auth.uid() and p.activo and p.rol = 'super')
$$;

create function privado.exigir_personal() returns void
language plpgsql stable set search_path = '' as $$
begin
  if not privado.es_personal() then raise exception 'Solo el personal puede hacer esto.' using errcode = '42501'; end if;
end $$;

create function privado.exigir_super() returns void
language plpgsql stable set search_path = '' as $$
begin
  if not privado.es_super() then raise exception 'Solo el super administrador puede hacer esto.' using errcode = '42501'; end if;
end $$;

create function privado.falla(variadic e text[]) returns jsonb
language sql immutable set search_path = '' as $$ select jsonb_build_object('ok', false, 'errores', e) $$;

create function public.registrar_actividad(p_datos jsonb, p_sesiones jsonb, p_omitir_regla boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_personal();
  return privado.guardar_solicitud(p_datos, p_sesiones, true, coalesce(p_omitir_regla, false));
end $$;

create function public.reagendar_sesion(p_id uuid, p_fecha date, p_hora time, p_omitir_regla boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare se public.sesiones; so public.solicitudes; v_problema text; v_desde date; v_restriccion text;
begin
  perform privado.exigir_personal();
  select * into se from public.sesiones where id = p_id for update;
  if se.id is null then return privado.falla('No se encontró la visita.'); end if;
  if se.estado = 'cancelada' then return privado.falla('La visita está cancelada.'); end if;
  if privado.ahora() >= se.fecha + coalesce(se.hora_fin, se.hora_inicio + interval '60 minutes') then
    return privado.falla('La visita ya pasó. Si no se realizó, cancélala y regístrala de nuevo.');
  end if;
  if se.fecha = p_fecha and se.hora_inicio = p_hora then return privado.falla('Cambia la fecha, la hora o ambas.'); end if;
  select * into so from public.solicitudes where id = se.solicitud_id;
  perform pg_advisory_xact_lock(hashtext(so.cct));
  v_problema := privado.problema_de_fecha(p_fecha, p_hora, so.turno, false, p_id);
  if v_problema is not null then return privado.falla(v_problema); end if;
  if not se.es_exhibicion and p_fecha <> se.fecha and not so.regla_omitida and not coalesce(p_omitir_regla, false) then
    v_desde := (privado.ultima_visita(so.cct, so.taller_id, so.id) + interval '2 years')::date;
    if p_fecha < v_desde then
      return privado.falla('Este plantel ya recibió ese taller; puede repetirlo a partir del ' || privado.fecha_texto(v_desde) || '.')
        || jsonb_build_object('disponible_desde', v_desde);
    end if;
  end if;
  begin
    update public.sesiones set fecha = p_fecha, hora_inicio = p_hora, hora_fin = p_hora + (se.hora_fin - se.hora_inicio),
      estado = 'reagendada', fecha_anterior = se.fecha, hora_anterior = se.hora_inicio where id = p_id;
    if p_omitir_regla and not se.es_exhibicion and p_fecha <> se.fecha and not so.regla_omitida
       and p_fecha < (privado.ultima_visita(so.cct, so.taller_id, so.id) + interval '2 years')::date then
      update public.solicitudes set regla_omitida = true where id = so.id;
    end if;
  exception when unique_violation then
    get stacked diagnostics v_restriccion = constraint_name;
    if v_restriccion <> 'una_visita_por_dia' then raise; end if;
    return privado.falla('Esa fecha se acaba de ocupar, elige otra.');
  end;
  return jsonb_build_object('ok', true);
end $$;

-- También después de la fecha: si la visita no se dio, deja de contar
create function public.cancelar_sesion(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_personal();
  update public.sesiones set estado = 'cancelada' where id = p_id and estado <> 'cancelada';
  if not found then return privado.falla('No se encontró la visita o ya estaba cancelada.'); end if;
  return jsonb_build_object('ok', true);
end $$;

create function public.guardar_nota(p_id uuid, p_nota text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_personal();
  if length(p_nota) > 2000 then return privado.falla('La nota no puede pasar de 2000 caracteres.'); end if;
  update public.sesiones set nota = p_nota, nota_por = auth.uid(), nota_en = now() where id = p_id;
  if not found then return privado.falla('No se encontró la visita.'); end if;
  return jsonb_build_object('ok', true);
end $$;

create function public.marcar_dia(p_fecha date, p_activo boolean, p_motivo text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_personal();
  if p_fecha is null or p_activo is null then return privado.falla('Faltan datos del día.'); end if;
  if length(p_motivo) > 500 then return privado.falla('El motivo no puede pasar de 500 caracteres.'); end if;
  if not p_activo and exists (select 1 from public.sesiones s where s.fecha = p_fecha and s.estado <> 'cancelada') then
    return privado.falla('Ese día tiene una visita. Reagéndala o cancélala antes de desactivarlo.');
  end if;
  insert into public.dias (fecha, activo, motivo, actualizado_por)
  values (p_fecha, p_activo, case when not p_activo then p_motivo end, auth.uid())
  on conflict (fecha) do update set activo = excluded.activo, motivo = excluded.motivo,
    actualizado_por = excluded.actualizado_por, actualizado_en = now();
  return jsonb_build_object('ok', true);
end $$;

-- Filas: {fecha, motivo} o {desde, hasta, motivo}, con fechas AAAA-MM-DD
create function public.cargar_calendario_sep(p_filas jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.configuracion; r jsonb; a date; b date; f date; i integer := 0; v_dias date[] := '{}'; v_malas integer[] := '{}';
begin
  perform privado.exigir_personal();
  if p_filas is null or jsonb_typeof(p_filas) <> 'array' then return privado.falla('El archivo no tiene filas.'); end if;
  select * into c from public.configuracion;
  for r in select * from jsonb_array_elements(p_filas) loop
    i := i + 1;
    a := coalesce(privado.a_fecha(r ->> 'fecha'), privado.a_fecha(r ->> 'desde'));
    b := case when coalesce(r ->> 'hasta', '') = '' then a else privado.a_fecha(r ->> 'hasta') end;
    if a is null or b is null or b < a or b - a > 366 or length(r ->> 'motivo') > 500 then v_malas := v_malas || i; continue; end if;
    for f in select g::date from generate_series(greatest(a, c.calendario_desde), least(b, c.calendario_hasta), interval '1 day') g loop
      insert into public.dias (fecha, activo, motivo, actualizado_por)
      values (f, false, coalesce(privado.normalizar(r ->> 'motivo'), 'CALENDARIO SEP'), auth.uid())
      on conflict (fecha) do update set activo = false, motivo = excluded.motivo,
        actualizado_por = excluded.actualizado_por, actualizado_en = now();
      if f <> all (v_dias) then v_dias := v_dias || f; end if;
    end loop;
  end loop;
  return jsonb_build_object('ok', true, 'dias', cardinality(v_dias), 'filas_rechazadas', v_malas, 'con_visita',
    (select coalesce(jsonb_agg(s.fecha order by s.fecha), '[]') from public.sesiones s where s.fecha = any (v_dias) and s.estado <> 'cancelada'));
end $$;

-- Filas: {cct, escuela, nivel, turno, taller, fecha}, con fecha AAAA-MM-DD
create function public.cargar_historial(p_filas jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r jsonb; i integer := 0; v_ok integer := 0; v_rep integer := 0; v_malas jsonb := '[]';
  v_cct text; v_taller text; v_fecha date; v_texto text; v_motivo text;
begin
  perform privado.exigir_personal();
  if p_filas is null or jsonb_typeof(p_filas) <> 'array' then return privado.falla('El archivo no tiene filas.'); end if;
  for r in select * from jsonb_array_elements(p_filas) loop
    i := i + 1;
    v_cct := privado.normalizar(r ->> 'cct');
    v_fecha := privado.a_fecha(r ->> 'fecha');
    v_texto := privado.normalizar(r ->> 'taller');
    select t.id into v_taller from public.talleres t
     where not t.solo_personal and (strpos(v_texto, privado.normalizar(t.nombre_corto)) > 0 or strpos(v_texto, privado.normalizar(t.nombre)) > 0)
     order by t.orden limit 1;
    v_motivo := case
      when coalesce(v_cct, '') !~ '^[0-9]{2}[A-Z]{3}[0-9]{4}[A-Z]$' then 'CCT NO VALIDO'
      when v_taller is null then 'TALLER NO RECONOCIDO'
      when v_fecha is null then 'FECHA NO VALIDA'
      when v_fecha > privado.hoy() then 'FECHA FUTURA'
      when length(r ->> 'escuela') > 200 or length(r ->> 'nivel') > 60 or length(r ->> 'turno') > 60 then 'TEXTO DEMASIADO LARGO' end;
    if v_motivo is not null then
      v_malas := v_malas || jsonb_build_object('fila', i, 'motivo', v_motivo);
      continue;
    end if;
    insert into public.historial_visitas (cct, escuela, nivel, turno, taller_id, fecha, cargado_por)
    values (v_cct, r ->> 'escuela', r ->> 'nivel', r ->> 'turno', v_taller, v_fecha, auth.uid())
    on conflict (cct, taller_id, fecha) do nothing;
    if found then v_ok := v_ok + 1; else v_rep := v_rep + 1; end if;
  end loop;
  insert into public.bitacora (tabla, registro_id, accion, detalle, realizado_por)
  values ('historial_visitas', '-', 'CARGA DE HISTORIAL', jsonb_build_object('agregadas', v_ok, 'repetidas', v_rep, 'rechazadas', jsonb_array_length(v_malas)), auth.uid());
  return jsonb_build_object('ok', true, 'agregadas', v_ok, 'repetidas', v_rep, 'rechazadas', v_malas);
end $$;

-- Conserva el folio LE
create function public.agendar_de_espera(p_id uuid, p_sesiones jsonb, p_omitir_regla boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s public.solicitudes; v_desde date; e text[]; v_omitida boolean := false; v_restriccion text;
begin
  perform privado.exigir_personal();
  select * into s from public.solicitudes where id = p_id and situacion = 'en_espera' for update;
  if s.id is null then return privado.falla('Esa solicitud ya no está en lista de espera.'); end if;
  perform pg_advisory_xact_lock(hashtext(s.cct));
  v_desde := (privado.ultima_visita(s.cct, s.taller_id, s.id) + interval '2 years')::date;
  e := privado.problemas_de_sesiones(p_sesiones, privado.sesiones_necesarias(s.ninas + s.ninos, false), s.turno, false,
    case when p_omitir_regla then null else v_desde end);
  if cardinality(e) > 0 then return jsonb_build_object('ok', false, 'errores', e); end if;
  if p_omitir_regla then
    v_omitida := exists (select 1 from jsonb_array_elements(p_sesiones) x where privado.a_fecha(x ->> 'fecha') < v_desde);
  end if;
  begin
    update public.solicitudes set situacion = 'agendada', regla_omitida = v_omitida where id = s.id;
    perform privado.insertar_sesiones(s, p_sesiones);
  exception when unique_violation then
    get stacked diagnostics v_restriccion = constraint_name;
    if v_restriccion <> 'una_visita_por_dia' then raise; end if;
    return privado.falla('Esa fecha se acaba de ocupar, elige otra.');
  end;
  return jsonb_build_object('ok', true, 'folio', s.folio);
end $$;

create function public.retirar_de_espera(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_personal();
  update public.solicitudes set situacion = 'retirada' where id = p_id and situacion = 'en_espera';
  if not found then return privado.falla('Esa solicitud ya no está en lista de espera.'); end if;
  return jsonb_build_object('ok', true);
end $$;

create function public.cambiar_estado_taller(p_id text, p_activo boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_personal();
  if p_activo is null then return privado.falla('Indica si el taller queda habilitado.'); end if;
  update public.talleres set activo = p_activo, actualizado_por = auth.uid(), actualizado_en = now() where id = p_id;
  if not found then return privado.falla('No se encontró el taller.'); end if;
  return jsonb_build_object('ok', true);
end $$;

create function public.guardar_horario(p_matutino_inicio time, p_matutino_ultimo time, p_vespertino_inicio time, p_vespertino_ultimo time) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_personal();
  update public.configuracion set matutino_inicio = p_matutino_inicio, matutino_ultimo = p_matutino_ultimo,
    vespertino_inicio = p_vespertino_inicio, vespertino_ultimo = p_vespertino_ultimo, actualizado_por = auth.uid(), actualizado_en = now();
  return jsonb_build_object('ok', true);
exception when check_violation or not_null_violation then
  return privado.falla('Revisa los horarios: en múltiplos de 30 minutos y cada primer inicio antes del último.');
end $$;

-- ===== Solo super administrador =====

-- Cambia solo los campos que se envían. "duracion_min" nula = sin hora de término (solo actividades del personal).
create function public.guardar_taller(p_id text, p_datos jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_super();
  update public.talleres set
    nombre = coalesce(nullif(btrim(p_datos ->> 'nombre'), ''), nombre),
    nombre_corto = coalesce(nullif(btrim(p_datos ->> 'nombre_corto'), ''), nombre_corto),
    descripcion = coalesce(btrim(p_datos ->> 'descripcion'), descripcion),
    duracion_min = case when p_datos ? 'duracion_min' then (p_datos ->> 'duracion_min')::smallint else duracion_min end,
    imagen = case when p_datos ? 'imagen' then p_datos ->> 'imagen' else imagen end,
    actualizado_por = auth.uid(), actualizado_en = now()
  where id = p_id;
  if not found then return privado.falla('No se encontró el taller.'); end if;
  return jsonb_build_object('ok', true);
exception when check_violation or invalid_text_representation or numeric_value_out_of_range then
  return privado.falla('Revisa los datos: la duración va de 5 a 480 minutos y los textos no deben ser demasiado largos.');
end $$;

-- La cuenta se crea antes en Supabase Auth; aquí se le da el rol de administrador
create function public.registrar_administrador(p_id uuid, p_nombre text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_correo text;
begin
  perform privado.exigir_super();
  select lower(u.email) into v_correo from auth.users u where u.id = p_id;
  if v_correo is null then return privado.falla('No se encontró la cuenta.'); end if;
  if privado.normalizar(p_nombre) is null then return privado.falla('Escribe el nombre.'); end if;
  insert into public.perfiles (id, correo, nombre, creado_por) values (p_id, v_correo, p_nombre, auth.uid());
  return jsonb_build_object('ok', true);
exception when unique_violation then return privado.falla('Ese correo ya está registrado.');
end $$;

create function public.cambiar_acceso(p_id uuid, p_activo boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_super();
  if p_activo is null then return privado.falla('Indica si la cuenta queda activa.'); end if;
  update public.perfiles set activo = p_activo where id = p_id and rol = 'admin';
  if not found then return privado.falla('No se encontró al administrador.'); end if;
  return jsonb_build_object('ok', true);
end $$;
