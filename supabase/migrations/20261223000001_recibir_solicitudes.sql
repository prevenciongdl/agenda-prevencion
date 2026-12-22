-- Interruptor de la parte pública. Cerrado de inicio: se abre cuando el personal ya pueda atender las solicitudes en la agenda.
alter table public.configuracion add column recibir_solicitudes boolean not null default false;

-- Respuesta de cada envío. Si se corta la conexión, repetirlo devuelve el mismo folio en lugar de duplicar la solicitud.
create table privado.envios (
  clave uuid primary key,
  respuesta jsonb not null,
  creado_en timestamptz not null default now()
);
alter table privado.envios enable row level security;
revoke all on privado.envios from public, anon, authenticated, service_role;

create or replace function public.horario_publico() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'matutino', jsonb_build_object('primero', to_char(c.matutino_inicio, 'HH24:MI'), 'ultimo', to_char(c.matutino_ultimo, 'HH24:MI')),
    'vespertino', jsonb_build_object('primero', to_char(c.vespertino_inicio, 'HH24:MI'), 'ultimo', to_char(c.vespertino_ultimo, 'HH24:MI')),
    'calendario_desde', c.calendario_desde, 'calendario_hasta', c.calendario_hasta, 'anticipacion_habiles', c.anticipacion_habiles,
    'recibe_solicitudes', c.recibir_solicitudes)
  from public.configuracion c
$$;

create or replace function public.crear_solicitud(p_datos jsonb, p_sesiones jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_clave uuid; r jsonb;
begin
  if not (select c.recibir_solicitudes from public.configuracion c) then
    return privado.falla('Las solicitudes en línea todavía no están abiertas.');
  end if;
  if p_datos ->> 'clave' ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then
    v_clave := (p_datos ->> 'clave')::uuid;
    perform pg_advisory_xact_lock(hashtext(v_clave::text));
    select e.respuesta into r from privado.envios e where e.clave = v_clave;
    if found then return r; end if;
  end if;
  r := privado.guardar_solicitud(p_datos, p_sesiones, false, false);
  if v_clave is not null and (r ->> 'ok')::boolean then
    insert into privado.envios (clave, respuesta) values (v_clave, r);
    delete from privado.envios e where e.creado_en < now() - interval '2 days';
  end if;
  return r;
end $$;
