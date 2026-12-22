import './styles.css'
import * as cuentas from './personal.js'
import { leerPdf, periodos } from './calendario-sep.js'

// El acceso y los administradores ya usan Supabase (personal.js).
// Lo demás: datos de ejemplo en memoria, sin base de datos.
// Se reemplazará por Supabase en la etapa 3 y por componentes de React en la etapa 4.

new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document,{childList:true,subtree:true})

{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s).toUpperCase().replace(/Ñ/g,'\u0001').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\u0001/g,'Ñ');
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const pd=k=>{const[a,b,c]=k.split('-').map(Number);return new Date(a,b-1,c)};
const MES=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const DIA=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const fL=k=>{const d=pd(k);return `${DIA[d.getDay()]} ${d.getDate()} de ${MES[d.getMonth()].toLowerCase()} de ${d.getFullYear()}`};
const fC=k=>k?k.split('-').reverse().join('/'):'';
const addY=(k,n)=>{const d=pd(k);d.setFullYear(d.getFullYear()+n);return ymd(d)};
const toMin=h=>{const[a,b]=h.split(':').map(Number);return a*60+b};
const toH=m=>`${pad(Math.floor(m/60))}:${pad(m%60)}`;
const ST={activa:'Activa',inactiva:'Inactiva',por_atender:'Por atender',atendida:'Atendida',reagendada:'Reagendada',cancelada:'Cancelada',exhibicion:'Exhibición'};
const MAX=100,PUBLICO='DOCENTE (FORMULARIO PUBLICO)';

/* Días inhábiles de ejemplo 2027, con motivo */
const INH={};
const rng=(a,b,t)=>{for(let d=pd(a);d<=pd(b);d.setDate(d.getDate()+1))INH[ymd(d)]=t};
rng('2027-01-01','2027-01-08','VACACIONES DE INVIERNO (EJEMPLO)');rng('2027-03-22','2027-04-02','VACACIONES DE SEMANA SANTA (EJEMPLO)');rng('2027-07-12','2027-08-27','VACACIONES DE VERANO (EJEMPLO)');rng('2027-12-18','2027-12-31','VACACIONES DE INVIERNO (EJEMPLO)');
Object.assign(INH,{'2027-02-01':'DIA FESTIVO: DIA DE LA CONSTITUCION','2027-03-15':'DIA FESTIVO: NATALICIO DE BENITO JUAREZ','2027-05-01':'DIA FESTIVO: DIA DEL TRABAJO','2027-05-05':'SUSPENSION DE CLASES SEP (EJEMPLO)','2027-09-16':'DIA FESTIVO: INDEPENDENCIA','2027-11-01':'SUSPENSION DE CLASES SEP (EJEMPLO)','2027-11-02':'DIA DE MUERTOS (EJEMPLO)','2027-11-15':'DIA FESTIVO: REVOLUCION MEXICANA'});
['2027-02-26','2027-03-26','2027-04-30','2027-05-28','2027-06-25'].forEach(k=>INH[k]='CONSEJO TECNICO ESCOLAR (EJEMPLO)');

/* Ilustraciones */
const ART={
teatrino:`<svg viewBox="0 0 400 300" role="img" aria-label="Teatrino con títeres"><rect width="400" height="300" fill="#ffd23f"/><rect x="60" y="40" width="280" height="230" rx="14" fill="#14182b"/><rect x="82" y="62" width="236" height="140" fill="#2346d8"/><path d="M82 62h72c-14 50-14 96 0 140H82z" fill="#ff5a4e"/><path d="M318 62h-72c14 50 14 96 0 140h72z" fill="#ff5a4e"/><path d="M82 62h236v22H82z" fill="#e5484d"/><circle cx="176" cy="150" r="24" fill="#ffd9b5"/><circle cx="168" cy="146" r="3" fill="#14182b"/><circle cx="184" cy="146" r="3" fill="#14182b"/><path d="M168 158q8 7 16 0" stroke="#14182b" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M152 140q24-34 48 0" fill="#7a3e12"/><circle cx="232" cy="146" r="22" fill="#c98b5b"/><circle cx="225" cy="142" r="3" fill="#14182b"/><circle cx="239" cy="142" r="3" fill="#14182b"/><path d="M225 154q7 6 14 0" stroke="#14182b" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M210 136q22-26 44 0z" fill="#3cb371"/><rect x="156" y="172" width="40" height="30" rx="8" fill="#ffd23f"/><rect x="212" y="166" width="40" height="36" rx="8" fill="#fff"/><rect x="60" y="202" width="280" height="68" fill="#14182b"/><text x="200" y="246" text-anchor="middle" font-family="Baloo 2,sans-serif" font-weight="800" font-size="30" fill="#ffd23f">TEATRINO</text></svg>`,
bullying:`<svg viewBox="0 0 400 300" role="img" aria-label="Niña y niño tomados de la mano"><rect width="400" height="300" fill="#ffd23f"/><circle cx="200" cy="92" r="40" fill="#ff5a4e"/><path d="M200 132l-36-38a22 22 0 0 1 36-24 22 22 0 0 1 36 24z" fill="#fff"/><circle cx="140" cy="150" r="30" fill="#ffd9b5"/><path d="M110 144q30-46 60 0" fill="#14182b"/><path d="M108 290v-74q0-30 32-30t32 30v74z" fill="#2346d8"/><circle cx="260" cy="150" r="30" fill="#c98b5b"/><path d="M232 140q28-34 56 0" fill="#7a3e12"/><path d="M228 290v-74q0-30 32-30t32 30v74z" fill="#3cb371"/><path d="M170 226q30 18 60 0" stroke="#ffd9b5" stroke-width="14" fill="none" stroke-linecap="round"/><circle cx="131" cy="148" r="3.5" fill="#14182b"/><circle cx="149" cy="148" r="3.5" fill="#14182b"/><circle cx="251" cy="148" r="3.5" fill="#14182b"/><circle cx="269" cy="148" r="3.5" fill="#14182b"/><path d="M132 162q8 7 16 0M252 162q8 7 16 0" stroke="#14182b" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
pasi:`<svg viewBox="0 0 400 300" role="img" aria-label="Mano de cinco dedos sobre un escudo"><rect width="400" height="300" fill="#ffd23f"/><path d="M200 26l120 40v76c0 70-50 118-120 136-70-18-120-66-120-136V66z" fill="#2346d8"/><g fill="#ffd9b5"><rect x="128" y="120" width="30" height="80" rx="15" transform="rotate(-28 143 160)"/><rect x="160" y="70" width="28" height="110" rx="14"/><rect x="192" y="58" width="28" height="122" rx="14"/><rect x="224" y="68" width="28" height="112" rx="14"/><rect x="256" y="88" width="26" height="96" rx="13"/><rect x="158" y="150" width="124" height="90" rx="40"/></g><g fill="#ff5a4e"><circle cx="174" cy="86" r="7"/><circle cx="206" cy="74" r="7"/><circle cx="238" cy="84" r="7"/><circle cx="269" cy="102" r="7"/><circle cx="133" cy="140" r="7"/></g></svg>`
};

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
  ],
  admins:[
    {correo:SA,nombre:'TITULAR DE PREVENCION ESTUDIANTIL',rol:'SUPER ADMINISTRADOR',activo:true,alta:'2026-12-01'},
    {correo:A1,nombre:'INSTRUCTOR 1',rol:'ADMINISTRADOR',activo:true,alta:'2026-12-01'},
    {correo:A2,nombre:'INSTRUCTOR 2',rol:'ADMINISTRADOR',activo:true,alta:'2026-12-01'},
    {correo:'admin3@ejemplo.mx',nombre:'INSTRUCTOR ANTERIOR',rol:'ADMINISTRADOR',activo:false,alta:'2025-01-10'}
  ]
};
/* Descargas */
const descargar=(filename,blob)=>{const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)};
/* SheetJS se carga solo cuando se necesita, para que la página abra más rápido. */
let XLSX=null;
const cargarXlsx=async()=>{try{XLSX??=await import('xlsx')}catch(_){}return !!XLSX};
/* Los datos viven en memoria: se pierden al recargar. En la etapa 3 se guardarán en Supabase. */
const save=()=>{};
const quien=()=>state.user||PUBLICO;
const stamp=()=>{const n=new Date();return `${fC(state.hoy)} ${pad(n.getHours())}:${pad(n.getMinutes())}`};
const logC=(c,accion)=>{(c.log=c.log||[]).push({cuando:stamp(),por:quien(),accion})};
const isAdm=()=>state.role!=='docente';

/* Reglas */
const tal=id=>state.talleres.find(t=>t.id===id);
const tl=t=>t?(t.admin?t.nombre:`${t.nombre}; ${t.corto}`):'';
const slots=turno=>{const h=state.horario,a=toMin(turno==='VESPERTINO'?h.vi:h.mi),b=toMin(turno==='VESPERTINO'?h.vf:h.mf),r=[];for(let m=a;m<=b;m+=30)r.push(toH(m));return r};
const durOf=tid=>{const t=tal(tid);return t&&t.admin?t.min:+state.horario.dur};
const finDe=(hora,tid)=>{const d=durOf(tid);return d?toH(toMin(hora)+d):''};
const rango=(hora,tid)=>{const f=finDe(hora,tid);return f?`${hora} a ${f} h`:`${hora} h, sin hora de término`};
const ventana=turno=>{const s=slots(turno);return `entre las ${s[0]} y las ${s[s.length-1]} h`};
const base=k=>{const w=pd(k).getDay();if(state.over[k])return state.over[k];if(w===0||w===6||INH[k])return 'inactiva';return 'activa'};
const motivo=k=>state.motivos[k]?.texto||(base(k)==='inactiva'?(INH[k]||([0,6].includes(pd(k).getDay())?'FIN DE SEMANA':'')):'');
const activeCita=k=>state.citas.find(c=>c.fecha===k&&c.estado!=='cancelada');
const shownCita=k=>activeCita(k)||state.citas.find(c=>c.fecha===k);
const isPast=c=>{const d=pd(c.fecha);d.setMinutes(toMin(c.hora)+(durOf(c.tallerId)||60));const n=pd(state.hoy);n.setHours(12);return d<=n};
const estadoCita=c=>c.estado==='cancelada'||c.estado==='exhibicion'?c.estado:isPast(c)?'atendida':c.estado;
const adminState=k=>{const c=activeCita(k);if(c)return estadoCita(c);if(state.citas.some(x=>x.fecha===k))return 'cancelada';return base(k)};
const avail=(k,turno,flex)=>{const d=pd(k);if(d.getFullYear()!==2027||k<=state.hoy)return false;if(base(k)!=='activa'||activeCita(k))return false;if(flex)return true;const w=d.getDay();return turno==='MATUTINO'?w>=2&&w<=4:turno==='VESPERTINO'?(w===1||w===5):false};
const ultima=(cct,tid)=>[...state.historial.filter(h=>h.cct===cct&&h.taller===tid).map(h=>h.fecha),...state.citas.filter(c=>c.esc.cct===cct&&c.tallerId===tid&&c.estado!=='cancelada').map(c=>c.fecha)].sort().pop()||'';
const split=(t,n)=>Array.from({length:n},(_,i)=>Math.floor(t/n)+(i<t%n?1:0));
const pad4=n=>String(n).padStart(4,'0');
const nextFolio=p=>p+pad4(Math.max(0,...[...state.citas,...state.espera].map(c=>c.folio).filter(f=>f.startsWith(p)).map(f=>+f.slice(-4)))+1);

/* Calendario */
const calM={reg:0,ag:0,f:0};
function calHTML(key,mode,o={}){
  const m=calM[key],first=new Date(2027,m,1),n=new Date(2027,m+1,0).getDate(),off=(first.getDay()+6)%7;
  let h=`<div class="calnav"><button type="button" data-nav="-1" aria-label="Mes anterior" ${m===0?'disabled':''}>‹</button><b>${MES[m]} 2027</b><button type="button" data-nav="1" aria-label="Mes siguiente" ${m===11?'disabled':''}>›</button></div><div class="cal"><div class="wk">${['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'].map(x=>`<span>${x}</span>`).join('')}</div><div class="grid">`;
  for(let i=0;i<off;i++)h+='<span></span>';
  for(let d=1;d<=n;d++){
    const k=`2027-${pad(m+1)}-${pad(d)}`;
    if(mode==='user'){
      const sel=o.sel.includes(k);
      h+=avail(k,o.turno,o.flex)||sel?`<button type="button" class="day ok${sel?' sel':''}" data-k="${k}" aria-pressed="${sel}" aria-label="${fL(k)}">${d}</button>`:`<span class="day off" aria-hidden="true">${d}</span>`;
    }else{
      const s=adminState(k),c=shownCita(k),lock=mode==='fechas'&&!['activa','inactiva'].includes(s);
      let lab='';
      if(c&&mode==='admin')lab=`${esc(c.hora)} · ${esc(tal(c.tallerId)?.corto||'')} · ${esc(c.esc.nombre)}`;
      else if(s==='inactiva'&&![0,6].includes(pd(k).getDay()))lab=esc(motivo(k));
      h+=`<button type="button" class="day s-${s}${lock?' lock':''}" data-k="${k}" aria-label="${fL(k)}: ${ST[s]}"><span>${d}</span>${lab?`<i>${lab}</i>`:''}</button>`;
    }
  }
  return h+'</div></div>';
}
function wireCal(box,key,render,onDay){
  box.addEventListener('click',e=>{const nv=e.target.closest('[data-nav]');if(nv){calM[key]=Math.min(11,Math.max(0,calM[key]+ +nv.dataset.nav));render();return}const b=e.target.closest('button.day');if(b)onDay(b.dataset.k)});
}

let tt;const toast=t=>{$('#toast').textContent=t;clearTimeout(tt);tt=setTimeout(()=>$('#toast').textContent='',3800)};

/* Navegación */
const PUB=['inicio','registro','aviso','folio','acceso'],ADM=['agenda','estadisticas','fechas','solicitudes','historial','catalogo'],SUP=['administradores'],REAL=['contrasena'];
let curView='inicio';
function renderNav(v){
  const L=state.role==='docente'?[['inicio','Talleres'],['registro','Solicitar visita'],['aviso','Aviso de privacidad'],['acceso','Acceso del personal']]
   :[['agenda','Agenda'],['estadisticas','Estadísticas'],['fechas','Fechas y horarios'],['solicitudes','Solicitudes'],['historial','Historial'],['catalogo','Talleres'],...(state.role==='super'?[['administradores','Administradores']]:[]),['inicio','Sitio público']];
  $('#nav').innerHTML=L.map(([h,t])=>`<a href="#${h}"${h===v?' aria-current="page"':''}>${t}</a>`).join('')+(state.real?`<a href="#contrasena"${v==='contrasena'?' aria-current="page"':''}>Contraseña</a>`:'')+(isAdm()?'<button type="button" class="xl" data-xl="todo">Descargar todo en Excel</button><button type="button" id="salir">Salir</button>':'');
  $('#proto .roles').hidden=!!state.real;$('#protoReal').hidden=!state.real;
  $$('#proto [data-role]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.role===state.role));
}
function route(){
  let v=location.hash.slice(1)||'inicio';
  const aTalleres=v==='talleres';
  if(![...PUB,...ADM,...SUP,...REAL].includes(v))v='inicio';
  if(REAL.includes(v)&&!state.real)v='acceso';
  if(v==='acceso'&&state.real)v='agenda';
  if(state.real?.debeCambiar&&(v==='registro'||!PUB.includes(v)))v='contrasena';
  if(ADM.includes(v)&&!isAdm())v='acceso';
  if(SUP.includes(v)&&state.role!=='super')v=isAdm()?'agenda':'acceso';
  if(v==='folio'&&!$('#folioBox').innerHTML)v='inicio';
  curView=v;
  $$('.view').forEach(s=>s.hidden=s.id!=='v-'+v);
  renderNav(v);
  (R[v]||(()=>{}))();
  if(aTalleres)$('#talleres').scrollIntoView();else window.scrollTo(0,0);
}
const go=h=>{if(location.hash==='#'+h)route();else location.hash=h};
addEventListener('hashchange',route);
const R={};

/* ===== Público ===== */
const pic=t=>t.img?`<img src="${esc(t.img)}" alt="">`:ART[t.id]||esc(t.corto);
const pubT=()=>state.talleres.filter(t=>t.activo&&!t.admin);
R.inicio=()=>{
  $('#heroArt').innerHTML=ART.teatrino;
  $('#catalogo').innerHTML=pubT().map(t=>`<article class="card"><div class="pic">${pic(t)}</div><div class="body"><span class="tag">${esc(t.corto)}</span><h3>${esc(t.nombre)}</h3><p>${esc(t.desc)}</p><p class="dur">Duración: ${esc(t.dur)}</p><a class="btn pri" href="#registro" data-pick="${t.id}">Solicitar este taller</a></div></article>`).join('')+'<p class="hint" style="grid-column:1/-1">Descripciones de ejemplo: se sustituyen por las cartas descriptivas oficiales desde la sección de talleres.</p>';
  $$('.hm').forEach(e=>e.textContent=ventana('MATUTINO'));$$('.hv').forEach(e=>e.textContent=ventana('VESPERTINO'));$$('.hd').forEach(e=>e.textContent=`${state.horario.dur} minutos`);
};
$('#catalogo').addEventListener('click',e=>{const a=e.target.closest('[data-pick]');if(a)reg.taller=a.dataset.pick});

/* ===== Registro ===== */
const reg={step:1,mode:'docente',fechas:[],taller:'',espera:null,omitir:false,preset:''};
const F=id=>$('#'+id);
const num=id=>Math.max(0,parseInt(F(id).value,10)||0);
const personal=()=>reg.mode==='personal';
const exhib=()=>personal()&&!!tal(reg.taller)?.admin;
const alta=()=>personal()&&F('nivel').value==='PRIMARIA';
const padres=()=>F('hayPadres').checked;
const data=()=>({cct:F('cct').value.trim(),nivel:F('nivel').value,tipo:cdc()?'CDC':F('tipo').value,numUrb:cdc()||F('tipo').value==='URBANA'?F('numurb').value.trim():'',nombre:F('nombre').value.trim(),turno:F('turno').value,calle:F('calle').value.trim(),cruces:F('cruces').value.trim(),colonia:F('colonia').value.trim(),municipio:F('mun').value,director:F('director').value.trim(),tel:F('tel').value.trim(),g1:num('g1'),g2:num('g2'),g3:num('g3'),g4:alta()?num('g4'):0,g5:alta()?num('g5'):0,g6:alta()?num('g6'):0,ninas:num('ninas'),ninos:num('ninos'),dm:num('dm'),dh:num('dh'),am:num('am'),ah:num('ah'),pm:padres()?num('pm'):0,ph:padres()?num('ph'):0,pam:padres()?num('pam'):0,pah:padres()?num('pah'):0});
const menores=()=>num('ninas')+num('ninos');
const sesiones=()=>exhib()?1:Math.max(1,Math.ceil(menores()/MAX));

$('#form').addEventListener('input',e=>{
  const t=e.target;
  if(t.classList.contains('up')){const p=t.selectionStart;t.value=norm(t.value);try{t.setSelectionRange(p,p)}catch(_){}}
  if(t.id==='tel'||t.id==='numurb')t.value=t.value.replace(/\D/g,'');
  if(t.type==='number'||t.id==='hayPadres')sum2();
});
F('nivel').addEventListener('change',()=>{
  const o=cdc()?['CDC']:F('nivel').value==='PRIMARIA'?['URBANA','FEDERAL','COLEGIO']:F('nivel').value==='PREESCOLAR'?['OFICIAL','COLEGIO']:[];
  F('tipo').innerHTML=o.length?'<option value="">Selecciona</option>'+o.map(x=>`<option value="${x}">${x==='OFICIAL'?'OFICIAL (NO COLEGIO)':x}</option>`).join(''):'<option value="">Primero elige el nivel</option>';
  tipoUI();
});
const cdc=()=>F('nivel').value==='CDC';
const tipoUI=()=>{F('ltipo').hidden=cdc();F('lnum').hidden=!(cdc()||F('tipo').value==='URBANA');$('#lnumT').textContent=cdc()?'Número de CDC':'Número de escuela urbana';F('hcol').hidden=cdc()||F('tipo').value!=='COLEGIO'};
F('tipo').addEventListener('change',tipoUI);
F('turno').addEventListener('change',()=>{reg.fechas=[]});
F('hayPadres').addEventListener('change',()=>{F('padresBox').hidden=!padres();sum2()});

function regUI(){
  $('#regTitle').textContent=personal()?'Registrar actividad':'Solicitar visita';
  $('#avisoP').hidden=personal();
  F('wa').closest('p').hidden=personal();
}
function sum2(){
  $$('.alta').forEach(l=>l.hidden=!alta());
  $('#hgr').textContent=alta()?'Solo personal: en exhibiciones de primaria participa todo el plantel, de 1.º a 6.º.':'';
  const m=menores(),n=sesiones(),ad=num('dm')+num('dh')+num('am')+num('ah'),pa=padres()?num('pm')+num('ph')+num('pam')+num('pah'):0;
  $('#sum2').innerHTML=`<span class="big">${m}</span> niñas, niños y adolescentes · ${ad} docentes${pa?` · ${pa} madres y padres`:''}`+(personal()&&m>MAX?`<p>Si registras una exhibición (marcha exploratoria, exhibición de agrupamientos o visita al plantel) no aplica el límite de ${MAX}. Si registras un taller, se dividirá en ${n} sesiones.</p>`:m>MAX?`<p><b>Son más de ${MAX}.</b> Se necesitan ${n} sesiones en fechas distintas: ${split(m,n).join(', ')} por sesión. Las elegirás en el paso 3.</p>`:`<p>Cabe en una sola sesión (máximo ${MAX} por sesión).</p>`);
}
function v1(){
  const d=data(),e=[];
  if(!/^\d{2}[A-Z]{3}\d{4}[A-Z]$/.test(d.cct))e.push('El CCT debe tener 10 caracteres, por ejemplo 14EPR0000X.');
  if(!d.nivel)e.push('Elige el nivel educativo.');
  if(!d.tipo)e.push('Elige el tipo de escuela.');
  if(d.tipo==='URBANA'&&!d.numUrb)e.push('Escribe el número de escuela urbana.');
  if(d.tipo==='CDC'&&!d.numUrb)e.push('Escribe el número de CDC.');
  const msg={nombre:'Escribe el nombre de la escuela.',turno:'Elige el turno.',calle:'Escribe calle y número.',cruces:'Escribe los cruces.',colonia:'Escribe la colonia.',director:'Escribe el nombre del director o directora.'};
  Object.keys(msg).forEach(k=>{if(!d[k])e.push(msg[k])});
  if(!d.municipio)e.push('Elige el municipio.');
  else if(d.municipio!=='GUADALAJARA')e.push('Por ahora solo atendemos planteles ubicados en el municipio de Guadalajara.');
  if(!/^\d{10}$/.test(d.tel))e.push('El teléfono debe tener 10 dígitos.');
  if(!F('wa').checked&&!personal())e.push('Confirma que el número tiene WhatsApp.');
  return e;
}
function v2(){const e=[],d=data();if(d.g1+d.g2+d.g3+d.g4+d.g5+d.g6===0)e.push('Indica cuántos grupos recibirán el taller.');if(menores()===0)e.push('Indica cuántas niñas, niños y adolescentes asistirán.');if(d.dm+d.dh+d.am+d.ah===0)e.push('Indica cuántos docentes estarán presentes.');if(padres()&&d.pm+d.ph+d.pam+d.pah===0)e.push('Indica cuántas madres y padres asistirán, o desmarca la casilla.');return e}
function v3(){const e=[];if(!reg.taller)e.push('Elige un taller o actividad.');else if(!reg.espera){if(reg.fechas.length!==sesiones())e.push(sesiones()>1?`Elige ${sesiones()} fechas, una por sesión.`:'Elige una fecha.');else if(reg.fechas.some(f=>!f.h))e.push('Elige la hora de inicio de cada sesión.')}return e}
const showErr=(n,e)=>{$('#e'+n).innerHTML=e.map(x=>`<div>${esc(x)}</div>`).join('');return !e.length};

function step(n){
  reg.step=n;
  $$('#form fieldset').forEach((f,i)=>f.hidden=i+1!==n);
  $$('#steps li').forEach((li,i)=>li.className=i+1<n?'done':i+1===n?'on':'');
  if(n===2)sum2();if(n===3)renderStep3();if(n===4)renderReview();
  window.scrollTo(0,0);
}
$('#form').addEventListener('click',e=>{
  const b=e.target.closest('[data-go]');if(!b)return;
  const to=+b.dataset.go;
  if(to>reg.step){const ok=reg.step===1?showErr(1,v1()):reg.step===2?showErr(2,v2()):showErr(3,v3());if(!ok)return}
  step(to);
});

function renderStep3(){
  const list=state.talleres.filter(t=>t.activo&&(personal()||!t.admin));
  if(reg.taller&&!list.some(t=>t.id===reg.taller))reg.taller='';
  $('#topts').innerHTML=list.map(t=>`<label class="topt${t.admin?' adm':''}"><input type="radio" name="taller" value="${t.id}"${reg.taller===t.id?' checked':''}><span class="th">${t.img?`<img src="${esc(t.img)}" alt="">`:ART[t.id]||esc(t.corto)}</span><span>${esc(tl(t))}<br><small class="hint">${esc(t.dur)}${t.admin?' · solo personal':''}</small></span></label>`).join('');
  if(reg.preset&&!reg.fechas.length){reg.fechas=[{k:reg.preset,h:''}];calM.reg=pd(reg.preset).getMonth()}
  else if(!reg.fechas.length){const h=pd(state.hoy);calM.reg=h.getFullYear()<2027?0:h.getMonth()}
  checkEspera();
}
$('#topts').addEventListener('change',e=>{if(e.target.name==='taller'){reg.taller=e.target.value;reg.omitir=false;reg.fechas=reg.fechas.slice(0,sesiones());showErr(3,[]);checkEspera()}});
function checkEspera(){
  const d=data();
  reg.espera=null;let warn='';
  const t=tal(reg.taller);
  if(t&&!t.admin){const u=ultima(d.cct,reg.taller);if(u&&addY(u,2)>state.hoy){
    if(personal()){
      warn=`<div class="box warn"><p>Este plantel recibió <b>${esc(tl(t))}</b> el ${fL(u)}; la regla de dos años vence el ${fL(addY(u,2))}.</p><label class="chk"><input type="checkbox" id="omitir"${reg.omitir?' checked':''}> Omitir la regla de dos años y agendar de todos modos</label></div>`;
      if(!reg.omitir)reg.espera={ultima:u,estimada:addY(u,2)};
    }else{
      reg.espera={ultima:u,estimada:addY(u,2)};
      warn=`<div class="box warn"><h3 style="margin-top:0">Esta solicitud pasará a lista de espera</h3><p>Este plantel recibió el taller <b>${esc(tl(t))}</b> el <b>${fL(u)}</b>. Para volver a recibir ese mismo taller deben pasar dos años.</p><p>Fecha aproximada para agendarlo: <b>${fL(addY(u,2))}</b>. Te contactaremos por WhatsApp cuando se cumpla el plazo.</p><p>Si lo prefieres, puedes elegir otro taller y agendarlo desde ahora.</p></div>`;
    }
  }}
  $('#espera').innerHTML=warn;
  const om=$('#omitir');if(om)om.onchange=()=>{reg.omitir=om.checked;checkEspera()};
  if(reg.espera&&!personal()){$('#calbox').hidden=true;return}
  $('#calbox').hidden=!reg.taller||!!reg.espera;
  if(!$('#calbox').hidden)renderCalReg();
}
function renderCalReg(){
  const d=data(),n=sesiones(),flex=personal();
  $('#calTitle').textContent=n>1?`Elige ${n} fechas y la hora de cada sesión`:'Elige la fecha y la hora';
  $('#calHint').textContent=(flex?'Puedes elegir cualquier día activo sin visita agendada. ':d.turno==='MATUTINO'?'Turno matutino: martes a jueves. ':'Turno vespertino: lunes y viernes. ')+`Hora de inicio cada 30 minutos ${ventana(d.turno)}. Solo se muestran los días disponibles.`;
  $('#calReg').innerHTML=calHTML('reg','user',{sel:reg.fechas.map(f=>f.k),turno:d.turno,flex});
  const p=split(menores(),n),sl=slots(d.turno);
  reg.fechas.sort((a,b)=>a.k<b.k?-1:1);
  $('#sel').innerHTML=reg.fechas.map((f,i)=>`<div class="ses"><span>Sesión ${i+1}${n>1?` · ${p[i]} asistentes`:''}<br>${fL(f.k)}</span><label>Hora de inicio<select data-hk="${f.k}"><option value="">Elige</option>${sl.map(h=>`<option value="${h}"${f.h===h?' selected':''}>${rango(h,reg.taller)}</option>`).join('')}</select></label></div>`).join('');
}
$('#sel').addEventListener('change',e=>{const k=e.target.dataset.hk;if(k){reg.fechas.find(f=>f.k===k).h=e.target.value;showErr(3,[])}});
wireCal($('#calReg'),'reg',renderCalReg,k=>{
  const i=reg.fechas.findIndex(f=>f.k===k);
  if(i>=0)reg.fechas.splice(i,1);
  else if(reg.fechas.length>=sesiones()){showErr(3,[`Ya elegiste ${sesiones()} fecha${sesiones()>1?'s':''}. Toca una seleccionada para quitarla y elegir otra.`]);return}
  else reg.fechas.push({k,h:''});
  showErr(3,[]);renderCalReg();
});

function renderReview(){
  const d=data(),t=tal(reg.taller),n=sesiones(),p=split(menores(),n);
  const rows=[];
  if(personal())rows.push(['Tipo de registro',exhib()?'EXHIBICION (CASILLA AZUL)':'TALLER CAPTURADO POR EL PERSONAL (CASILLA AMARILLA)'],['Registra',quien()]);
  rows.push(['CCT',d.cct],['Nivel',d.nivel],['Tipo',d.tipo+(d.numUrb?' NO. '+d.numUrb:'')],['Escuela',d.nombre],['Turno',d.turno],['Dirección',`${d.calle}, ${d.cruces}, COL. ${d.colonia}, ${d.municipio}`],['Director o directora',d.director],['Teléfono',d.tel],['Grupos',`1.º: ${d.g1} · 2.º: ${d.g2} · 3.º: ${d.g3}`+(alta()?` · 4.º: ${d.g4} · 5.º: ${d.g5} · 6.º: ${d.g6}`:'')],['Niñas, niños y adolescentes',`${d.ninas} niñas · ${d.ninos} niños`],['Docentes de 18 a 59',`${d.dm} mujeres · ${d.dh} hombres`],['Docentes de 60 a 100',`${d.am} mujeres · ${d.ah} hombres`]);
  if(padres())rows.push(['Madres y padres de 18 a 59',`${d.pm} mujeres · ${d.ph} hombres`],['Madres y padres de 60 a 100',`${d.pam} mujeres · ${d.pah} hombres`]);
  rows.push(['Taller o actividad',tl(t)]);
  if(reg.espera)rows.push(['Resultado','LISTA DE ESPERA hasta '+fC(reg.espera.estimada)]);
  else reg.fechas.forEach((f,i)=>rows.push([`Sesión ${i+1}`,`${fL(f.k)}, ${rango(f.h,reg.taller)}${n>1?` · ${p[i]} asistentes`:''}`]));
  if(reg.omitir)rows.push(['Regla de dos años','OMITIDA POR EL PERSONAL']);
  $('#review').innerHTML=`<div class="box"><dl class="rev">${rows.map(([a,b])=>`<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl></div>`;
  $('#enviar').textContent=personal()?'Guardar registro':'Enviar solicitud';
}

$('#form').addEventListener('submit',e=>{
  e.preventDefault();
  if(!personal()&&!F('acepto').checked){showErr(4,['Para enviar tu solicitud acepta el aviso de privacidad.']);return}
  showErr(4,[]);
  const d=data(),hoy=state.hoy,ex=exhib(),per=personal();
  let html;
  if(reg.espera){
    const folio=nextFolio('LE-27-');
    state.espera.push({folio,tallerId:reg.taller,ultima:reg.espera.ultima,estimada:reg.espera.estimada,solicitud:hoy,por:quien(),esc:d});
    html=`<div class="ticket wait"><p>Folio de lista de espera</p><div class="num">${folio}</div><p>${esc(d.nombre)} recibió el taller <b>${esc(tl(tal(reg.taller)))}</b> el ${fL(reg.espera.ultima)}. La solicitud de ese taller queda en lista de espera y la fecha aproximada para agendarlo es el <b>${fL(reg.espera.estimada)}</b>.</p><p>Te contactaremos por WhatsApp al ${esc(d.tel)}.</p></div>`;
  }else{
    const folio=nextFolio(ex?'EX-27-':'PE-27-'),n=sesiones(),p=split(menores(),n);
    reg.fechas.forEach((f,i)=>{const c={folio,sesion:`${i+1}/${n}`,fecha:f.k,hora:f.h,tallerId:reg.taller,estado:ex?'exhibicion':'por_atender',antes:'',antesHora:'',menores:p[i],reg:hoy,por:quien(),tipoReg:ex?'exhibicion':per?'personal':'docente',nota:null,log:[],esc:{...d}};logC(c,ex?'REGISTRO DE EXHIBICION':per?'REGISTRO CAPTURADO POR EL PERSONAL'+(reg.omitir?' (REGLA DE DOS AÑOS OMITIDA)':''):'REGISTRO');state.citas.push(c)});
    html=`<div class="ticket"><p>${per?'Registro guardado':'Tu solicitud quedó registrada'}</p><div class="num">${folio}</div><p><b>${esc(d.nombre)}</b> · ${esc(tl(tal(reg.taller)))}</p>${reg.fechas.map((f,i)=>`<p>Sesión ${i+1}: <b>${fL(f.k)}</b>, ${rango(f.h,reg.taller)}${n>1?` · ${p[i]} asistentes`:''}</p>`).join('')}${per?`<p>Registró: ${esc(quien())}</p>`:`<p>Guarda este folio. Te contactaremos por WhatsApp al ${esc(d.tel)} para confirmar la visita.</p>`}</div>`;
  }
  $('#folioBox').innerHTML=`<h1>${reg.espera?'Lista de espera':'Folio'}</h1><div class="box warn"><b>Folio de prueba, sin validez.</b> Este sitio está en desarrollo: no se apartó ninguna fecha.</div>${html}<p style="margin-top:20px"><a class="btn pri" href="#${per?'agenda':'inicio'}">${per?'Volver a la agenda':'Volver al inicio'}</a></p>`;
  resetReg();save();go('folio');
});
function resetReg(){$('#form').reset();F('tipo').innerHTML='<option value="">Primero elige el nivel</option>';tipoUI();F('padresBox').hidden=true;Object.assign(reg,{step:1,mode:'docente',fechas:[],taller:'',espera:null,omitir:false,preset:''});$$('.err').forEach(x=>x.innerHTML='');regUI()}
function startPersonal(preset){resetReg();reg.mode='personal';reg.preset=preset||'';go('registro')}
R.registro=()=>{if(!isAdm()&&personal())resetReg();regUI();step(reg.step)};

/* ===== Acceso ===== */
const mailOk=m=>/^[a-z0-9]+([.][a-z0-9]+)*@[a-z0-9]+([.][a-z0-9]+)+$/.test(m);
const errs=(id,l)=>{$(id).innerHTML=l.map(x=>`<div>${esc(x)}</div>`).join('')};
/* Evita envíos dobles mientras responde el servidor */
const ocupado=async(b,f)=>{if(b.disabled)return;b.disabled=true;try{return await f()}finally{b.disabled=false}};
const usarPerfil=p=>{state.real=p;state.role=p.rol;state.user=p.correo;resetReg()};
$('#loginF').addEventListener('submit',e=>{
  e.preventDefault();
  const m=$('#lmail').value.trim().toLowerCase(),p=$('#lpass').value,er=[];
  if(!mailOk(m))er.push('El correo solo admite letras minúsculas, números, punto y arroba.');
  if(!p)er.push('Escribe tu contraseña.');
  errs('#le',er);if(er.length)return;
  ocupado(e.submitter||$('#loginF button'),async()=>{
    const r=await cuentas.entrar(m,p);
    if(!r.ok){errs('#le',r.errores);return}
    $('#lpass').value='';usarPerfil(r.perfil);go('agenda');
  });
});
async function cerrarSesion(){
  if(state.real){await cuentas.salir();state.real=null;admins=[];ocultarClave();$('#passF').reset()}
  setRole('docente');
}
R.contrasena=()=>{$('#passObl').hidden=!state.real.debeCambiar;$('#passU').value=state.real.correo;errs('#pe',[])};
$('#passF').addEventListener('submit',e=>{
  e.preventDefault();
  const a=$('#p1').value,er=[];
  if(!/^[a-z0-9]{8,}$/.test(a))er.push('La contraseña debe tener al menos 8 caracteres, solo letras minúsculas y números.');
  else if(a!==$('#p2').value)er.push('Las contraseñas no coinciden.');
  errs('#pe',er);if(er.length)return;
  ocupado(e.submitter||$('#passF button'),async()=>{
    const r=await cuentas.cambiarContrasena(a);
    if(!r.ok){errs('#pe',r.errores);return}
    $('#passF').reset();if(state.real)state.real.debeCambiar=false;toast('Contraseña actualizada');go('agenda');
  });
});
function setRole(r){if(state.real)return;state.role=r;state.user=r==='super'?SA:r==='admin'?A1:'';resetReg();save();go(r==='docente'?'inicio':'agenda')}
document.addEventListener('click',e=>{
  const r=e.target.closest('[data-role]');if(r)setRole(r.dataset.role);
  if(e.target.id==='salir')cerrarSesion();
  const x=e.target.closest('[data-xl]');if(x)xl(x.dataset.xl);
});

/* ===== Agenda ===== */
const LEG=['activa','inactiva','por_atender','atendida','reagendada','cancelada','exhibicion'];
R.agenda=()=>{
  $('#legend').innerHTML=LEG.map(s=>`<span><i class="s-${s}"></i>${ST[s]}</span>`).join('');
  const all=state.citas.map(estadoCita),cnt=s=>all.filter(x=>x===s).length;
  $('#counts').innerHTML=[['Por atender','por_atender'],['Atendidas','atendida'],['Reagendadas','reagendada'],['Canceladas','cancelada'],['Exhibiciones','exhibicion']].map(([t,s])=>`<div><b>${cnt(s)}</b>${t}</div>`).join('')+`<div><b>${state.espera.length}</b>En lista de espera</div>`;
  const h=pd(state.hoy);if(!R.agenda.init){calM.ag=h.getFullYear()<2027?0:h.getMonth();R.agenda.init=1}
  renderAg();
};
function renderAg(){
  $('#calAg').innerHTML=calHTML('ag','admin');
  const m=calM.ag,list=state.citas.filter(c=>pd(c.fecha).getMonth()===m).sort((a,b)=>a.fecha<b.fecha?-1:1);
  $('#mesList').innerHTML=list.length?list.map(c=>{const s=estadoCita(c);return `<li><button type="button" data-k="${c.fecha}" style="border-left-color:var(--s-${s})"><b>${pd(c.fecha).getDate()} ${MES[m].slice(0,3).toLowerCase()} · ${esc(c.hora)}</b> · ${esc(tal(c.tallerId)?.corto)} · ${ST[s]}<br>${esc(c.esc.nombre)}</button></li>`}).join(''):'<li class="hint">Sin visitas este mes.</li>';
}
wireCal($('#calAg'),'ag',renderAg,openDay);
$('#mesList').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b)openDay(b.dataset.k)});
$('#btnEx').addEventListener('click',e=>{e.preventDefault();startPersonal('')});

/* Panel del día */
let curDay='',curCita=null;
function openDay(k){curDay=k;curCita=null;renderDay();$('#ov').hidden=false;$('#pan').focus()}
const closeDay=()=>{$('#ov').hidden=true;curDay=''};
$('#ov').addEventListener('click',e=>{if(e.target.id==='ov')closeDay()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#ov').hidden)closeDay()});
const citaIdx=c=>state.citas.indexOf(c);
function renderDay(){
  const k=curDay,s=adminState(k),cs=state.citas.filter(c=>c.fecha===k).sort((a,b)=>a.estado==='cancelada'?1:-1),act=activeCita(k);
  let h=`<button class="btn sm x" type="button" data-a="cerrar">Cerrar</button><h2>${fL(k)}</h2><p><span class="pill s-${s}">${ST[s]}</span></p>`;
  cs.forEach(c=>{
    const e=c.esc,st=estadoCita(c),t=tal(c.tallerId),i=citaIdx(c);
    const rows=[['Taller o actividad',tl(t)],['Horario',`${e.turno} · ${rango(c.hora,c.tallerId)}`],['Escuela',e.nombre],['CCT',e.cct],['Nivel y tipo',`${e.nivel} · ${e.tipo}${e.numUrb?' NO. '+e.numUrb:''}`],['Dirección',`${e.calle}, ${e.cruces}, COL. ${e.colonia}, ${e.municipio}`],['Director o directora',e.director],['Teléfono',e.tel],['Grupos',`1.º: ${e.g1} · 2.º: ${e.g2} · 3.º: ${e.g3}`+(e.g4+e.g5+e.g6?` · 4.º: ${e.g4} · 5.º: ${e.g5} · 6.º: ${e.g6}`:'')],['Niñas / niños (total)',`${e.ninas} / ${e.ninos}`],['Asistentes en esta sesión',c.menores],['Docentes de 18 a 59',`${e.dm} mujeres · ${e.dh} hombres`],['Docentes de 60 a 100',`${e.am} mujeres · ${e.ah} hombres`],['Madres y padres de 18 a 59',`${e.pm} mujeres · ${e.ph} hombres`],['Madres y padres de 60 a 100',`${e.pam} mujeres · ${e.pah} hombres`],['Registró',`${c.por} · ${fC(c.reg)}`]];
    h+=`<div class="box"><p><span class="pill s-${st}">${ST[st]}</span> <b>Folio ${esc(c.folio)}</b> · sesión ${esc(c.sesion)}</p>${c.antes?`<p class="hint">Fecha anterior: ${fL(c.antes)}, ${esc(c.antesHora)} h</p>`:''}<dl class="rev">${rows.map(([a,b])=>`<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl><p><a href="https://wa.me/52${esc(e.tel)}" target="_blank" rel="noopener">Escribir por WhatsApp</a> · ${esc(e.tel)}</p>
    <div class="adm-only"><label>Notas internas (solo personal)<textarea data-nota="${i}" class="up">${esc(c.nota?.texto||'')}</textarea></label>${c.nota?`<p class="hint">Última edición: ${esc(c.nota.por)} · ${esc(c.nota.cuando)}</p>`:''}<div class="acts"><button class="btn sm" type="button" data-a="nota" data-i="${i}">Guardar nota</button></div></div>
    <details style="margin-top:12px"><summary><b>Registro de cambios (${(c.log||[]).length})</b></summary><ul class="log">${(c.log||[]).map(l=>`<li>${esc(l.cuando)} · <b>${esc(l.por)}</b> · ${esc(l.accion)}</li>`).join('')}</ul></details></div>`;
  });
  if(act&&estadoCita(act)!=='atendida'){
    const i=citaIdx(act),sl=slots(act.esc.turno);
    h+=`<h3>Reagendar fecha u hora</h3><div class="g2"><label>Fecha<input type="date" id="rdate" min="2027-01-01" max="2027-12-31" value="${k}"></label><label>Hora de inicio<select id="rhora">${sl.map(x=>`<option value="${x}"${x===act.hora?' selected':''}>${rango(x,act.tallerId)}</option>`).join('')}</select></label></div><div class="err" id="re"></div><div class="acts"><button class="btn sun" type="button" data-a="reag" data-i="${i}">Reagendar</button><button class="btn red" type="button" data-a="canc" data-i="${i}">Cancelar visita</button></div><div id="confC"></div>`;
  }else if(!act){
    const b=base(k),m=state.motivos[k];
    h+='<div class="acts">';
    if(b==='activa')h+=`<button class="btn" type="button" data-a="ex">Registrar actividad este día</button><button class="btn" type="button" data-a="off">Marcar como inactiva</button>`;
    else h+=`<button class="btn" type="button" data-a="on">Activar fecha</button>`;
    h+='</div>';
    if(b==='inactiva')h+=`<div class="box adm-only"><label>Motivo de inactividad (solo personal)<input id="motivo" class="up" value="${esc(motivo(k))}" placeholder="PERSONAL EN CAPACITACION, DIA FESTIVO..."></label>${m?`<p class="hint">Última edición: ${esc(m.por)} · ${esc(m.cuando)}</p>`:'<p class="hint">Motivo predeterminado del calendario.</p>'}<div class="acts"><button class="btn sm" type="button" data-a="motivo">Guardar motivo</button></div></div>`;
    if(s==='cancelada')h+='<p class="hint">La visita se canceló; el día vuelve a estar disponible para las escuelas si está activo.</p>';
  }
  $('#pan').innerHTML=h;
}
$('#pan').addEventListener('input',e=>{const t=e.target;if(t.classList.contains('up')){const p=t.selectionStart;t.value=norm(t.value);try{t.setSelectionRange(p,p)}catch(_){}}});
$('#pan').addEventListener('click',e=>{
  const btn=e.target.closest('[data-a]');if(!btn)return;
  const a=btn.dataset.a,k=curDay,c=btn.dataset.i!=null?state.citas[+btn.dataset.i]:null;
  if(a==='cerrar')return closeDay();
  if(a==='nota'){const v=$(`[data-nota="${btn.dataset.i}"]`).value.trim();c.nota={texto:v,por:quien(),cuando:stamp()};logC(c,'NOTA ACTUALIZADA');done('Nota guardada')}
  if(a==='canc'){$('#confC').innerHTML=`<div class="box warn"><p>¿Cancelar la visita de <b>${esc(c.esc.nombre)}</b>? El día quedará en rojo y libre para otra escuela. Puedes escribir el motivo en las notas.</p><button class="btn red sm" type="button" data-a="canc2" data-i="${btn.dataset.i}">Sí, cancelar</button></div>`;return}
  if(a==='canc2'){c.estado='cancelada';logC(c,'CANCELADA');done('Visita cancelada')}
  if(a==='reag'){
    const n=$('#rdate').value,hh=$('#rhora').value,er=[];
    if(!n)er.push('Elige la fecha.');
    else if(n===k&&hh===c.hora)er.push('Cambia la fecha, la hora o ambas.');
    else if(n!==k&&!avail(n,c.esc.turno,true))er.push('Esa fecha no está disponible: debe ser un día activo, sin otra visita y posterior a hoy.');
    else if(n===k&&k<=state.hoy)er.push('Esa fecha ya pasó.');
    if(er.length){$('#re').textContent=er.join(' ');return}
    const txt=`DEL ${fC(k)} ${c.hora} AL ${fC(n)} ${hh}`;
    c.antes=k;c.antesHora=c.hora;c.fecha=n;c.hora=hh;if(c.estado!=='exhibicion')c.estado='reagendada';logC(c,'REAGENDADA '+txt);curDay=n;done('Visita reagendada: '+txt.toLowerCase());
  }
  if(a==='on'||a==='off'){state.over[k]=a==='on'?'activa':'inactiva';done(a==='on'?'Fecha activada':'Fecha marcada como inactiva')}
  if(a==='motivo'){const v=$('#motivo').value.trim();if(v)state.motivos[k]={texto:v,por:quien(),cuando:stamp()};else delete state.motivos[k];done('Motivo guardado')}
  if(a==='ex'){closeDay();startPersonal(k)}
});
function done(t){save();toast(t);renderDay();if(curView==='agenda')R.agenda();if(curView==='fechas')renderF()}

/* ===== Estadísticas ===== */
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
  const seen=new Set(),by=(f,v=()=>1)=>{const o={};ok.forEach(c=>{const k=f(c);o[k]=(o[k]||0)+v(c)});return Object.entries(o).sort((a,b)=>b[1]-a[1])};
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

/* ===== Fechas ===== */
R.fechas=()=>{const h=state.horario;F('hmi').value=h.mi;F('hmf').value=h.mf;F('hvi').value=h.vi;F('hvf').value=h.vf;F('hdur').value=h.dur;const d=pd(state.hoy);if(!R.fechas.init){calM.f=d.getFullYear()<2027?0:d.getMonth();R.fechas.init=1}renderF()};
const renderF=()=>{$('#calF').innerHTML=calHTML('f','fechas')};
wireCal($('#calF'),'f',renderF,openDay);
$('#saveH').addEventListener('click',()=>{const v=['hmi','hmf','hvi','hvf'].map(i=>F(i).value),du=parseInt(F('hdur').value,10);if(v.some(x=>!x)||v[0]>v[1]||v[2]>v[3]||v.some(x=>toMin(x)%30)||!(du>0)){toast('Revisa los horarios: en múltiplos de 30 minutos y cada primer inicio antes del último.');return}[state.horario.mi,state.horario.mf,state.horario.vi,state.horario.vf]=v;state.horario.dur=du;save();toast('Horario guardado')});
const parseFecha=fe=>{if(typeof fe==='number'){const p=XLSX.SSF.parse_date_code(fe);return ymd(new Date(p.y,p.m-1,p.d))}const s=String(fe).trim();let m;if(m=s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/))return `${m[3]}-${pad(m[2])}-${pad(m[1])}`;if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s;return ''};
const getter=r=>key=>{const kk=Object.keys(r).find(x=>norm(x).replace(/\s+/g,'')===key);return kk?r[kk]:''};
/* raw: en un CSV deja las fechas como texto; si no, 04/10 se leería como 10 de abril */
async function readXl(f){const wb=XLSX.read(await f.arrayBuffer(),{raw:true});return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:''})}
const desactivar=(k,t)=>{state.over[k]='inactiva';state.motivos[k]={texto:norm(t||'CALENDARIO SEP'),por:quien(),cuando:stamp()}};
/* PDF de la SEP: primero se revisa y después se aplica */
let sep=null;
const cerrarSep=()=>{sep=null;$('#sepRev').hidden=true;$('#sepRev').innerHTML=''};
const contarSep=()=>{const n=$$('#sepRev [data-p]:checked').reduce((s,c)=>s+sep.lista[+c.dataset.p].dias.length,0),b=$('#sepOk');b.disabled=!n;b.textContent=`Marcar ${n} ${n===1?'día como inactivo':'días como inactivos'}`};
async function revisarPdf(f){
  cerrarSep();$('#sepMsg').textContent='Leyendo el calendario…';
  const r=await leerPdf(f);
  if(!r.ok){$('#sepMsg').textContent=r.error+' Puedes cargar las fechas con la plantilla de Excel.';return}
  const lista=periodos(r.dias.filter(d=>d.fecha.startsWith('2027-')));
  $('#sepMsg').textContent='';
  if(!lista.length){$('#sepMsg').textContent=`El archivo es del ciclo ${r.ciclo} y no tiene fechas de 2027, que es el año de esta agenda.`;return}
  sep={...r,lista};
  const conVisita=lista.flatMap(p=>p.dias).filter(activeCita);
  $('#sepRev').innerHTML=`<h4 style="margin:0 0 6px">Revisa las fechas del ciclo ${esc(r.ciclo)}</h4>
    <p>Se contaron <b>${r.clases} días de clases</b> en todo el ciclo. Compáralos con el número que aparece en el título del PDF: si no coincide, revisa las fechas una por una.</p>
    ${r.dudosos.length?`<p class="err">No se reconoció el color de estos días; revísalos en el PDF y márcalos a mano si hace falta: ${r.dudosos.map(fC).join(', ')}.</p>`:''}
    ${conVisita.length?`<p class="err">Ya hay visitas agendadas en: ${conVisita.map(fC).join(', ')}. Si los marcas como inactivos, la visita no se cancela; tendrás que reagendarla.</p>`:''}
    <p class="hint">Solo se muestran las fechas de 2027, sin sábados ni domingos. Quita la marca de las que no quieras aplicar.</p>
    <div class="sepL">${lista.map((p,i)=>`<label><input type="checkbox" data-p="${i}" checked><span><b>${p.desde===p.hasta?fC(p.desde):`${fC(p.desde)} al ${fC(p.hasta)}`}</b><br>${esc(p.motivo)}${p.dias.length>1?` · ${p.dias.length} días`:''}</span></label>`).join('')}</div>
    <p style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri sm" type="button" id="sepOk"></button><button class="btn sm" type="button" id="sepNo">Cancelar</button></p>`;
  $('#sepRev').hidden=false;contarSep();$('#sepRev').focus();
}
$('#sepRev').addEventListener('change',contarSep);
$('#sepRev').addEventListener('click',e=>{
  if(e.target.id==='sepNo'){cerrarSep();$('#sepMsg').textContent='No se aplicó ningún cambio.'}
  if(e.target.id!=='sepOk')return;
  /* El calendario real sustituye a los días de ejemplo de ese periodo */
  for(const k in INH)if(k>=sep.desde&&k<=sep.hasta&&INH[k].includes('(EJEMPLO)'))delete INH[k];
  let n=0;$$('#sepRev [data-p]:checked').forEach(c=>{const p=sep.lista[+c.dataset.p];p.dias.forEach(k=>{desactivar(k,p.motivo);n++})});
  cerrarSep();save();renderF();$('#sepMsg').textContent=`Se marcaron ${n} ${n===1?'día como inactivo':'días como inactivos'}.`;
});
$('#sepFile').addEventListener('change',async e=>{
  const f=e.target.files[0];if(!f)return;
  if(/\.pdf$/i.test(f.name)||f.type==='application/pdf'){await revisarPdf(f);e.target.value='';return}
  cerrarSep();
  if(!await cargarXlsx()){$('#sepMsg').textContent='No se pudo cargar la herramienta de Excel. Revisa tu conexión e intenta de nuevo.';return}
  try{
    const rows=await readXl(f);let n=0,bad=0;
    const mark=(k,t)=>{if(!k.startsWith('2027-'))return;desactivar(k,t);n++};
    rows.forEach(r=>{const g=getter(r),mo=String(g('MOTIVO'));const a=parseFecha(g('FECHA'))||parseFecha(g('DESDE')),b=parseFecha(g('HASTA'))||a;if(!a){bad++;return}for(let d=pd(a);d<=pd(b);d.setDate(d.getDate()+1))mark(ymd(d),mo)});
    const ocup=Object.keys(state.motivos).filter(k=>activeCita(k)&&state.over[k]==='inactiva').length;
    $('#sepMsg').textContent=`Se desactivaron ${n} días${bad?` y se omitieron ${bad} filas sin fecha`:''}.${ocup?` Atención: ${ocup} días desactivados ya tenían una visita agendada; revísalos en la agenda.`:''}`;
    save();renderF();
  }catch(err){$('#sepMsg').textContent='No se pudo leer el archivo. Revisa que tenga las columnas FECHA y MOTIVO.'}
  e.target.value='';
});

/* ===== Solicitudes ===== */
R.solicitudes=()=>{renderSol();renderEsp()};
function renderSol(){
  const q=norm($('#q').value.trim()),fe=$('#fe').value;
  const rows=state.citas.filter(c=>(!fe||estadoCita(c)===fe)&&(!q||norm([c.folio,c.esc.nombre,c.esc.cct,c.esc.director].join(' ')).includes(q))).sort((a,b)=>a.fecha<b.fecha?-1:1);
  $('#tSol').innerHTML='<thead><tr><th>Folio</th><th>Fecha y hora</th><th>Taller o actividad</th><th>Escuela</th><th>Colonia</th><th>Asistentes</th><th>Estado</th><th>Registró</th></tr></thead><tbody>'+(rows.length?rows.map(c=>{const s=estadoCita(c);return `<tr><td>${esc(c.folio)} <span class="hint">${esc(c.sesion)}</span></td><td>${fC(c.fecha)} · ${esc(c.hora)}</td><td>${esc(tal(c.tallerId)?.corto)}</td><td>${esc(c.esc.nombre)}<br><span class="hint">${esc(c.esc.cct)}</span></td><td>${esc(c.esc.colonia)}</td><td>${c.menores}</td><td><span class="pill s-${s}">${ST[s]}</span></td><td>${esc(c.por)}</td></tr>`}).join(''):'<tr><td colspan="8">Sin resultados.</td></tr>')+'</tbody>';
}
function renderEsp(){
  $('#tEsp').innerHTML='<thead><tr><th>Folio</th><th>Escuela</th><th>CCT</th><th>Taller</th><th>Última visita</th><th>Fecha aproximada</th><th>Teléfono</th></tr></thead><tbody>'+(state.espera.length?state.espera.map(w=>`<tr><td>${esc(w.folio)}</td><td>${esc(w.esc.nombre)}</td><td>${esc(w.esc.cct)}</td><td>${esc(tal(w.tallerId)?.corto)}</td><td>${fC(w.ultima)}</td><td>${fC(w.estimada)}</td><td>${esc(w.esc.tel)}</td></tr>`).join(''):'<tr><td colspan="7">Sin escuelas en espera.</td></tr>')+'</tbody>';
}
$('#q').addEventListener('input',renderSol);$('#fe').addEventListener('change',renderSol);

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

/* ===== Administradores ===== */
/* Con sesión real se usan las cuentas de Supabase; en la vista previa, las de ejemplo */
let admins=[];
const listaAdmins=()=>state.real?admins:state.admins;
const leerAdmins=async()=>(await cuentas.listarPersonal()).map(p=>({...p,rol:p.rol==='super'?'SUPER ADMINISTRADOR':'ADMINISTRADOR',alta:ymd(new Date(p.creado_en))}));
const ocultarClave=()=>{$('#admClave').hidden=true;$('#admClave').textContent=''};
addEventListener('hashchange',ocultarClave);
const mostrarClave=(correo,clave)=>{
  $('#admClave').innerHTML=`<b>Contraseña temporal de ${esc(correo)}:</b> <code style="font-size:20px;overflow-wrap:anywhere">${esc(clave)}</code><p style="margin-bottom:0">Entrégasela en persona. Solo se muestra esta vez; al entrar, tendrá que elegir una nueva.</p>`;
  $('#admClave').hidden=false;
};
const pintarAdmins=()=>{
  $('#tAdm').innerHTML='<thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Alta</th><th>Estado</th><th></th></tr></thead><tbody>'+listaAdmins().map((a,i)=>`<tr><td>${esc(a.nombre)}</td><td>${esc(a.correo)}</td><td>${esc(a.rol)}</td><td>${fC(a.alta)}</td><td>${a.activo?'ACTIVO':'BAJA'}</td><td>${a.rol==='SUPER ADMINISTRADOR'?'':`<button class="btn sm" type="button" data-ad="${i}">${a.activo?'Dar de baja':'Reactivar'}</button>${state.real&&a.activo?` <button class="btn sm" type="button" data-clave="${i}">Restablecer contraseña</button>`:''}`}</td></tr>`).join('')+'</tbody>';
};
R.administradores=async()=>{
  errs('#admErr',[]);pintarAdmins();
  if(!state.real)return;
  try{admins=await leerAdmins();if(state.real)pintarAdmins()}catch{errs('#admErr',['No se pudo leer la lista de administradores. Revisa tu conexión y recarga la página.'])}
};
$('#tAdm').addEventListener('click',e=>{
  const b=e.target.closest('[data-ad],[data-clave]');if(!b)return;
  const a=listaAdmins()[+(b.dataset.ad??b.dataset.clave)];
  if(!state.real){a.activo=!a.activo;save();toast(a.activo?'Administrador reactivado':'Administrador dado de baja');R.administradores();return}
  const clave='clave' in b.dataset;
  if(clave&&!confirm(`¿Restablecer la contraseña de ${a.nombre}? La actual dejará de funcionar.`))return;
  ocupado(b,async()=>{
    ocultarClave();
    const r=clave?await cuentas.restablecer(a.id):await cuentas.cambiarAcceso(a.id,!a.activo);
    if(!r.ok){errs('#admErr',r.errores);return}
    if(clave)mostrarClave(a.correo,r.contrasena);else toast(a.activo?'Administrador dado de baja':'Administrador reactivado');
    await R.administradores();
  });
});
$('#anom').addEventListener('input',e=>{e.target.value=norm(e.target.value)});
$('#admF').addEventListener('submit',e=>{
  e.preventDefault();
  const n=$('#anom').value.trim(),m=$('#amail').value.trim(),er=[];
  if(!n)er.push('Escribe el nombre.');
  if(!mailOk(m))er.push('El correo solo admite letras minúsculas, números, punto y arroba.');
  else if(listaAdmins().some(a=>a.correo===m))er.push('Ese correo ya está registrado.');
  errs('#ae',er);if(er.length)return;
  if(state.real){
    ocupado(e.submitter||$('#admF button'),async()=>{
      ocultarClave();
      const r=await cuentas.darDeAlta(n,m);
      if(!r.ok){errs('#ae',r.errores);return}
      $('#admF').reset();mostrarClave(m,r.contrasena);toast('Alta autorizada');await R.administradores();
    });
    return;
  }
  state.admins.push({correo:m,nombre:n,rol:'ADMINISTRADOR',activo:true,alta:state.hoy});$('#admF').reset();save();toast('Alta autorizada');R.administradores();
});

/* ===== Excel ===== */
const escRow=e=>({CCT:e.cct,NIVEL:e.nivel,TIPO:e.tipo,'NUM. URBANA O CDC':e.numUrb,ESCUELA:e.nombre,'CALLE Y NUMERO':e.calle,CRUCES:e.cruces,COLONIA:e.colonia,MUNICIPIO:e.municipio,'DIRECTOR(A)':e.director,TELEFONO:e.tel,'GRUPOS 1o':e.g1,'GRUPOS 2o':e.g2,'GRUPOS 3o':e.g3,'GRUPOS 4o':e.g4||0,'GRUPOS 5o':e.g5||0,'GRUPOS 6o':e.g6||0,'NIÑAS':e.ninas,'NIÑOS':e.ninos,'DOCENTES MUJERES (18-59)':e.dm,'DOCENTES HOMBRES (18-59)':e.dh,'DOCENTES MUJERES (60-100)':e.am,'DOCENTES HOMBRES (60-100)':e.ah,'MADRES (18-59)':e.pm||0,'PADRES (18-59)':e.ph||0,'MADRES (60-100)':e.pam||0,'PADRES (60-100)':e.pah||0});
const rowsSol=()=>state.citas.slice().sort((a,b)=>a.fecha<b.fecha?-1:1).map(c=>({FOLIO:c.folio,SESION:c.sesion,FECHA:fC(c.fecha),'HORA INICIO':c.hora,'HORA FIN':finDe(c.hora,c.tallerId)||'INDEFINIDA',TURNO:c.esc.turno,'TALLER O ACTIVIDAD':tl(tal(c.tallerId)),ESTADO:ST[estadoCita(c)].toUpperCase(),'FECHA ANTERIOR':fC(c.antes),'HORA ANTERIOR':c.antesHora,'ASISTENTES EN ESTA SESION':c.menores,...escRow(c.esc),'NOTA INTERNA':c.nota?.texto||'','NOTA EDITADA POR':c.nota?.por||'',REGISTRO:fC(c.reg),'REGISTRADO POR':c.por,'ULTIMO CAMBIO':(c.log||[]).slice(-1)[0]?.accion||'','ULTIMO CAMBIO POR':(c.log||[]).slice(-1)[0]?.por||''}));
const rowsLog=()=>state.citas.flatMap(c=>(c.log||[]).map(l=>({FOLIO:c.folio,SESION:c.sesion,ESCUELA:c.esc.nombre,'FECHA Y HORA DEL CAMBIO':l.cuando,'REALIZO':l.por,ACCION:l.accion})));
const rowsEsp=()=>state.espera.map(w=>({FOLIO:w.folio,TALLER:tl(tal(w.tallerId)),'ULTIMA VISITA':fC(w.ultima),'FECHA APROXIMADA':fC(w.estimada),'FECHA DE SOLICITUD':fC(w.solicitud),'REGISTRADO POR':w.por,...escRow(w.esc)}));
const rowsHis=()=>state.historial.map(h=>({CCT:h.cct,ESCUELA:h.escuela,NIVEL:h.nivel,TURNO:h.turno,TALLER:tl(tal(h.taller)),FECHA:fC(h.fecha),'PUEDE REPETIR DESDE':fC(addY(h.fecha,2))}));
const rowsFechas=()=>{const r=[];for(let d=new Date(2027,0,1);d.getFullYear()===2027;d.setDate(d.getDate()+1)){const k=ymd(d),c=shownCita(k);r.push({FECHA:fC(k),DIA:DIA[d.getDay()].toUpperCase(),ESTADO:ST[adminState(k)].toUpperCase(),'MOTIVO INACTIVA':motivo(k),'MOTIVO EDITADO POR':state.motivos[k]?.por||'',FOLIO:c?.folio||'',HORA:c?.hora||'',ESCUELA:c?.esc.nombre||''})}return r};
const rowsEst=()=>{const D=estData(),o={};const T=D.T;o.Resumen=[{PERIODO:`${MES[SEL.desde]} - ${MES[SEL.hasta]} 2027`,'VISITAS ATENDIDAS':T.visitas,ESCUELAS:T.escuelas,'NIÑAS':T.ninas,'NIÑOS':T.ninos,'DOCENTES MUJERES (18-59)':T.dm,'DOCENTES HOMBRES (18-59)':T.dh,'DOCENTES MUJERES (60-100)':T.am,'DOCENTES HOMBRES (60-100)':T.ah,'MADRES (18-59)':T.pm,'PADRES (18-59)':T.ph,'MADRES (60-100)':T.pam,'PADRES (60-100)':T.pah}];const t=(rows,a,b)=>rows.map(([x,y])=>({[a]:x,[b]:y}));o.Colonias=t(D.colV,'COLONIA','VISITAS ATENDIDAS');o['Solicitudes por colonia']=t(D.solCol,'COLONIA','SOLICITUDES');o.Talleres=t(D.talV,'TALLER','VISITAS ATENDIDAS');o['Asistentes por mes']=t(D.meses,'MES','NIÑAS, NIÑOS Y ADOLESCENTES');return o};
async function xl(kind){
  if(!await cargarXlsx()){toast('No se pudo cargar la herramienta de Excel. Revisa tu conexión e intenta de nuevo.');return}
  const H2={
    sol:()=>['solicitudes_talleres.xlsx',{Solicitudes:rowsSol(),'Bitacora de cambios':rowsLog()}],
    esp:()=>['lista_de_espera.xlsx',{'Lista de espera':rowsEsp()}],
    his:()=>['historial_2025_2026.xlsx',{Historial:rowsHis()}],
    est:()=>['estadisticas_talleres.xlsx',rowsEst()],
    plantilla:()=>['plantilla_historial.xlsx',{Historial:[{CCT:'14EPR0000X',ESCUELA:'NOMBRE DE LA ESCUELA',NIVEL:'PRIMARIA',TURNO:'MATUTINO',TALLER:'TEATRINO',FECHA:'15/03/2026'}]}],
    plantillaSep:()=>['plantilla_calendario_sep.xlsx',{Calendario:[{FECHA:'16/09/2027',DESDE:'',HASTA:'',MOTIVO:'DIA FESTIVO: INDEPENDENCIA'},{FECHA:'',DESDE:'12/07/2027',HASTA:'27/08/2027',MOTIVO:'VACACIONES DE VERANO'}]}],
    todo:()=>['agenda_talleres_completa.xlsx',{Solicitudes:rowsSol(),'Bitacora de cambios':rowsLog(),'Lista de espera':rowsEsp(),Historial:rowsHis(),'Fechas 2027':rowsFechas(),...Object.fromEntries(Object.entries(rowsEst()).map(([k,v])=>['Est. '+k,v])),Talleres:state.talleres.map(t=>({NOMBRE:t.nombre,CORTO:t.corto,DURACION:t.dur,DESCRIPCION:t.desc,ESTADO:t.activo?'HABILITADO':'DESHABILITADO',VISIBLE_PARA:t.admin?'SOLO PERSONAL':'ESCUELAS Y PERSONAL'})),Horarios:[{TURNO:'MATUTINO',DIAS:'MARTES A JUEVES',INICIOS:slots('MATUTINO').join(', '),'DURACION (MIN)':state.horario.dur},{TURNO:'VESPERTINO',DIAS:'LUNES Y VIERNES',INICIOS:slots('VESPERTINO').join(', '),'DURACION (MIN)':state.horario.dur}],Administradores:listaAdmins().map(a=>({NOMBRE:a.nombre,CORREO:a.correo,ROL:a.rol,ESTADO:a.activo?'ACTIVO':'BAJA',ALTA:fC(a.alta)}))}]
  }[kind];
  if(!H2)return;
  if(kind==='todo'&&state.real){try{admins=await leerAdmins()}catch{toast('No se pudo leer la lista de administradores. Intenta de nuevo.');return}}
  const [name,sheets]=H2();
  const wb=XLSX.utils.book_new();
  for(const[n,rows]of Object.entries(sheets))XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows.length?rows:[{SIN_DATOS:''}]),n.slice(0,31));
  const buf=XLSX.write(wb,{type:'array',bookType:'xlsx'});
  descargar(name,new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));toast('Archivo de Excel listo');
}

/* Fecha simulada */
$('#hoy').addEventListener('change',e=>{if(e.target.value){state.hoy=e.target.value;reg.fechas=reg.fechas.filter(f=>f.k>state.hoy);save();route()}});

/* Arranque */
$('#hoy').value=state.hoy;regUI();
if(cuentas.haySesionGuardada())cuentas.sesionActual().then(p=>{if(p)usarPerfil(p);route()});else route();
}
