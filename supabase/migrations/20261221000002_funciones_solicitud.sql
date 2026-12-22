-- Reglas de agenda y funciones para solicitar una visita

create function privado.hoy() returns date
language sql stable set search_path = '' as $$ select privado.ahora()::date $$;

create function privado.a_fecha(t text) returns date
language plpgsql stable set search_path = '' as $$
begin
  if t !~ '^\d{4}-\d{2}-\d{2}$' then return null; end if;
  return t::date;
exception when others then return null;
end $$;

create function privado.a_hora(t text) returns time
language plpgsql stable set search_path = '' as $$
begin
  if t !~ '^\d{2}:\d{2}(:00)?$' then return null; end if;
  return t::time;
exception when others then return null;
end $$;

-- Cantidad del formulario: vacía es 0; cualquier cosa que no sea un entero de 0 a 9999 es -1
create function privado.cantidad(d jsonb, campo text) returns integer
language sql immutable set search_path = '' as $$
  select case when coalesce(d ->> campo, '') = '' then 0
              when d ->> campo ~ '^\d{1,4}$' then (d ->> campo)::int else -1 end
$$;

create function privado.fecha_texto(f date) returns text
language sql immutable set search_path = '' as $$ select to_char(f, 'DD/MM/YYYY') $$;

create function privado.dia_activo(f date) returns boolean
language sql stable set search_path = '' as $$
  select coalesce((select d.activo from public.dias d where d.fecha = f), extract(isodow from f) < 6)
$$;

-- Matutino: martes a jueves. Vespertino: lunes y viernes.
create function privado.dia_de_turno(f date, p_turno text) returns boolean
language sql immutable set search_path = '' as $$
  select case p_turno when 'MATUTINO' then extract(isodow from f) in (2, 3, 4)
                      when 'VESPERTINO' then extract(isodow from f) in (1, 5) else false end
$$;

-- Primera fecha que puede pedir un docente, contando días hábiles (activos)
create function privado.fecha_minima() returns date
language sql stable set search_path = '' as $$
  select case when c.anticipacion_habiles = 0 then privado.hoy() + 1 else
    (select g::date from generate_series(privado.hoy() + 1, privado.hoy() + 400, interval '1 day') g
      where privado.dia_activo(g::date) order by g offset c.anticipacion_habiles - 1 limit 1) end
  from public.configuracion c
$$;

-- Última visita del mismo taller en el mismo plantel: historial y agenda, sin canceladas
create function privado.ultima_visita(p_cct text, p_taller text, p_excluir uuid default null) returns date
language sql stable set search_path = '' as $$
  select max(f) from (
    select h.fecha f from public.historial_visitas h where h.cct = p_cct and h.taller_id = p_taller
    union all
    select se.fecha from public.sesiones se join public.solicitudes so on so.id = se.solicitud_id
     where so.cct = p_cct and so.taller_id = p_taller and se.estado <> 'cancelada'
       and so.id is distinct from p_excluir) v
$$;

create function privado.siguiente_folio(p_prefijo text) returns text
language plpgsql set search_path = '' as $$
declare v_anio text; n integer;
begin
  select to_char(c.calendario_desde, 'YY') into v_anio from public.configuracion c;
  insert into privado.contador_folios as f (prefijo, anio, ultimo) values (p_prefijo, v_anio, 1)
  on conflict (prefijo, anio) do update set ultimo = f.ultimo + 1 returning ultimo into n;
  return p_prefijo || '-' || v_anio || '-' || lpad(n::text, greatest(4, length(n::text)), '0');
end $$;

-- Devuelve el problema de una fecha y hora, o nulo si se puede agendar
create function privado.problema_de_fecha(
  p_fecha date, p_hora time, p_turno text, p_docente boolean, p_excluir uuid default null) returns text
language plpgsql stable set search_path = '' as $$
declare c public.configuracion; f text := privado.fecha_texto(p_fecha);
begin
  select * into c from public.configuracion;
  if p_fecha is null then return 'Elige una fecha válida.'; end if;
  if p_hora is null then return 'Elige la hora de inicio de cada sesión.'; end if;
  if p_fecha not between c.calendario_desde and c.calendario_hasta then return 'El ' || f || ' está fuera del calendario.'; end if;
  if p_fecha <= privado.hoy() then return 'La fecha debe ser posterior a hoy.'; end if;
  if not privado.dia_activo(p_fecha) then return 'El ' || f || ' no está disponible.'; end if;
  if p_docente then
    if not privado.dia_de_turno(p_fecha, p_turno) then
      return case p_turno when 'MATUTINO' then 'El turno matutino solo puede elegir de martes a jueves.'
                          else 'El turno vespertino solo puede elegir lunes o viernes.' end;
    end if;
    if p_fecha < coalesce(privado.fecha_minima(), 'infinity') then
      return 'Las visitas se piden con al menos ' || c.anticipacion_habiles || ' días hábiles de anticipación.';
    end if;
  end if;
  if exists (select 1 from public.sesiones s where s.fecha = p_fecha and s.estado <> 'cancelada' and s.id is distinct from p_excluir) then
    return 'El ' || f || ' ya está ocupado, elige otra fecha.';
  end if;
  if extract(epoch from p_hora)::int % 1800 <> 0
     or (p_turno = 'MATUTINO' and p_hora not between c.matutino_inicio and c.matutino_ultimo)
     or (p_turno = 'VESPERTINO' and p_hora not between c.vespertino_inicio and c.vespertino_ultimo) then
    return 'La hora ' || to_char(p_hora, 'HH24:MI') || ' no corresponde al horario del turno.';
  end if;
  return null;
end $$;

create function privado.sesiones_necesarias(p_asistentes integer, p_exhibicion boolean) returns integer
language sql immutable set search_path = '' as $$
  select case when p_exhibicion then 1 else greatest(1, ceil(p_asistentes / 100.0)::int) end
$$;

-- p_desde: fecha en que se cumplen los dos años; nulo si la regla no aplica
create function privado.problemas_de_sesiones(
  p_sesiones jsonb, p_necesarias integer, p_turno text, p_docente boolean, p_desde date) returns text[]
language plpgsql stable set search_path = '' as $$
declare e text[] := '{}'; r record; v_problema text; v_distintas integer;
begin
  if p_sesiones is null or jsonb_typeof(p_sesiones) <> 'array' or jsonb_array_length(p_sesiones) <> p_necesarias then
    return array[case when p_necesarias = 1 then 'Elige una fecha.'
                      else 'Elige ' || p_necesarias || ' fechas, una por sesión (máximo 100 asistentes en cada una).' end];
  end if;
  for r in select privado.a_fecha(x ->> 'fecha') f, privado.a_hora(x ->> 'hora') h from jsonb_array_elements(p_sesiones) x loop
    v_problema := privado.problema_de_fecha(r.f, r.h, p_turno, p_docente);
    if v_problema is null and r.f < p_desde then
      v_problema := 'Este plantel ya recibió ese taller; puede repetirlo a partir del ' || privado.fecha_texto(p_desde) || '.';
    end if;
    if v_problema is not null and v_problema <> all (e) then e := e || v_problema; end if;
  end loop;
  select count(distinct x ->> 'fecha') into v_distintas from jsonb_array_elements(p_sesiones) x;
  if v_distintas <> p_necesarias then e := e || 'Cada sesión debe ser en una fecha distinta.'::text; end if;
  return e;
end $$;

-- Reparte asistentes entre las sesiones; las sumas siempre coinciden con el total
create function privado.insertar_sesiones(s public.solicitudes, p_sesiones jsonb) returns void
language sql set search_path = '' as $$
  with fechas as (
    select row_number() over (order by privado.a_fecha(x ->> 'fecha'))::int i, count(*) over ()::int n,
           privado.a_fecha(x ->> 'fecha') f, privado.a_hora(x ->> 'hora') h
      from jsonb_array_elements(p_sesiones) x
  ), t as (select s.ninas + s.ninos as total, s.ninas as ninas),
  acumulado as (
    select f.*, t.*, i * (t.total / n) + least(i, t.total % n) as hasta,
           (i - 1) * (t.total / n) + least(i - 1, t.total % n) as antes from fechas f, t
  ), reparto as (
    select a.*, (a.ninas::bigint * hasta / total - a.ninas::bigint * antes / total)::int as na from acumulado a
  )
  insert into public.sesiones (solicitud_id, numero, total, fecha, hora_inicio, hora_fin, ninas, ninos, es_exhibicion)
  select s.id, i, n, f, h, h + make_interval(mins => ta.duracion_min), na, hasta - antes - na, s.tipo_registro = 'exhibicion'
    from reparto, public.talleres ta where ta.id = s.taller_id
$$;

create function privado.guardar_solicitud(d jsonb, p_sesiones jsonb, p_personal boolean, p_omitir boolean) returns jsonb
language plpgsql set search_path = '' as $$
declare
  s public.solicitudes; c public.configuracion; ta public.talleres;
  e text[] := '{}'; v_desde date; v_espera boolean; v_exhibicion boolean; v_restriccion text;
begin
  if d is null or jsonb_typeof(d) <> 'object' then
    return jsonb_build_object('ok', false, 'errores', array['Faltan los datos de la solicitud.']);
  end if;
  select * into c from public.configuracion;
  select * into ta from public.talleres t where t.id = d ->> 'taller_id' and t.activo and (p_personal or not t.solo_personal);
  v_exhibicion := p_personal and coalesce(ta.solo_personal, false);
  v_espera := coalesce(d ->> 'lista_espera', '') = 'true';

  s.id := gen_random_uuid();
  s.tipo_registro := case when not p_personal then 'docente' when v_exhibicion then 'exhibicion' else 'personal' end;
  s.taller_id := ta.id;
  s.cct := privado.normalizar(d ->> 'cct');
  s.nivel := privado.normalizar(d ->> 'nivel');
  s.tipo_escuela := case when s.nivel = 'CDC' then 'CDC' else privado.normalizar(d ->> 'tipo_escuela') end;
  s.numero_escuela := case when s.tipo_escuela in ('URBANA', 'CDC') then privado.normalizar(d ->> 'numero_escuela') end;
  s.escuela := privado.normalizar(d ->> 'escuela');
  s.turno := privado.normalizar(d ->> 'turno');
  s.calle_numero := privado.normalizar(d ->> 'calle_numero');
  s.cruces := privado.normalizar(d ->> 'cruces');
  s.colonia := privado.normalizar(d ->> 'colonia');
  s.municipio := privado.normalizar(d ->> 'municipio');
  s.director := privado.normalizar(d ->> 'director');
  s.telefono := d ->> 'telefono';
  s.grupos_1 := privado.cantidad(d, 'grupos_1');
  s.grupos_2 := privado.cantidad(d, 'grupos_2');
  s.grupos_3 := privado.cantidad(d, 'grupos_3');
  -- De 4.º a 6.º solo en registros del personal para primaria
  s.grupos_4 := case when p_personal and s.nivel = 'PRIMARIA' then privado.cantidad(d, 'grupos_4') else 0 end;
  s.grupos_5 := case when p_personal and s.nivel = 'PRIMARIA' then privado.cantidad(d, 'grupos_5') else 0 end;
  s.grupos_6 := case when p_personal and s.nivel = 'PRIMARIA' then privado.cantidad(d, 'grupos_6') else 0 end;
  s.ninas := privado.cantidad(d, 'ninas');
  s.ninos := privado.cantidad(d, 'ninos');
  s.docentes_m := privado.cantidad(d, 'docentes_m');
  s.docentes_h := privado.cantidad(d, 'docentes_h');
  s.docentes_mayores_m := privado.cantidad(d, 'docentes_mayores_m');
  s.docentes_mayores_h := privado.cantidad(d, 'docentes_mayores_h');
  s.familia_m := privado.cantidad(d, 'familia_m');
  s.familia_h := privado.cantidad(d, 'familia_h');
  s.familia_mayores_m := privado.cantidad(d, 'familia_mayores_m');
  s.familia_mayores_h := privado.cantidad(d, 'familia_mayores_h');
  s.regla_omitida := false;
  s.registrado_en := now();
  if p_personal then s.registrado_por := auth.uid();
  else s.aviso_aceptado_en := now(); s.aviso_version := c.aviso_version; end if;

  -- Datos del plantel
  if coalesce(s.cct, '') !~ '^[0-9]{2}[A-Z]{3}[0-9]{4}[A-Z]$' then e := e || 'El CCT debe tener 10 caracteres, por ejemplo 14EPR0000X.'::text; end if;
  if coalesce(s.nivel, '') not in ('PREESCOLAR', 'PRIMARIA', 'CDC') then e := e || 'Elige el nivel educativo.'::text;
  elsif not coalesce((s.nivel = 'PRIMARIA' and s.tipo_escuela in ('URBANA', 'FEDERAL', 'COLEGIO'))
     or (s.nivel = 'PREESCOLAR' and s.tipo_escuela in ('OFICIAL', 'COLEGIO')) or s.nivel = 'CDC', false) then
    e := e || 'Elige el tipo de escuela.'::text; end if;
  if s.tipo_escuela in ('URBANA', 'CDC') and coalesce(s.numero_escuela, '') !~ '^[0-9]{1,4}$' then
    e := e || case s.tipo_escuela when 'CDC' then 'Escribe el número de CDC.' else 'Escribe el número de escuela urbana.' end; end if;
  if s.escuela is null then e := e || 'Escribe el nombre de la escuela.'::text; end if;
  if coalesce(s.turno, '') not in ('MATUTINO', 'VESPERTINO') then e := e || 'Elige el turno.'::text; end if;
  if s.calle_numero is null then e := e || 'Escribe calle y número.'::text; end if;
  if s.cruces is null then e := e || 'Escribe los cruces.'::text; end if;
  if s.colonia is null then e := e || 'Escribe la colonia.'::text; end if;
  if s.municipio is null then e := e || 'Elige el municipio.'::text;
  elsif s.municipio <> 'GUADALAJARA' then e := e || 'Por ahora solo atendemos planteles ubicados en el municipio de Guadalajara.'::text; end if;
  if s.director is null then e := e || 'Escribe el nombre del director o directora.'::text; end if;
  if coalesce(s.telefono, '') !~ '^[0-9]{10}$' then e := e || 'El teléfono debe tener 10 dígitos.'::text; end if;
  if greatest(length(s.escuela), length(s.calle_numero), length(s.cruces), length(s.colonia), length(s.director)) > 200 then
    e := e || 'Los textos no pueden pasar de 200 caracteres.'::text; end if;

  -- Asistentes
  if least(s.grupos_1, s.grupos_2, s.grupos_3, s.grupos_4, s.grupos_5, s.grupos_6, s.ninas, s.ninos, s.docentes_m, s.docentes_h,
           s.docentes_mayores_m, s.docentes_mayores_h, s.familia_m, s.familia_h, s.familia_mayores_m, s.familia_mayores_h) < 0 then
    e := e || 'Las cantidades deben ser números enteros de 0 a 9999.'::text;
  else
    if s.grupos_1 + s.grupos_2 + s.grupos_3 + s.grupos_4 + s.grupos_5 + s.grupos_6 = 0 then e := e || 'Indica cuántos grupos recibirán el taller.'::text; end if;
    if s.ninas + s.ninos = 0 then e := e || 'Indica cuántas niñas, niños y adolescentes asistirán.'::text; end if;
    if s.docentes_m + s.docentes_h + s.docentes_mayores_m + s.docentes_mayores_h = 0 then e := e || 'Indica cuántos docentes estarán presentes.'::text; end if;
  end if;

  if ta.id is null then e := e || 'Elige un taller o actividad disponible.'::text; end if;
  if not p_personal then
    if coalesce(d ->> 'whatsapp', '') <> 'true' then e := e || 'Confirma que el número tiene WhatsApp.'::text; end if;
    if coalesce(d ->> 'acepta_aviso', '') <> 'true' then e := e || 'Para enviar tu solicitud acepta el aviso de privacidad.'::text; end if;
  end if;
  if cardinality(e) > 0 then return jsonb_build_object('ok', false, 'errores', e); end if;

  -- Dos solicitudes del mismo plantel se atienden una después de la otra
  perform pg_advisory_xact_lock(hashtext(s.cct));

  if not p_personal and (
    select count(*) from public.solicitudes x where x.cct = s.cct and x.tipo_registro = 'docente' and (x.situacion = 'en_espera'
      or exists (select 1 from public.sesiones y where y.solicitud_id = x.id and y.estado <> 'cancelada' and y.fecha >= privado.hoy()))
  ) >= c.max_pendientes_cct then
    return jsonb_build_object('ok', false, 'errores',
      array['Este plantel ya tiene ' || c.max_pendientes_cct || ' solicitudes pendientes. Podrá pedir otra cuando se atienda alguna.']);
  end if;

  -- Regla de dos años por taller, contada hasta el día de la visita
  if not v_exhibicion then
    s.ultima_visita := privado.ultima_visita(s.cct, s.taller_id);
    v_desde := (s.ultima_visita + interval '2 years')::date;
  end if;

  if v_espera then
    if v_desde is null or v_desde <= privado.hoy() then
      return jsonb_build_object('ok', false, 'errores', array['Este plantel puede agendar ese taller; no necesita lista de espera.']);
    end if;
    if exists (select 1 from public.solicitudes x where x.cct = s.cct and x.taller_id = s.taller_id and x.situacion = 'en_espera') then
      return jsonb_build_object('ok', false, 'errores', array['Este plantel ya está en lista de espera para ese taller.']);
    end if;
    s.situacion := 'en_espera';
    s.fecha_estimada := v_desde;
  else
    s.situacion := 'agendada';
    if p_personal and p_omitir and v_desde is not null then
      s.regla_omitida := exists (select 1 from jsonb_array_elements(
        case jsonb_typeof(p_sesiones) when 'array' then p_sesiones else '[]'::jsonb end) x where privado.a_fecha(x ->> 'fecha') < v_desde);
      v_desde := null;
    end if;
    s.ultima_visita := null;
    e := privado.problemas_de_sesiones(p_sesiones, privado.sesiones_necesarias(s.ninas + s.ninos, v_exhibicion), s.turno, not p_personal, v_desde);
    if cardinality(e) > 0 then
      return jsonb_strip_nulls(jsonb_build_object('ok', false, 'errores', e, 'disponible_desde', v_desde));
    end if;
  end if;

  begin
    s.folio := privado.siguiente_folio(case when v_espera then 'LE' when v_exhibicion then 'EX' else 'PE' end);
    insert into public.solicitudes select s.*;
    if not v_espera then perform privado.insertar_sesiones(s, p_sesiones); end if;
  exception when unique_violation then
    get stacked diagnostics v_restriccion = constraint_name;
    if v_restriccion <> 'una_visita_por_dia' then raise; end if;
    return jsonb_build_object('ok', false, 'errores', array['Esa fecha se acaba de ocupar, elige otra.']);
  end;
  return jsonb_strip_nulls(jsonb_build_object('ok', true, 'id', case when p_personal then s.id end, 'folio', s.folio,
    'situacion', s.situacion, 'ultima_visita', s.ultima_visita, 'fecha_estimada', s.fecha_estimada));
end $$;

-- ===== Funciones públicas =====

create function public.horario_publico() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'matutino', jsonb_build_object('primero', to_char(c.matutino_inicio, 'HH24:MI'), 'ultimo', to_char(c.matutino_ultimo, 'HH24:MI')),
    'vespertino', jsonb_build_object('primero', to_char(c.vespertino_inicio, 'HH24:MI'), 'ultimo', to_char(c.vespertino_ultimo, 'HH24:MI')),
    'calendario_desde', c.calendario_desde, 'calendario_hasta', c.calendario_hasta, 'anticipacion_habiles', c.anticipacion_habiles)
  from public.configuracion c
$$;

create function public.fechas_disponibles(p_turno text) returns setof date
language sql stable security definer set search_path = '' as $$
  select g::date from public.configuracion c,
    generate_series(greatest(c.calendario_desde, privado.fecha_minima()), c.calendario_hasta, interval '1 day') g
  where privado.dia_de_turno(g::date, privado.normalizar(p_turno)) and privado.dia_activo(g::date)
    and not exists (select 1 from public.sesiones s where s.fecha = g::date and s.estado <> 'cancelada')
  order by g
$$;

create function public.revisar_regla(p_cct text, p_taller text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('ultima_visita', u, 'disponible_desde', (u + interval '2 years')::date,
    'aplica', coalesce((u + interval '2 years')::date > privado.hoy(), false))
  from (select privado.ultima_visita(privado.normalizar(p_cct), t.id) u from public.talleres t
         where t.id = p_taller and not t.solo_personal) x
$$;

-- La llama la función de servidor enviar_solicitud, después de la verificación anti-robots
create function public.crear_solicitud(p_datos jsonb, p_sesiones jsonb) returns jsonb
language sql security definer set search_path = '' as $$
  select privado.guardar_solicitud(p_datos, p_sesiones, false, false)
$$;
