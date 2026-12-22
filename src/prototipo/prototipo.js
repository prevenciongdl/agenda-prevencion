// PROTOTIPO: se vacía por bloques conforme cada sección pasa a src/modulos. No agregar funciones nuevas aquí.
import { avisar as toast } from '../compartido/avisar'
import { ILUSTRACIONES as ART } from '../compartido/ilustraciones'
import { navegar as go, seccion } from '../compartido/navegacion'
import { restaurarSesion, salir, sesion } from '../compartido/sesion'

// Solo queda el menú, los permisos por sección y la edición de talleres, que usa datos de ejemplo en memoria.

{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SA='superadmin@ejemplo.mx',A1='admin1@ejemplo.mx';

const state={
  role:'docente',user:'',real:null,
  talleres:[
    {id:'teatrino',nombre:'Aprendiendo a cuidarme',corto:'Teatrino',dur:'60 minutos',min:null,img:'',activo:true,admin:false,desc:'Con títeres y un pequeño teatro, niñas y niños aprenden a reconocer situaciones de riesgo, a decir «no» y a pedir ayuda a una persona adulta de confianza.'},
    {id:'bullying',nombre:'Convivencia sin violencia',corto:'Bullying',dur:'60 minutos',min:null,img:'',activo:true,admin:false,desc:'Juegos y dinámicas para identificar el acoso escolar, expresar lo que sienten y resolver conflictos en el grupo sin lastimar a nadie.'},
    {id:'pasi',nombre:'Buscando a tu persona de confianza: Los 5 dedos de mi escudo protector',corto:'PASI',dur:'60 minutos',min:null,img:'',activo:true,admin:false,desc:'Cada dedo de la mano representa a una persona de confianza. Las niñas y los niños arman su escudo protector para saber a quién acudir.'},
    {id:'marcha',nombre:'Marcha exploratoria',corto:'Marcha',dur:'20 minutos',min:20,img:'',activo:true,admin:true,desc:'Recorrido por el entorno del plantel para identificar puntos de riesgo.'},
    {id:'agrupamientos',nombre:'Exhibición de agrupamientos',corto:'Agrupamientos',dur:'60 minutos',min:60,img:'',activo:true,admin:true,desc:'Presentación de los agrupamientos de la corporación ante todo el plantel.'},
    {id:'visita',nombre:'Visita al plantel',corto:'Visita',dur:'Tiempo indefinido',min:0,img:'',activo:true,admin:true,desc:'Visita del personal al plantel sin duración fija.'}
  ]
};
/* Los cambios viven en memoria: se pierden al recargar. En el bloque 5 se guardarán en Supabase. */
const save=()=>{};
const isAdm=()=>state.role!=='docente';

/* Reglas */
const tal=id=>state.talleres.find(t=>t.id===id);
const tl=t=>t?(t.admin?t.nombre:`${t.nombre}; ${t.corto}`):'';
/* Navegación */
const PUB=['inicio','registro','aviso','acceso'],ADM=['catalogo'],SUP=['administradores'],REAL=['agenda','actividad','solicitudes','fechas','estadisticas','historial','contrasena']; // REAL: piden la cuenta del personal
function renderNav(v){
  const L=state.role==='docente'?[['inicio','Talleres'],['registro','Solicitar visita'],['aviso','Aviso de privacidad'],['acceso','Acceso del personal']]
   :[...(state.real?[['agenda','Agenda'],['estadisticas','Estadísticas'],['fechas','Fechas y horarios'],['solicitudes','Solicitudes'],['historial','Historial']]:[]),['catalogo','Talleres'],...(state.real?.rol==='super'?[['administradores','Administradores']]:[]),['inicio','Sitio público']];
  $('#nav').innerHTML=L.map(([h,t])=>`<a href="#${h}"${h===v?' aria-current="page"':''}>${t}</a>`).join('')+(state.real?`<a href="#contrasena"${v==='contrasena'?' aria-current="page"':''}>Contraseña</a>`:'')+(isAdm()?(state.real?'<button type="button" class="xl" id="todo">Descargar todo en Excel</button>':'')+'<button type="button" id="salir">Salir</button>':'');
  $('#proto .roles').hidden=!!state.real;$('#protoReal').hidden=!state.real;
  $$('#proto [data-role]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.role===state.role));
}
function route(){
  let v=location.hash.slice(1)||'inicio';
  if(![...PUB,...ADM,...SUP,...REAL].includes(v))v='inicio';
  if(REAL.includes(v)&&!state.real)v='acceso';
  if(v==='acceso'&&state.real)v='agenda';
  if(state.real?.debeCambiar&&(v==='registro'||!PUB.includes(v)))v='contrasena';
  if(ADM.includes(v)&&!isAdm())v='acceso';
  if(SUP.includes(v)&&state.real?.rol!=='super')v=state.real?'agenda':isAdm()?'catalogo':'acceso';
  seccion.poner(v);
  $$('.view').forEach(s=>s.hidden=s.id!=='v-'+v);
  renderNav(v);
  (R[v]||(()=>{}))();
  if(location.hash!=='#talleres')window.scrollTo(0,0);
}
addEventListener('hashchange',route);
const R={};

/* ===== Imágenes de talleres ===== */
const pic=t=>t.img?`<img src="${esc(t.img)}" alt="">`:ART[t.id]||esc(t.corto);

/* ===== Sesión =====
   Entrar, contraseña y administradores ya son de React. Aquí solo se refleja quién entró. */
sesion.suscribir(()=>{
  const antes=state.real,p=state.real=sesion.leer();
  if(p&&!antes){state.role=p.rol;state.user=p.correo}
  if(!p&&antes)setRole('docente');
});
function setRole(r){if(state.real)return;state.role=r;state.user=r==='super'?SA:r==='admin'?A1:'';save();go(r==='docente'?'inicio':'catalogo')}
document.addEventListener('click',e=>{
  const r=e.target.closest('[data-role]');if(r)setRole(r.dataset.role);
  if(e.target.id==='salir')state.real?salir():setRole('docente');
  if(e.target.id==='todo')todo();
});

/* ===== Talleres ===== */
R.catalogo=()=>{
  const sup=state.role==='super';
  $('#catHint').textContent=sup?'Puedes editar textos e imágenes y habilitar o deshabilitar cada taller. Las actividades marcadas como "solo personal" nunca se muestran a las escuelas.':'Puedes habilitar o deshabilitar talleres. Un taller deshabilitado deja de aparecer en el catálogo y en el formulario de las escuelas. Solo el super administrador edita textos e imágenes.';
  $('#catEd').innerHTML=state.talleres.map(t=>`<div class="box ced${t.activo?'':' offd'}" data-t="${t.id}"><div><div class="pic">${pic(t)}</div>${sup?`<label style="margin-top:10px">Cambiar imagen<input type="file" accept="image/png,image/jpeg,image/webp" data-img="${t.id}"></label>`:''}</div><div><p style="margin-top:0"><span class="pill ${t.activo?'s-atendida':'s-inactiva'}">${t.activo?'Habilitado':'Deshabilitado'}</span>${t.admin?' <span class="pill s-exhibicion">Solo personal</span>':''}</p>${sup?`<div class="g2"><label class="w">Nombre<input value="${esc(t.nombre)}" data-f="nombre"></label><label>Nombre corto<input value="${esc(t.corto)}" data-f="corto"></label><label>Duración<input value="${esc(t.dur)}" data-f="dur"></label><label class="w">Carta descriptiva (finalidad)<textarea data-f="desc">${esc(t.desc)}</textarea></label></div>`:`<h3 style="margin-top:0">${esc(tl(t))}</h3><p>${esc(t.desc)}</p><p><b>Duración:</b> ${esc(t.dur)}</p>`}<div class="acts" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">${sup?`<button class="btn pri sm" type="button" data-save="${t.id}">Guardar cambios</button>`:''}<button class="btn sm" type="button" data-tog="${t.id}">${t.activo?'Deshabilitar':'Habilitar'}</button></div></div></div>`).join('');
};
$('#catEd').addEventListener('click',e=>{
  const b=e.target.closest('[data-save]');if(b){const t=tal(b.dataset.save),box=b.closest('[data-t]');$$('[data-f]',box).forEach(i=>{if(i.value.trim())t[i.dataset.f]=i.value.trim()});save();toast('Taller actualizado');return}
  const g=e.target.closest('[data-tog]');if(g){const t=tal(g.dataset.tog);t.activo=!t.activo;save();toast(`${t.corto}: ${t.activo?'habilitado':'deshabilitado'}`);R.catalogo()}
});
$('#catEd').addEventListener('change',e=>{const id=e.target.dataset.img;if(!id)return;const f=e.target.files[0];if(!f)return;if(f.size>1.5e6){toast('La imagen debe pesar menos de 1.5 MB');return}const r=new FileReader();r.onload=()=>{tal(id).img=r.result;save();R.catalogo();toast('Imagen actualizada')};r.readAsDataURL(f)});

/* Descargar todo */
async function todo(){const {descargarTodo}=await import('../descargas'),r=await descargarTodo();toast(r.ok?'Archivo de Excel listo':r.errores.join(' '))}

/* Arranque */
restaurarSesion().then(route);
}
