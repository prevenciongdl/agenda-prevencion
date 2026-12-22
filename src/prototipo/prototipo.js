// PROTOTIPO: se vacía por bloques conforme cada sección pasa a src/modulos. No agregar funciones nuevas aquí.
import { avisar as toast } from '../compartido/avisar'
import { descargarExcel } from '../compartido/excel'
import { fechaCorta as fC } from '../compartido/fechas'
import { ILUSTRACIONES as ART } from '../compartido/ilustraciones'
import { navegar as go, seccion } from '../compartido/navegacion'
import { restaurarSesion, salir, sesion } from '../compartido/sesion'
import { normalizar as norm } from '../compartido/texto'

// Todo lo de este archivo usa datos de ejemplo en memoria, sin base de datos.

new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document,{childList:true,subtree:true})

{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const pd=k=>{const[a,b,c]=k.split('-').map(Number);return new Date(a,b-1,c)};
const MES=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const addY=(k,n)=>{const d=pd(k);d.setFullYear(d.getFullYear()+n);return ymd(d)};
const toMin=h=>{const[a,b]=h.split(':').map(Number);return a*60+b};
const toH=m=>`${pad(Math.floor(m/60))}:${pad(m%60)}`;
const ST={activa:'Activa',inactiva:'Inactiva',por_atender:'Por atender',atendida:'Atendida',reagendada:'Reagendada',cancelada:'Cancelada',exhibicion:'Exhibición'};
const PUBLICO='DOCENTE (FORMULARIO PUBLICO)';

/* Escuelas de ejemplo */
const SC=[
['14DJN0312M','PREESCOLAR','OFICIAL','','JARDIN DE NIÑOS ROSAURA ZAPATA','MATUTINO','AV. HIDALGO 1220','ENTRE GENERAL COSS Y JOSE MARIA VIGIL','LADRON DE GUEVARA','MARIA ELENA RUIZ GOMEZ',[2,2,2],38,35,6,0,1,0,[8,3,1,0]],
['14EPR0789T','PRIMARIA','URBANA','45','ESCUELA URBANA 45 JUSTO SIERRA','MATUTINO','CALLE MEDRANO 455','ENTRE ALDAMA Y SAN JACINTO','SAN JUAN DE DIOS','JOSE LUIS PEREZ NUÑO',[2,2,1],44,49,4,1,0,0,[0,0,0,0]],
['14DPR2201H','PRIMARIA','FEDERAL','','ESCUELA PRIMARIA BENITO JUAREZ','MATUTINO','CALLE ESCORZA 88','ENTRE MORELOS Y PEDRO MORENO','AMERICANA','LAURA PATRICIA DIAZ',[1,1,1],40,37,3,0,0,1,[5,2,0,0]],
['14PJN0451Q','PREESCOLAR','COLEGIO','','COLEGIO LOS PINOS PREESCOLAR','VESPERTINO','CALLE 8 DE JULIO 1400','ENTRE LOS ANGELES Y LA PAZ','MODERNA','SOFIA HERRERA LOPEZ',[1,1,1],22,24,3,0,0,0,[10,4,2,1]],
['14EPR0901B','PRIMARIA','URBANA','112','ESCUELA URBANA 112 NIÑOS HEROES','MATUTINO','CALLE ANALCO 300','ENTRE LOS ANGELES Y GIGANTES','ANALCO','RAUL TORRES MEDINA',[1,1,1],30,28,3,0,0,0,[0,0,0,0]],
['14DPR1055K','PRIMARIA','FEDERAL','','ESCUELA PRIMARIA MIGUEL HIDALGO','MATUTINO','AV. REVOLUCION 2010','ENTRE CALZ. OLIMPICA Y PLAN DE SAN LUIS','OLIMPICA','ANA ISABEL CASTRO',[3,3,3],92,88,9,2,1,0,[6,1,0,0]],
['14DJN0777C','PREESCOLAR','OFICIAL','','JARDIN DE NIÑOS GABRIELA MISTRAL','MATUTINO','CALLE JUAN MANUEL 560','ENTRE PINO SUAREZ Y ALCALDE','CENTRO','CARMEN VELAZQUEZ',[1,2,2],34,31,5,0,0,0,[12,2,3,0]],
['14EPR0333D','PRIMARIA','URBANA','78','ESCUELA URBANA 78 LEONA VICARIO','VESPERTINO','CALLE GIGANTES 1850','ENTRE CALLE 46 Y CALLE 48','OBLATOS','HECTOR RAMIREZ SOLIS',[2,2,2],48,45,5,1,0,0,[0,0,0,0]],
['14DJN0555F','PREESCOLAR','OFICIAL','','JARDIN DE NIÑOS FRIDA KAHLO','MATUTINO','CALLE PABLO VALDEZ 2200','ENTRE CALLE 58 Y CALLE 60','OBLATOS','PATRICIA NAVARRO LUNA',[2,1,2],33,36,5,0,0,0,[9,1,0,0]],
['14DPR0640G','PRIMARIA','FEDERAL','','ESCUELA PRIMARIA JOSEFA ORTIZ','VESPERTINO','CALLE JUAN DE LA BARRERA 1100','ENTRE FRANCISCO SILVA ROMERO Y PATRIA','POLANCO','MIGUEL ANGEL ORTEGA',[2,2,2],50,47,4,2,1,0,[0,0,0,0]],
['14PPR0212J','PRIMARIA','COLEGIO','','COLEGIO SAN ANDRES PRIMARIA','MATUTINO','AV. NIÑOS HEROES 2600','ENTRE TOLSA Y PEDRO BUZETA','JARDINES DEL BOSQUE','VERONICA AGUILAR PAZ',[1,1,1],28,30,3,1,0,0,[4,4,0,0]],
['14EPR0145L','PRIMARIA','URBANA','23','ESCUELA URBANA 23 RAMON CORONA','MATUTINO','CALLE JUAN ALVAREZ 980','ENTRE PEDRO LOZA Y CRUZ VERDE','SANTA TERE','FERNANDO GUZMAN REYES',[2,2,2],52,49,5,1,0,0,[0,0,0,0]],
['14DJN0888N','PREESCOLAR','OFICIAL','','JARDIN DE NIÑOS AMADO NERVO','VESPERTINO','CALLE CANTERA 4500','ENTRE MOLINO Y PIEDRA','HUENTITAN EL ALTO','ROSA ISELA MORA',[1,1,2],26,23,4,0,0,0,[7,2,0,1]],
['14DPR0990P','PRIMARIA','FEDERAL','','ESCUELA PRIMARIA LAZARO CARDENAS','MATUTINO','CALLE 52 1700','ENTRE CALLE 39 Y CALLE 41','OBLATOS','JORGE ALBERTO NUÑEZ',[2,2,2],55,51,6,1,0,0,[0,0,0,0]],
['14DJN0444R','PREESCOLAR','OFICIAL','','JARDIN DE NIÑOS SOR JUANA','MATUTINO','CALLE ARROYO DE LA PRIMAVERA 300','ENTRE GARDENIA Y JAZMIN','POLANCO','LETICIA CAMPOS RIOS',[2,2,1],30,29,5,0,0,0,[11,3,1,0]]
].map((s,i)=>({cct:s[0],nivel:s[1],tipo:s[2],numUrb:s[3],nombre:s[4],turno:s[5],calle:s[6],cruces:s[7],colonia:s[8],municipio:'GUADALAJARA',director:s[9],tel:'33'+String(11112233+i*1111111).slice(0,8),g1:s[10][0],g2:s[10][1],g3:s[10][2],g4:0,g5:0,g6:0,ninas:s[11],ninos:s[12],dm:s[13],dh:s[14],am:s[15],ah:s[16],pm:s[17][0],ph:s[17][1],pam:s[17][2],pah:s[17][3]}));

const mk=(folio,sesion,fecha,hora,i,tallerId,estado,o={})=>{const e={...SC[i],...(o.esc||{})},t=e.ninas+e.ninos,n=+sesion.split('/')[1];return{folio,sesion,fecha,hora,tallerId,estado,antes:o.antes||'',antesHora:o.antesHora||'',menores:o.menores??Math.ceil(t/n),reg:o.reg||'2026-12-10',por:o.por||PUBLICO,tipoReg:o.tipoReg||'docente',nota:o.nota||null,log:o.log||[{cuando:fC(o.reg||'2026-12-10')+' 10:15',por:o.por||PUBLICO,accion:'REGISTRO'}],esc:e}};
const SA='superadmin@ejemplo.mx',A1='admin1@ejemplo.mx',A2='admin2@ejemplo.mx';

const state={
  role:'docente',user:'',real:null,hoy:'2027-03-01',
  horario:{mi:'09:00',mf:'11:00',vi:'15:00',vf:'16:00',dur:60},
  over:{'2027-02-19':'inactiva','2027-03-12':'inactiva'},
  motivos:{'2027-02-19':{texto:'PERSONAL EN CAPACITACION',por:SA,cuando:'05/02/2027 09:40'},'2027-03-12':{texto:'APOYO A EVENTO INSTITUCIONAL',por:A1,cuando:'20/02/2027 13:05'}},
  talleres:[
    {id:'teatrino',nombre:'Aprendiendo a cuidarme',corto:'Teatrino',dur:'60 minutos',min:null,img:'',activo:true,admin:false,desc:'Con títeres y un pequeño teatro, niñas y niños aprenden a reconocer situaciones de riesgo, a decir «no» y a pedir ayuda a una persona adulta de confianza.'},
    {id:'bullying',nombre:'Convivencia sin violencia',corto:'Bullying',dur:'60 minutos',min:null,img:'',activo:true,admin:false,desc:'Juegos y dinámicas para identificar el acoso escolar, expresar lo que sienten y resolver conflictos en el grupo sin lastimar a nadie.'},
    {id:'pasi',nombre:'Buscando a tu persona de confianza: Los 5 dedos de mi escudo protector',corto:'PASI',dur:'60 minutos',min:null,img:'',activo:true,admin:false,desc:'Cada dedo de la mano representa a una persona de confianza. Las niñas y los niños arman su escudo protector para saber a quién acudir.'},
    {id:'marcha',nombre:'Marcha exploratoria',corto:'Marcha',dur:'20 minutos',min:20,img:'',activo:true,admin:true,desc:'Recorrido por el entorno del plantel para identificar puntos de riesgo.'},
    {id:'agrupamientos',nombre:'Exhibición de agrupamientos',corto:'Agrupamientos',dur:'60 minutos',min:60,img:'',activo:true,admin:true,desc:'Presentación de los agrupamientos de la corporación ante todo el plantel.'},
    {id:'visita',nombre:'Visita al plantel',corto:'Visita',dur:'Tiempo indefinido',min:0,img:'',activo:true,admin:true,desc:'Visita del personal al plantel sin duración fija.'}
  ],
  citas:[
    mk('PE-27-0001','1/1','2027-01-12','09:00',0,'teatrino','por_atender'),
    mk('PE-27-0002','1/1','2027-01-13','10:00',1,'bullying','por_atender'),
    mk('PE-27-0003','1/1','2027-01-14','09:30',2,'pasi','por_atender'),
    mk('PE-27-0004','1/1','2027-01-15','15:00',3,'teatrino','por_atender'),
    mk('PE-27-0005','1/1','2027-01-19','09:00',4,'bullying','por_atender'),
    mk('PE-27-0006','1/2','2027-01-20','09:00',5,'teatrino','por_atender',{menores:90}),
    mk('PE-27-0006','2/2','2027-01-21','09:00',5,'teatrino','por_atender',{menores:90}),
    mk('PE-27-0007','1/1','2027-01-25','15:30',7,'pasi','por_atender'),
    mk('PE-27-0008','1/1','2027-01-27','10:30',8,'teatrino','por_atender'),
    mk('PE-27-0009','1/1','2027-01-29','16:00',9,'bullying','por_atender'),
    mk('PE-27-0010','1/1','2027-02-02','09:00',10,'teatrino','por_atender'),
    mk('PE-27-0011','1/2','2027-02-04','11:00',11,'teatrino','por_atender',{menores:51}),
    mk('PE-27-0011','2/2','2027-02-09','09:00',11,'teatrino','por_atender',{menores:50}),
    mk('PE-27-0012','1/1','2027-02-08','15:00',12,'pasi','por_atender'),
    mk('PE-27-0013','1/2','2027-02-10','09:30',13,'bullying','por_atender',{menores:53}),
    mk('PE-27-0013','2/2','2027-02-25','09:30',13,'bullying','por_atender',{menores:53}),
    mk('PE-27-0014','1/1','2027-02-11','10:00',14,'teatrino','reagendada',{antes:'2027-02-03',antesHora:'09:00',log:[{cuando:'15/12/2026 11:20',por:PUBLICO,accion:'REGISTRO'},{cuando:'28/01/2027 12:02',por:A2,accion:'REAGENDADA DEL 03/02/2027 09:00 AL 11/02/2027 10:00'}]}),
    mk('PE-27-0015','1/1','2027-02-16','09:00',6,'bullying','cancelada',{nota:{texto:'LA ESCUELA SUSPENDIO CLASES POR JUNTA DE CONSEJO. PIDE REAGENDAR EN ABRIL.',por:A1,cuando:'15/02/2027 08:30'},log:[{cuando:'18/12/2026 09:10',por:PUBLICO,accion:'REGISTRO'},{cuando:'15/02/2027 08:28',por:A1,accion:'CANCELADA'},{cuando:'15/02/2027 08:30',por:A1,accion:'NOTA ACTUALIZADA'}]}),
    mk('EX-27-0001','1/1','2027-02-17','09:00',6,'agrupamientos','exhibicion',{por:SA,tipoReg:'exhibicion',esc:{g4:0,g5:0,g6:0,ninas:34,ninos:31,pm:20,ph:6},menores:65,nota:{texto:'SE PRESENTO EL AGRUPAMIENTO CANINO. LA DIRECTORA PIDE REPETIR EN EL CICLO SIGUIENTE.',por:SA,cuando:'17/02/2027 12:10'},log:[{cuando:'01/02/2027 10:00',por:SA,accion:'REGISTRO DE EXHIBICION'},{cuando:'17/02/2027 12:10',por:SA,accion:'NOTA ACTUALIZADA'}]}),
    mk('PE-27-0016','1/1','2027-03-02','09:00',1,'teatrino','por_atender'),
    mk('PE-27-0017','1/1','2027-03-04','10:30',2,'bullying','reagendada',{antes:'2027-03-03',antesHora:'09:00',log:[{cuando:'20/12/2026 16:40',por:PUBLICO,accion:'REGISTRO'},{cuando:'22/02/2027 10:12',por:A1,accion:'REAGENDADA DEL 03/03/2027 09:00 AL 04/03/2027 10:30'}]}),
    mk('PE-27-0018','1/1','2027-03-05','15:00',3,'bullying','por_atender'),
    mk('EX-27-0002','1/1','2027-03-09','10:00',9,'marcha','exhibicion',{por:A1,tipoReg:'exhibicion',esc:{turno:'MATUTINO',g4:2,g5:2,g6:2,ninas:98,ninos:94},menores:192,log:[{cuando:'24/02/2027 09:00',por:A1,accion:'REGISTRO DE EXHIBICION'}]}),
    mk('PE-27-0019','1/2','2027-03-10','09:00',5,'bullying','por_atender',{menores:90}),
    mk('PE-27-0019','2/2','2027-03-11','09:00',5,'bullying','por_atender',{menores:90})
  ],
  espera:[
    {folio:'LE-27-0001',tallerId:'pasi',ultima:'2025-10-14',estimada:'2027-10-14',solicitud:'2026-12-11',por:PUBLICO,esc:SC[1]}
  ],
  historial:[
    {cct:'14EPR0901B',escuela:'ESCUELA URBANA 112 NIÑOS HEROES',nivel:'PRIMARIA',turno:'MATUTINO',taller:'teatrino',fecha:'2026-03-10'},
    {cct:'14EPR0789T',escuela:'ESCUELA URBANA 45 JUSTO SIERRA',nivel:'PRIMARIA',turno:'MATUTINO',taller:'pasi',fecha:'2025-10-14'},
    {cct:'14DJN0312M',escuela:'JARDIN DE NIÑOS ROSAURA ZAPATA',nivel:'PREESCOLAR',turno:'MATUTINO',taller:'bullying',fecha:'2025-05-20'},
    {cct:'14DPR2201H',escuela:'ESCUELA PRIMARIA BENITO JUAREZ',nivel:'PRIMARIA',turno:'MATUTINO',taller:'teatrino',fecha:'2024-11-12'},
    {cct:'14PJN0451Q',escuela:'COLEGIO LOS PINOS PREESCOLAR',nivel:'PREESCOLAR',turno:'VESPERTINO',taller:'pasi',fecha:'2026-09-04'},
    {cct:'14DJN0777C',escuela:'JARDIN DE NIÑOS GABRIELA MISTRAL',nivel:'PREESCOLAR',turno:'MATUTINO',taller:'teatrino',fecha:'2026-02-17'},
    {cct:'14DPR1055K',escuela:'ESCUELA PRIMARIA MIGUEL HIDALGO',nivel:'PRIMARIA',turno:'MATUTINO',taller:'pasi',fecha:'2025-06-03'}
  ]
};
/* Descargas */
const descargar=(filename,blob)=>{const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)};
/* SheetJS se carga solo cuando se necesita, para que la página abra más rápido. */
let XLSX=null;
const cargarXlsx=async()=>{try{XLSX??=await import('xlsx')}catch(_){}return !!XLSX};
/* Los datos viven en memoria: se pierden al recargar. En la etapa 3 se guardarán en Supabase. */
const save=()=>{};
const isAdm=()=>state.role!=='docente';

/* Reglas */
const tal=id=>state.talleres.find(t=>t.id===id);
const tl=t=>t?(t.admin?t.nombre:`${t.nombre}; ${t.corto}`):'';
const durOf=tid=>{const t=tal(tid);return t&&t.admin?t.min:+state.horario.dur};
const isPast=c=>{const d=pd(c.fecha);d.setMinutes(toMin(c.hora)+(durOf(c.tallerId)||60));const n=pd(state.hoy);n.setHours(12);return d<=n};
const estadoCita=c=>c.estado==='cancelada'||c.estado==='exhibicion'?c.estado:isPast(c)?'atendida':c.estado;
/* Navegación */
const PUB=['inicio','registro','aviso','acceso'],ADM=['estadisticas','historial','catalogo'],SUP=['administradores'],REAL=['agenda','actividad','solicitudes','fechas','contrasena']; // REAL: piden la cuenta del personal
function renderNav(v){
  const L=state.role==='docente'?[['inicio','Talleres'],['registro','Solicitar visita'],['aviso','Aviso de privacidad'],['acceso','Acceso del personal']]
   :[...(state.real?[['agenda','Agenda']]:[]),['estadisticas','Estadísticas'],...(state.real?[['fechas','Fechas y horarios'],['solicitudes','Solicitudes']]:[]),['historial','Historial'],['catalogo','Talleres'],...(state.real?.rol==='super'?[['administradores','Administradores']]:[]),['inicio','Sitio público']];
  $('#nav').innerHTML=L.map(([h,t])=>`<a href="#${h}"${h===v?' aria-current="page"':''}>${t}</a>`).join('')+(state.real?`<a href="#contrasena"${v==='contrasena'?' aria-current="page"':''}>Contraseña</a>`:'')+(isAdm()?(state.real?'<button type="button" class="xl" data-xl="todo">Descargar todo en Excel</button>':'')+'<button type="button" id="salir">Salir</button>':'');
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
  if(SUP.includes(v)&&state.real?.rol!=='super')v=state.real?'agenda':isAdm()?'estadisticas':'acceso';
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
function setRole(r){if(state.real)return;state.role=r;state.user=r==='super'?SA:r==='admin'?A1:'';save();go(r==='docente'?'inicio':'estadisticas')}
document.addEventListener('click',e=>{
  const r=e.target.closest('[data-role]');if(r)setRole(r.dataset.role);
  if(e.target.id==='salir')state.real?salir():setRole('docente');
  const x=e.target.closest('[data-xl]');if(x)xl(x.dataset.xl);
});

/* ===== Estadísticas ===== */
const LEG=['activa','inactiva','por_atender','atendida','reagendada','cancelada','exhibicion'];
const SEL={desde:0,hasta:1,inc:false};
R.estadisticas=()=>{
  $('#desde').innerHTML=MES.map((m,i)=>`<option value="${i}"${i===SEL.desde?' selected':''}>${m} 2027</option>`).join('');
  $('#hasta').innerHTML=MES.map((m,i)=>`<option value="${i}"${i===SEL.hasta?' selected':''}>${m} 2027</option>`).join('');
  $('#incEx').checked=SEL.inc;renderEst();
};
['desde','hasta'].forEach(id=>$('#'+id).addEventListener('change',e=>{SEL[id]=+e.target.value;if(SEL.desde>SEL.hasta){if(id==='desde')SEL.hasta=SEL.desde;else SEL.desde=SEL.hasta;R.estadisticas()}else renderEst()}));
$('#incEx').addEventListener('change',e=>{SEL.inc=e.target.checked;renderEst()});
function estData(){
  const inM=c=>{const m=pd(c.fecha).getMonth();return m>=SEL.desde&&m<=SEL.hasta};
  const ok=state.citas.filter(c=>inM(c)&&(estadoCita(c)==='atendida'||(SEL.inc&&c.estado==='exhibicion'&&isPast(c))));
  const T={visitas:ok.length,escuelas:new Set(ok.map(c=>c.esc.cct+c.esc.nivel)).size,ninas:0,ninos:0,dm:0,dh:0,am:0,ah:0,pm:0,ph:0,pam:0,pah:0};
  const by=(f,v=()=>1)=>{const o={};ok.forEach(c=>{const k=f(c);o[k]=(o[k]||0)+v(c)});return Object.entries(o).sort((a,b)=>b[1]-a[1])};
  ok.forEach(c=>{const e=c.esc,t=e.ninas+e.ninos||1,r=c.menores/t;T.ninas+=Math.round(e.ninas*r);T.ninos+=Math.round(e.ninos*r);['dm','dh','am','ah','pm','ph','pam','pah'].forEach(x=>T[x]+=e[x]||0)});
  const nna=c=>c.menores;
  const meses=[];for(let m=SEL.desde;m<=SEL.hasta;m++)meses.push([MES[m],ok.filter(c=>pd(c.fecha).getMonth()===m).reduce((s,c)=>s+c.menores,0)]);
  const all=state.citas.filter(inM),est=LEG.slice(2).map(s=>[ST[s],all.filter(c=>estadoCita(c)===s).length]);
  return{ok,T,meses,est,
    colV:by(c=>c.esc.colonia),colN:by(c=>c.esc.colonia,nna),
    talV:by(c=>tal(c.tallerId)?.corto||''),talN:by(c=>tal(c.tallerId)?.corto||'',nna),
    nivel:by(c=>c.esc.nivel,nna),turno:by(c=>c.esc.turno),tipo:by(c=>c.esc.tipo),
    solCol:Object.entries(all.reduce((o,c)=>{o[c.esc.colonia]=(o[c.esc.colonia]||0)+1;return o},{})).sort((a,b)=>b[1]-a[1])};
}
const bars=(rows,unit='')=>{if(!rows.length)return '<p class="hint">Sin datos en este periodo.</p>';const mx=Math.max(...rows.map(r=>r[1]),1);return rows.slice(0,10).map(([l,v])=>`<div class="br" title="${esc(l)}: ${v.toLocaleString('es-MX')}${unit}"><span class="lab">${esc(l)}</span><span class="trk"><i style="width:${v/mx*100}%"></i></span><b>${v.toLocaleString('es-MX')}</b></div>`).join('')};
let EST=null;
const chart=(c,i)=>`<section class="chart"><div class="bar" style="margin:0"><h3>${esc(c.t)}</h3><button class="btn sm" type="button" data-png="${i}">Descargar imagen</button></div><p class="hint">${esc(c.s)}</p>${bars(c.rows)}</section>`;
function renderEst(){
  const D=estData(),T=D.T,per=SEL.desde===SEL.hasta?`${MES[SEL.desde]} 2027`:`${MES[SEL.desde]} a ${MES[SEL.hasta].toLowerCase()} 2027`;
  const nna=T.ninas+T.ninos,doc=T.dm+T.dh+T.am+T.ah,pad_=T.pm+T.ph+T.pam+T.pah;
  const top=D.colV[0],topT=D.talV[0];
  const title=nna?`${nna.toLocaleString('es-MX')} niñas, niños y adolescentes atendidos`:'Estadísticas';
  $('#estTitle').textContent=title;
  const kpis=[
    ['hero',nna,'Niñas, niños y adolescentes',`${T.ninas} niñas · ${T.ninos} niños · ${per}`],
    ['',T.visitas,'Visitas atendidas',`${T.escuelas} escuelas distintas`],
    ['',doc,'Docentes',`${T.dm+T.am} mujeres · ${T.dh+T.ah} hombres`],
    ['',pad_,'Madres y padres',`${T.pm+T.pam} mujeres · ${T.ph+T.pah} hombres`],
    ['',D.colV.length,'Colonias alcanzadas',top?`Más visitada: ${top[0]}`:''],
    ['',topT?topT[1]:0,'Visitas del taller más popular',topT?topT[0]:'']
  ];
  $('#kpis').innerHTML=kpis.map(([c,v,l,s])=>`<div class="kpi ${c}"><b>${Number(v).toLocaleString('es-MX')}</b><span>${esc(l)}</span><small>${esc(s)}</small></div>`).join('');
  const charts=[
    {t:'Colonias con más visitas atendidas',s:`Número de visitas por colonia · ${per}`,rows:D.colV},
    {t:'Colonias con más solicitudes',s:'Todas las solicitudes del periodo, atendidas o no',rows:D.solCol},
    {t:'Talleres más populares',s:'Visitas atendidas por taller o actividad',rows:D.talV},
    {t:'Niñas, niños y adolescentes por taller',s:'Asistentes atendidos en cada taller',rows:D.talN},
    {t:'Asistentes atendidos por mes',s:'Niñas, niños y adolescentes',rows:D.meses},
    {t:'Asistentes por grupo',s:'Suma de todas las visitas del periodo',rows:[['Niñas',T.ninas],['Niños',T.ninos],['Docentes mujeres 18 a 59',T.dm],['Docentes hombres 18 a 59',T.dh],['Docentes 60 a 100',T.am+T.ah],['Madres 18 a 59',T.pm],['Padres 18 a 59',T.ph],['Madres y padres 60 a 100',T.pam+T.pah]]},
    {t:'Nivel educativo',s:'Niñas, niños y adolescentes atendidos',rows:D.nivel},
    {t:'Tipo de escuela',s:'Visitas atendidas',rows:D.tipo},
    {t:'Turno',s:'Visitas atendidas',rows:D.turno},
    {t:'Estado de las solicitudes del periodo',s:'Incluye las que aún no se atienden',rows:D.est.filter(r=>r[1])}
  ];
  EST={title,per,kpis,charts};
  $('#charts').innerHTML=charts.map(chart).join('');
}
$('#charts').addEventListener('click',e=>{const b=e.target.closest('[data-png]');if(b&&EST){const c=EST.charts[+b.dataset.png];png(`grafica_${norm(c.t).toLowerCase().replace(/[^a-z0-9ñ]+/g,'_')}.png`,{charts:[c]})}});
$('#pngAll').addEventListener('click',()=>{if(EST)png('estadisticas_talleres.png',{kpis:EST.kpis,charts:EST.charts})});

/* Imagen de gráficas (PNG) */
function wrapTxt(x,t,w){const out=[];let line='';String(t).split(' ').forEach(wd=>{const tst=line?line+' '+wd:wd;if(x.measureText(tst).width>w&&line){out.push(line);line=wd}else line=tst});if(line)out.push(line);return out}
async function png(name,{kpis,charts}){
  try{await Promise.race([document.fonts?.ready,new Promise(r=>setTimeout(r,1200))])}catch(_){}
  const W=1400,P=56,HF='"Baloo 2",system-ui,sans-serif',BF='"Nunito Sans",system-ui,sans-serif',INK='#141830',MUT='#555c75',BLUE='#2346d8',LINE='#dde1ec';
  const cv=document.createElement('canvas'),x=cv.getContext('2d');
  const rowsH=c=>Math.max(1,Math.min(10,c.rows.length))*40;
  const chH=c=>96+rowsH(c)+28;
  const colW=charts.length>1?(W-P*2-32)/2:W-P*2;
  let h=P+150+(kpis?190:0);
  const pos=[];let colY=[h,h];
  charts.forEach((c,i)=>{const col=charts.length>1?(colY[0]<=colY[1]?0:1):0;pos.push([P+col*(colW+32),colY[col]]);colY[col]+=chH(c)+28});
  h=Math.max(...colY)+60;
  cv.width=W;cv.height=h;
  x.fillStyle='#fff';x.fillRect(0,0,W,h);
  x.fillStyle=BLUE;x.fillRect(0,0,W,12);
  x.fillStyle=INK;x.font=`800 46px ${HF}`;x.textBaseline='top';x.fillText(EST.title,P,P);
  x.fillStyle=MUT;x.font=`600 22px ${BF}`;x.fillText(`Prevención Estudiantil · ${EST.per} · generado el ${fC(state.hoy)}`,P,P+62);
  if(kpis){const kw=(W-P*2-5*16)/6;kpis.forEach(([c,v,l,s],i)=>{const kx=P+i*(kw+16),ky=P+120;x.fillStyle=c?BLUE:'#f5f6fb';x.beginPath();x.roundRect(kx,ky,kw,160,16);x.fill();x.fillStyle=c?'#fff':INK;x.font=`800 44px ${HF}`;x.fillText(Number(v).toLocaleString('es-MX'),kx+16,ky+16);x.font=`800 18px ${BF}`;wrapTxt(x,l,kw-32).slice(0,2).forEach((ln,j)=>x.fillText(ln,kx+16,ky+70+j*22));x.font=`600 14px ${BF}`;x.fillStyle=c?'#dfe5ff':MUT;wrapTxt(x,s,kw-32).slice(0,2).forEach((ln,j)=>x.fillText(ln,kx+16,ky+116+j*18))})}
  charts.forEach((c,i)=>{
    const [cx,cy]=pos[i];
    x.strokeStyle=LINE;x.lineWidth=2;x.beginPath();x.roundRect(cx,cy,colW,chH(c),16);x.stroke();
    x.fillStyle=INK;x.font=`800 26px ${HF}`;x.fillText(c.t,cx+20,cy+18);
    x.fillStyle=MUT;x.font=`600 16px ${BF}`;x.fillText(c.s,cx+20,cy+54);
    const rows=c.rows.slice(0,10),mx=Math.max(1,...rows.map(r=>r[1])),lw=Math.min(260,colW*.38),bx=cx+20+lw+12,bw=colW-40-lw-12-70;
    if(!rows.length){x.fillText('Sin datos en este periodo.',cx+20,cy+96);return}
    rows.forEach(([l,v],j)=>{const ry=cy+96+j*40;x.fillStyle=INK;x.font=`700 15px ${BF}`;const ls=wrapTxt(x,l,lw);x.fillText(ls[0]+(ls.length>1?'…':''),cx+20,ry+3);x.fillStyle=LINE;x.fillRect(bx,ry-2,1,26);x.fillStyle=BLUE;const w=Math.max(2,v/mx*bw);x.beginPath();x.roundRect(bx,ry,w,22,[0,4,4,0]);x.fill();x.fillStyle=INK;x.font=`800 16px ${BF}`;x.fillText(v.toLocaleString('es-MX'),bx+w+10,ry+3)});
  });
  const b64=atob(cv.toDataURL('image/png').split(',')[1]),u8=new Uint8Array(b64.length);for(let i=0;i<b64.length;i++)u8[i]=b64.charCodeAt(i);const blob=new Blob([u8],{type:'image/png'});
  descargar(name,blob);toast('Imagen lista');
}

/* ===== Lectura de Excel (historial) ===== */
const parseFecha=fe=>{if(typeof fe==='number'){const p=XLSX.SSF.parse_date_code(fe);return ymd(new Date(p.y,p.m-1,p.d))}const s=String(fe).trim();let m;if(m=s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/))return `${m[3]}-${pad(m[2])}-${pad(m[1])}`;if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s;return ''};
const getter=r=>key=>{const kk=Object.keys(r).find(x=>norm(x).replace(/\s+/g,'')===key);return kk?r[kk]:''};
/* raw: en un CSV deja las fechas como texto; si no, 04/10 se leería como 10 de abril */
async function readXl(f){const wb=XLSX.read(await f.arrayBuffer(),{raw:true});return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:''})}
/* ===== Historial ===== */
R.historial=()=>{
  const r=state.historial.slice().sort((a,b)=>a.fecha<b.fecha?1:-1);
  $('#tHis').innerHTML='<thead><tr><th>CCT</th><th>Escuela</th><th>Nivel</th><th>Turno</th><th>Taller</th><th>Fecha</th><th>Puede repetir ese taller desde</th></tr></thead><tbody>'+r.map(h=>`<tr><td>${esc(h.cct)}</td><td>${esc(h.escuela)}</td><td>${esc(h.nivel)}</td><td>${esc(h.turno)}</td><td>${esc(tal(h.taller)?.corto||h.taller)}</td><td>${fC(h.fecha)}</td><td>${fC(addY(h.fecha,2))}</td></tr>`).join('')+'</tbody>';
};
const matchT=s=>{s=norm(s);return /TEATRINO|CUIDARME/.test(s)?'teatrino':/BULLY|CONVIVENCIA/.test(s)?'bullying':/PASI|CONFIANZA|ESCUDO/.test(s)?'pasi':''};
$('#hfile').addEventListener('change',async e=>{
  const f=e.target.files[0];if(!f)return;
  if(!await cargarXlsx()){$('#hmsg').textContent='No se pudo cargar la herramienta de Excel. Revisa tu conexión e intenta de nuevo.';return}
  try{
    const rows=await readXl(f);let ok=0,bad=0;
    rows.forEach(r=>{const g=getter(r),k=parseFecha(g('FECHA')),cct=norm(String(g('CCT'))).trim(),t=matchT(String(g('TALLER')));if(!cct||!k||!t){bad++;return}state.historial.push({cct,escuela:norm(String(g('ESCUELA'))),nivel:norm(String(g('NIVEL'))),turno:norm(String(g('TURNO'))),taller:t,fecha:k});ok++});
    $('#hmsg').textContent=`Se agregaron ${ok} registros${bad?` y se omitieron ${bad} filas incompletas`:''}.`;save();R.historial();
  }catch(err){$('#hmsg').textContent='No se pudo leer el archivo. Revisa que sea un Excel con las columnas indicadas.'}
  e.target.value='';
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

/* ===== Excel ===== */
const rowsHis=()=>state.historial.map(h=>({CCT:h.cct,ESCUELA:h.escuela,NIVEL:h.nivel,TURNO:h.turno,TALLER:tl(tal(h.taller)),FECHA:fC(h.fecha),'PUEDE REPETIR DESDE':fC(addY(h.fecha,2))}));
const rowsEst=()=>{const D=estData(),o={};const T=D.T;o.Resumen=[{PERIODO:`${MES[SEL.desde]} - ${MES[SEL.hasta]} 2027`,'VISITAS ATENDIDAS':T.visitas,ESCUELAS:T.escuelas,'NIÑAS':T.ninas,'NIÑOS':T.ninos,'DOCENTES MUJERES (18-59)':T.dm,'DOCENTES HOMBRES (18-59)':T.dh,'DOCENTES MUJERES (60-100)':T.am,'DOCENTES HOMBRES (60-100)':T.ah,'MADRES (18-59)':T.pm,'PADRES (18-59)':T.ph,'MADRES (60-100)':T.pam,'PADRES (60-100)':T.pah}];const t=(rows,a,b)=>rows.map(([x,y])=>({[a]:x,[b]:y}));o.Colonias=t(D.colV,'COLONIA','VISITAS ATENDIDAS');o['Solicitudes por colonia']=t(D.solCol,'COLONIA','SOLICITUDES');o.Talleres=t(D.talV,'TALLER','VISITAS ATENDIDAS');o['Asistentes por mes']=t(D.meses,'MES','NIÑAS, NIÑOS Y ADOLESCENTES');return o};
async function xl(kind){
  if(kind==='todo'){const {descargarTodo}=await import('../descargas'),r=await descargarTodo();toast(r.ok?'Archivo de Excel listo':r.errores.join(' '));return}
  const H2={
    his:()=>['historial_2025_2026.xlsx',{Historial:rowsHis()}],
    est:()=>['estadisticas_talleres.xlsx',rowsEst()],
    plantilla:()=>['plantilla_historial.xlsx',{Historial:[{CCT:'14EPR0000X',ESCUELA:'NOMBRE DE LA ESCUELA',NIVEL:'PRIMARIA',TURNO:'MATUTINO',TALLER:'TEATRINO',FECHA:'15/03/2026'}]}]
  }[kind];
  if(!H2)return;
  const [name,sheets]=H2(),r=await descargarExcel(name,sheets);
  toast(r.ok?'Archivo de Excel listo':r.errores.join(' '));
}

/* Fecha simulada */
$('#hoy').addEventListener('change',e=>{if(e.target.value){state.hoy=e.target.value;save();route()}});

/* Arranque */
$('#hoy').value=state.hoy;
restaurarSesion().then(route);
}
