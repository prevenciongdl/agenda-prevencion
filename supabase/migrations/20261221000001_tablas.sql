-- Tablas y restricciones. Diseño: docs/BASE_DE_DATOS.md

-- Esquema interno: la página no tiene acceso a él.
create schema if not exists privado;

-- Hora de Guadalajara
create function privado.ahora() returns timestamp
language sql stable set search_path = ''
as $$ select now() at time zone 'America/Mexico_City' $$;

-- MAYÚSCULAS sin acentos; la Ñ se conserva. Un texto vacío se guarda como nulo.
create function privado.normalizar(t text) returns text
language sql immutable set search_path = ''
as $$
  select nullif(btrim(regexp_replace(upper(translate(normalize(t, NFC),
    'áàäâãéèëêíìïîóòöôõúùüûñçÁÀÄÂÃÉÈËÊÍÌÏÎÓÒÖÔÕÚÙÜÛÇ',
    'AAAAAEEEEIIIIOOOOOUUUUÑCAAAAAEEEEIIIIOOOOOUUUUC')), '[ \t]+', ' ', 'g')), '')
$$;

create table public.perfiles (
  id uuid primary key references auth.users (id),
  correo text not null unique check (correo = lower(correo)),
  nombre text not null check (char_length(nombre) between 1 and 200),
  rol text not null default 'admin' check (rol in ('super', 'admin')),
  activo boolean not null default true,
  creado_por uuid references public.perfiles (id),
  creado_en timestamptz not null default now()
);

create table public.talleres (
  id text primary key check (id ~ '^[a-z0-9_]{2,40}$'),
  nombre text not null check (char_length(nombre) between 1 and 200),
  nombre_corto text not null check (char_length(nombre_corto) between 1 and 60),
  descripcion text not null default '' check (char_length(descripcion) <= 5000),
  duracion_min smallint check (duracion_min between 5 and 480),
  imagen text,
  solo_personal boolean not null default false,
  activo boolean not null default true,
  orden smallint not null default 0,
  actualizado_por uuid references public.perfiles (id),
  actualizado_en timestamptz not null default now(),
  -- Solo las actividades del personal pueden no tener hora de término
  constraint duracion_obligatoria check (solo_personal or duracion_min is not null)
);

create table public.configuracion (
  id smallint primary key default 1 check (id = 1),
  matutino_inicio time not null default '09:00',
  matutino_ultimo time not null default '11:00',
  vespertino_inicio time not null default '15:00',
  vespertino_ultimo time not null default '16:00',
  calendario_desde date not null default '2027-01-01',
  calendario_hasta date not null default '2027-12-31',
  anticipacion_habiles smallint not null default 5 check (anticipacion_habiles between 0 and 60),
  max_pendientes_cct smallint not null default 2 check (max_pendientes_cct between 1 and 20),
  aviso_version text not null default 'BORRADOR',
  actualizado_por uuid references public.perfiles (id),
  actualizado_en timestamptz not null default now(),
  constraint horario_en_orden check (matutino_inicio <= matutino_ultimo and vespertino_inicio <= vespertino_ultimo),
  constraint calendario_en_orden check (calendario_desde <= calendario_hasta),
  constraint horario_cada_30 check (
    extract(epoch from matutino_inicio)::int % 1800 = 0 and extract(epoch from matutino_ultimo)::int % 1800 = 0
    and extract(epoch from vespertino_inicio)::int % 1800 = 0 and extract(epoch from vespertino_ultimo)::int % 1800 = 0)
);

-- Solo excepciones: sin fila, el fin de semana es inactivo y los demás días activos.
create table public.dias (
  fecha date primary key,
  activo boolean not null,
  motivo text check (char_length(motivo) <= 500),
  actualizado_por uuid references public.perfiles (id),
  actualizado_en timestamptz not null default now()
);

create table public.solicitudes (
  id uuid primary key default gen_random_uuid(),
  folio text not null unique,
  tipo_registro text not null check (tipo_registro in ('docente', 'personal', 'exhibicion')),
  situacion text not null check (situacion in ('agendada', 'en_espera', 'retirada')),
  taller_id text not null references public.talleres (id),
  cct text not null check (cct ~ '^[0-9]{2}[A-Z]{3}[0-9]{4}[A-Z]$'),
  nivel text not null,
  tipo_escuela text not null,
  numero_escuela text check (numero_escuela ~ '^[0-9]{1,4}$'),
  escuela text not null check (char_length(escuela) <= 200),
  turno text not null check (turno in ('MATUTINO', 'VESPERTINO')),
  calle_numero text not null check (char_length(calle_numero) <= 200),
  cruces text not null check (char_length(cruces) <= 200),
  colonia text not null check (char_length(colonia) <= 200),
  municipio text not null constraint solo_guadalajara check (municipio = 'GUADALAJARA'),
  director text not null check (char_length(director) <= 200),
  telefono text not null check (telefono ~ '^[0-9]{10}$'),
  grupos_1 smallint not null default 0 check (grupos_1 >= 0),
  grupos_2 smallint not null default 0 check (grupos_2 >= 0),
  grupos_3 smallint not null default 0 check (grupos_3 >= 0),
  grupos_4 smallint not null default 0 check (grupos_4 >= 0),
  grupos_5 smallint not null default 0 check (grupos_5 >= 0),
  grupos_6 smallint not null default 0 check (grupos_6 >= 0),
  ninas integer not null default 0 check (ninas >= 0),
  ninos integer not null default 0 check (ninos >= 0),
  docentes_m integer not null default 0 check (docentes_m >= 0),
  docentes_h integer not null default 0 check (docentes_h >= 0),
  docentes_mayores_m integer not null default 0 check (docentes_mayores_m >= 0),
  docentes_mayores_h integer not null default 0 check (docentes_mayores_h >= 0),
  familia_m integer not null default 0 check (familia_m >= 0),
  familia_h integer not null default 0 check (familia_h >= 0),
  familia_mayores_m integer not null default 0 check (familia_mayores_m >= 0),
  familia_mayores_h integer not null default 0 check (familia_mayores_h >= 0),
  ultima_visita date,
  fecha_estimada date,
  regla_omitida boolean not null default false,
  aviso_aceptado_en timestamptz,
  aviso_version text,
  registrado_por uuid references public.perfiles (id),
  registrado_en timestamptz not null default now(),
  constraint tipo_segun_nivel check (
    (nivel = 'PRIMARIA' and tipo_escuela in ('URBANA', 'FEDERAL', 'COLEGIO'))
    or (nivel = 'PREESCOLAR' and tipo_escuela in ('OFICIAL', 'COLEGIO'))
    or (nivel = 'CDC' and tipo_escuela = 'CDC')),
  constraint numero_segun_tipo check ((tipo_escuela in ('URBANA', 'CDC')) = (numero_escuela is not null)),
  constraint con_grupos check (grupos_1 + grupos_2 + grupos_3 + grupos_4 + grupos_5 + grupos_6 > 0),
  constraint con_asistentes check (ninas + ninos > 0),
  constraint con_docentes check (docentes_m + docentes_h + docentes_mayores_m + docentes_mayores_h > 0),
  constraint grados_altos_solo_personal check (
    grupos_4 + grupos_5 + grupos_6 = 0 or (nivel = 'PRIMARIA' and tipo_registro <> 'docente')),
  constraint quien_registra check ((tipo_registro = 'docente') = (registrado_por is null)),
  constraint aviso_obligatorio check (
    tipo_registro <> 'docente' or (aviso_aceptado_en is not null and aviso_version is not null)),
  constraint espera_con_fechas check (
    situacion = 'agendada' or (ultima_visita is not null and fecha_estimada is not null)),
  constraint exhibicion_sin_espera check (tipo_registro <> 'exhibicion' or situacion = 'agendada')
);
create index solicitudes_cct on public.solicitudes (cct, taller_id);
create index solicitudes_taller on public.solicitudes (taller_id);
create unique index una_espera_por_taller on public.solicitudes (cct, taller_id) where situacion = 'en_espera';

create table public.sesiones (
  id uuid primary key default gen_random_uuid(),
  solicitud_id uuid not null references public.solicitudes (id),
  numero smallint not null check (numero >= 1),
  total smallint not null,
  fecha date not null,
  hora_inicio time not null constraint cada_30_minutos check (extract(epoch from hora_inicio)::int % 1800 = 0),
  hora_fin time,
  ninas integer not null check (ninas >= 0),
  ninos integer not null check (ninos >= 0),
  es_exhibicion boolean not null default false,
  estado text not null default 'agendada' check (estado in ('agendada', 'reagendada', 'cancelada')),
  fecha_anterior date,
  hora_anterior time,
  nota text check (char_length(nota) <= 2000),
  nota_por uuid references public.perfiles (id),
  nota_en timestamptz,
  unique (solicitud_id, numero),
  constraint numero_en_total check (numero <= total),
  constraint termina_despues check (hora_fin > hora_inicio),
  constraint maximo_100 check (es_exhibicion or ninas + ninos <= 100),
  constraint reagendada_con_anterior check (
    estado <> 'reagendada' or (fecha_anterior is not null and hora_anterior is not null))
);
-- Una sola visita por día. Las canceladas liberan la fecha.
create unique index una_visita_por_dia on public.sesiones (fecha) where estado <> 'cancelada';

create table public.historial_visitas (
  id bigint generated always as identity primary key,
  cct text not null check (cct ~ '^[0-9]{2}[A-Z]{3}[0-9]{4}[A-Z]$'),
  escuela text check (char_length(escuela) <= 200),
  nivel text check (char_length(nivel) <= 60),
  turno text check (char_length(turno) <= 60),
  taller_id text not null references public.talleres (id),
  fecha date not null,
  cargado_por uuid references public.perfiles (id),
  cargado_en timestamptz not null default now(),
  unique (cct, taller_id, fecha)
);

create table public.bitacora (
  id bigint generated always as identity primary key,
  tabla text not null,
  registro_id text not null,
  folio text,
  accion text not null,
  detalle jsonb,
  realizado_por uuid references public.perfiles (id), -- vacío: docente o carga inicial
  realizado_en timestamptz not null default now()
);
create index bitacora_folio on public.bitacora (folio);

create table privado.contador_folios (
  prefijo text not null,
  anio text not null,
  ultimo integer not null,
  primary key (prefijo, anio)
);

-- Sin políticas todavía: con RLS activo nadie puede leer ni escribir.
alter table public.perfiles enable row level security;
alter table public.talleres enable row level security;
alter table public.configuracion enable row level security;
alter table public.dias enable row level security;
alter table public.solicitudes enable row level security;
alter table public.sesiones enable row level security;
alter table public.historial_visitas enable row level security;
alter table public.bitacora enable row level security;
alter table privado.contador_folios enable row level security;

-- Mayúsculas y sin acentos, sin importar por dónde llegue el dato
create function privado.normalizar_fila() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'solicitudes' then
    new.cct := privado.normalizar(new.cct);
    new.escuela := privado.normalizar(new.escuela);
    new.calle_numero := privado.normalizar(new.calle_numero);
    new.cruces := privado.normalizar(new.cruces);
    new.colonia := privado.normalizar(new.colonia);
    new.municipio := privado.normalizar(new.municipio);
    new.director := privado.normalizar(new.director);
  elsif tg_table_name = 'sesiones' then
    new.nota := privado.normalizar(new.nota);
  elsif tg_table_name = 'dias' then
    new.motivo := privado.normalizar(new.motivo);
  elsif tg_table_name = 'perfiles' then
    new.nombre := privado.normalizar(new.nombre);
  elsif tg_table_name = 'historial_visitas' then
    new.cct := privado.normalizar(new.cct);
    new.escuela := privado.normalizar(new.escuela);
    new.nivel := privado.normalizar(new.nivel);
    new.turno := privado.normalizar(new.turno);
  end if;
  return new;
end $$;

-- Bitácora: guarda solo los campos que cambiaron, con el valor anterior y el nuevo
create function privado.anotar_bitacora() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_new jsonb := to_jsonb(new);
  v_old jsonb;
  v_cambios jsonb;
  v_accion text := 'REGISTRO';
  v_folio text;
begin
  if tg_op = 'UPDATE' then
    v_old := to_jsonb(old);
    select jsonb_object_agg(n.key, jsonb_build_object('antes', v_old -> n.key, 'despues', n.value)) into v_cambios
      from jsonb_each(v_new) n
     where n.value is distinct from v_old -> n.key
       and n.key not in ('actualizado_en', 'actualizado_por', 'nota_en', 'nota_por');
    if v_cambios is null then return null; end if;
    v_accion := case
      when tg_table_name = 'sesiones' and v_cambios ? 'estado' and v_new ->> 'estado' = 'cancelada' then 'CANCELADA'
      when tg_table_name = 'sesiones' and (v_cambios ? 'fecha' or v_cambios ? 'hora_inicio') then 'REAGENDADA'
      when tg_table_name = 'sesiones' and v_cambios ? 'nota' then 'NOTA ACTUALIZADA'
      when tg_table_name = 'solicitudes' and v_new ->> 'situacion' = 'retirada' then 'RETIRADA DE LISTA DE ESPERA'
      when tg_table_name = 'solicitudes' and v_cambios ? 'situacion' then 'AGENDADA DESDE LISTA DE ESPERA'
      else 'MODIFICACION' end;
  elsif tg_table_name = 'solicitudes' and v_new ->> 'situacion' = 'en_espera' then
    v_accion := 'REGISTRO EN LISTA DE ESPERA';
  end if;
  v_folio := coalesce(v_new ->> 'folio',
    (select s.folio from public.solicitudes s where s.id = (v_new ->> 'solicitud_id')::uuid));
  insert into public.bitacora (tabla, registro_id, folio, accion, detalle, realizado_por)
  values (tg_table_name, coalesce(v_new ->> 'id', v_new ->> 'fecha'), v_folio, v_accion, v_cambios,
          (select p.id from public.perfiles p where p.id = auth.uid()));
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['solicitudes', 'sesiones', 'dias', 'perfiles', 'historial_visitas'] loop
    execute format('create trigger normalizar before insert or update on public.%I for each row execute function privado.normalizar_fila()', t);
  end loop;
  foreach t in array array['solicitudes', 'sesiones', 'dias', 'perfiles', 'talleres', 'configuracion'] loop
    execute format('create trigger anotar after insert or update on public.%I for each row execute function privado.anotar_bitacora()', t);
  end loop;
end $$;

-- Agenda con el color ya calculado. Respeta los permisos de quien consulta.
create view public.agenda with (security_invoker = true) as
select se.id, se.solicitud_id, so.folio, se.numero, se.total, se.fecha, se.hora_inicio, se.hora_fin,
  case
    when se.estado = 'cancelada' then 'cancelada'
    when se.es_exhibicion then 'exhibicion'
    when privado.ahora() >= se.fecha + coalesce(se.hora_fin, se.hora_inicio + interval '60 minutes') then 'atendida'
    when se.estado = 'reagendada' then 'reagendada'
    else 'por_atender' end as estado,
  privado.ahora() >= se.fecha + coalesce(se.hora_fin, se.hora_inicio + interval '60 minutes') as ya_paso,
  se.es_exhibicion, se.fecha_anterior, se.hora_anterior,
  se.ninas, se.ninos, se.nota, se.nota_por, se.nota_en,
  so.tipo_registro, so.taller_id, so.cct, so.nivel, so.tipo_escuela, so.numero_escuela, so.escuela, so.turno,
  so.calle_numero, so.cruces, so.colonia, so.municipio, so.director, so.telefono,
  so.grupos_1, so.grupos_2, so.grupos_3, so.grupos_4, so.grupos_5, so.grupos_6,
  so.ninas as ninas_total, so.ninos as ninos_total,
  so.docentes_m, so.docentes_h, so.docentes_mayores_m, so.docentes_mayores_h,
  so.familia_m, so.familia_h, so.familia_mayores_m, so.familia_mayores_h,
  so.regla_omitida, so.registrado_por, so.registrado_en
from public.sesiones se join public.solicitudes so on so.id = se.solicitud_id;
