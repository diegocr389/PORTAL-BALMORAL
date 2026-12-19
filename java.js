"use strict";
/**
 * Portal Balmoral | Prototipo sin dependencias.
 * Capas: configuración/modelo -> repositorio async -> servicios de dominio -> interfaz.
 * Migración: sustituir DemoRepository por ApiRepository, con login/snapshot/command.
 * La API futura debe filtrar datos por identidad y validar cada operación en servidor.
 * NO usar LocalStorage, contraseñas de ejemplo ni autorización del cliente en producción.
 */
const CONFIG = Object.freeze({
  storageKey:"balmoral.demo.v1", sessionKey:"balmoral.demo.session", exemptionSum:26.9,
  passingGrade:6, periods:["p1","p2","p3","final","extra"],
  periodNames:{p1:"1.er parcial",p2:"2.º parcial",p3:"3.er parcial",final:"Final",extra:"Extraordinario"},
  roles:{admin:"Administrativo",teacher:"Docente",counselor:"Docente counselor",family:"Estudiante / Papás"},
  reportStates:["Recibido","En proceso","Atendido"],
  questions:["Cumple sus responsabilidades con oportunidad.","Se comunica de forma clara y respetuosa.","Colabora con el equipo de trabajo.","Demuestra puntualidad y compromiso.","Propone soluciones y muestra iniciativa."],
  teacherQuestions:["Explica los temas con claridad.","Promueve un ambiente de respeto.","Ofrece retroalimentación útil.","Organiza adecuadamente sus clases.","Aplica criterios de evaluación claros."]
});
const ICONS={
 home:"M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z",
 grades:"M4 3h16v18H4z M8 7h8 M8 11h8 M8 15h5",
 users:"M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M20 21v-2a4 4 0 0 0-3-3.9 M16 3.1a4 4 0 0 1 0 7.8",
 user:"M20 21v-2a5 5 0 0 0-5-5H9a5 5 0 0 0-5 5v2 M12 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
 book:"M4 4h6a2 2 0 0 1 2 2v15a5 5 0 0 0-4-2H4z M20 4h-6a2 2 0 0 0-2 2v15a5 5 0 0 1 4-2h4z",
 shield:"M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z M9 12l2 2 4-4",
 megaphone:"M3 11v3a2 2 0 0 0 2 2h3l11 5V4L8 9H5a2 2 0 0 0-2 2z M8 16l2 5 M22 9v5",
 bell:"M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4",
 alert:"M12 3 2 21h20L12 3z M12 9v5 M12 18h.01",
 calendar:"M3 5h18v16H3z M7 3v4 M17 3v4 M3 10h18 M7 14h2 M13 14h2 M7 18h2",
 report:"M5 3h14v18H5z M9 3v3h6V3 M9 10h6 M9 14h6 M9 18h4",
 chart:"M3 3v18h18 M7 16v-5 M12 16V7 M17 16V4",
 wallet:"M3 6a2 2 0 0 1 2-2h14v4H5a2 2 0 0 1 0-4 M3 6v13h18V8H5 M21 12h-6a2 2 0 0 0 0 4h6",
 download:"M12 3v12 M7 10l5 5 5-5 M4 17v4h16v-4",
 logout:"M10 17l5-5-5-5 M15 12H3 M14 3h7v18h-7",
 plus:"M12 5v14 M5 12h14",arrow:"M5 12h14 M13 6l6 6-6 6",chev:"M9 18l6-6-6-6",left:"M15 18l-6-6 6-6",
 menu:"M3 6h18 M3 12h18 M3 18h18",close:"M6 6l12 12 M18 6 6 18",check:"M4 12l5 5L20 6",
 search:"M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16 M17 17l4 4",
 lock:"M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3",settings:"M4 7h16 M4 17h16 M9 4v6 M15 14v6",
 info:"M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M12 11v6 M12 7h.01",
 clock:"M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M12 6v6l4 2",
 star:"M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z",
 file:"M5 2h9l5 5v15H5z M14 2v6h5 M8 12h8 M8 16h8",edit:"M4 20l4-1L20 7l-4-4L4 15z M14 5l4 4",
 folder:"M3 6h7l2 2h9v12H3z",refresh:"M20 11a8 8 0 1 0-2 6 M20 4v7h-7"
};
const icon=n=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[n]||ICONS.info}"/></svg>`;
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const id=(prefix="id")=>prefix+"-"+(globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2));
const clone=o=>JSON.parse(JSON.stringify(o));
const initials=s=>String(s||"").split(/\s+/).slice(0,2).map(x=>x[0]||"").join("").toUpperCase();
const today=()=>new Intl.DateTimeFormat("en-CA",{timeZone:"America/Mexico_City",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
const fmtDate=s=>s?new Date(s.slice(0,10)+"T12:00:00").toLocaleDateString("es-MX",{day:"numeric",month:"short",year:"numeric"}):"—";
const currency=n=>Number(n).toLocaleString("es-MX",{style:"currency",currency:"MXN",maximumFractionDigits:0});
const avg=array=>array.length?array.reduce((a,b)=>a+b,0)/array.length:0;
const dec=n=>n===null||n===undefined||n===""?"—":Number(n).toFixed(1);
const gradeKey=(student,subject)=>student+"|"+subject;
const yearOf=g=>Math.ceil(Number(g.semester)/2);
const displayGroup=g=>g?g.semester+"° "+g.name:"Sin grupo";
const isStaff=u=>u&&u.role!=="family";
const isTeacher=u=>u&&["teacher","counselor"].includes(u.role);
const safeUrl=u=>{try{let a=new URL(u);return ["https:","http:"].includes(a.protocol)?a.href:""}catch{return ""}};
const roles=CONFIG.roles;
const TEMPLATES={
  "1":{version:"1.0",official:true,sessions:[
    [["adecuaciones","Adecuaciones"],["terapias","Terapias y situaciones emocionales o de salud"],["conducta","Conducta, apoyos psicopedagógicos y acuerdos"],["sueno","Sueño"],["alimentacion","Alimentación"],["deporte","Deporte"],["ocio","Ocio"],["gustos","Gustos"],["talentos","Fortalezas y talentos"],["mejora","Áreas de mejora"],["metas","Metas personales y académicas"],["acciones","Acciones para cumplir sus metas"],["inicio","¿Cómo se siente al iniciar?"]],
    [["metasPrevia","Metas anteriores y avances"],["metasNueva","Metas nuevas"],["aspiraciones","Aspiraciones, motivaciones y orientación vocacional"],["dificultad","Materias que se dificultan o preocupan"],["asesorias","Días y materias de asesorías"],["riesgo","Observaciones sobre riesgo de final"],["sentir","¿Cómo se ha sentido en la prepa?"],["progresos","¿Qué progresos o cambios ha habido desde la sesión anterior?"],["familia","Situaciones familiares (solo si aplica)"]],
    [["fin","¿Cómo se siente al terminar?"],["logros","Logros, crecimiento y desarrollo"],["retro","¿Qué mejorarías de nuestro Counseling?"],["cambio","¿Te quieres cambiar de counselor?"],["descripcion","Describe a tu counselee: actitud, integración y desarrollo"]]
  ]},
  "2":{version:"demo-1",official:false,sessions:[
    [["talentos","Fortalezas, talentos e intereses"],["habitos","Hábitos y bienestar"],["metas","Metas personales y académicas"],["acciones","Acciones y acuerdos"]],
    [["avance","Avance en las metas"],["vocacion","Exploración vocacional"],["academico","Seguimiento académico y asesorías"],["bienestar","Integración y bienestar"]],
    [["logros","Logros y aprendizajes"],["proyeccion","Próximas metas"],["retro","Retroalimentación del Counseling"],["cambio","¿Te quieres cambiar de counselor?"]]
  ]},
  "3":{version:"demo-1",official:false,sessions:[
    [["plan","Plan de vida y orientación vocacional"],["universidad","Opciones de formación superior"],["metas","Metas y acciones"],["bienestar","Bienestar e integración"]],
    [["avance","Avance en el plan de vida"],["tramites","Proceso de admisión y decisiones"],["academico","Seguimiento académico y asesorías"],["acuerdos","Acuerdos de seguimiento"]],
    [["cierre","Logros del semestre y reflexión final"],["transicion","Preparación para la transición"],["retro","Retroalimentación"],["cambio","¿Te quieres cambiar de counselor?"]]
  ]}
};
function seed(){
  const users=[
    {id:"u1",username:"admin",password:"Admin123",name:"Andrea Vargas",role:"admin",active:true},
    {id:"u2",username:"docente",password:"Docente123",name:"Daniel Herrera",role:"teacher",active:true},
    {id:"u3",username:"counselor",password:"Counselor123",name:"Mariana Torres",role:"counselor",active:true},
    {id:"u4",username:"familia",password:"Familia123",name:"Familia Hernández",role:"family",students:["s1","s7"],active:true},
    {id:"u5",username:"counselor2",password:"Counselor123",name:"Lucía Mendoza",role:"counselor",active:true},
    ...["Carlos Ruiz","Gabriela Ortiz","Alejandro Ríos","Elena Medina","Pablo León"].map((name,i)=>({id:"u"+(i+6),username:"personal"+(i+1),password:"Personal123",name,role:"teacher",active:true}))
  ];
  const students=["Sofía Hernández López","Mateo Sánchez Rivas","Valentina Cruz Díaz","Diego Ramírez Soto","Camila Morales Vega","Sebastián Flores Luna","Emiliano Hernández López","Renata Castillo Reyes","Nicolás García Ponce","Isabella Romero Díaz","Andrés Jiménez Lara","Paula Navarro Solís"].map((name,i)=>({id:"s"+(i+1),name,code:"BE-"+(26001+i),age:i<6?15:i<9?16:17,active:true}));
  const groups=[{id:"g1",semester:1,name:"A",active:true},{id:"g2",semester:3,name:"B",active:true},{id:"g3",semester:5,name:"A",active:true}];
  const subjects=[{id:"m1",name:"Pensamiento matemático",active:true},{id:"m2",name:"Ciencias naturales",active:true},{id:"m3",name:"Lengua y comunicación",active:true},{id:"m4",name:"Inglés",active:true},{id:"m5",name:"Cálculo diferencial",active:true},{id:"m6",name:"Geografía",active:true}];
  const enrollments=students.map((s,i)=>({studentId:s.id,groupId:i<6?"g1":i<9?"g2":"g3",counselorId:i%3===1?"u5":"u3",warnings:i%4===0?1:0,records:i===5?1:0,extras:i===5?1:0}));
  const assignments=[
    {id:"a1",teacherId:"u2",groupId:"g1",subjectId:"m1"},{id:"a2",teacherId:"u2",groupId:"g2",subjectId:"m1"},{id:"a3",teacherId:"u3",groupId:"g1",subjectId:"m2"},{id:"a4",teacherId:"u3",groupId:"g2",subjectId:"m2"},{id:"a5",teacherId:"u5",groupId:"g1",subjectId:"m3"},{id:"a6",teacherId:"u6",groupId:"g1",subjectId:"m4"},{id:"a7",teacherId:"u5",groupId:"g2",subjectId:"m3"},{id:"a8",teacherId:"u7",groupId:"g2",subjectId:"m4"},{id:"a9",teacherId:"u2",groupId:"g3",subjectId:"m5"},{id:"a10",teacherId:"u3",groupId:"g3",subjectId:"m6"},{id:"a11",teacherId:"u8",groupId:"g3",subjectId:"m4"}
  ];
  const grades={};
  enrollments.forEach((e,i)=>assignments.filter(a=>a.groupId===e.groupId).forEach((a,j)=>{
    let score=[9.4,8.1,9.6,7.2,9.1,5.5,8.7,9.3,7.5,9.8,8.8,6.7][(i+j)%12];
    let p2=Math.min(10,Math.round((score+(j%2?.3:-.1))*10)/10),p3=Math.min(10,Math.round((score+.2)*10)/10);
    grades[gradeKey(e.studentId,a.subjectId)]={p1:score,p2,p3,final:score+p2+p3>=26.9?null:score<6?5.5:8,extra:score<6?7:null};
  }));
  function evalAssignments(){let all=users.filter(isStaff);return all.flatMap(u=>{let options=all.filter(x=>x.id!==u.id);for(let i=options.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[options[i],options[j]]=[options[j],options[i]]}return options.slice(0,5).map(v=>({id:id("eval"),evaluatorId:u.id,targetId:v.id,answers:null,comment:""}))})}
  const evaluation360=evalAssignments();
  evaluation360.filter(e=>["u6","u7","u8","u9"].includes(e.evaluatorId)).forEach((e,i)=>e.answers=CONFIG.questions.map((_,j)=>4+((i+j)%2)));
  const teacherEvaluations=enrollments.flatMap(e=>[...new Set(assignments.filter(a=>a.groupId===e.groupId).map(a=>a.teacherId))].map(t=>({id:id("teach"),studentId:e.studentId,targetId:t,answers:null,comment:""})));
  const sampleCounseling={s1:{year:1,templateVersion:"1.0",template:clone(TEMPLATES[1]),sessions:[{values:{inicio:"Se siente motivada por la nueva etapa.",metas:"Exentar sus materias y organizar sus actividades.",acciones:"Planificar sus tareas cada semana."},savedBy:"u3",date:"2026-09-08",complete:true},null,null],expected:{}}};
  const cycle={id:"2026-2",name:"Agosto – diciembre 2026",groups,subjects,enrollments,assignments,grades,
    permissions:[{id:"perm1",teacherId:"u2",groupId:"g1",subjectId:"m1",period:"p3",enabled:true,until:"2027-01-31"},{id:"perm2",teacherId:"u3",groupId:"g1",subjectId:"m2",period:"p3",enabled:true,until:"2027-01-31"}],
    announcements:[
      {id:"an1",authorId:"u1",title:"Entrega de boletas semestrales",body:"Las boletas estarán disponibles en el portal al concluir el proceso de evaluación. Consulta tu apartado de documentos.",date:"2026-12-15",targets:["all"],link:"",attachment:null},
      {id:"an2",authorId:"u1",title:"Cierre de actividades académicas",body:"Les deseamos un excelente descanso. Revisen en el calendario las fechas de cierre y el regreso a clases.",date:"2026-12-12",targets:["all"],link:"",attachment:null},
      {id:"an3",authorId:"u3",title:"Material de repaso",body:"Recuerden revisar los ejercicios y las actividades de ciencias naturales antes de la siguiente sesión.",date:"2026-12-10",targets:["group:g1"],link:"",attachment:null}
    ],
    alerts:[{id:"al1",studentId:"s1",authorId:"u2",body:"Se recomienda conversar con la alumna sobre la organización de sus actividades y la carga de trabajo.",date:"2026-12-12",targets:["assignedCounselor"]},{id:"al2",studentId:"s3",authorId:"u5",body:"La estudiante solicitó apoyo para revisar sus metas académicas.",date:"2026-12-11",targets:["assignedCounselor"]}],
    reports:[{id:"r1",authorId:"u2",category:"Mantenimiento",title:"Proyector del aula",body:"Revisar la conexión del proyector del aula 1.",status:"En proceso",date:"2026-12-14"},{id:"r2",authorId:"u3",category:"Académico",title:"Material de laboratorio",body:"Solicito revisar el material disponible para la práctica.",status:"Recibido",date:"2026-12-15"}],
    counseling:sampleCounseling,evaluation360,teacherEvaluations,
    events:[{id:"ev1",date:"2026-12-18",title:"Publicación de boletas",type:"Académico",details:"Consulta de resultados semestrales."},{id:"ev2",date:"2026-12-21",title:"Inicio del receso",type:"Institucional",details:"Receso de fin de año."},{id:"ev3",date:"2027-01-11",title:"Regreso a clases",type:"Académico",details:"Inicio de actividades del siguiente semestre."}],
    payments:students.map(s=>({studentId:s.id,items:[{id:id("pay"),month:"Octubre",amount:6500,due:"2026-10-10",paid:"2026-10-04"},{id:id("pay"),month:"Noviembre",amount:6500,due:"2026-11-10",paid:"2026-11-05"},{id:id("pay"),month:"Diciembre",amount:6500,due:"2026-12-20",paid:null}]}))
  };
  const prior=clone(cycle);prior.id="2026-1";prior.name="Enero – junio 2026";prior.permissions=[];prior.announcements=[];prior.alerts=[];prior.reports=[];prior.events=[];prior.evaluation360=[];prior.teacherEvaluations=[];prior.payments=[];prior.counseling={s7:{year:1,templateVersion:"1.0",template:clone(TEMPLATES[1]),sessions:[{values:{metas:"Mejorar hábitos de estudio."},savedBy:"u5",date:"2026-02-02",complete:true},{values:{progresos:"Ha logrado organizar sus actividades."},savedBy:"u5",date:"2026-04-10",complete:true},{values:{logros:"Fortaleció sus hábitos de estudio."},savedBy:"u5",date:"2026-06-08",complete:true}],expected:{}}};
  prior.groups=prior.groups.filter(g=>g.semester>1).map(g=>({...g,semester:g.semester-1}));prior.enrollments=prior.enrollments.filter(e=>e.groupId!=="g1");prior.assignments=prior.assignments.filter(a=>a.groupId!=="g1");
  return {schema:1,activeCycleId:cycle.id,users,students,cycles:[cycle,prior],reads:{}};
}
/* Funciones de dominio independientes del DOM */
function getCycle(db,cycleId=db.activeCycleId){return db.cycles.find(c=>c.id===cycleId)}
function userBy(db,id){return db.users.find(u=>u.id===id)}
function studentBy(db,id){return db.students.find(s=>s.id===id)}
function groupBy(c,id){return c.groups.find(g=>g.id===id)}
function subjectBy(c,id){return c.subjects.find(m=>m.id===id)}
function enrollment(c,id){return c.enrollments.find(e=>e.studentId===id)}
function assignmentsFor(c,u){return u.role==="admin"?c.assignments:c.assignments.filter(a=>a.teacherId===u.id)}
function isAssigned(c,u,sid){return u.role==="counselor"&&enrollment(c,sid)?.counselorId===u.id}
function canEdit(c,u,a,period){return u.role==="admin"||isTeacher(u)&&a.teacherId===u.id&&c.permissions.some(p=>p.enabled&&p.teacherId===u.id&&p.groupId===a.groupId&&p.subjectId===a.subjectId&&p.period===period&&(!p.until||p.until>=today()))}
function gradeStatus(g={}){
  let scores=[g.p1,g.p2,g.p3];if(scores.some(n=>n===null||n===undefined))return {text:"En curso",color:"blue"};
  if(Math.round(scores.reduce((a,b)=>a+b,0)*10)/10>=CONFIG.exemptionSum)return {text:"Exento",color:"green"};
  if(g.final==null)return {text:"Presenta final",color:"amber"};
  if(g.final>=CONFIG.passingGrade)return {text:"Final aprobado",color:"green"};
  if(g.extra==null)return {text:"Extraordinario",color:"red"};
  return {text:g.extra>=CONFIG.passingGrade?"Extra aprobado":"Reprobado",color:g.extra>=CONFIG.passingGrade?"green":"red"};
}
function periodAverage(g={}){let a=[g.p1,g.p2,g.p3].filter(x=>x!=null);return a.length?avg(a):null}
function targetMatch(db,c,u,item,studentId){
  const targets=item.targets||[];if(targets.includes("all")||targets.includes("role:"+u.role)||targets.includes("user:"+u.id))return true;
  if(u.role==="family"){let ids=studentId?[studentId]:u.students||[];return ids.some(sid=>targets.includes("student:"+sid)||targets.includes("group:"+enrollment(c,sid)?.groupId)||(targets.includes("studentFamily")&&item.studentId===sid))}
  if(item.studentId&&targets.includes("assignedCounselor")&&isAssigned(c,u,item.studentId))return true;
  if(!item.studentId&&u.role==="counselor"&&targets.some(t=>t.startsWith("student:")&&isAssigned(c,u,t.slice(8))))return true;
  return targets.some(t=>t.startsWith("group:")&&assignmentsFor(c,u).some(a=>a.groupId===t.slice(6)));
}
function visibleAnnouncements(db,c,u,sid){return c.announcements.filter(a=>a.authorId===u.id||targetMatch(db,c,u,a,sid)).sort((a,b)=>b.date.localeCompare(a.date))}
function visibleAlerts(db,c,u){if(u.role==="family")return c.alerts.filter(a=>targetMatch(db,c,u,a));return c.alerts.filter(a=>a.authorId===u.id||(u.role==="counselor"&&isAssigned(c,u,a.studentId))||targetMatch(db,c,u,a)).sort((a,b)=>b.date.localeCompare(a.date))}
const assert=(condition,message="Operación no autorizada.")=>{if(!condition)throw new Error(message)};
const requireAdmin=u=>assert(u.role==="admin");
const requireStaff=u=>assert(isStaff(u));
function validateGrade(v){assert(v===null||(Number.isFinite(v)&&v>=0&&v<=10),"La calificación debe estar entre 0 y 10.");return v}
function allowedStudent(c,db,u,sid){return u.role==="admin"||u.role==="family"&&(u.students||[]).includes(sid)||isAssigned(c,u,sid)||isTeacher(u)&&assignmentsFor(c,u).some(a=>a.groupId===enrollment(c,sid)?.groupId)}
function syncTeacherEvaluations(c){
 for(const e of c.enrollments){
  let teachers=new Set(c.assignments.filter(a=>a.groupId===e.groupId).map(a=>a.teacherId));
  for(const t of teachers)if(!c.teacherEvaluations.some(v=>v.studentId===e.studentId&&v.targetId===t))c.teacherEvaluations.push({id:id("teach"),studentId:e.studentId,targetId:t,answers:null,comment:""});
 }
}
function assignedToStudent(c,sid,teacherId){return c.assignments.some(a=>a.groupId===enrollment(c,sid)?.groupId&&a.teacherId===teacherId)}
function applyCommand(db,u,command,p){
  const c=getCycle(db);assert(c,"No existe el ciclo.");
  switch(command){
    case "grades.save":{
      assert(u.role!=="family");const a=c.assignments.find(a=>a.id===p.assignmentId);assert(a,"Asignación inexistente.");
      for(const r of p.rows){assert(enrollment(c,r.studentId)?.groupId===a.groupId,"El estudiante no está inscrito en el grupo.");let g=c.grades[gradeKey(r.studentId,a.subjectId)]||{};for(const k of CONFIG.periods){if(Object.hasOwn(r.values,k)){assert(canEdit(c,u,a,k),"El permiso de edición no está habilitado.");g[k]=validateGrade(r.values[k])}}c.grades[gradeKey(r.studentId,a.subjectId)]=g;}break;
    }
    case "permission.add":{requireAdmin(u);assert(c.assignments.some(a=>a.teacherId===p.teacherId&&a.groupId===p.groupId&&a.subjectId===p.subjectId),"Selecciona una asignación válida.");assert(CONFIG.periods.includes(p.period));let old=c.permissions.find(q=>q.teacherId===p.teacherId&&q.groupId===p.groupId&&q.subjectId===p.subjectId&&q.period===p.period);if(old)Object.assign(old,p,{enabled:true});else c.permissions.push({...p,id:id("perm"),enabled:true});break}
    case "permission.toggle":{requireAdmin(u);let q=c.permissions.find(x=>x.id===p.id);assert(q);q.enabled=!q.enabled;break}
    case "announcement.create":{requireStaff(u);assert(p.title.trim()&&p.body.trim()&&p.targets.length,"Completa el anuncio y selecciona destinatarios.");c.announcements.unshift({...p,id:id("an"),authorId:u.id,date:today()});break}
    case "alert.create":{assert(isTeacher(u));assert(enrollment(c,p.studentId)&&allowedStudent(c,db,u,p.studentId)&&p.body.trim()&&p.targets.length,"Selecciona un alumno y destinatarios.");c.alerts.unshift({...p,id:id("al"),authorId:u.id,date:today()});break}
    case "report.create":{assert(isTeacher(u));assert(["Mantenimiento","Administrativo","Académico"].includes(p.category)&&p.title.trim()&&p.body.trim(),"Completa el reporte.");c.reports.unshift({...p,id:id("r"),authorId:u.id,status:"Recibido",date:today()});break}
    case "report.status":{requireAdmin(u);let r=c.reports.find(x=>x.id===p.id);assert(r&&CONFIG.reportStates.includes(p.status));r.status=p.status;break}
    case "counseling.save":{assert(isAssigned(c,u,p.studentId));let e=enrollment(c,p.studentId),y=yearOf(groupBy(c,e.groupId)),rec=c.counseling[p.studentId];assert(p.session>=0&&p.session<3);if(!rec){let t=clone(TEMPLATES[y]||TEMPLATES[1]);rec={year:y,templateVersion:t.version,template:t,sessions:[null,null,null],expected:{}};c.counseling[p.studentId]=rec}rec.sessions[p.session]={values:p.values,savedBy:u.id,date:today(),complete:p.complete};if(p.expected)rec.expected={...rec.expected,...p.expected};break}
    case "counselor.assign":{requireAdmin(u);let e=enrollment(c,p.studentId);assert(e&&userBy(db,p.counselorId)?.role==="counselor"&&userBy(db,p.counselorId)?.active);e.counselorId=p.counselorId;break}
    case "student.add":{requireAdmin(u);assert(p.name.trim()&&p.code.trim()&&groupBy(c,p.groupId)?.active,"Completa los datos.");assert(!db.students.some(s=>s.code===p.code),"La matrícula ya existe.");let sid=id("s");db.students.push({id:sid,name:p.name,code:p.code,age:p.age,active:true});c.enrollments.push({studentId:sid,groupId:p.groupId,counselorId:p.counselorId||null,warnings:0,records:0,extras:0});break}
    case "student.toggle":{requireAdmin(u);let s=studentBy(db,p.id);assert(s);s.active=!s.active;break}
    case "student.move":{requireAdmin(u);let e=enrollment(c,p.studentId);assert(e&&groupBy(c,p.groupId)?.active);e.groupId=p.groupId;break}
    case "family.add":{requireAdmin(u);assert(p.name.trim()&&p.username.trim()&&p.password.length>=6&&p.students.length&&p.students.every(s=>studentBy(db,s)),"Completa la cuenta y selecciona estudiantes.");assert(!db.users.some(x=>x.username===p.username),"El usuario ya existe.");db.users.push({...p,role:"family",id:id("u"),active:true});break}
    case "staff.add":{requireAdmin(u);assert(p.name.trim()&&p.username.trim()&&p.password.length>=6&&["admin","teacher","counselor"].includes(p.role),"Completa los datos y usa una contraseña de al menos 6 caracteres.");assert(!db.users.some(x=>x.username===p.username),"El usuario ya existe.");db.users.push({...p,id:id("u"),active:true});break}
    case "user.toggle":{requireAdmin(u);let v=userBy(db,p.id);assert(v&&v.id!==u.id,"No puedes desactivar tu propia cuenta.");v.active=!v.active;break}
    case "user.password":{requireAdmin(u);let v=userBy(db,p.id);assert(v&&p.password.length>=6,"Usa al menos 6 caracteres.");v.password=p.password;break}
    case "group.add":{requireAdmin(u);assert(p.name.trim()&&p.semester>=1&&p.semester<=6);assert(!c.groups.some(g=>g.semester===p.semester&&g.name===p.name),"El grupo ya existe.");c.groups.push({...p,id:id("g"),active:true});break}
    case "group.toggle":{requireAdmin(u);let g=groupBy(c,p.id);assert(g);g.active=!g.active;break}
    case "subject.add":{requireAdmin(u);assert(p.name.trim());assert(!c.subjects.some(s=>s.name.toLowerCase()===p.name.toLowerCase()),"La materia ya existe.");c.subjects.push({...p,id:id("m"),active:true});break}
    case "subject.toggle":{requireAdmin(u);let s=subjectBy(c,p.id);assert(s);s.active=!s.active;break}
    case "assignment.add":{requireAdmin(u);assert(groupBy(c,p.groupId)?.active&&subjectBy(c,p.subjectId)?.active&&isTeacher(userBy(db,p.teacherId))&&userBy(db,p.teacherId).active,"Selecciona datos activos.");assert(!c.assignments.some(a=>a.groupId===p.groupId&&a.subjectId===p.subjectId),"La materia ya tiene docente en ese grupo.");c.assignments.push({...p,id:id("a")});break}
    case "assignment.remove":{requireAdmin(u);c.assignments=c.assignments.filter(a=>a.id!==p.id);break}
    case "evaluation.submit":{requireStaff(u);let e=c.evaluation360.find(x=>x.id===p.id);assert(e&&e.evaluatorId===u.id&&!e.answers&&p.answers.length===CONFIG.questions.length&&p.answers.every(n=>Number.isInteger(n)&&n>=1&&n<=5),"Evaluación no disponible.");e.answers=p.answers;e.comment=p.comment;break}
    case "evaluation.generate":{requireAdmin(u);assert(!c.evaluation360.length,"Ya existe una asignación para este ciclo.");let pool=db.users.filter(x=>isStaff(x)&&x.active);assert(pool.length>=6,"Se necesitan al menos seis integrantes activos.");c.evaluation360=pool.flatMap(v=>{let opts=pool.filter(x=>x.id!==v.id);for(let i=opts.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[opts[i],opts[j]]=[opts[j],opts[i]]}return opts.slice(0,5).map(t=>({id:id("e"),evaluatorId:v.id,targetId:t.id,answers:null,comment:""}))});break}
    case "teacherEvaluation.submit":{assert(u.role==="family");let e=c.teacherEvaluations.find(x=>x.id===p.id);assert(e&&u.students.includes(e.studentId)&&assignedToStudent(c,e.studentId,e.targetId)&&!e.answers&&p.answers.length===CONFIG.teacherQuestions.length&&p.answers.every(n=>Number.isInteger(n)&&n>=1&&n<=5),"Evaluación no disponible.");e.answers=p.answers;e.comment=p.comment;break}
    case "payment.pay":{assert(u.role==="family"&&u.students.includes(p.studentId));let row=c.payments.find(x=>x.studentId===p.studentId)?.items.find(x=>x.id===p.id);assert(row&&!row.paid,"La mensualidad ya fue pagada.");row.paid=today();break}
    case "event.add":{requireAdmin(u);assert(p.date&&p.title.trim());c.events.push({...p,id:id("ev")});break}
    case "cycle.activate":{requireAdmin(u);assert(getCycle(db,p.id));db.activeCycleId=p.id;break}
    case "cycle.add":{requireAdmin(u);assert(p.id.trim()&&p.name.trim()&&!getCycle(db,p.id),"El identificador debe ser único.");db.cycles.push({id:p.id,name:p.name,groups:[],subjects:[],enrollments:[],assignments:[],grades:{},permissions:[],announcements:[],alerts:[],reports:[],counseling:{},evaluation360:[],teacherEvaluations:[],events:[],payments:[]});break}
    case "notification.read":{db.reads[u.id]=[...new Set([...(db.reads[u.id]||[]),...p.ids])];break}
    default:throw new Error("Operación desconocida.");
  }
  if(["assignment.add","assignment.remove","student.add","student.move"].includes(command))syncTeacherEvaluations(c);
}
/* Único proveedor de persistencia. No hay acceso a localStorage desde las vistas. */
class DemoRepository {
  async init(){if(!localStorage.getItem(CONFIG.storageKey))localStorage.setItem(CONFIG.storageKey,JSON.stringify(seed()))}
  async read(){return JSON.parse(localStorage.getItem(CONFIG.storageKey))}
  async login(username,password){let db=await this.read(),u=db.users.find(x=>x.username===username&&x.password===password&&x.active);assert(u,"Usuario o contraseña incorrectos.");sessionStorage.setItem(CONFIG.sessionKey,u.id);return u.id}
  async session(){return sessionStorage.getItem(CONFIG.sessionKey)}
  async logout(){sessionStorage.removeItem(CONFIG.sessionKey)}
  async snapshot(actorId){let db=await this.read();assert(userBy(db,actorId)?.active,"La sesión no está disponible.");return db}
  async command(actorId,name,payload){let db=await this.read(),u=userBy(db,actorId);assert(u?.active);applyCommand(db,u,name,payload);localStorage.setItem(CONFIG.storageKey,JSON.stringify(db));return db}
  async reset(){localStorage.removeItem(CONFIG.storageKey);await this.logout();await this.init()}
}
/*
 * Contrato de referencia de la futura API; no se activa en esta versión.
 * Login: cookie segura HttpOnly, tokens/csrf gestionados por backend.
 * GET /portal/snapshot: devolver solo entidades autorizadas y nunca contraseñas.
 * POST /portal/commands: validar permisos, reglas, ciclo y auditoría en servidor.
 * El backend debe recibir comandos granulares, no sobrescribir el snapshot completo.
 */
class ApiRepository {
  constructor(base="/api"){this.base=base}
  async request(path,options={}){let res=await fetch(this.base+path,{credentials:"include",headers:{"Content-Type":"application/json"},...options});if(!res.ok)throw new Error("No se pudo completar la solicitud.");return res.status===204?null:res.json()}
  async init(){}
  async login(username,password){return (await this.request("/auth/login",{method:"POST",body:JSON.stringify({username,password})})).userId}
  async session(){try{return (await this.request("/auth/session")).userId}catch{return null}}
  async logout(){await this.request("/auth/logout",{method:"POST"})}
  async snapshot(){return this.request("/portal/snapshot")}
  async command(_actorId,name,payload){return this.request("/portal/commands",{method:"POST",body:JSON.stringify({name,payload})})}
}
const repository=new DemoRepository();
const app=document.getElementById("app"),modalRoot=document.getElementById("modal-root"),toastEl=document.getElementById("toast");
let db=null, actorId=null, page="home",mobile=false,toastTimer, tab="students",filter="",groupFilter="",assignmentId="", familyStudent="", counselStudent="", sessionNo=0,historyCycle="",evalMode="mine",calMonth="2026-12",calDate="",previousFocus=null;
const me=()=>userBy(db,actorId);const cycle=()=>getCycle(db);const student=()=>studentBy(db,familyStudent);
const nameUser=uid=>userBy(db,uid)?.name||"Sin asignar";
const nameStudent=sid=>studentBy(db,sid)?.name||"Estudiante";
const groupName=gid=>displayGroup(groupBy(cycle(),gid));
const subjectName=mid=>subjectBy(cycle(),mid)?.name||"Materia";
const activeStudents=()=>cycle().enrollments.filter(e=>studentBy(db,e.studentId)?.active);
const activeStaff=()=>db.users.filter(x=>isStaff(x)&&x.active);
const NAV={
 admin:[["General",[["home","Inicio","home"],["announcements","Anuncios","megaphone"],["calendar","Calendario","calendar"]]],["Gestión académica",[["grades","Calificaciones","grades"],["academic","Alumnos y materias","users"],["permissions","Permisos de captura","lock"],["counselors","Asignar counselors","user"]]],["Administración",[["access","Accesos","shield"],["evaluation","Evaluación 360","chart"],["teacherResults","Evaluación docente","star"],["reports","Reportes","report"],["alerts","Alertas recibidas","alert"],["cycles","Ciclo escolar","settings"]]]],
 teacher:[["General",[["home","Inicio","home"],["announcements","Anuncios","megaphone"],["calendar","Calendario","calendar"]]],["Mis actividades",[["grades","Calificaciones","grades"],["alerts","Alertas de alumnos","alert"],["evaluation","Evaluación 360","chart"],["reports","Reportes","report"]]]],
 counselor:[["General",[["home","Inicio","home"],["announcements","Anuncios","megaphone"],["calendar","Calendario","calendar"]]],["Mis actividades",[["grades","Calificaciones","grades"],["counseling","Counseling","users"],["alerts","Alertas de alumnos","alert"],["evaluation","Evaluación 360","chart"],["reports","Reportes","report"]]]],
 family:[["General",[["home","Inicio","home"],["announcements","Anuncios","megaphone"],["calendar","Calendario","calendar"]]],["Vida académica",[["grades","Calificaciones","grades"],["boletas","Boletas","file"],["teacherEval","Evaluación docente","star"]]],["Servicios",[["payments","Colegiaturas","wallet"]]]]
};
const navItems=()=>NAV[me().role].flatMap(x=>x[1]);
const navTitle=()=>navItems().find(x=>x[0]===page)?.[1]||"Inicio";
function badge(text,color=""){return `<span class="badge ${color}">${esc(text)}</span>`}
function avatar(name,size="",alt=false){return `<span class="avatar ${size} ${alt?"alt":""}" aria-label="${esc(name)}">${esc(initials(name))}</span>`}
function btn(text,act,attrs="",style="",ic=""){return `<button type="button" class="btn ${style}" data-action="${act}" ${attrs}>${ic?icon(ic):""}${esc(text)}</button>`}
function linkButton(text,to){return `<button class="text-link" data-nav="${to}">${esc(text)} ${icon("chev")}</button>`}
function heading(t,d="",actions=""){return `<div class="page-head"><div><h1>${esc(t)}</h1>${d?`<p>${esc(d)}</p>`:""}</div><div class="actions">${actions}</div></div>`}
function cardHead(t,d="",action=""){return `<div class="card-header"><div><h2>${esc(t)}</h2>${d?`<p>${esc(d)}</p>`:""}</div>${action}</div>`}
function empty(t="No hay registros todavía."){return `<div class="empty">${icon("folder")}<p>${esc(t)}</p></div>`}
function notice(t,c="",i="info"){return `<div class="notice ${c}">${icon(i)}<span>${esc(t)}</span></div>`}
function inputField(label,name,value="",type="text",extra=""){return `<div class="field"><label for="f-${name}">${esc(label)}</label><input id="f-${name}" name="${name}" type="${type}" value="${esc(value)}" ${extra}></div>`}
function textField(label,name,value="",extra=""){return `<div class="field full"><label for="f-${name}">${esc(label)}</label><textarea id="f-${name}" name="${name}" ${extra}>${esc(value)}</textarea></div>`}
function options(items,selected){return items.map(([v,l])=>`<option value="${esc(v)}" ${String(v)===String(selected)?"selected":""}>${esc(l)}</option>`).join("")}
function selectField(label,name,items,selected="",extra=""){return `<div class="field"><label for="f-${name}">${esc(label)}</label><select id="f-${name}" name="${name}" ${extra}>${options(items,selected)}</select></div>`}
function formFooter(text="Guardar"){return `<div class="form-actions">${btn("Cancelar","close-modal")}<button class="btn primary" type="submit">${icon("check")}${esc(text)}</button></div>`}
function table(headers,rows){return `<div class="table-scroll"><table><thead><tr>${headers.map(h=>`<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`}
function tr(cells){return "<tr>"+cells.map(c=>`<td>${c}</td>`).join("")+"</tr>"}
function toast(message,error=false){clearTimeout(toastTimer);toastEl.className="toast"+(error?" error":"");toastEl.innerHTML=icon(error?"alert":"check")+esc(message);toastTimer=setTimeout(()=>{toastEl.innerHTML="";toastEl.className=""},4500)}
function openModal(title,body){previousFocus=document.activeElement;modalRoot.innerHTML=`<div class="modal-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal-head"><h2>${esc(title)}</h2><button class="icon-btn" aria-label="Cerrar" data-action="close-modal">${icon("close")}</button></div><div class="modal-body">${body}</div></section></div>`;modalRoot.querySelector("input,select,textarea,button")?.focus()}
function closeModal(){modalRoot.innerHTML="";previousFocus?.focus?.();previousFocus=null}
function setPage(next){if(navItems().some(x=>x[0]===next)){page=next;filter="";groupFilter="";mobile=false;closeModal();render();window.scrollTo(0,0)}}
async function execute(name,payload,message="Cambios guardados.",close=true){try{db=await repository.command(actorId,name,payload);if(close)closeModal();render();toast(message);return true}catch(e){toast(e.message,true);return false}}
function notifications(){
 const u=me(),c=cycle();let a=visibleAnnouncements(db,c,u,familyStudent).filter(x=>x.authorId!==u.id).map(x=>({id:x.id,title:x.title,detail:"Anuncio · "+nameUser(x.authorId),date:x.date,page:"announcements",icon:"megaphone"}));
 let al=visibleAlerts(db,c,u).filter(x=>x.authorId!==u.id&&(u.role!=="family"||x.studentId===familyStudent)).map(x=>({id:x.id,title:"Alerta de "+nameStudent(x.studentId),detail:"Alerta de estudiante",date:x.date,page:u.role==="family"?"family-alert":"alerts",icon:"alert"}));return [...a,...al].sort((a,b)=>b.date.localeCompare(a.date));
}
function renderLogin(){
 app.innerHTML=`<div class="login"><section class="login-visual"><div class="login-brand"><span class="brand-logo large" role="img" aria-label="Preparatoria Balmoral Escocés"></span></div><div class="login-copy"><div class="eyebrow">Comunidad Balmoral</div><h1>Tu escuela,<br>en un solo lugar.</h1><p>Consulta la información académica, mantente al día y conecta con tu comunidad escolar.</p></div><div class="login-bottom">Preparatoria Balmoral Escocés · Querétaro, México</div></section><section class="login-main"><div class="login-form"><span class="eyebrow" style="color:var(--red)">Portal escolar</span><h1>Iniciar sesión</h1><p class="muted">Ingresa con las credenciales de tu cuenta.</p><form id="login-form">${inputField("Usuario","username","","text",'required autocomplete="username" placeholder="Escribe tu usuario"')}${inputField("Contraseña","password","","password",'required autocomplete="current-password" placeholder="Escribe tu contraseña"')}<p class="login-error" id="login-error"></p><button class="btn primary" type="submit">Ingresar ${icon("arrow")}</button></form><div class="demo-box"><div class="split"><strong>Explora el prototipo</strong><span class="micro">Datos ficticios</span></div><p class="micro">Selecciona un perfil para completar las credenciales.</p><div class="demo-grid">${[["admin","Administrativo","shield"],["docente","Docente","book"],["counselor","Counselor","users"],["familia","Familia","user"]].map(([x,t,i])=>`<button class="demo-option" data-action="demo-fill" data-user="${x}">${icon(i)}<span><strong>${t}</strong><small>${x}</small></span></button>`).join("")}</div></div><p class="footer-note">Demostración local · No ingresar datos reales.</p></div></section></div>`;
}
function render(){
 if(!actorId||!db||!me()?.active){renderLogin();return}
 const u=me(),c=cycle();if(u.role==="family"&&!(u.students||[]).includes(familyStudent))familyStudent=u.students?.[0]||"";
 if(!navItems().some(x=>x[0]===page))page="home";
 let unread=notifications().filter(x=>!(db.reads[u.id]||[]).includes(x.id)).length;
 app.innerHTML=`<div class="shell"><div class="mobile-overlay ${mobile?"show":""}" data-action="mobile"></div><aside class="sidebar ${mobile?"open":""}"><div class="sidebar-brand"><span class="brand-logo" role="img" aria-label="Preparatoria Balmoral Escocés"></span></div><nav aria-label="Navegación principal">${NAV[u.role].map(([section,items])=>`<span class="nav-label">${section}</span>${items.map(([key,label,i])=>`<button class="nav-btn ${page===key?"active":""}" data-nav="${key}" ${page===key?'aria-current="page"':""}>${icon(i)}<span>${label}</span></button>`).join("")}`).join("")}</nav><div class="sidebar-footer"><div class="micro" style="padding:0 12px 10px">Modo demostración</div><button class="nav-btn" data-action="logout">${icon("logout")} Cerrar sesión</button></div></aside><div class="workspace"><header class="topbar"><div class="top-left"><button class="icon-btn mobile-menu" aria-label="Abrir menú" data-action="mobile">${icon("menu")}</button><div class="top-label">Portal escolar / <strong>${esc(navTitle())}</strong></div></div><div class="top-right">${u.role==="family"?`<select class="control" aria-label="Seleccionar estudiante" data-change="family-student">${options((u.students||[]).map(s=>[s,nameStudent(s)]),familyStudent)}</select>`:`<span class="micro">${esc(c.name)}</span>`}<button class="icon-btn" aria-label="Notificaciones" data-action="notifications">${icon("bell")}${unread?`<span class="dot-count">${unread}</span>`:""}</button><div class="top-divider"></div><div class="profile">${avatar(u.name)}<div><strong>${esc(u.name)}</strong><small>${esc(roles[u.role])}</small></div></div></div></header><main class="main" id="main">${(VIEWS[page]||viewHome)()}<div class="footer-note">Preparatoria Balmoral Escocés · Prototipo con información ficticia</div></main></div></div>`;
}
/* Vistas. Las acciones usan comandos del dominio; no manipulan el almacenamiento. */
function stat(label,value,i,to,color=""){return `<button class="card stat" data-nav="${to}"><div class="metric-bar"><span class="stat-icon ${color}">${icon(i)}</span><span class="muted">${icon("chev")}</span></div><div class="stat-value">${esc(value)}</div><div class="stat-label">${esc(label)}</div></button>`}
function announcementItem(a){return `<article class="list-item"><span class="stamp">${icon("megaphone")}</span><div class="content"><h3>${esc(a.title)}</h3><p>${esc(a.body)}</p><span class="micro">${esc(nameUser(a.authorId))} · ${fmtDate(a.date)}</span>${safeUrl(a.link)?`<p><a href="${esc(safeUrl(a.link))}" target="_blank" rel="noopener">Abrir enlace ↗</a></p>`:""}${a.attachment?`<button class="text-link" data-action="attachment" data-id="${a.id}">${icon("download")} ${esc(a.attachment.name)}</button>`:""}</div></article>`}
function eventItem(e){return `<div class="list-item"><span class="stamp blue">${icon("calendar")}</span><div class="content"><h3>${esc(e.title)}</h3><p>${esc(e.details||e.type)}</p><span class="micro">${fmtDate(e.date)}</span></div>${badge(e.type,"blue")}</div>`}
function viewHome(){
 const u=me(),c=cycle(),a=visibleAnnouncements(db,c,u,familyStudent),s=activeStudents(),myA=assignmentsFor(c,u),myEval=c.evaluation360.filter(x=>x.evaluatorId===u.id&&!x.answers),myC=s.filter(e=>e.counselorId===u.id),myGrade=c.enrollments.find(e=>e.studentId===familyStudent),subjects=c.assignments.filter(a=>a.groupId===myGrade?.groupId),scores=subjects.map(a=>periodAverage(c.grades[gradeKey(familyStudent,a.subjectId)])).filter(x=>x!=null);
 let stats,action,quick;
 if(u.role==="admin"){stats=[["Alumnos activos",s.length,"users","academic",""],["Personal activo",activeStaff().length,"user","access","blue"],["Permisos habilitados",c.permissions.filter(p=>p.enabled&&(!p.until||p.until>=today())).length,"lock","permissions","amber"],["Evaluaciones 360",c.evaluation360.filter(e=>e.answers).length+"/"+c.evaluation360.length,"chart","evaluation","green"]];action=btn("Publicar anuncio","new-announcement",'','',"plus");quick=[["Calificaciones","Consulta y modifica los resultados de los grupos.","grades","grades"],["Gestión académica","Organiza alumnos, materias y docentes.","academic","users"],["Reportes pendientes",c.reports.filter(r=>r.status!=="Atendido").length+" reportes por atender.","reports","report"]]}
 else if(u.role==="family"){stats=[["Promedio de parciales",scores.length?dec(avg(scores)):"—","grades","grades",""],["Materias cursadas",subjects.length,"book","grades","blue"],["Anuncios recibidos",a.length,"megaphone","announcements","amber"],["Colegiatura pendiente",currency((c.payments.find(x=>x.studentId===familyStudent)?.items||[]).filter(x=>!x.paid).reduce((n,x)=>n+x.amount,0)),"wallet","payments","green"]];action=btn("Ver calificaciones","navigate",'data-to="grades"',"","arrow");quick=[["Mis boletas","Descarga tus documentos académicos.","boletas","file"],["Evaluación docente","Participa en las evaluaciones disponibles.","teacherEval","star"],["Colegiaturas","Consulta el historial de pagos.","payments","wallet"]]}
 else{stats=[["Grupos asignados",new Set(myA.map(x=>x.groupId)).size,"users","grades",""],[u.role==="counselor"?"Counselees asignados":"Materias asignadas",u.role==="counselor"?myC.length:new Set(myA.map(x=>x.subjectId)).size,"book",u.role==="counselor"?"counseling":"grades","blue"],["Alertas de alumnos",visibleAlerts(db,c,u).length,"alert","alerts","amber"],["Evaluaciones pendientes",myEval.length,"chart","evaluation","green"]];action=btn("Capturar calificaciones","navigate",'data-to="grades"',"","arrow");quick=[["Calificaciones","Consulta tus grupos y periodos de captura.","grades","grades"],[u.role==="counselor"?"Counseling":"Alertar sobre un alumno",u.role==="counselor"?"Revisa el seguimiento de tus estudiantes.":"Comunica una situación relevante.",u.role==="counselor"?"counseling":"alerts","users"],["Mis reportes","Envía y consulta el seguimiento de reportes.","reports","report"]]}
 return `<section class="welcome"><div><div class="eyebrow">${esc(c.name)} · ${esc(roles[u.role])}</div><h1>Hola, ${esc(u.role==="family"?student()?.name.split(" ")[0]||"familia":u.name.split(" ")[0])}</h1><p>${u.role==="family"?"Consulta tu información académica y los servicios escolares.":"Este es tu espacio para gestionar las actividades escolares."}</p></div>${action}</section><div class="grid stats">${stats.map(x=>stat(...x)).join("")}</div><div class="grid two"><div class="stack"><section class="card">${cardHead("Anuncios recientes","Comunicados de tu comunidad",linkButton("Ver todos","announcements"))}${a.length?a.slice(0,3).map(announcementItem).join(""):empty("No hay anuncios para mostrar.")}</section><section class="card">${cardHead("Accesos rápidos")}${quick.map(([title,desc,to,i])=>`<div class="list-item"><span class="stamp">${icon(i)}</span><div class="content"><h3>${esc(title)}</h3><p>${esc(desc)}</p></div>${linkButton("Abrir",to)}</div>`).join("")}</section></div><div class="stack"><section class="card calendar-panel">${calendarMarkup(true)}</section><section class="card">${cardHead("Próximos eventos","Calendario institucional",linkButton("Ver calendario","calendar"))}${c.events.filter(e=>e.date>=today()).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,3).map(eventItem).join("")||empty("No hay próximos eventos.")}</section></div></div>`;
}
function viewGrades(){
 let u=me(),c=cycle();
 if(u.role==="family"){
  let e=enrollment(c,familyStudent),aa=c.assignments.filter(a=>a.groupId===e?.groupId);
  return heading("Calificaciones",student()?.name+" · "+displayGroup(groupBy(c,e?.groupId)),btn("Descargar boleta","pdf","","primary","download"))+notice("Las calificaciones corresponden al ciclo escolar seleccionado.")+`<div class="card" style="margin-top:17px">${cardHead("Resultados por materia",c.name)}${aa.length?table(["Materia","1.er P.","2.º P.","3.er P.","Promedio","Final","Extra.","Situación"],aa.map(a=>{let g=c.grades[gradeKey(familyStudent,a.subjectId)]||{},s=gradeStatus(g);return tr([`<strong>${esc(subjectName(a.subjectId))}</strong><br><small>${esc(nameUser(a.teacherId))}</small>`,...CONFIG.periods.slice(0,3).map(k=>dec(g[k])),dec(periodAverage(g)),dec(g.final),dec(g.extra),badge(s.text,s.color)])})):empty("No hay materias asignadas.")}</div>`;
 }
 let aa=assignmentsFor(c,u).filter(a=>groupBy(c,a.groupId)?.active&&subjectBy(c,a.subjectId)?.active);
 if(!aa.some(a=>a.id===assignmentId))assignmentId=aa[0]?.id||"";
 let a=aa.find(a=>a.id===assignmentId),groups=[...new Set(aa.map(a=>a.groupId))],gId=a?.groupId||"",filtered=aa.filter(x=>x.groupId===gId),edit=a&&CONFIG.periods.some(k=>canEdit(c,u,a,k));
 let rows=a?activeStudents().filter(e=>e.groupId===a.groupId&&nameStudent(e.studentId).toLowerCase().includes(filter.toLowerCase())):[];
 return heading("Calificaciones","Consulta y captura los resultados por grupo, materia y periodo.")+
 notice(u.role==="admin"?"Tienes acceso administrativo para modificar las calificaciones.":edit?"Tienes permiso de captura en las columnas habilitadas.":"La captura está cerrada. Solicita al administrativo habilitar el periodo.",edit?"green":"amber",edit?"check":"lock")+
 `<form id="grades-form" class="card" style="margin-top:17px"><div class="filters">${selectField("Grupo","gradeGroup",groups.map(g=>[g,groupName(g)]),gId,'data-change="grade-group"')}${selectField("Materia","gradeAssignment",filtered.map(a=>[a.id,subjectName(a.subjectId)]),assignmentId,'data-change="assignment"')}${inputField("Buscar alumno","gradeSearch",filter,"search",'data-change="search-grade" placeholder="Nombre del alumno"')}</div>${a?`<div class="card-header"><div><h2>${esc(subjectName(a.subjectId))} · ${esc(groupName(a.groupId))}</h2><p>${rows.length} alumnos · ${esc(nameUser(a.teacherId))}</p></div>${badge(edit?"Captura habilitada":"Solo lectura",edit?"green":"amber")}</div>${rows.length?table(["Alumno","1.er P.","2.º P.","3.er P.","Promedio","Final","Extra.","Situación"],rows.map(e=>{let s=studentBy(db,e.studentId),g=c.grades[gradeKey(s.id,a.subjectId)]||{},st=gradeStatus(g);return tr([`<div class="row">${avatar(s.name,"sm",true)}<div><strong>${esc(s.name)}</strong><br><small>${esc(s.code)}</small></div></div>`,...CONFIG.periods.slice(0,3).map(k=>gradeInput(s.id,k,g[k],canEdit(c,u,a,k))),dec(periodAverage(g)),gradeInput(s.id,"final",g.final,canEdit(c,u,a,"final")),gradeInput(s.id,"extra",g.extra,canEdit(c,u,a,"extra")),badge(st.text,st.color)])})):empty("No hay alumnos en este grupo.")}<div class="table-footer"><span class="micro">Exención: suma de parciales ≥ ${CONFIG.exemptionSum} · Aprobación de referencia: ${CONFIG.passingGrade}</span><button class="btn primary" type="submit" ${edit&&rows.length?"":"disabled"}>${icon("check")} Guardar calificaciones</button></div>`:empty("Sin asignaciones académicas.")}</form>`;
}
function gradeInput(s,k,v,editable){return `<input class="grade-input" aria-label="${esc(nameStudent(s)+" "+CONFIG.periodNames[k])}" data-student="${esc(s)}" data-grade="${k}" type="number" min="0" max="10" step="0.1" value="${v??""}" ${editable?"":"disabled"}>`}
function viewAcademic(){
 let c=cycle(),tabs=[["students","Alumnos"],["staff","Personal"],["groups","Grupos"],["subjects","Materias"],["assignments","Asignaciones docentes"]];if(!tabs.some(x=>x[0]===tab))tab="students";
 let data,heads,rows,add;
 if(tab==="students"){data=c.enrollments.filter(e=>nameStudent(e.studentId).toLowerCase().includes(filter.toLowerCase()));heads=["Alumno","Grupo","Counselor","Estado","Acciones"];rows=data.map(e=>{let s=studentBy(db,e.studentId);return tr([`<div class="row">${avatar(s.name,"sm",true)}<div><strong>${esc(s.name)}</strong><br><small>${esc(s.code)}</small></div></div>`,esc(groupName(e.groupId)),esc(nameUser(e.counselorId)),badge(s.active?"Activo":"Baja",s.active?"green":"red"),`<div class="actions">${btn("Cambiar grupo","move-student",`data-id="${s.id}"`,"small")}${btn(s.active?"Dar de baja":"Reactivar","toggle-student",`data-id="${s.id}"`,"small")}</div>`])});add=btn("Nuevo alumno","new-student","","primary","plus")}
 if(tab==="staff"){data=db.users.filter(x=>isStaff(x)&&x.name.toLowerCase().includes(filter.toLowerCase()));heads=["Nombre","Perfil","Usuario","Estado","Acciones"];rows=data.map(u=>tr([`<div class="row">${avatar(u.name,"sm")}<strong>${esc(u.name)}</strong></div>`,esc(roles[u.role]),esc(u.username),badge(u.active?"Activo":"Baja",u.active?"green":"red"),u.id===me().id?"—":btn(u.active?"Dar de baja":"Reactivar","toggle-user",`data-id="${u.id}"`,"small")]));add=btn("Nuevo integrante","new-staff","","primary","plus")}
 if(tab==="groups"){data=c.groups.filter(g=>displayGroup(g).toLowerCase().includes(filter.toLowerCase()));heads=["Grupo","Alumnos activos","Estado","Acciones"];rows=data.map(g=>tr([`<strong>${esc(displayGroup(g))}</strong>`,String(activeStudents().filter(e=>e.groupId===g.id).length),badge(g.active?"Activo":"Inactivo",g.active?"green":"red"),btn(g.active?"Desactivar":"Reactivar","toggle-group",`data-id="${g.id}"`,"small")]));add=btn("Nuevo grupo","new-group","","primary","plus")}
 if(tab==="subjects"){data=c.subjects.filter(s=>s.name.toLowerCase().includes(filter.toLowerCase()));heads=["Materia","Grupos asignados","Estado","Acciones"];rows=data.map(s=>tr([`<strong>${esc(s.name)}</strong>`,String(c.assignments.filter(a=>a.subjectId===s.id).length),badge(s.active?"Activa":"Inactiva",s.active?"green":"red"),btn(s.active?"Desactivar":"Reactivar","toggle-subject",`data-id="${s.id}"`,"small")]));add=btn("Nueva materia","new-subject","","primary","plus")}
 if(tab==="assignments"){data=c.assignments.filter(a=>(subjectName(a.subjectId)+" "+nameUser(a.teacherId)+" "+groupName(a.groupId)).toLowerCase().includes(filter.toLowerCase()));heads=["Materia","Grupo","Docente","Acciones"];rows=data.map(a=>tr([`<strong>${esc(subjectName(a.subjectId))}</strong>`,esc(groupName(a.groupId)),esc(nameUser(a.teacherId)),btn("Quitar asignación","remove-assignment",`data-id="${a.id}"`,"small danger")]));add=btn("Asignar materia","new-assignment","","primary","plus")}
 return heading("Gestión académica","Administra los integrantes y la organización del ciclo.",add)+`<section class="card"><div class="tabs">${tabs.map(([k,t])=>`<button class="tab ${tab===k?"active":""}" data-action="academic-tab" data-tab="${k}">${esc(t)}</button>`).join("")}</div><div class="filters">${inputField("Buscar","academicSearch",filter,"search",'data-change="search" placeholder="Buscar registro"')}</div>${rows.length?table(heads,rows):empty("No hay registros que coincidan.")}<div class="table-footer"><span class="micro">${rows.length} registros</span></div></section>`;
}
function viewPermissions(){
 let c=cycle(),rows=c.permissions.map(p=>tr([esc(nameUser(p.teacherId)),esc(subjectName(p.subjectId)),esc(groupName(p.groupId)),esc(CONFIG.periodNames[p.period]),fmtDate(p.until),badge(p.enabled&&(!p.until||p.until>=today())?"Habilitado":p.enabled?"Vencido":"Cerrado",p.enabled&&(!p.until||p.until>=today())?"green":"amber"),btn(p.enabled?"Cerrar":"Habilitar","toggle-permission",`data-id="${p.id}"`,"small")]));
 return heading("Permisos de captura","Controla la edición de calificaciones por docente, materia, grupo y periodo.",btn("Habilitar captura","new-permission","","primary","plus"))+notice("Los permisos se aplican al grupo completo, nunca a un alumno individual.")+`<section class="card" style="margin-top:17px">${cardHead("Permisos configurados")}${rows.length?table(["Docente","Materia","Grupo","Periodo","Vencimiento","Estado","Acción"],rows):empty("No hay permisos registrados.")}</section>`;
}
function viewCounselors(){
 let rows=activeStudents().map(e=>tr([`<div class="row">${avatar(nameStudent(e.studentId),"sm",true)}<strong>${esc(nameStudent(e.studentId))}</strong></div>`,esc(groupName(e.groupId)),esc(nameUser(e.counselorId)),btn("Reasignar","assign-counselor",`data-id="${e.studentId}"`,"small","edit")]));
 return heading("Asignación de counselors","Gestiona únicamente la asignación de los estudiantes.")+notice("El contenido de Counseling es privado. El nuevo counselor recibe el historial al reasignar al alumno.","blue","lock")+`<section class="card" style="margin-top:17px">${cardHead("Estudiantes y counselors",activeStudents().length+" alumnos")}${rows.length?table(["Alumno","Grupo","Counselor asignado","Acciones"],rows):empty()}</section>`;
}
function viewAccess(){
 let rows=db.users.map(u=>tr([`<div class="row">${avatar(u.name,"sm")}<strong>${esc(u.name)}</strong></div>`,esc(u.username),esc(roles[u.role]),badge(u.active?"Activo":"Inactivo",u.active?"green":"red"),`<div class="actions">${btn("Restablecer contraseña","change-password",`data-id="${u.id}"`,"small")}${u.id!==me().id?btn(u.active?"Desactivar":"Reactivar","toggle-user",`data-id="${u.id}"`,"small"):""}</div>`]));
 return heading("Accesos","Administra las cuentas y su estado de acceso.",btn("Nueva familia","new-family","","","plus")+btn("Nuevo integrante","new-staff","","primary","plus"))+notice("Credenciales y accesos simulados. La autenticación segura deberá realizarse en el backend.","amber","lock")+`<section class="card" style="margin-top:17px">${cardHead("Cuentas registradas")}${table(["Nombre","Usuario","Perfil","Estado","Acciones"],rows)}</section>`;
}
function viewAnnouncements(){
 let list=visibleAnnouncements(db,cycle(),me(),familyStudent);
 return heading("Anuncios","Consulta los comunicados y mensajes de la comunidad.",isStaff(me())?btn("Nuevo anuncio","new-announcement","","primary","plus"):"")+`<section class="card">${cardHead("Comunicados",list.length+" anuncios")}${list.length?list.map(announcementItem).join(""):empty("No hay anuncios para mostrar.")}</section>`;
}
function viewAlerts(){
 let list=visibleAlerts(db,cycle(),me());
 return heading("Alertas de estudiantes","Comunicación sobre situaciones relevantes de los alumnos.",isTeacher(me())?btn("Nueva alerta","new-alert","","primary","plus"):"")+`<section class="card">${cardHead("Alertas",list.length+" registros")}${list.length?list.map(a=>`<article class="list-item"><span class="stamp amber">${icon("alert")}</span><div class="content"><h3>${esc(nameStudent(a.studentId))}</h3><p>${esc(a.body)}</p><span class="micro">${esc(nameUser(a.authorId))} · ${fmtDate(a.date)}</span></div></article>`).join(""):empty("No hay alertas para mostrar.")}</section>`;
}
function viewReports(){
 const u=me(),rs=cycle().reports.filter(r=>u.role==="admin"||r.authorId===u.id);
 let counts=CONFIG.reportStates.map(t=>rs.filter(r=>r.status===t).length);
 return heading("Reportes","Registra incidencias y consulta su seguimiento.",isTeacher(u)?btn("Nuevo reporte","new-report","","primary","plus"):"")+`<div class="grid three" style="margin-bottom:17px">${CONFIG.reportStates.map((t,i)=>`<div class="card pad"><div class="split">${badge(t,["blue","amber","green"][i])}<strong style="font-size:30px">${counts[i]}</strong></div></div>`).join("")}</div><section class="card">${cardHead(u.role==="admin"?"Reportes institucionales":"Mis reportes")}${rs.length?table(["Reporte","Categoría","Fecha","Estado",...(u.role==="admin"?["Acciones"]:[])],rs.map(r=>tr([`<strong>${esc(r.title)}</strong><br><small>${esc(r.body)} · ${esc(nameUser(r.authorId))}</small>`,esc(r.category),fmtDate(r.date),badge(r.status,["blue","amber","green"][CONFIG.reportStates.indexOf(r.status)]),...(u.role==="admin"?[btn("Actualizar","report-status",`data-id="${r.id}"`,"small")]:[])]))):empty("No has registrado reportes.")}</section>`;
}
function viewCounseling(){
 let c=cycle(),u=me(),students=activeStudents().filter(e=>e.counselorId===u.id);
 if(counselStudent&&!students.some(e=>e.studentId===counselStudent))counselStudent="";
 if(!counselStudent)return heading("Counseling","Expedientes y seguimiento semestral de tus counselees.")+`<div class="grid three">${students.map(e=>{let s=studentBy(db,e.studentId),rec=c.counseling[s.id],done=rec?.sessions.filter(x=>x?.complete).length||0;return `<div class="card pad"><div class="person-card" style="padding:0 0 16px">${avatar(s.name,"lg",true)}<div class="content"><h3>${esc(s.name)}</h3><p>${esc(groupName(e.groupId))} · ${s.age} años</p></div></div><div class="split"><span class="micro">Seguimiento semestral</span><strong>${done}/3</strong></div><div class="progress" style="margin:8px 0 16px"><span style="width:${done/3*100}%"></span></div>${btn("Abrir expediente","open-counsel",`data-id="${s.id}"`,"primary","folder")}</div>`}).join("")||empty("No tienes alumnos asignados.")}</div>`;
 let s=studentBy(db,counselStudent),e=enrollment(c,s.id),year=yearOf(groupBy(c,e.groupId));
 let chosen=historyCycle?getCycle(db,historyCycle):c; if(!chosen)chosen=c;
 let historic=chosen.id!==c.id,rec=chosen.counseling[s.id],template=rec?.template||TEMPLATES[rec?.year||year]||TEMPLATES[1],values=rec?.sessions[sessionNo]?.values||{},sessions=rec?.sessions||[null,null,null],done=sessions.filter(x=>x?.complete).length;
 let old=db.cycles.filter(x=>x.id!==c.id&&x.counseling[s.id]),academicAssignments=chosen.assignments.filter(a=>a.groupId===enrollment(chosen,s.id)?.groupId);
 let aa=academicAssignments.map(a=>{let g=chosen.grades[gradeKey(s.id,a.subjectId)]||{},st=gradeStatus(g);let needed=g.p1!=null&&g.p2!=null?Math.round((CONFIG.exemptionSum-g.p1-g.p2)*10)/10:null;let subject=subjectBy(chosen,a.subjectId);return tr([esc(subject?.name||"Materia"),`<input aria-label="Esperada primer parcial" class="grade-input" name="expected:${a.subjectId}:p1" type="number" min="0" max="10" step=".1" value="${esc(rec?.expected?.[a.subjectId+":p1"]??"")}" ${historic?"disabled":""}>`,dec(g.p1),`<input aria-label="Esperada segundo parcial" class="grade-input" name="expected:${a.subjectId}:p2" type="number" min="0" max="10" step=".1" value="${esc(rec?.expected?.[a.subjectId+":p2"]??"")}" ${historic?"disabled":""}>`,dec(g.p2),needed==null?"—":needed>10?badge("Final seguro","red"):dec(Math.max(0,needed)),dec(g.p3),badge(st.text,st.color)])});
 return heading("Expediente de Counseling","Información confidencial para el counselor actual.",btn("Volver a counselees","back-counsel","","","left"))+`<section class="card pad" style="margin-bottom:17px"><div class="split"><div class="row">${avatar(s.name,"lg",true)}<div><h2>${esc(s.name)}</h2><p class="muted">${esc(groupName(e.groupId))} · ${s.age} años · ${esc(s.code)}</p></div></div>${badge("Privado","red")}</div><div class="divider"></div><div class="grid three"><div class="mini-panel"><span class="micro">Extras</span><h2>${e.extras}</h2></div><div class="mini-panel"><span class="micro">Warnings</span><h2>${e.warnings}</h2></div><div class="mini-panel"><span class="micro">Records</span><h2>${e.records}</h2></div></div><div class="divider"></div><div class="split"><div class="field"><label for="history">Historial semestral</label><select id="history" data-change="history">${options([[c.id,c.name],...old.map(o=>[o.id,o.name])],chosen.id)}</select></div><div style="min-width:130px"><div class="split"><span class="micro">Sesiones</span><strong>${done}/3</strong></div><div class="progress"><span style="width:${done/3*100}%"></span></div></div></div></section>${historic?notice("Estás consultando un semestre anterior. Los registros históricos son de solo lectura."):""}${!template.official?notice("Plantilla demostrativa para este año; pendiente de sustituir por el formato institucional.","amber"):""}<form id="counsel-form" class="card" style="margin-top:17px"><div class="tabs">${[0,1,2].map(i=>`<button type="button" class="tab ${i===sessionNo?"active":""}" data-action="counsel-session" data-session="${i}">Sesión ${i+1} ${sessions[i]?.complete?"✓":""}</button>`).join("")}</div><div class="pad"><div class="section-title"><h2>${["Primera sesión · Inicio y hábitos","Segunda sesión · Metas y seguimiento académico","Tercera sesión · Cierre y reflexión"][sessionNo]}</h2><p>Formato semestral · Año ${rec?.year||year} · Versión ${esc(template.version)}${sessions[sessionNo]?" · "+fmtDate(sessions[sessionNo].date)+" · "+nameUser(sessions[sessionNo].savedBy):""}</p></div>${sessionNo===1?`<h3 style="margin-bottom:12px">Seguimiento académico vinculado</h3>${aa.length?table(["Materia","Esp. P1","Obt. P1","Esp. P2","Obt. P2","Necesita P3","Obt. P3","Situación"],aa):empty("Sin materias en este semestre.")}<hr class="divider">`:""}<div class="form-grid">${template.sessions[sessionNo].map(([key,label])=>textField(label,"c:"+key,values[key]||"",historic?"readonly":"placeholder='Escribe observaciones de ejemplo…'")).join("")}</div>${historic?"":`<div class="form-actions"><label class="checkbox-row"><input type="checkbox" name="complete" ${sessions[sessionNo]?.complete?"checked":""}> Marcar sesión completada</label><button class="btn primary" type="submit">${icon("check")} Guardar seguimiento</button></div>`}</div></form>`;
}
function evalRow(e,teacher=false){return `<div class="list-item">${avatar(nameUser(e.targetId),"sm",true)}<div class="content"><h3>${esc(nameUser(e.targetId))}</h3><p>${esc(roles[userBy(db,e.targetId)?.role]||"Personal")}</p></div>${badge(e.answers?"Completada":"Pendiente",e.answers?"green":"amber")}${e.answers?"":btn("Evaluar",teacher?"teacher-eval":"staff-eval",`data-id="${e.id}"`,"small primary","edit")}</div>`}
function resultsBlock(evals,questions,title){
 let completed=evals.filter(e=>e.answers),percentage=evals.length?Math.round(completed.length/evals.length*100):0;
 return `<div class="grid equal"><section class="card pad"><div class="section-title"><h2>Participación</h2><p>${completed.length} de ${evals.length} evaluaciones respondidas</p></div><div class="payment-amount">${percentage}%</div><div class="progress" style="margin:13px 0"><span style="width:${percentage}%"></span></div><span class="micro">Resultados agregados · No se muestran evaluadores individuales</span></section><section class="card pad"><div class="section-title"><h2>${esc(title)}</h2><p>Promedio general de respuestas (1 a 5)</p></div><div class="payment-amount">${completed.length?dec(avg(completed.flatMap(e=>e.answers))):"—"}<small style="font-size:17px"> / 5</small></div>${questions.map((q,i)=>{let v=avg(completed.map(e=>e.answers[i]));return `<div class="bar-row"><div class="split"><span class="micro">${esc(q)}</span><strong>${completed.length?dec(v):"—"}</strong></div><div class="progress green"><span style="width:${v*20}%"></span></div></div>`}).join("")}</section></div><section class="card" style="margin-top:17px">${cardHead("Resultados por persona","Promedios sin identificar a quienes respondieron")}${completed.length?table(["Personal evaluado","Respuestas","Promedio"],[...new Set(completed.map(x=>x.targetId))].map(t=>{let a=completed.filter(x=>x.targetId===t);return tr([esc(nameUser(t)),String(a.length),dec(avg(a.flatMap(e=>e.answers)))])})):empty("Aún no hay resultados.")}</section>`;
}
function viewEvaluation(){
 let u=me(),c=cycle(),mine=c.evaluation360.filter(e=>e.evaluatorId===u.id),done=mine.filter(e=>e.answers).length;
 return heading("Evaluación 360","Evaluación anónima de desempeño entre integrantes del personal.",u.role==="admin"&&!c.evaluation360.length?btn("Generar asignaciones","generate-eval","","primary","plus"):"")+(u.role==="admin"?`<div class="card tabs" style="margin-bottom:17px">${[["mine","Mis evaluaciones"],["results","Resultados"]].map(([k,t])=>`<button class="tab ${evalMode===k?"active":""}" data-action="eval-tab" data-tab="${k}">${t}</button>`).join("")}</div>`:"")+(u.role==="admin"&&evalMode==="results"?resultsBlock(c.evaluation360,CONFIG.questions,"Desempeño"): `<section class="card pad" style="margin-bottom:17px"><div class="split"><div><h2>Tu participación</h2><p class="muted">${done} de ${mine.length} evaluaciones realizadas</p></div><strong style="font-size:27px">${mine.length?Math.round(done/mine.length*100):0}%</strong></div><div class="progress" style="margin-top:15px"><span style="width:${mine.length?done/mine.length*100:0}%"></span></div></section><section class="card">${cardHead("Personal asignado","Hasta cinco integrantes seleccionados aleatoriamente, sin autoevaluación")}${mine.length?mine.map(e=>evalRow(e)).join(""):empty("No hay evaluaciones asignadas.")}</section>`);
}
function viewTeacherEval(){
 let list=cycle().teacherEvaluations.filter(e=>e.studentId===familyStudent&&assignedToStudent(cycle(),e.studentId,e.targetId));
 return heading("Evaluación docente","Evalúa únicamente a los docentes que te imparten clase.")+notice("Las respuestas son anónimas para los docentes evaluados.")+`<section class="card" style="margin-top:17px">${cardHead("Mis docentes",list.filter(e=>e.answers).length+" de "+list.length+" completadas")}${list.length?list.map(e=>evalRow(e,true)).join(""):empty("No hay evaluaciones disponibles.")}</section>`;
}
function viewTeacherResults(){return heading("Evaluación docente","Consulta los resultados agregados y la participación estudiantil.")+resultsBlock(cycle().teacherEvaluations,CONFIG.teacherQuestions,"Resultados de enseñanza")}
function viewBoletas(){let c=cycle(),e=enrollment(c,familyStudent);return heading("Boletas","Documentos académicos en formato PDF.")+`<section class="card">${cardHead("Boleta del ciclo escolar",c.name)}<div class="list-item"><span class="stamp">${icon("file")}</span><div class="content"><h3>Boleta de calificaciones · ${esc(c.name)}</h3><p>${esc(student()?.name)} · ${esc(displayGroup(groupBy(c,e?.groupId)))}</p><span class="micro">PDF generado a partir de los resultados de ejemplo</span></div>${btn("Descargar PDF","pdf","","primary","download")}</div></section>`}
function viewPayments(){
 let items=cycle().payments.find(x=>x.studentId===familyStudent)?.items||[],pending=items.filter(x=>!x.paid);
 return heading("Colegiaturas","Consulta el historial y realiza pagos de demostración.")+`<div class="grid equal" style="margin-bottom:17px"><section class="card pad"><span class="micro">Saldo pendiente</span><div class="payment-amount">${currency(pending.reduce((s,x)=>s+x.amount,0))}</div><p class="muted">${pending.length} mensualidades pendientes</p></section><section class="card pad"><span class="micro">Total pagado</span><div class="payment-amount">${currency(items.filter(x=>x.paid).reduce((s,x)=>s+x.amount,0))}</div><p class="muted">Durante el ciclo escolar</p></section></div>${notice("Este módulo simula pagos. No solicita tarjetas ni procesa dinero real.","amber")}<section class="card" style="margin-top:17px">${cardHead("Historial de mensualidades",student()?.name)}${items.length?table(["Mensualidad","Vencimiento","Importe","Estado","Acciones"],items.map(x=>tr([esc(x.month),fmtDate(x.due),currency(x.amount),badge(x.paid?"Pagado":x.due<today()?"Vencido":"Pendiente",x.paid?"green":"amber"),x.paid?fmtDate(x.paid):btn("Simular pago","pay",`data-id="${x.id}"`,"small primary","wallet")]))):empty("No hay mensualidades registradas.")}</section>`;
}
function calendarMarkup(compact=false){
 let [y,m]=calMonth.split("-").map(Number),first=new Date(y,m-1,1),offset=(first.getDay()+6)%7,count=new Date(y,m,0).getDate(),c=cycle(),title=first.toLocaleDateString("es-MX",{month:"long",year:"numeric"});
 let days=[...Array(offset)].map(()=>"<span></span>").join("")+Array.from({length:count},(_,i)=>{let date=calMonth+"-"+String(i+1).padStart(2,"0"),event=c.events.some(e=>e.date===date);return `<button aria-label="${fmtDate(date)}" class="cal-day ${event?"event":""} ${calDate===date?"selected":""}" data-action="cal-day" data-date="${date}">${i+1}${event?'<span class="cal-dot"></span>':""}</button>`}).join("");
 return `<div class="card-header"><div><h2>${compact?"Calendario":"Calendario institucional"}</h2><p style="text-transform:capitalize">${esc(title)}</p></div><div class="row"><button class="icon-btn" data-action="cal-prev" aria-label="Mes anterior">${icon("left")}</button><button class="icon-btn" data-action="cal-next" aria-label="Mes siguiente">${icon("chev")}</button></div></div><div class="calendar">${["L","M","X","J","V","S","D"].map(x=>`<span class="cal-day-label">${x}</span>`).join("")}${days}</div>`;
}
function viewCalendar(){let c=cycle(),list=c.events.filter(e=>calDate?e.date===calDate:e.date.startsWith(calMonth)).sort((a,b)=>a.date.localeCompare(b.date));return heading("Calendario institucional","Exámenes, actividades, periodos de captura y vacaciones.",me().role==="admin"?btn("Nuevo evento","new-event","","primary","plus"):"")+`<div class="grid equal"><section class="card calendar-panel">${calendarMarkup()}</section><section class="card">${cardHead(calDate?fmtDate(calDate):"Eventos del mes","",calDate?btn("Ver mes","cal-clear","","small"):"")}${list.length?list.map(eventItem).join(""):empty("No hay eventos en la selección.")}</section></div>`}
function viewCycles(){
 return heading("Ciclos escolares","Consulta y cambia el contexto académico del portal.",btn("Crear ciclo","new-cycle","","primary","plus"))+notice("Cambiar de ciclo conserva el historial de cada periodo. Un ciclo nuevo comienza vacío; no transfiere alumnos automáticamente.","amber")+`<section class="card" style="margin-top:17px">${cardHead("Ciclos disponibles")}${table(["Ciclo","Periodo","Estado","Acción"],db.cycles.map(c=>tr([esc(c.id),esc(c.name),badge(c.id===db.activeCycleId?"Activo":"Histórico",c.id===db.activeCycleId?"green":"blue"),c.id===db.activeCycleId?"—":btn("Activar","activate-cycle",`data-id="${esc(c.id)}"`,"small")])))}</section>`;
}
const VIEWS={home:viewHome,grades:viewGrades,academic:viewAcademic,permissions:viewPermissions,counselors:viewCounselors,access:viewAccess,announcements:viewAnnouncements,alerts:viewAlerts,reports:viewReports,counseling:viewCounseling,evaluation:viewEvaluation,teacherEval:viewTeacherEval,teacherResults:viewTeacherResults,boletas:viewBoletas,payments:viewPayments,calendar:viewCalendar,cycles:viewCycles};
/* Formularios y acciones */
function form(title,fields,submitType,button="Guardar",extra=""){openModal(title,`<form data-form="${submitType}" ${extra}><div class="form-grid">${fields}</div>${formFooter(button)}</form>`)}
const dataId=x=>`data-id="${esc(x)}"`;
const studentsOptions=()=>activeStudents().map(e=>[e.studentId,nameStudent(e.studentId)+" · "+groupName(e.groupId)]);
const groupOptions=()=>cycle().groups.filter(g=>g.active).map(g=>[g.id,groupName(g.id)]);
const subjectOptions=()=>cycle().subjects.filter(s=>s.active).map(s=>[s.id,s.name]);
const counselorsOptions=()=>activeStaff().filter(u=>u.role==="counselor").map(u=>[u.id,u.name]);
const teacherOptions=()=>activeStaff().filter(isTeacher).map(u=>[u.id,u.name]);
function targetOptions(isAlert){
 let u=me(),c=cycle(),opts=[];
 if(isAlert)opts=[["assignedCounselor","Counselor asignado"],["studentFamily","Familia del estudiante"],["role:admin","Administrativos"],...activeStaff().filter(x=>x.id!==u.id).map(x=>["user:"+x.id,x.name+" · "+roles[x.role]])];
 else{
  if(u.role==="admin")opts.push(["all","Toda la comunidad"],["role:teacher","Docentes"],["role:counselor","Counselors"],["role:family","Familias"],["role:admin","Administrativos"]);
  let groups=u.role==="admin"?groupOptions():[...new Set(assignmentsFor(c,u).map(a=>a.groupId))].map(g=>[g,groupName(g)]);
  opts.push(...groups.map(([v,l])=>["group:"+v,"Grupo "+l]),...activeStudents().filter(e=>allowedStudent(c,db,u,e.studentId)).map(e=>["student:"+e.studentId,nameStudent(e.studentId)]),...activeStaff().filter(x=>x.id!==u.id).map(x=>["user:"+x.id,x.name+" · "+roles[x.role]]));
 }
 return `<div class="field full"><span class="field-label">Destinatarios (selecciona uno o varios)</span><div class="check-group" style="max-height:185px;overflow:auto">${opts.map(([v,l])=>`<label><input name="targets" type="checkbox" value="${esc(v)}"> ${esc(l)}</label>`).join("")}</div></div>`;
}
function evalModal(eid,isTeacherEval){
 let list=isTeacherEval?cycle().teacherEvaluations:cycle().evaluation360,e=list.find(x=>x.id===eid),qs=isTeacherEval?CONFIG.teacherQuestions:CONFIG.questions;
 if(!e)return;
 openModal("Evaluar a "+nameUser(e.targetId),`<form data-form="${isTeacherEval?"submit-teacher-eval":"submit-staff-eval"}" data-id="${esc(eid)}">${notice("Escala: 1 = totalmente en desacuerdo · 5 = totalmente de acuerdo. Las respuestas se presentan agregadas.")}${qs.map((q,i)=>`<div class="question"><span>${esc(q)}</span><div class="rating">${[1,2,3,4,5].map(n=>`<label><input required type="radio" name="q${i}" value="${n}">${n}</label>`).join("")}</div></div>`).join("")}${textField("Comentario (opcional)","comment")}${formFooter("Enviar evaluación")}</form>`);
}
function notificationsModal(){
 let items=notifications(),unread=items.filter(x=>!(db.reads[me().id]||[]).includes(x.id));openModal("Notificaciones",`<div class="split" style="margin-bottom:10px"><span class="muted">${unread.length} sin leer</span>${btn("Marcar todas como leídas","read-all","","small")}</div>${items.length?items.map(n=>`<div class="list-item" style="padding:12px 0"><span class="stamp">${icon(n.icon)}</span><div class="content"><h3>${esc(n.title)}</h3><p>${esc(n.detail)}</p><span class="micro">${fmtDate(n.date)}</span></div>${(db.reads[me().id]||[]).includes(n.id)?"":badge("Nueva","red")}${btn("Ver","open-notification",`data-id="${esc(n.id)}" data-to="${n.page}"`,"small")}</div>`).join(""):empty("No hay notificaciones.")}`);
}
function confirmAction(title,message,action,attrs=""){openModal(title,`<p>${esc(message)}</p><div class="form-actions">${btn("Cancelar","close-modal")}${btn("Confirmar",action,attrs,"primary","check")}</div>`)}
function addPermissionModal(){
 let aa=cycle().assignments;
 form("Habilitar captura",selectField("Docente · Materia · Grupo","assignment",aa.map(a=>[a.id,nameUser(a.teacherId)+" · "+subjectName(a.subjectId)+" · "+groupName(a.groupId)]),"","required")+selectField("Periodo","period",CONFIG.periods.map(k=>[k,CONFIG.periodNames[k]]))+inputField("Habilitado hasta (opcional)","until","","date"),"permission","Habilitar");
}
function downloadBlob(blob,name){let url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function fileAsData(file){return new Promise((resolve,reject)=>{let r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)})}
async function attachmentDownload(a){if(!a?.attachment)return;let data=a.attachment.data;let b64=data.split(",")[1];if(!b64)return;let bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));downloadBlob(new Blob([bytes],{type:"application/octet-stream"}),a.attachment.name)}
/* Generador PDF original, sin dependencias. Incluye el logotipo proporcionado.
   La estructura final de la boleta institucional se podrá reemplazar en backend. */
function asciiBytes(s){return Uint8Array.from(s,c=>c.charCodeAt(0)&255)}
function pdfText(s){return String(s??"").replace(/[–—]/g,"-").replace(/°/g,"º").replace(/[^\x20-\xFF]/g,"?").replace(/[\\()]/g,m=>"\\"+m)}
function concatBytes(parts){let len=parts.reduce((n,p)=>n+p.length,0),out=new Uint8Array(len),offset=0;for(const p of parts){out.set(p,offset);offset+=p.length}return out}
async function pdfLogo(){
 try{let src=getComputedStyle(document.documentElement).getPropertyValue("--brand-image").trim().replace(/^url\(["']?/,"").replace(/["']?\)$/,""),im=new Image();await new Promise((ok,no)=>{im.onload=ok;im.onerror=no;im.src=src});let canvas=document.createElement("canvas");canvas.width=440;canvas.height=190;let ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,440,190);ctx.drawImage(im,62,65,440,190,0,0,440,190);return Uint8Array.from(atob(canvas.toDataURL("image/jpeg",.9).split(",")[1]),c=>c.charCodeAt(0))}catch{return null}
}
async function generatePDF(sid){
 let c=cycle(),e=enrollment(c,sid),s=studentBy(db,sid);if(!s||!e||!allowedStudent(c,db,me(),sid)){toast("No hay boleta disponible.",true);return}
 let aa=c.assignments.filter(a=>a.groupId===e.groupId),logo=await pdfLogo(),ops=[];
 const txt=(x,y,size,t,bold=false,color="0.16 0.16 0.18")=>ops.push(`BT /${bold?"F2":"F1"} ${size} Tf ${color} rg ${x} ${y} Td (${pdfText(t)}) Tj ET`);
 const rect=(x,y,w,h,color)=>ops.push(`${color} rg ${x} ${y} ${w} ${h} re f`);
 const hor=(x,y,w)=>ops.push(`0.85 0.85 0.87 RG 0.5 w ${x} ${y} m ${x+w} ${y} l S`);
 if(logo)ops.push("q 165 0 0 71.25 42 706 cm /Im1 Do Q");else txt(42,735,18,"Preparatoria Balmoral Escocés",true);
 rect(42,690,528,4,"0.72 0.14 0.19");txt(42,659,20,"Boleta de calificaciones",true);txt(42,638,11,c.name);txt(42,610,12,s.name,true);txt(42,593,10,"Matrícula: "+s.code+"   |   Grupo: "+displayGroup(groupBy(c,e.groupId)));
 let xs=[49,251,291,331,371,413,455,495],hs=["Materia","P1","P2","P3","Prom.","Final","Extra","Estado"];rect(42,553,528,25,"0.72 0.14 0.19");hs.forEach((h,i)=>txt(xs[i],562,9,h,true,"1 1 1"));
 let y=535;
 aa.slice(0,18).forEach((a,i)=>{let g=c.grades[gradeKey(sid,a.subjectId)]||{},st=gradeStatus(g).text;if(i%2===0)rect(42,y-8,528,25,"0.96 0.96 0.97");let vals=[(subjectBy(c,a.subjectId)?.name||"").slice(0,35),dec(g.p1),dec(g.p2),dec(g.p3),dec(periodAverage(g)),dec(g.final),dec(g.extra),st.replace("Presenta ","").replace("aprobado","aprob.")];vals.forEach((v,j)=>txt(xs[j],y,8.5,v,j===0));hor(42,y-8,528);y-=25});
 txt(42,Math.max(60,y-15),9,"Documento de demostración - no tiene validez oficial.",true,"0.72 0.14 0.19");txt(42,40,8,"Preparatoria Balmoral Escocés | Portal escolar | "+fmtDate(today()));
 let content=asciiBytes(ops.join("\n")),objects=[];
 objects.push(asciiBytes("<< /Type /Catalog /Pages 2 0 R >>"),asciiBytes("<< /Type /Pages /Kids [3 0 R] /Count 1 >>"),asciiBytes(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> ${logo?"/XObject << /Im1 7 0 R >>":""} >> /Contents 6 0 R >>`),asciiBytes("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"),asciiBytes("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"),concatBytes([asciiBytes(`<< /Length ${content.length} >>\nstream\n`),content,asciiBytes("\nendstream")]));
 if(logo)objects.push(concatBytes([asciiBytes(`<< /Type /XObject /Subtype /Image /Width 440 /Height 190 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logo.length} >>\nstream\n`),logo,asciiBytes("\nendstream")]));
 let parts=[asciiBytes("%PDF-1.4\n%âãÏÓ\n")],offsets=[0],pos=parts[0].length;
 objects.forEach((ob,i)=>{offsets.push(pos);let p=concatBytes([asciiBytes(`${i+1} 0 obj\n`),ob,asciiBytes("\nendobj\n")]);parts.push(p);pos+=p.length});
 parts.push(asciiBytes(`xref\n0 ${offsets.length}\n0000000000 65535 f \n${offsets.slice(1).map(x=>String(x).padStart(10,"0")+" 00000 n \n").join("")}trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${pos}\n%%EOF\n`));downloadBlob(new Blob(parts,{type:"application/pdf"}),"Boleta_"+s.code+"_"+c.id+".pdf");toast("Boleta de ejemplo descargada.");
}
async function handleAction(b){
 let a=b.dataset.action,x=b.dataset.id,c=actorId&&cycle(),u=actorId&&me();
 switch(a){
  case "demo-fill":{let passwords={admin:"Admin123",docente:"Docente123",counselor:"Counselor123",familia:"Familia123"};document.querySelector("#f-username").value=b.dataset.user;document.querySelector("#f-password").value=passwords[b.dataset.user];break}
  case "navigate":setPage(b.dataset.to);break;
  case "mobile":mobile=!mobile;render();break;
  case "logout":await repository.logout();actorId=null;db=null;page="home";closeModal();renderLogin();break;
  case "close-modal":closeModal();break;
  case "notifications":notificationsModal();break;
  case "read-all":await execute("notification.read",{ids:notifications().map(n=>n.id)},"Notificaciones actualizadas.");notificationsModal();break;
  case "open-notification":await execute("notification.read",{ids:[x]},"Notificación leída.");if(b.dataset.to==="family-alert"){let al=visibleAlerts(db,cycle(),me()).find(v=>v.id===x&&v.studentId===familyStudent);if(al)openModal("Alerta de "+nameStudent(al.studentId),`<p>${esc(al.body)}</p><p class="micro" style="margin-top:12px">${esc(nameUser(al.authorId))} · ${fmtDate(al.date)}</p>`)}else setPage(b.dataset.to);break;
  case "academic-tab":tab=b.dataset.tab;filter="";render();break;
  case "new-student":form("Nuevo alumno",inputField("Nombre completo","name","","text","required")+inputField("Matrícula","code","","text","required")+inputField("Edad","age","15","number",'min="10" max="30" required')+selectField("Grupo","groupId",groupOptions(),"","required")+selectField("Counselor","counselorId",[["","Sin asignar"],...counselorsOptions()]),"student");break;
  case "move-student":form("Cambiar grupo",selectField("Nuevo grupo","groupId",groupOptions(),enrollment(c,x)?.groupId,"required"),"move-student","Guardar",dataId(x));break;
  case "toggle-student":confirmAction("Cambiar estado del alumno","Se conservarán sus registros académicos.","confirm-student",dataId(x));break;
  case "confirm-student":await execute("student.toggle",{id:x});break;
  case "new-family":form("Nueva cuenta familiar",inputField("Nombre de la familia","name","","text","required")+inputField("Usuario","username","","text","required")+inputField("Contraseña de prueba","password","","password",'required minlength="6"')+`<div class="field full"><span class="field-label">Estudiantes vinculados</span><div class="check-group">${studentsOptions().map(([v,l])=>`<label><input name="students" type="checkbox" value="${esc(v)}"> ${esc(l)}</label>`).join("")}</div></div>`,"family");break;
  case "new-staff":form("Nuevo integrante",inputField("Nombre completo","name","","text","required")+selectField("Perfil","role",[["teacher","Docente"],["counselor","Docente counselor"],["admin","Administrativo"]])+inputField("Usuario","username","","text","required")+inputField("Contraseña de prueba","password","","password",'required minlength="6"'),"staff");break;
  case "toggle-user":confirmAction("Cambiar acceso","Se conservará la información registrada de la cuenta.","confirm-user",dataId(x));break;
  case "confirm-user":await execute("user.toggle",{id:x});break;
  case "change-password":form("Restablecer contraseña",inputField("Nueva contraseña de prueba","password","","password",'required minlength="6"'),"password","Guardar",dataId(x));break;
  case "new-group":form("Nuevo grupo",inputField("Semestre","semester","1","number",'min="1" max="6" required')+inputField("Letra de grupo","name","","text",'required maxlength="5" placeholder="A"'),"group");break;
  case "toggle-group":await execute("group.toggle",{id:x});break;
  case "new-subject":form("Nueva materia",inputField("Nombre","name","","text","required"),"subject");break;
  case "toggle-subject":await execute("subject.toggle",{id:x});break;
  case "new-assignment":form("Asignar docente a materia",selectField("Docente","teacherId",teacherOptions(),"","required")+selectField("Grupo","groupId",groupOptions(),"","required")+selectField("Materia","subjectId",subjectOptions(),"","required"),"assignment");break;
  case "remove-assignment":confirmAction("Quitar asignación","Las calificaciones guardadas se conservan. Puedes reasignar la materia a otro docente.","confirm-assignment",dataId(x));break;
  case "confirm-assignment":await execute("assignment.remove",{id:x});break;
  case "new-permission":addPermissionModal();break;
  case "toggle-permission":await execute("permission.toggle",{id:x});break;
  case "assign-counselor":form("Reasignar counselor · "+nameStudent(x),selectField("Counselor actual o nuevo","counselorId",counselorsOptions(),enrollment(c,x)?.counselorId,"required"),"counselor","Reasignar",dataId(x));break;
  case "new-announcement":form("Publicar anuncio",inputField("Título","title","","text","required")+inputField("Enlace (opcional)","link","","url")+textField("Mensaje","body","","required")+inputField("Adjuntar archivo o imagen (máx. 500 KB)","file","","file")+targetOptions(false),"announcement","Publicar");break;
  case "attachment":await attachmentDownload(visibleAnnouncements(db,c,u,familyStudent).find(z=>z.id===x));break;
  case "new-alert":form("Nueva alerta",selectField("Estudiante","studentId",activeStudents().filter(e=>allowedStudent(c,db,u,e.studentId)).map(e=>[e.studentId,nameStudent(e.studentId)+" · "+groupName(e.groupId)]),"","required")+textField("Describe la situación","body","","required")+targetOptions(true),"alert","Enviar alerta");break;
  case "new-report":form("Nuevo reporte",selectField("Categoría","category",["Mantenimiento","Administrativo","Académico"].map(x=>[x,x]))+inputField("Título","title","","text","required")+textField("Descripción","body","","required"),"report","Enviar reporte");break;
  case "report-status":form("Actualizar reporte",selectField("Estado","status",CONFIG.reportStates.map(s=>[s,s]),c.reports.find(r=>r.id===x)?.status),"report-status","Actualizar",dataId(x));break;
  case "open-counsel":counselStudent=x;sessionNo=0;historyCycle="";render();break;
  case "back-counsel":counselStudent="";historyCycle="";render();break;
  case "counsel-session":sessionNo=Number(b.dataset.session);render();break;
  case "eval-tab":evalMode=b.dataset.tab;render();break;
  case "staff-eval":evalModal(x,false);break;
  case "teacher-eval":evalModal(x,true);break;
  case "generate-eval":await execute("evaluation.generate",{},"Evaluaciones asignadas.");break;
  case "pdf":await generatePDF(familyStudent);break;
  case "pay":{let item=c.payments.find(v=>v.studentId===familyStudent)?.items.find(i=>i.id===x);if(item)confirmAction("Simular pago","Se registrará un pago ficticio de "+currency(item.amount)+" por "+item.month+". No se cobrará dinero.","confirm-pay",dataId(x));break}
  case "confirm-pay":await execute("payment.pay",{studentId:familyStudent,id:x},"Pago simulado registrado.");break;
  case "cal-prev":case "cal-next":{let [y,m]=calMonth.split("-").map(Number),d=new Date(y,m-1+(a==="cal-next"?1:-1),1);calMonth=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");calDate="";render();break}
  case "cal-day":calDate=b.dataset.date;if(page!=="calendar")setPage("calendar");else render();break;
  case "cal-clear":calDate="";render();break;
  case "new-event":form("Nuevo evento",inputField("Título","title","","text","required")+inputField("Fecha","date",calDate||today(),"date","required")+selectField("Tipo","type",["Académico","Institucional","Evaluación","Vacaciones"].map(x=>[x,x]))+textField("Descripción","details"),"event");break;
  case "new-cycle":form("Crear ciclo escolar",inputField("Identificador","id","","text",'required placeholder="2027-1"')+inputField("Nombre del periodo","name","","text",'required placeholder="Enero - junio 2027"'),"cycle");break;
  case "activate-cycle":confirmAction("Activar ciclo escolar","Se cambiará el ciclo activo para todos los perfiles de la demostración. No se eliminarán los registros anteriores.","confirm-cycle",dataId(x));break;
  case "confirm-cycle":assignmentId="";counselStudent="";historyCycle="";await execute("cycle.activate",{id:x},"Ciclo escolar activado.");break;
 }
}
document.addEventListener("click",async e=>{
 if(e.target.classList.contains("modal-backdrop")){closeModal();return}
 let nav=e.target.closest("[data-nav]");if(nav){setPage(nav.dataset.nav);return}
 let b=e.target.closest("[data-action]");if(b){try{await handleAction(b)}catch(err){toast(err.message,true)}}
});
document.addEventListener("keydown",e=>{
 if(e.key==="Escape"&&modalRoot.innerHTML)closeModal();
 if(e.key==="Tab"&&modalRoot.innerHTML){let f=[...modalRoot.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href]')];if(f.length&&e.shiftKey&&document.activeElement===f[0]){e.preventDefault();f.at(-1).focus()}else if(f.length&&!e.shiftKey&&document.activeElement===f.at(-1)){e.preventDefault();f[0].focus()}}
});
document.addEventListener("change",e=>{
 let el=e.target,key=el.dataset.change;if(!key)return;
 if(key==="family-student"){familyStudent=el.value;render()}
 if(key==="grade-group"){assignmentId=assignmentsFor(cycle(),me()).find(a=>a.groupId===el.value)?.id||"";filter="";render()}
 if(key==="assignment"){assignmentId=el.value;filter="";render()}
 if(key==="search"||key==="search-grade"){filter=el.value;render()}
 if(key==="history"){historyCycle=el.value===cycle().id?"":el.value;sessionNo=0;render()}
});
document.addEventListener("submit",async e=>{
 let f=e.target;if(!(f instanceof HTMLFormElement))return;e.preventDefault();
 if(f.id==="login-form"){
  try{let d=new FormData(f);actorId=await repository.login(String(d.get("username")).trim(),String(d.get("password")));db=await repository.snapshot(actorId);page="home";tab="students";evalMode="mine";familyStudent="";counselStudent="";historyCycle="";assignmentId="";filter="";render()}catch(err){document.getElementById("login-error").textContent=err.message}return;
 }
 if(f.id==="grades-form"){
  let records={};for(const inp of f.querySelectorAll("[data-grade]:not(:disabled)")){(records[inp.dataset.student]??={})[inp.dataset.grade]=inp.value===""?null:Number(inp.value)}
  await execute("grades.save",{assignmentId,rows:Object.entries(records).map(([studentId,values])=>({studentId,values}))},"Calificaciones guardadas.");return;
 }
 if(f.id==="counsel-form"){
  let values={},expected={},d=new FormData(f);for(const [k,v] of d.entries()){if(k.startsWith("c:"))values[k.slice(2)]=v;if(k.startsWith("expected:"))expected[k.slice(9)]=v===""?null:Number(v)}await execute("counseling.save",{studentId:counselStudent,session:sessionNo,values,expected,complete:d.has("complete")},"Seguimiento guardado.");return;
 }
 let type=f.dataset.form;if(!type)return;
 let d=new FormData(f),p=Object.fromEntries(d),x=f.dataset.id;
 try{
  switch(type){
   case "student":p.age=Number(p.age);await execute("student.add",p,"Alumno registrado.");break;
   case "move-student":await execute("student.move",{studentId:x,groupId:p.groupId});break;
   case "staff":await execute("staff.add",p,"Cuenta creada.");break;
   case "family":await execute("family.add",{name:p.name,username:p.username,password:p.password,students:d.getAll("students")},"Cuenta familiar creada.");break;
   case "password":await execute("user.password",{id:x,password:p.password});break;
   case "group":p.semester=Number(p.semester);p.name=p.name.trim().toUpperCase();await execute("group.add",p,"Grupo creado.");break;
   case "subject":await execute("subject.add",p,"Materia registrada.");break;
   case "assignment":await execute("assignment.add",p,"Asignación guardada.");break;
   case "permission":{let a=cycle().assignments.find(z=>z.id===p.assignment);if(!a)throw new Error("No hay asignación válida.");await execute("permission.add",{teacherId:a.teacherId,groupId:a.groupId,subjectId:a.subjectId,period:p.period,until:p.until},"Permiso habilitado.");break}
   case "counselor":await execute("counselor.assign",{studentId:x,counselorId:p.counselorId},"Counselor reasignado. Se conserva el historial.");break;
   case "announcement":{let attachment=null,file=d.get("file");if(file?.size){if(file.size>512000)throw new Error("El archivo debe pesar menos de 500 KB para la demostración.");attachment={name:file.name,data:await fileAsData(file)}}if(p.link&&!safeUrl(p.link))throw new Error("Usa un enlace http o https.");await execute("announcement.create",{title:p.title,body:p.body,link:p.link,targets:d.getAll("targets"),attachment},"Anuncio publicado.");break}
   case "alert":await execute("alert.create",{studentId:p.studentId,body:p.body,targets:d.getAll("targets")},"Alerta enviada.");break;
   case "report":await execute("report.create",p,"Reporte enviado.");break;
   case "report-status":await execute("report.status",{id:x,status:p.status},"Reporte actualizado.");break;
   case "submit-staff-eval":case "submit-teacher-eval":{let isT=type==="submit-teacher-eval",qs=isT?CONFIG.teacherQuestions:CONFIG.questions;await execute(isT?"teacherEvaluation.submit":"evaluation.submit",{id:x,answers:qs.map((_,i)=>Number(p["q"+i])),comment:p.comment},"Evaluación enviada.");break}
   case "event":await execute("event.add",p,"Evento registrado.");break;
   case "cycle":await execute("cycle.add",p,"Ciclo creado.");break;
  }
 }catch(err){toast(err.message,true)}
});
async function start(){
 try{await repository.init();actorId=await repository.session();if(actorId){try{db=await repository.snapshot(actorId)}catch{await repository.logout();actorId=null}}render()}catch(err){app.innerHTML=`<div class="main">${notice("El almacenamiento local no está disponible. Habilita el almacenamiento del navegador o abre los archivos mediante un servidor local.","red")}</div>`;console.error(err)}
}
start();
