// Pruebas de la base de datos. Usan un PostgreSQL temporal en memoria: no se conectan a Supabase.
// Ejecutar con: npm run probar:bd
import { PGlite } from '@electric-sql/pglite'
import { readdirSync, readFileSync } from 'node:fs'
import { test, before } from 'node:test'
import assert from 'node:assert/strict'

const SUPER = '00000000-0000-0000-0000-000000000001'
const ADMIN = '00000000-0000-0000-0000-000000000002'
const BAJA = '00000000-0000-0000-0000-000000000003'
const AJENO = '00000000-0000-0000-0000-000000000004'
const NUEVO = '00000000-0000-0000-0000-000000000005'
let db

const fijarAhora = t => db.exec(`create or replace function privado.ahora() returns timestamp language sql stable set search_path='' as $$ select timestamp '${t}' $$`)

before(async () => {
  db = new PGlite()
  // Lo mínimo que Supabase ya trae, con sus permisos abiertos de fábrica
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
    create schema auth; grant usage on schema auth to anon, authenticated, service_role;
    create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('prueba.usuario', true), '')::uuid $$;
    create schema storage; grant usage on schema storage to anon, authenticated;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id serial primary key, bucket_id text, name text);
    alter table storage.objects enable row level security;
    grant all on storage.objects to anon, authenticated; grant all on all sequences in schema storage to anon, authenticated;
    insert into auth.users values ('${SUPER}','super@prueba.mx'),('${ADMIN}','admin@prueba.mx'),('${BAJA}','baja@prueba.mx'),('${AJENO}','ajeno@prueba.mx'),('${NUEVO}','nuevo@prueba.mx');`)
  const dir = new URL('../migrations/', import.meta.url)
  for (const f of readdirSync(dir).filter(f => f.endsWith('.sql')).sort()) {
    try { await db.exec(readFileSync(new URL(f, dir), 'utf8')) } catch (e) { throw new Error(`${f}: ${e.message}`) }
  }
  await db.exec(`insert into public.perfiles (id, correo, nombre, rol, activo) values
    ('${SUPER}','super@prueba.mx','Titular','super',true),('${ADMIN}','admin@prueba.mx','Instructora Uno','admin',true),('${BAJA}','baja@prueba.mx','Anterior','admin',false)`)
  await fijarAhora('2027-03-01 08:00') // lunes
  await db.exec('update public.configuracion set recibir_solicitudes = true')
})

// Ejecuta como lo haría la página: con el rol y la cuenta indicados
async function como(rol, usuario, sql, p = []) {
  return db.transaction(async tx => {
    await tx.query(`select set_config('prueba.usuario', $1, true)`, [usuario ?? ''])
    await tx.exec(`set local role ${rol}`)
    return (await tx.query(sql, p)).rows
  })
}
const docente = (sql, p) => como('anon', null, sql, p)
const admin = (sql, p) => como('authenticated', ADMIN, sql, p)
const jefa = (sql, p) => como('authenticated', SUPER, sql, p)
const negado = p => assert.rejects(p, /permission denied|Solo el/)
const J = JSON.stringify

let n = 0
const nuevoCct = () => `14EPR${String(++n).padStart(4, '0')}A`
const datos = (o = {}) => ({
  cct: nuevoCct(), nivel: 'PRIMARIA', tipo_escuela: 'URBANA', numero_escuela: '45', escuela: 'Escuela Niños Héroes', turno: 'MATUTINO',
  calle_numero: 'Medrano 455', cruces: 'Aldama y San Jacinto', colonia: 'Analco', municipio: 'Guadalajara', director: 'José Núñez',
  telefono: '3312345678', grupos_1: 1, ninas: 20, ninos: 20, docentes_m: 2, taller_id: 'teatrino', whatsapp: true, acepta_aviso: true, ...o })
const ses = (...x) => x.map(s => { const [fecha, hora = '09:00'] = s.split(' '); return { fecha, hora } })
const pedir = async (d, s) => (await como('service_role', null, 'select public.crear_solicitud($1,$2) r', [J(d), J(s)]))[0].r
const actividad = async (d, s, omitir = false) => (await admin('select public.registrar_actividad($1,$2,$3) r', [J(d), J(s), omitir]))[0].r
const bien = r => { assert.equal(r.ok, true, J(r)); return r }
const mal = (r, re) => { assert.equal(r.ok, false, J(r)); assert.match(r.errores.join(' | '), re); return r }
const fila = async (sql, p) => (await db.query(sql, p)).rows[0]
const sesionDe = folio => fila('select s.* from sesiones s join solicitudes o on o.id = s.solicitud_id where folio = $1 order by numero', [folio])
const estadoDe = async id => (await admin('select estado from agenda where id = $1', [id]))[0].estado

test('solicitud normal: folio, mayúsculas sin acentos y Ñ', async () => {
  const r = bien(await pedir(datos(), ses('2027-03-09 09:30')))
  assert.equal(r.folio, 'PE-27-0001')
  assert.equal(r.id, undefined)
  const s = await fila('select * from solicitudes where folio = $1', [r.folio])
  assert.equal(s.escuela, 'ESCUELA NIÑOS HEROES'); assert.equal(s.director, 'JOSE NUÑEZ')
  assert.equal(s.registrado_por, null); assert.ok(s.aviso_aceptado_en)
  assert.equal((await sesionDe(r.folio)).hora_fin, '10:30:00')
})

test('una sola visita por día, también si se salta la función', async () => {
  mal(await pedir(datos(), ses('2027-03-09 11:00')), /ya está ocupado/)
  await assert.rejects(db.exec(`insert into sesiones (solicitud_id, numero, total, fecha, hora_inicio, ninas, ninos)
    select solicitud_id, 2, 2, fecha, '11:00', 1, 1 from sesiones limit 1`), /una_visita_por_dia/)
})

test('solo el municipio de Guadalajara', async () => {
  mal(await pedir(datos({ municipio: 'ZAPOPAN' }), ses('2027-03-10')), /Guadalajara/)
  await assert.rejects(db.exec(`update solicitudes set municipio = 'ZAPOPAN'`), /solo_guadalajara/)
})

test('días según el turno', async () => {
  mal(await pedir(datos(), ses('2027-03-12')), /martes a jueves/)
  mal(await pedir(datos({ turno: 'VESPERTINO' }), ses('2027-03-10 15:00')), /lunes o viernes/)
  bien(await pedir(datos({ turno: 'VESPERTINO' }), ses('2027-03-12 16:00')))
})

test('horas cada 30 minutos y dentro del horario', async () => {
  for (const h of ['09:15', '08:30', '11:30', '15:00']) mal(await pedir(datos(), ses('2027-03-10 ' + h)), /no corresponde al horario/)
  mal(await pedir(datos(), ses('2027-03-10 99:99')), /hora de inicio/)
  await assert.rejects(db.exec(`update sesiones set hora_inicio = '09:10'`), /cada_30_minutos/)
})

test('cinco días hábiles de anticipación para docentes', async () => {
  mal(await pedir(datos({ turno: 'VESPERTINO' }), ses('2027-03-05 15:00')), /5 días hábiles/)
  mal(await pedir(datos(), ses('2027-02-23')), /posterior a hoy/)
  const f = (await docente(`select f::text from public.fechas_disponibles('VESPERTINO') f`)).map(x => x.f)
  assert.equal(f[0], '2027-03-08')
})

test('días inactivos: festivos, fines de semana y fuera del calendario', async () => {
  mal(await pedir(datos({ turno: 'VESPERTINO' }), ses('2027-03-15 15:00')), /no está disponible/)
  mal(await actividad(datos(), ses('2027-03-13')), /no está disponible/)
  mal(await pedir(datos(), ses('2028-01-11')), /fuera del calendario/)
})

test('fechas disponibles: no incluye ocupadas ni inactivas', async () => {
  const f = (await docente(`select f::text from public.fechas_disponibles('MATUTINO') f`)).map(x => x.f)
  assert.equal(f[0], '2027-03-10'); assert.ok(!f.includes('2027-09-16')); assert.ok(f.every(x => x.startsWith('2027')))
  assert.equal((await docente(`select * from public.fechas_disponibles('OTRO')`)).length, 0)
})

test('máximo 100 por sesión y reparto exacto', async () => {
  const d = datos({ ninas: 122, ninos: 95 })
  mal(await pedir(d, ses('2027-04-06')), /Elige 3 fechas/)
  mal(await pedir(d, ses('2027-04-06', '2027-04-06', '2027-04-07')), /fecha distinta/)
  const r = bien(await pedir(d, ses('2027-04-08', '2027-04-06', '2027-04-07')))
  const s = (await db.query('select s.*, fecha::text f from sesiones s join solicitudes o on o.id=solicitud_id where folio=$1 order by numero', [r.folio])).rows
  assert.deepEqual(s.map(x => x.ninas + x.ninos), [73, 72, 72]); assert.deepEqual(s.map(x => x.f), ['2027-04-06', '2027-04-07', '2027-04-08'])
  assert.equal(s.reduce((a, x) => a + x.ninas, 0), 122); assert.equal(s.reduce((a, x) => a + x.ninos, 0), 95)
  await assert.rejects(db.exec('update sesiones set ninas = 101'), /maximo_100/)
  bien(await pedir(datos({ ninas: 50, ninos: 50 }), ses('2027-04-13')))
})

test('si una fecha falla no se guarda nada', async () => {
  const antes = await fila('select count(*)::int c from solicitudes')
  mal(await pedir(datos({ ninas: 90, ninos: 90 }), ses('2027-04-14', '2027-04-13')), /ocupado/)
  assert.deepEqual(await fila('select count(*)::int c from solicitudes'), antes)
})

test('regla de dos años por taller, contada al día de la visita', async () => {
  const cct = nuevoCct()
  await db.query(`insert into historial_visitas (cct, taller_id, fecha) values ($1,'teatrino','2025-05-12')`, [cct])
  const r = mal(await pedir(datos({ cct }), ses('2027-05-11')), /a partir del 12\/05\/2027/)
  assert.equal(r.disponible_desde, '2027-05-12')
  const [{ x }] = await docente(`select public.revisar_regla($1,'teatrino') x`, [cct.toLowerCase()])
  assert.deepEqual(x, { ultima_visita: '2025-05-12', disponible_desde: '2027-05-12', aplica: true })
  bien(await pedir(datos({ cct, taller_id: 'bullying' }), ses('2027-05-11')))
  bien(await pedir(datos({ cct }), ses('2027-05-12')))
})

test('una visita agendada también cuenta para los dos años; cancelada, no', async () => {
  const cct = nuevoCct(), r = bien(await pedir(datos({ cct }), ses('2027-06-01')))
  mal(await pedir(datos({ cct }), ses('2027-06-02')), /01\/06\/2029/)
  await admin('select public.cancelar_sesion($1)', [(await sesionDe(r.folio)).id])
  bien(await pedir(datos({ cct }), ses('2027-06-02')))
})

test('máximo dos solicitudes pendientes por CCT', async () => {
  const cct = nuevoCct()
  bien(await pedir(datos({ cct }), ses('2027-06-08'))); bien(await pedir(datos({ cct, taller_id: 'bullying' }), ses('2027-06-09')))
  mal(await pedir(datos({ cct, taller_id: 'pasi' }), ses('2027-06-10')), /2 solicitudes pendientes/)
  bien(await actividad(datos({ cct, taller_id: 'pasi' }), ses('2027-06-10')))
})

test('lista de espera: entrar, agendar con el mismo folio y retirar', async () => {
  const cct = nuevoCct()
  mal(await pedir(datos({ cct, lista_espera: true }), []), /no necesita lista de espera/)
  await db.query(`insert into historial_visitas (cct, taller_id, fecha) values ($1,'pasi','2025-10-14'),($1,'teatrino','2026-10-14')`, [cct])
  const r = bien(await pedir(datos({ cct, taller_id: 'pasi', lista_espera: true }), []))
  assert.equal(r.folio, 'LE-27-0001'); assert.equal(r.fecha_estimada, '2027-10-14')
  mal(await pedir(datos({ cct, taller_id: 'pasi', lista_espera: true }), []), /ya está en lista de espera/)
  const { id } = await fila('select id from solicitudes where folio=$1', [r.folio])
  const agendar = async (f, o) => (await admin('select public.agendar_de_espera($1,$2,$3) r', [id, J(ses(f)), o]))[0].r
  mal(await agendar('2027-10-13', false), /14\/10\/2027/)
  assert.equal(bien(await agendar('2027-10-14', false)).folio, 'LE-27-0001')
  mal(await agendar('2027-10-19', false), /ya no está en lista/)
  const r2 = bien(await pedir(datos({ cct, lista_espera: true }), []))
  const s2 = await fila('select id from solicitudes where folio=$1', [r2.folio])
  bien((await admin('select public.retirar_de_espera($1) r', [s2.id]))[0].r)
})

test('personal: cualquier día activo, omitir la regla y quién registró', async () => {
  const cct = nuevoCct()
  await db.query(`insert into historial_visitas (cct, taller_id, fecha) values ($1,'teatrino','2026-10-14')`, [cct])
  const d = datos({ cct, whatsapp: false, acepta_aviso: false })
  mal(await actividad(d, ses('2027-03-02')), /ya recibió/)
  const r = bien(await actividad(d, ses('2027-03-05'), true)) // viernes en matutino, sin anticipación
  const s = await fila('select * from solicitudes where folio=$1', [r.folio])
  assert.equal(s.regla_omitida, true); assert.equal(s.registrado_por, ADMIN); assert.equal(s.tipo_registro, 'personal')
  mal(await actividad(datos({ ninas: 90, ninos: 90 }), ses('2027-03-03')), /Elige 2 fechas/)
})

test('exhibiciones: sin límite, de 1.º a 6.º, y sin hora de término en visita', async () => {
  const r = bien(await actividad(datos({ taller_id: 'agrupamientos', ninas: 300, ninos: 280, grupos_6: 3 }), ses('2027-03-17')))
  assert.match(r.folio, /^EX-27-/)
  assert.equal((await fila('select grupos_6 from solicitudes where folio=$1', [r.folio])).grupos_6, 3)
  assert.equal(await estadoDe((await sesionDe(r.folio)).id), 'exhibicion')
  const v = bien(await actividad(datos({ taller_id: 'visita' }), ses('2027-03-18')))
  assert.equal((await sesionDe(v.folio)).hora_fin, null)
})

test('docente: sin actividades del personal, ni talleres deshabilitados, ni grados altos', async () => {
  mal(await pedir(datos({ taller_id: 'marcha' }), ses('2027-04-20')), /taller o actividad disponible/)
  bien((await admin(`select public.cambiar_estado_taller('pasi', false) r`))[0].r)
  mal(await pedir(datos({ taller_id: 'pasi' }), ses('2027-04-20')), /taller o actividad disponible/)
  assert.deepEqual((await docente('select id from public.talleres order by orden')).map(x => x.id), ['teatrino', 'bullying'])
  await admin(`select public.cambiar_estado_taller('pasi', true)`)
  const r = bien(await pedir(datos({ grupos_5: 4 }), ses('2027-04-20')))
  assert.equal((await fila('select grupos_5 from solicitudes where folio=$1', [r.folio])).grupos_5, 0)
})

test('datos del plantel: CDC, colegio, cantidades, aviso y datos basura', async () => {
  mal(await pedir(datos({ nivel: 'CDC', numero_escuela: '' }), ses('2027-04-21')), /número de CDC/)
  const r = bien(await pedir(datos({ nivel: 'CDC', tipo_escuela: '', numero_escuela: '7' }), ses('2027-04-21')))
  assert.equal((await fila('select tipo_escuela t from solicitudes where folio=$1', [r.folio])).t, 'CDC')
  mal(await pedir(datos({ nivel: 'PREESCOLAR' }), ses('2027-04-22')), /tipo de escuela/)
  mal(await pedir(datos({ cct: '123' }), ses('2027-04-22')), /CCT/)
  mal(await pedir(datos({ ninas: -5 }), ses('2027-04-22')), /0 a 9999/)
  mal(await pedir(datos({ ninas: 0, ninos: 0 }), ses('2027-04-22')), /cuántas niñas/)
  mal(await pedir(datos({ acepta_aviso: false }), ses('2027-04-22')), /aviso de privacidad/)
  mal(await pedir(datos({ telefono: '33 1234' }), ses('2027-04-22')), /10 dígitos/)
  mal(await pedir(datos({ escuela: 'X'.repeat(201) }), ses('2027-04-22')), /200 caracteres/)
  for (const s of [null, {}, 'x', [1], [null], ses('2027-02-31')]) mal(await pedir(datos(), s), /Elige/)
  for (const d of [null, [], {}]) assert.equal((await pedir(d, ses('2027-04-22'))).ok, false)
})

test('reagendar: naranja en la nueva fecha, la anterior queda libre', async () => {
  const r = bien(await pedir(datos(), ses('2027-04-27'))), { id } = await sesionDe(r.folio)
  const re = async (f, h, o = false) => (await admin('select public.reagendar_sesion($1,$2,$3,$4) r', [id, f, h, o]))[0].r
  mal(await re('2027-04-27', '09:00'), /Cambia la fecha/); mal(await re('2027-04-21', '09:00'), /ocupado/)
  bien(await re('2027-04-27', '10:00')); bien(await re('2027-04-30', '10:30'))
  const s = await sesionDe(r.folio)
  assert.equal(s.hora_fin, '11:30:00'); assert.equal(s.hora_anterior, '10:00:00'); assert.equal(await estadoDe(id), 'reagendada')
  bien(await pedir(datos(), ses('2027-04-27')))
})

test('reagendar respeta la regla de dos años, salvo que se omita', async () => {
  const cct = nuevoCct()
  await db.query(`insert into historial_visitas (cct, taller_id, fecha) values ($1,'teatrino','2025-08-10')`, [cct])
  const r = bien(await pedir(datos({ cct }), ses('2027-08-10'))), { id } = await sesionDe(r.folio)
  mal((await admin(`select public.reagendar_sesion($1,'2027-08-05','09:00') r`, [id]))[0].r, /10\/08\/2027/)
  bien((await admin(`select public.reagendar_sesion($1,'2027-08-05','09:00',true) r`, [id]))[0].r)
  assert.equal((await fila('select regla_omitida o from solicitudes where folio=$1', [r.folio])).o, true)
})

test('atendida automática, y cancelar una visita que no se dio', async () => {
  const cct = nuevoCct(), r = bien(await actividad(datos({ cct }), ses('2027-03-04 09:00'))), { id } = await sesionDe(r.folio)
  await fijarAhora('2027-03-04 09:59'); assert.equal(await estadoDe(id), 'por_atender')
  await fijarAhora('2027-03-04 10:00'); assert.equal(await estadoDe(id), 'atendida')
  mal((await admin(`select public.reagendar_sesion($1,'2027-03-11','09:00') r`, [id]))[0].r, /ya pasó/)
  bien((await admin('select public.cancelar_sesion($1) r', [id]))[0].r)
  assert.equal(await estadoDe(id), 'cancelada')
  assert.equal((await docente(`select public.revisar_regla($1,'teatrino') x`, [cct]))[0].x.ultima_visita, null)
  await fijarAhora('2027-03-01 08:00')
})

test('notas y bitácora: quién, qué y cuándo', async () => {
  const r = bien(await pedir(datos(), ses('2027-04-28'))), { id } = await sesionDe(r.folio)
  bien((await admin('select public.guardar_nota($1,$2) r', [id, 'Pidió cambio, señora Nuño']))[0].r)
  await admin('select public.cancelar_sesion($1)', [id])
  const s = await sesionDe(r.folio)
  assert.equal(s.nota, 'PIDIO CAMBIO, SEÑORA NUÑO'); assert.equal(s.nota_por, ADMIN)
  const b = await admin(`select accion, realizado_por p from bitacora where folio=$1 and tabla='sesiones' order by id`, [r.folio])
  assert.deepEqual(b, [{ accion: 'REGISTRO', p: null }, { accion: 'NOTA ACTUALIZADA', p: ADMIN }, { accion: 'CANCELADA', p: ADMIN }])
})

test('días y calendario SEP', async () => {
  const marcar = async (f, a, m) => (await admin('select public.marcar_dia($1,$2,$3) r', [f, a, m]))[0].r
  mal(await marcar('2027-03-09', false, 'x'), /tiene una visita/)
  bien(await marcar('2027-05-18', false, 'Capacitación'))
  mal(await pedir(datos(), ses('2027-05-18')), /no está disponible/)
  assert.equal((await fila(`select motivo from dias where fecha='2027-05-18'`)).motivo, 'CAPACITACION')
  bien(await marcar('2027-05-18', true)); bien(await pedir(datos(), ses('2027-05-18')))
  const [{ r }] = await admin('select public.cargar_calendario_sep($1) r', [J([{ fecha: '2027-05-05', motivo: 'Suspensión' },
    { desde: '2027-05-17', hasta: '2027-05-19', motivo: 'Prueba' }, { fecha: 'mañana' }, { desde: '2027-07-02', hasta: '2027-07-01' }])])
  assert.deepEqual(r, { ok: true, dias: 4, filas_rechazadas: [3, 4], con_visita: ['2027-05-18'] })
})

test('carga del historial: reconoce talleres, no duplica y explica rechazos', async () => {
  const f = [{ cct: '14epr9001a', escuela: 'Peña', taller: 'Aprendiendo a cuidarme; Teatrino', fecha: '2026-03-10' },
    { cct: '14EPR9001A', taller: 'TEATRINO', fecha: '2026-03-10' }, { cct: 'X', taller: 'PASI', fecha: '2026-03-10' },
    { cct: '14EPR9001A', taller: 'OTRO', fecha: '2026-03-10' }, { cct: '14EPR9001A', taller: 'bullying', fecha: '10/03/2026' }]
  const [{ r }] = await admin('select public.cargar_historial($1) r', [J(f)])
  assert.equal(r.agregadas, 1); assert.equal(r.repetidas, 1)
  assert.deepEqual(r.rechazadas.map(x => x.motivo), ['CCT NO VALIDO', 'TALLER NO RECONOCIDO', 'FECHA NO VALIDA'])
})

test('horario: se puede cambiar y se valida', async () => {
  const h = async (...a) => (await admin('select public.guardar_horario($1,$2,$3,$4) r', a))[0].r
  mal(await h('09:15', '11:00', '15:00', '16:00'), /30 minutos/); mal(await h('12:00', '11:00', '15:00', '16:00'), /30 minutos/)
  bien(await h('08:30', '11:00', '15:00', '16:00'))
  assert.equal((await docente('select public.horario_publico() x'))[0].x.matutino.primero, '08:30')
  bien(await h('09:00', '11:00', '15:00', '16:00'))
})

test('catálogo: solo el super administrador edita; la duración no altera visitas agendadas', async () => {
  const sql = `select public.guardar_taller('teatrino', '{"duracion_min": 45}') r`
  await negado(admin(sql))
  bien((await jefa(sql))[0].r)
  assert.equal((await sesionDe('PE-27-0001')).hora_fin, '10:30:00')
  const r = bien(await pedir(datos(), ses('2027-06-15 09:00'))); assert.equal((await sesionDe(r.folio)).hora_fin, '09:45:00')
  mal((await jefa(`select public.guardar_taller('teatrino', '{"duracion_min": null}') r`))[0].r, /duración/)
})

test('un docente no puede leer datos internos ni usar funciones del personal', async () => {
  for (const t of ['solicitudes', 'sesiones', 'agenda', 'historial_visitas', 'dias', 'bitacora', 'perfiles', 'configuracion'])
    await negado(docente(`select * from public.${t}`))
  await negado(docente('select solo_personal from public.talleres'))
  await negado(docente('select * from privado.contador_folios'))
  await negado(docente(`select public.crear_solicitud('{}','[]')`))
  await negado(docente(`select public.registrar_actividad('{}','[]')`))
  await negado(docente(`insert into public.solicitudes (folio) values ('X')`))
})

test('una cuenta sin perfil o dada de baja no ve ni cambia nada', async () => {
  for (const u of [AJENO, BAJA]) {
    const x = (s, p) => como('authenticated', u, s, p)
    for (const t of ['solicitudes', 'sesiones', 'agenda', 'historial_visitas', 'dias', 'bitacora', 'perfiles', 'configuracion', 'talleres'])
      assert.equal((await x(`select * from public.${t}`)).length, 0, t)
    await negado(x(`select public.registrar_actividad('{}','[]')`)); await negado(x(`select public.marcar_dia('2027-06-29', false)`))
  }
})

test('el personal lee, pero no escribe directo ni toca la bitácora', async () => {
  assert.ok((await admin('select * from public.agenda')).length > 0)
  for (const s of [`update public.sesiones set nota='X'`, 'delete from public.solicitudes', 'delete from public.bitacora', `update public.perfiles set rol='super'`,
    `insert into public.dias (fecha, activo) values ('2027-06-29', false)`]) { await negado(admin(s)); await negado(jefa(s)) }
})

test('todas las funciones y tablas públicas tienen el acceso esperado', async () => {
  const f = (await db.query(`select p.proname n from pg_proc p where p.pronamespace='public'::regnamespace and has_function_privilege('anon', p.oid, 'execute') order by 1`)).rows
  assert.deepEqual(f.map(x => x.n), ['fechas_disponibles', 'horario_publico', 'revisar_regla'])
  const t = (await db.query(`select relname from pg_class where relkind='r' and relnamespace in ('public'::regnamespace,'privado'::regnamespace) and not relrowsecurity`)).rows
  assert.equal(t.length, 0)
})

test('administradores: alta, baja inmediata y solo por el super', async () => {
  await negado(admin(`select public.registrar_administrador('${NUEVO}','Ana')`))
  bien((await jefa(`select public.registrar_administrador('${NUEVO}','Ana Peña') r`))[0].r)
  const ve = async () => (await como('authenticated', NUEVO, 'select 1 from public.perfiles')).length > 0
  assert.equal(await ve(), true)
  bien((await jefa(`select public.cambiar_acceso('${NUEVO}', false) r`))[0].r); assert.equal(await ve(), false)
  mal((await jefa(`select public.cambiar_acceso('${SUPER}', false) r`))[0].r, /No se encontró/)
})

test('imágenes del catálogo: solo el super administrador las sube', async () => {
  const s = `insert into storage.objects (bucket_id, name) values ('talleres','a.png')`
  await assert.rejects(docente(s), /row-level security/); await assert.rejects(admin(s), /row-level security/); await jefa(s)
})

test('restablecer contraseñas: solo el super, solo a administradores, y queda en la bitácora', async () => {
  const sql = id => `select public.anotar_restablecimiento('${id}') r`
  await negado(docente('select public.soy_super()'))
  assert.equal((await admin('select public.soy_super() s'))[0].s, false); assert.equal((await jefa('select public.soy_super() s'))[0].s, true)
  await negado(admin(sql(ADMIN)))
  mal((await jefa(sql(SUPER)))[0].r, /No se encontró/)
  bien((await jefa(sql(ADMIN)))[0].r)
  assert.equal((await fila(`select realizado_por p from bitacora where accion = 'CONTRASEÑA RESTABLECIDA'`)).p, SUPER)
})

test('interruptor: cerrado de inicio y, cerrado, no guarda nada', async () => {
  const abierto = async () => (await docente('select public.horario_publico() x'))[0].x.recibe_solicitudes
  assert.match((await fila(`select column_default d from information_schema.columns where table_name = 'configuracion' and column_name = 'recibir_solicitudes'`)).d, /false/)
  assert.equal(await abierto(), true)
  await db.exec('update public.configuracion set recibir_solicitudes = false')
  const antes = (await fila('select count(*)::int n from solicitudes')).n
  assert.equal(await abierto(), false)
  mal(await pedir(datos(), ses('2027-11-03')), /todavía no están abiertas/)
  assert.equal((await fila('select count(*)::int n from solicitudes')).n, antes)
  await db.exec('update public.configuracion set recibir_solicitudes = true')
})

test('repetir el mismo envío devuelve el mismo folio y no duplica', async () => {
  const clave = '11111111-2222-3333-4444-555555555555', d = datos({ clave }), s = ses('2027-11-04')
  const r = bien(await pedir(d, s))
  assert.deepEqual(await pedir(d, s), r)
  assert.equal((await fila('select count(*)::int n from solicitudes where cct = $1', [d.cct])).n, 1)
  mal(await pedir(datos({ clave: 'no-es-clave' }), s), /ya está ocupado/)
  // Un envío rechazado no se recuerda: se puede corregir y repetir
  const otra = '99999999-2222-3333-4444-555555555555', d2 = datos({ clave: otra })
  mal(await pedir(d2, s), /ya está ocupado/); bien(await pedir(d2, ses('2027-11-09')))
  await negado(docente('select * from privado.envios')); await negado(admin('select * from privado.envios'))
})

test('el catálogo público no muestra actividades del personal ni talleres deshabilitados', async () => {
  const t = await docente('select id from public.talleres order by orden')
  assert.ok(t.length > 0 && t.every(x => !['marcha', 'agrupamientos', 'visita'].includes(x.id)))
  await negado(docente('select actualizado_por from public.talleres'))
})
