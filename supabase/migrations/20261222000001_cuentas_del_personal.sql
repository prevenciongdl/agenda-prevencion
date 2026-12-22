-- Apoyo para la función de servidor administrar_personal

create function public.soy_super() returns boolean
language sql stable security definer set search_path = '' as $$ select privado.es_super() $$;

create function public.anotar_restablecimiento(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.exigir_super();
  if not exists (select 1 from public.perfiles p where p.id = p_id and p.rol = 'admin') then
    return privado.falla('No se encontró al administrador.');
  end if;
  insert into public.bitacora (tabla, registro_id, accion, realizado_por)
  values ('perfiles', p_id::text, 'CONTRASEÑA RESTABLECIDA', auth.uid());
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.soy_super(), public.anotar_restablecimiento(uuid) from public, anon, authenticated, service_role;
grant execute on function public.soy_super(), public.anotar_restablecimiento(uuid) to authenticated;
